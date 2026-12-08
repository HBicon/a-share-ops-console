import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const defaultStockHome = process.env.CODEX_STOCK_HOME || path.join(os.homedir(), ".codex", "stock");
const outputRoot = path.join(projectRoot, "public", "stock", "data");
const TENCENT_KLINE =
  "https://web.ifzq.gtimg.cn/appstock/app/newfqkline/get";
const TENCENT_FUND_FLOW =
  "https://proxy.finance.qq.com/cgi/cgi-bin/fundflow/hsfundtab";
const TENCENT_FUND_FLOW_HOSTS = [
  "https://proxy.finance.qq.com/cgi/cgi-bin/fundflow/hsfundtab",
  "https://gu.qq.com/proxy/cgi/cgi-bin/fundflow/hsfundtab",
];
const EASTMONEY_FUND_FLOW =
  "https://push2his.eastmoney.com/api/qt/stock/fflow/daykline/get";
const PRICE_HISTORY_LIMIT = 320;
const FETCH_CONCURRENCY = 6;
const CAPITAL_FLOW_CONCURRENCY = 1;
const CAPITAL_FLOW_DELAY_MS = 500;
const CAPITAL_FLOW_RETRIES = 3;
const CAPITAL_FLOW_RETRY_DELAY_MS = 700;

const TREND_LABELS = {
  strong_uptrend: "强上行趋势",
  uptrend: "上行趋势",
  strong_downtrend: "强下行趋势",
  downtrend: "下行趋势",
  range: "区间震荡",
  insufficient_history: "历史数据不足",
  unknown: "趋势未分类",
};

const QUALITY_LABELS = {
  strong: "财务质量：强",
  healthy: "财务质量：稳健",
  mixed: "财务质量：中性",
  weak: "财务质量：弱",
  high_risk: "财务质量：高风险",
  unknown: "财务质量：待判断",
};

function round(value, digits = 4) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? Number(number.toFixed(digits)) : null;
}

function text(value, fallback = "") {
  return value === null || value === undefined ? fallback : String(value);
}

function number(value) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function isNumeric(value) {
  return value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
}

function marketForCode(code) {
  if (code.startsWith("6")) return "SH";
  if (code.startsWith("4") || code.startsWith("8")) return "BJ";
  return "SZ";
}

function marketLabel(code) {
  const market = marketForCode(code);
  if (market === "SH") return code.startsWith("688") ? "沪市科创板" : "沪市主板";
  if (market === "BJ") return "北交所";
  if (code.startsWith("300") || code.startsWith("301")) return "深市创业板";
  return "深市主板";
}

function tencentSymbol(code) {
  const market = marketForCode(code);
  return `${market === "SH" ? "sh" : market === "BJ" ? "bj" : "sz"}${code}`;
}

function eastmoneySecId(code) {
  return `${code.startsWith("6") ? "1" : "0"}.${code}`;
}

function eastmoneyQuoteUrl(code) {
  return `https://quote.eastmoney.com/${marketForCode(code).toLowerCase()}${code}.html`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function chinaDate() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

async function readJson(filePath, fallback = null) {
  try {
    return JSON.parse(await readFile(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

async function writeJson(filePath, value) {
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function guidanceQueue(guidance) {
  return text(guidance).match(/^【([^】]+)】/)?.[1] || "未分类";
}

function decisionQueue(decision, readiness) {
  const action = decision?.action || "";
  if (decision?.decision_allowed && readiness?.conclusion_allowed) {
    if (["staged_entry", "small_position"].includes(action)) return "等待组合放行";
    if (["hold", "hold_manage"].includes(action)) return "持有管理";
    if (["staged_exit", "exit"].includes(action)) return "退出管理";
    if (action === "avoid") return "禁止参与";
    if (action === "wait_for_trend") return "等待趋势确认";
  }
  return "补齐研究证据";
}

function recordValue(record, key) {
  const value = record?.cells?.[key];
  if (value && typeof value === "object") {
    return value.name || value.text || value.id || "";
  }
  return value ?? "";
}

function latestBackupFile(stockHome) {
  const historyDir = path.join(stockHome, "data", "stock_history");
  return readdir(historyDir, { withFileTypes: true })
    .then((entries) =>
      entries
        .filter(
          (entry) =>
            entry.isFile() &&
            /^stock_data_\d{4}-\d{2}-\d{2}_\d{8}_\d{6}\.json$/.test(entry.name),
        )
        .map((entry) => path.join(historyDir, entry.name))
        .sort()
        .at(-1),
    )
    .catch(() => null);
}

function parseTencentRows(rows, name) {
  const output = [];
  for (const raw of rows) {
    if (!Array.isArray(raw) || raw.length < 6) continue;
    const close = number(raw[2]);
    const open = number(raw[1]);
    const high = number(raw[3]);
    const low = number(raw[4]);
    const volume = number(raw[5]);
    if (!raw[0] || [close, open, high, low].some((value) => value === null)) continue;
    const previous = output.at(-1);
    const previousClose = previous?.close ?? open;
    const changeAmount = previousClose ? close - previousClose : null;
    output.push({
      date: raw[0],
      name,
      open,
      close,
      high,
      low,
      volume,
      amount: number(raw[8]) === null ? null : number(raw[8]) * 10_000,
      amplitude:
        previousClose && previousClose !== 0
          ? ((high - low) / previousClose) * 100
          : null,
      changePercent:
        previousClose && previousClose !== 0
          ? ((close - previousClose) / previousClose) * 100
          : null,
      changeAmount,
      turnover: number(raw[7]),
    });
  }
  return output.slice(-PRICE_HISTORY_LIMIT);
}

async function fetchPriceHistory(code, name) {
  const symbol = tencentSymbol(code);
  const url = new URL(TENCENT_KLINE);
  url.searchParams.set(
    "param",
    `${symbol},day,2023-01-01,${chinaDate()},${PRICE_HISTORY_LIMIT},qfq`,
  );
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json,text/plain,*/*",
        Referer: "https://gu.qq.com/",
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131 Safari/537.36",
      },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    const symbolData = payload?.data?.[symbol] || {};
    const rows = symbolData.qfqday || symbolData.day || [];
    const parsed = parseTencentRows(rows, name);
    if (!parsed.length) throw new Error("返回空日线");
    return {
      series: parsed,
      source: {
        provider: "tencent",
        adjustment: symbolData.qfqday ? "qfq" : "none",
        url: TENCENT_KLINE,
        status: "fresh",
      },
    };
  } catch (error) {
    return {
      series: [],
      source: {
        provider: "tencent",
        adjustment: null,
        url: TENCENT_KLINE,
        status: "unavailable",
        reason: error instanceof Error ? error.message : String(error),
      },
    };
  } finally {
    clearTimeout(timeout);
  }
}

function flowItems(rows) {
  return [3, 5, 10]
    .filter((days) => rows.length >= days)
    .map((days) => {
      const windowRows = rows.slice(-days);
      return {
        window: `${days}日`,
        value: round(
          windowRows.reduce((sum, row) => sum + row.mainNetInflow, 0) / 100_000_000,
          2,
        ),
        positiveDays: windowRows.filter((row) => row.mainNetInflow > 0).length,
        days,
      };
    });
}

function finalizeFlowRows(candidates, asOfDate = null) {
  const sorted = candidates
    .filter(
      (row) =>
        row.date &&
        row.mainNetInflow !== null &&
        Number.isFinite(row.mainNetInflow),
    )
    .sort((left, right) => String(left.date).localeCompare(String(right.date)));
  const bounded = asOfDate
    ? sorted.filter((row) => String(row.date) <= String(asOfDate))
    : sorted;
  return bounded
    .map((row, index) => {
      const previous = bounded[index - 1];
      const previousClose = previous?.close;
      return {
        ...row,
        changePercent:
          row.changePercent !== null && row.changePercent !== undefined
            ? row.changePercent
            : previousClose && row.close
              ? round((row.close / previousClose - 1) * 100, 4)
              : null,
      };
    })
    .slice(-10);
}

function capitalFlowResult(rows, source, note) {
  const latest = rows.at(-1);
  const status = rows.length >= 10 ? "fresh" : "partial";
  return {
    status,
    label: "主力净流入",
    asOf: latest.date,
    latest: {
      date: latest.date,
      value: round(latest.mainNetInflow / 100_000_000, 2),
      ratio:
        latest.mainNetInflowRatio === null
          ? null
          : round(latest.mainNetInflowRatio / 100, 4),
      close: latest.close,
      changePercent: latest.changePercent,
    },
    items: flowItems(rows),
    rows,
    source: {
      ...source,
      status,
    },
    note,
  };
}

function unavailableCapitalFlow(source, reason, note = null) {
  return {
    status: "unavailable",
    label: "资金流数据不可用",
    asOf: null,
    items: [],
    rows: [],
    source: {
      ...source,
      status: "unavailable",
      reason,
    },
    note:
      note ||
      "资金流接口本次未返回有效数据，页面保留缺口，不以推测值补齐。",
  };
}

export function parseCapitalFlowKlines(klines, asOfDate = null) {
  const candidates = (Array.isArray(klines) ? klines : []).map((line) => {
    const fields = String(line).split(",");
    return {
      date: fields[0],
      mainNetInflow: number(fields[1]),
      mainNetInflowRatio: number(fields[6]),
      close: number(fields[11]),
      changePercent: number(fields[12]),
    };
  });
  const rows = finalizeFlowRows(candidates, asOfDate);
  if (!rows.length) {
    return unavailableCapitalFlow(
      {
        provider: "eastmoney",
        url: EASTMONEY_FUND_FLOW,
      },
      asOfDate
        ? `截至行情日 ${asOfDate}，东方财富接口没有返回有效的日度主力资金流`
        : "东方财富接口没有返回有效的日度主力资金流",
    );
  }
  return capitalFlowResult(
    rows,
    {
      provider: "eastmoney",
      url: EASTMONEY_FUND_FLOW,
    },
    rows.length >= 10
      ? "东方财富日度主力资金口径；正值净流入、负值净流出，只描述历史交易行为，不单独构成买卖条件。"
      : `仅取得 ${rows.length} 个交易日资金流，展示已有窗口，不补造缺失历史。`,
  );
}

export function parseTencentCapitalFlow(payload, asOfDate = null) {
  const history = payload?.data?.historyFundFlow;
  const rawRows =
    history?.oneDayKlineList ||
    payload?.data?.fiveDayFundFlow?.DayMainNetInList ||
    [];
  const candidates = (Array.isArray(rawRows) ? rawRows : []).map((row) => ({
    date: row?.date,
    mainNetInflow: number(row?.mainNetIn ?? row?.mainNetInflow),
    mainNetInflowRatio: null,
    close: number(row?.price ?? row?.close),
    changePercent: null,
  }));
  const rows = finalizeFlowRows(candidates, asOfDate);
  if (!rows.length) {
    return unavailableCapitalFlow(
      {
        provider: "tencent",
        url: TENCENT_FUND_FLOW,
      },
      asOfDate
        ? `截至行情日 ${asOfDate}，腾讯证券接口没有返回有效的日度主力资金流`
        : "腾讯证券接口没有返回有效的日度主力资金流",
    );
  }
  return capitalFlowResult(
    rows,
    {
      provider: "tencent",
      url: TENCENT_FUND_FLOW,
    },
    rows.length >= 10
      ? "腾讯证券日度主力资金口径（主力=超大单+大单）；正值净流入、负值净流出，只描述历史交易行为，不单独构成买卖条件。"
      : `仅取得 ${rows.length} 个交易日资金流，展示已有窗口，不补造缺失历史。`,
  );
}

async function fetchJsonWithTimeout(url, timeoutMs = 15_000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json,text/plain,*/*",
        Referer: "https://quote.eastmoney.com/",
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131 Safari/537.36",
      },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchTencentCapitalFlow(code, asOfDate) {
  let lastError = null;
  for (let attempt = 1; attempt <= CAPITAL_FLOW_RETRIES; attempt += 1) {
    const host = TENCENT_FUND_FLOW_HOSTS[(attempt - 1) % TENCENT_FUND_FLOW_HOSTS.length];
    const url = new URL(host);
    url.searchParams.set("code", tencentSymbol(code));
    url.searchParams.set("type", "historyFundFlow");
    url.searchParams.set("klineNeedDay", "20");
    try {
      const payload = await fetchJsonWithTimeout(url);
      if (payload?.code !== 0) {
        throw new Error(
          `腾讯接口返回 ${payload?.code}: ${payload?.msg || "未知错误"}`,
        );
      }
      const flow = parseTencentCapitalFlow(payload, asOfDate);
      if (flow.status !== "unavailable") return flow;
      throw new Error(flow.source.reason || "腾讯接口没有返回有效资金流");
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (attempt < CAPITAL_FLOW_RETRIES) {
        await sleep(CAPITAL_FLOW_RETRY_DELAY_MS * attempt);
      }
    }
  }
  return {
    status: "unavailable",
    label: "资金流数据不可用",
    asOf: null,
    items: [],
    rows: [],
    source: {
      provider: "tencent",
      status: "unavailable",
      url: TENCENT_FUND_FLOW,
      reason: lastError || "腾讯证券资金流接口请求失败",
    },
    note: "腾讯证券资金流接口本次未返回数据，页面保留缺口，不以推测值补齐。",
  };
}

async function fetchEastmoneyCapitalFlow(code, asOfDate) {
  const url = new URL(EASTMONEY_FUND_FLOW);
  url.searchParams.set("lmt", "10");
  url.searchParams.set("klt", "101");
  url.searchParams.set("secid", eastmoneySecId(code));
  url.searchParams.set("fields1", "f1,f2,f3,f7");
  url.searchParams.set(
    "fields2",
    "f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61,f62,f63",
  );
  try {
    const payload = await fetchJsonWithTimeout(url);
    return parseCapitalFlowKlines(payload?.data?.klines, asOfDate);
  } catch (error) {
    return unavailableCapitalFlow(
      {
        provider: "eastmoney",
        url: EASTMONEY_FUND_FLOW,
      },
      error instanceof Error ? error.message : String(error),
    );
  }
}

async function fetchCapitalFlow(code, asOfDate) {
  const tencentFlow = await fetchTencentCapitalFlow(code, asOfDate);
  if (tencentFlow.status !== "unavailable") return tencentFlow;
  const eastmoneyFlow = await fetchEastmoneyCapitalFlow(code, asOfDate);
  if (eastmoneyFlow.status !== "unavailable") {
    return {
      ...eastmoneyFlow,
      source: {
        ...eastmoneyFlow.source,
        tencentFailure: tencentFlow.source.reason,
      },
    };
  }
  return {
    ...tencentFlow,
    source: {
      ...tencentFlow.source,
      eastmoneyFailure: eastmoneyFlow.source.reason,
    },
  };
}

export function resolveCapitalFlow(current, previous, asOfDate = null) {
  if (current?.status && current.status !== "unavailable") return current;
  const previousHasData =
    previous &&
    ["fresh", "partial", "stale"].includes(previous.status) &&
    ((Array.isArray(previous.rows) && previous.rows.length > 0) ||
      (Array.isArray(previous.items) && previous.items.length > 0));
  if (!previousHasData) return current;
  const previousAsOf =
    previous.asOf ||
    previous.latest?.date ||
    previous.rows?.at(-1)?.date ||
    "未知日期";
  return {
    ...previous,
    status: "stale",
    label: "主力净流入（历史回退）",
    source: {
      ...(previous.source || {}),
      status: "stale",
      reason:
        current?.source?.reason ||
        "本次资金流接口未取得新数据，沿用最近落盘数据",
      fallbackAsOf: previousAsOf,
    },
    note: `本次资金流请求失败，沿用截至 ${previousAsOf} 的最近落盘数据；不代表 ${asOfDate || "当前行情日"} 已取得新数据。`,
  };
}

async function mapLimit(items, concurrency, mapper) {
  const results = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await mapper(items[index], index);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => worker()),
  );
  return results;
}

function financialRow(metrics) {
  const revenue = number(metrics.revenue);
  const parentNetProfit = number(metrics.parent_net_profit);
  return {
    year: metrics.year,
    revenue: round(revenue === null ? null : revenue / 100_000_000, 2),
    parentNetProfit: round(
      parentNetProfit === null ? null : parentNetProfit / 100_000_000,
      2,
    ),
    operatingCashflow: round(
      number(metrics.operating_cashflow) === null
        ? null
        : number(metrics.operating_cashflow) / 100_000_000,
      2,
    ),
    freeCashflow: round(
      number(metrics.free_cashflow) === null
        ? null
        : number(metrics.free_cashflow) / 100_000_000,
      2,
    ),
    grossMargin: round(metrics.gross_margin, 4),
    netMargin: round(metrics.net_margin, 4),
    roe: round(metrics.roe_parent, 4),
    roic: round(metrics.roic, 4),
    debtRatio: round(metrics.debt_ratio, 4),
    cashConversion: round(metrics.cash_conversion_ratio, 4),
    inventoryGrowth: round(metrics.inventory_growth, 4),
    receivablesGrowth: round(metrics.receivables_growth, 4),
    revenueGrowth: round(metrics.revenue_growth, 4),
    profitGrowth: round(metrics.parent_profit_growth, 4),
  };
}

function metricRows(analysis) {
  return Array.isArray(analysis?.metrics)
    ? analysis.metrics.slice(0, 5).map(financialRow)
    : [];
}

function researchEvidence(analysis) {
  return analysis?.valuation_assumptions_review?.research_evidence || {};
}

function businessSummary(analysis, fallback) {
  const evidence = researchEvidence(analysis);
  return (
    evidence.business_model?.conclusion ||
    analysis?.industry_profile?.profile?.detection_basis ||
    fallback ||
    "本地研究产物尚未形成商业模式摘要。"
  );
}

function trendLabel(classification) {
  return TREND_LABELS[classification] || TREND_LABELS.unknown;
}

function normalizeTrend(trendData, decision, analysis) {
  const source = trendData || decision?.trend || analysis?.trend_analysis || {};
  const current = source.current || decision?.trend?.current || {};
  const trend = source.trend || decision?.trend || {};
  return {
    classification: trend.classification || "unknown",
    label:
      trend.label ||
      TREND_LABELS[trend.classification] ||
      TREND_LABELS.unknown,
    score: round(trend.score, 1),
    pricePercentile250d: round(current.price_percentile_250d, 4),
    atr14ToPrice: round(current.atr14_to_price, 4),
    return120d: round(trend.return_120d, 4),
    maxDrawdown250d: round(trend.max_drawdown_250d, 4),
    volumeRatio: round(current.volume_ratio_5_20, 4),
    movingAverages: source.moving_averages || decision?.trend?.moving_averages || {},
    levels: source.levels || {},
    relativeStrength: source.relative_strength || decision?.trend?.relative_strength || {},
    trendGate: decision?.company_type_policy?.trend_gate || null,
  };
}

function normalizeMarket(priceHistory, financials, analysis, metrics, trend) {
  const latest = priceHistory.series.at(-1);
  const previous = priceHistory.series.at(-2);
  const quote = financials?.quote || {};
  const valuationContext = analysis?.valuation_context || {};
  const latestMetric = analysis?.metrics?.[0] || metrics[0] || {};
  const price =
    latest?.close ??
    number(valuationContext.price) ??
    number(quote.price) ??
    number(trend?.current?.close);
  const previousClose = previous?.close ?? latest?.open ?? null;
  return {
    price,
    changeAmount:
      latest?.changeAmount ??
      (price !== null && previousClose !== null ? price - previousClose : null),
    changePercent:
      latest?.changePercent ??
      number(quote.change_percent) ??
      (price !== null && previousClose
        ? ((price - previousClose) / previousClose) * 100
        : null),
    open: latest?.open ?? null,
    high: latest?.high ?? null,
    low: latest?.low ?? null,
    previousClose,
    amplitude: latest?.amplitude ?? null,
    turnover: latest?.turnover === null ? null : latest?.turnover / 100,
    volume: latest?.volume ?? null,
    volumeUnit: "手",
    amount: latest?.amount ?? null,
    marketCap:
      number(quote.total_market_cap) ??
      number(valuationContext.total_market_cap),
    floatMarketCap: number(quote.float_market_cap),
    sharesOutstanding:
      number(latestMetric.current_shares_outstanding) ??
      number(latestMetric.shares_outstanding),
    peTtm:
      number(analysis?.relative_valuation?.historical?.metrics?.pe_ttm?.current) ??
      number(quote.pe_ratio),
    pbMrq:
      number(analysis?.relative_valuation?.historical?.metrics?.pb_mrq?.current) ??
      number(quote.pb_ratio),
    quotePe: number(quote.pe_ratio),
    quotePb: number(quote.pb_ratio),
    earningsYield: round(valuationContext.earnings_yield, 6),
    bookYield: round(valuationContext.book_yield, 6),
    priceSource: latest ? "腾讯前复权日线" : "本地行情摘要",
  };
}

function normalizeValuation(analysis, market) {
  const historicalMetrics =
    analysis?.relative_valuation?.historical?.metrics || {};
  const labels = {
    pe_ttm: "PE-TTM",
    pe_lar: "PE-LAR",
    pb_mrq: "PB-MRQ",
    pcf_ocf_ttm: "PCF-OCF",
    ps_ttm: "PS-TTM",
    peg_car: "PEG-CAR",
  };
  const historical = Object.entries(historicalMetrics).map(([id, item]) => ({
    id,
    label: labels[id] || id,
    current: round(item.current, 4),
    p10: round(item.p10, 4),
    median: round(item.median, 4),
    p90: round(item.p90, 4),
    percentile: round(item.percentile, 4),
  }));
  const peer = analysis?.relative_valuation?.peer || {};
  const valuation = analysis?.valuation || {};
  const decisionValuation = analysis?.investment_decision?.valuation || {};
  const hasInternalRange =
    number(decisionValuation.low) !== null &&
    number(decisionValuation.base) !== null &&
    number(decisionValuation.high) !== null;
  const assumptions = [];
  if (number(valuation.wacc) !== null) {
    assumptions.push({
      label: "WACC",
      status: valuation.input_status || "已计算",
      detail: `${(number(valuation.wacc) * 100).toFixed(2)}%，来源与证伪条件需回看假设文件。`,
    });
  }
  if (number(valuation.terminal_growth) !== null) {
    assumptions.push({
      label: "永续增长率",
      status: valuation.input_status || "已计算",
      detail: `${(number(valuation.terminal_growth) * 100).toFixed(2)}%，对终值占比高度敏感。`,
    });
  }
  if (number(valuation.projection_years) !== null) {
    assumptions.push({
      label: "预测期",
      status: "条件化计算",
      detail: `${valuation.projection_years} 年明确预测期，结果不构成精确目标价。`,
    });
  }
  const readiness = analysis?.value_judgment_readiness || {};
  if (!assumptions.length) {
    const missing = (readiness.blockers || [])
      .filter((item) => ["valuation_assumptions", "cross_valuation"].includes(item.id))
      .map((item) => item.next_step)
      .filter(Boolean);
    assumptions.push({
      label: "估值假设",
      status: "未放行",
      detail:
        missing[0] ||
        "缺少经复核的增长、利润率、折现率和永续增长假设。",
    });
  }
  return {
    status: hasInternalRange ? "conditional_range" : "reference_only",
    statusLabel: hasInternalRange
      ? "条件化估值已形成"
      : "估值假设尚未闭环",
    currentPrice: market.price,
    externalReference: {
      label: "外部机构参考价",
      value: null,
      impliedChange: null,
      verified: false,
      boundary: "外部参考价未进入本地可复核证据链，本页不以该价格生成交易动作。",
    },
    internalRange: hasInternalRange
      ? {
          low: round(decisionValuation.low, 2),
          base: round(decisionValuation.base, 2),
          high: round(decisionValuation.high, 2),
          method: decisionValuation.method || valuation.method || "未注明",
        }
      : null,
    internalRangeLabel: hasInternalRange
      ? "条件化价值区间"
      : "暂不生成内部价值区间",
    crossModel:
      analysis?.cross_valuation?.second_model_result?.method
        ? {
            status: analysis.cross_valuation.status || "unknown",
            primaryMethod: analysis.cross_valuation.primary_method,
            secondMethod: analysis.cross_valuation.second_method,
            impliedGrowth: round(
              analysis.cross_valuation.second_model_result
                .implied_constant_revenue_growth,
              4,
            ),
            interpretation: analysis.cross_valuation.interpretation,
          }
        : null,
    historical,
    peer: {
      status: peer.status || "missing_configuration",
      label:
        peer.status === "complete"
          ? "同日同业估值已完成"
          : "同业估值证据未完成",
      reason:
        peer.status === "complete"
          ? `已完成 ${peer.located_peer_count || 0} 家同日同业比较，倍数只作背景，不自动证明估值趋同。`
          : peer.reason || "本地没有满足日期、口径和数量要求的同业池。",
    },
    assumptions,
  };
}

function normalizeAnnualEvidence(analysis, latestEvidence) {
  const history = analysis?.annual_evidence_history || {};
  const latest = analysis?.annual_evidence || latestEvidence || {};
  const reconciliation = latest.reconciliation || {};
  return {
    completedYears: Array.isArray(history.completed_years)
      ? history.completed_years
      : [],
    completedCount:
      number(history.completed_count) ??
      (Array.isArray(history.completed_years)
        ? history.completed_years.length
        : 0),
    requestedYears: number(history.requested_years) ?? 5,
    status: history.status || (latest.ok ? "partial" : "missing"),
    year: latest.year || history.latest?.year || null,
    pageCount: number(latest.page_count) ?? 0,
    tableCount: number(latest.table_count) ?? 0,
    fieldsLocated: number(latest.evidence_fields_located) ?? 0,
    fieldsTotal: number(latest.evidence_fields_total) ?? 0,
    reconciliationPassed: number(reconciliation.passed) ?? 0,
    reconciliationConflicted:
      number(reconciliation.conflicted) ??
      number(reconciliation.unresolved) ??
      0,
    reconciliationUnresolved: number(reconciliation.unresolved) ?? 0,
    auditOpinion: latest.audit_opinion?.value || null,
    pdfSha256: latest.pdf_sha256 || null,
  };
}

function readinessBlockers(readiness) {
  const blockers = Array.isArray(readiness?.blockers)
    ? readiness.blockers
    : [];
  if (!blockers.length && readiness?.status !== "decision_ready") {
    return ["价值判断证据尚未闭环。"];
  }
  return blockers.map((item) => {
    if (typeof item === "string") return item;
    return [item.label, item.evidence || item.next_step]
      .filter(Boolean)
      .join("：");
  });
}

function evidenceTasks(decision, analysis, readiness) {
  const direct =
    decision?.action_guidance?.evidence_tasks ||
    decision?.evidence_tasks ||
    readiness?.next_steps;
  if (Array.isArray(direct) && direct.length) return direct.slice(0, 12);
  return (analysis?.research_checklist || [])
    .filter((item) => item.status && !/完成|通过/.test(item.status))
    .map((item) => `${item.item}：${item.required_evidence}`)
    .slice(0, 12);
}

function eventRows(analysis) {
  return (analysis?.official_annual_reports || []).slice(0, 3).map((report) => ({
    label: report.title || `${report.year} 年年度报告`,
    type: "法定披露",
    status: report.published_at
      ? `${report.published_at} 已披露`
      : "已获取原文",
    note: "点击巨潮资讯来源核对原文；本页只展示年报主表和已落盘证据结果。",
  }));
}

function sourceRows(code) {
  return [
    {
      label: "问财个股页",
      detail: "外部行情、估值和事件线索参考页",
      url: `https://www.iwencai.com/stock-analysis?stockCode=${code}&marketId=33`,
      official: false,
      tag: "外部参考",
    },
    {
      label: "巨潮资讯",
      detail: "法定年度报告与公告原文",
      url: "https://www.cninfo.com.cn/new/index",
      official: true,
      tag: "法定披露",
    },
    {
      label: "东方财富",
      detail: "行情摘要页面；历史前复权日线由腾讯接口补充",
      url: eastmoneyQuoteUrl(code),
      official: false,
      tag: "市场数据",
    },
    {
      label: "大A技能",
      detail: "三表勾稽、财务指标、趋势、估值与联合研究门禁",
      url: "../",
      official: false,
      tag: "本地计算",
    },
  ];
}

function quickFacts(metrics, statementChecks, annualEvidence, readiness) {
  const passed =
    statementChecks.filter((item) => item.status === "通过").length;
  return [
    {
      label: "五年财务",
      value: `${metrics.length} / 5`,
      note: "结构化年度数据",
      tone: metrics.length >= 5 ? "good" : "warn",
    },
    {
      label: "三表勾稽",
      value: `${passed} / ${statementChecks.length || 0}`,
      note: statementChecks.length && passed === statementChecks.length ? "全部通过" : "仍有差异",
      tone: statementChecks.length && passed === statementChecks.length ? "good" : "warn",
    },
    {
      label: "法定 PDF",
      value: `${annualEvidence.completedCount} / ${annualEvidence.requestedYears}`,
      note: annualEvidence.year ? `${annualEvidence.year} 年已核对` : "证据待补",
      tone:
        annualEvidence.completedCount >= annualEvidence.requestedYears
          ? "good"
          : annualEvidence.completedCount
            ? "warn"
            : "bad",
    },
    {
      label: "研究门禁",
      value: readiness?.conclusion_allowed ? "已放行" : "未放行",
      note: readiness?.conclusion_allowed ? "允许条件化结论" : "仅研究模式",
      tone: readiness?.conclusion_allowed ? "good" : "bad",
    },
  ];
}

function buildSignal({
  name,
  decision,
  readiness,
  metrics,
  trend,
  valuation,
  queue,
}) {
  const latest = metrics[0] || {};
  const quality = decision?.fundamental_quality || {};
  const fundamentalLabel =
    QUALITY_LABELS[quality.label] ||
    (number(latest.roe) !== null
      ? `财务质量：ROE ${(number(latest.roe) * 100).toFixed(1)}%`
      : QUALITY_LABELS.unknown);
  const decisionAllowed = Boolean(
    decision?.decision_allowed && readiness?.conclusion_allowed,
  );
  const researchStatusLabel = decisionAllowed
    ? `联合决策已形成：${decision.action_label || decision.action || "条件化结论"}`
    : "仅研究，不生成交易动作";
  const title = decisionAllowed
    ? `${fundamentalLabel.replace("财务质量：", "")}，${trend.label}；条件化结论已形成`
    : `${fundamentalLabel.replace("财务质量：", "")}，${trend.label}；研究门禁尚未放行`;
  const latestMetrics = [
    latest.roe !== null && latest.roe !== undefined
      ? `ROE ${(number(latest.roe) * 100).toFixed(1)}%`
      : null,
    latest.revenueGrowth !== null && latest.revenueGrowth !== undefined
      ? `收入同比 ${(number(latest.revenueGrowth) * 100).toFixed(1)}%`
      : null,
    latest.cashConversion !== null && latest.cashConversion !== undefined
      ? `净现比 ${number(latest.cashConversion).toFixed(2)}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const valuationText = valuation.internalRange
    ? `条件化价值区间 ${valuation.internalRange.low}—${valuation.internalRange.high} 元，基准 ${valuation.internalRange.base} 元`
    : "内部价值区间尚未获得证据门禁放行";
  return {
    title,
    summary: `${name} 最新结构化财务${latestMetrics ? `为 ${latestMetrics}` : "仍待补证"}；${valuationText}。当前行动队列为“${queue}”，页面只展示研究条件和边界。`,
    fundamentalLabel,
    trendLabel: `趋势：${trend.label}`,
    researchStatus: decision?.status || readiness?.status || "unknown",
    researchStatusLabel,
    decisionAllowed,
    queue,
    score:
      round(decision?.score, 1) ??
      round((number(readiness?.decision_readiness) || 0) * 100, 1),
  };
}

function buildFinancialNarrative(metrics) {
  const latest = metrics[0] || {};
  return {
    growth:
      latest.year && isNumeric(latest.revenueGrowth)
        ? `${latest.year} 年收入同比增长 ${(latest.revenueGrowth * 100).toFixed(1)}%，归母净利同比 ${(
            (Number(latest.profitGrowth) || 0) * 100
          ).toFixed(1)}%，毛利率 ${((latest.grossMargin || 0) * 100).toFixed(1)}%。`
        : "多年财务或同比字段尚未完整，暂不形成增长结论。",
    workingCapital:
      isNumeric(latest.inventoryGrowth) || isNumeric(latest.receivablesGrowth)
        ? `存货同比 ${
            !isNumeric(latest.inventoryGrowth)
              ? "—"
              : `${(latest.inventoryGrowth * 100).toFixed(1)}%`
          }，应收同比 ${
            !isNumeric(latest.receivablesGrowth)
              ? "—"
              : `${(latest.receivablesGrowth * 100).toFixed(1)}%`
          }。需要结合订单、回款和减值证据复核。`
        : "存货和应收变化缺少完整口径，暂不形成营运资金结论。",
    capex:
      !isNumeric(latest.freeCashflow)
        ? "自由现金流缺失，暂不判断资本开支回报。"
        : `自由现金流 ${latest.freeCashflow.toFixed(2)} 亿元，需要结合资本开支、在建工程和产能利用率复核可持续性。`,
  };
}

async function buildReport(stockHome, preparedItem, priceHistory, capitalFlow) {
  const { record } = preparedItem;
  const code = preparedItem.code;
  const directory = path.join(stockHome, "research", code);
  const [
    analysis,
    decisionLatest,
    trendData,
    annualEvidenceLatest,
    financials,
    previousReport,
  ] =
    await Promise.all([
      readJson(path.join(directory, "analysis_latest.json")),
      readJson(path.join(directory, "decision_latest.json")),
      readJson(path.join(directory, "trend_latest.json")),
      readJson(path.join(directory, "annual_evidence_latest.json")),
      readJson(path.join(directory, "financials.json")),
      readJson(path.join(outputRoot, `${code}.json`)),
    ]);
  const name =
    preparedItem.name ||
    text(analysis?.company?.name) ||
    text(financials?.name) ||
    `股票 ${code}`;
  const decision = analysis?.investment_decision || decisionLatest || {};
  const readiness = analysis?.value_judgment_readiness || {};
  const metrics = metricRows(analysis);
  const trend = normalizeTrend(trendData, decision, analysis);
  const market = normalizeMarket(
    priceHistory,
    financials,
    analysis,
    metrics,
    trend,
  );
  const valuation = normalizeValuation(analysis, market);
  const annualEvidence = normalizeAnnualEvidence(
    analysis,
    annualEvidenceLatest,
  );
  const statementChecks = Array.isArray(analysis?.statement_checks)
    ? analysis.statement_checks
    : [];
  const guidance = text(recordValue(record, "操作建议"));
  const queueFromGuidance = guidanceQueue(guidance);
  const queue =
    queueFromGuidance === "未分类"
      ? decisionQueue(decision, readiness)
      : queueFromGuidance;
  const financialQuality = decision?.fundamental_quality || {
    label:
      number(metrics[0]?.roe) >= 0.15 && number(metrics[0]?.cashConversion) >= 1
        ? "strong"
        : "mixed",
    score: null,
    reasons: [],
  };
  const blockers = readinessBlockers(readiness);
  const tasks = evidenceTasks(decision, analysis, readiness);
  const narratives = buildFinancialNarrative(metrics);
  const industry =
    analysis?.industry_profile?.profile?.industry ||
    text(recordValue(record, "行业"), "行业未分类");
  const asOf =
    priceHistory.series.at(-1)?.date ||
    trendData?.as_of ||
    analysis?.data_cutoff ||
    null;
  const effectiveCapitalFlow = resolveCapitalFlow(
    capitalFlow,
    previousReport?.capitalFlow,
    asOf,
  );
  return {
    meta: {
      title: `${name} · 个人研判`,
      code,
      market: marketLabel(code),
      generatedAt: new Date().toISOString(),
      dataAsOf: asOf,
      mode: "personal_research",
      snapshotLabel: "个人研究快照",
      notice: "本页用于个人研究记录，不构成投资建议、收益承诺或自动交易指令。",
    },
    company: {
      name,
      code,
      market: marketLabel(code),
      industry,
      business: businessSummary(analysis, recordValue(record, "行业")),
      companyType: analysis?.company?.company_type_label || "未分类",
      listingDate: null,
      controller: null,
      employees: null,
      website: null,
    },
    market,
    signal: buildSignal({
      name,
      decision,
      readiness,
      metrics,
      trend,
      valuation,
      queue,
    }),
    financials: metrics,
    financialNarrative: narratives,
    capitalFlow: effectiveCapitalFlow,
    valuation,
    trend,
    priceSeries: priceHistory.series,
    priceSource: priceHistory.source,
    evidence: {
      financialQuality,
      statementChecks: {
        total: statementChecks.length,
        passed: statementChecks.filter((item) => item.status === "通过").length,
        years: [
          ...new Set(statementChecks.map((item) => item.year).filter(Boolean)),
        ].sort((left, right) => right - left),
      },
      annualEvidence,
      findings: Array.isArray(analysis?.findings) ? analysis.findings : [],
      readiness: {
        status: readiness.status || "unknown",
        conclusionAllowed: Boolean(readiness.conclusion_allowed),
        components: Array.isArray(readiness.components)
          ? readiness.components
          : [],
        checklist: analysis?.research_checklist || [],
        blockers,
        boundary:
          readiness.boundary ||
          "该状态只表示证据是否足够支持研究结论，不构成买卖建议。",
      },
      tasks: tasks.length ? tasks : ["当前没有新的自动补证任务，等待下一次日更复算。"],
      recheckTriggers: [
        "新年度报告、修订公告或重大监管事项披露",
        "价格、均线、ATR、相对强弱或成交量结构发生实质变化",
        "估值假设、行业景气、组合相关性或风险预算发生变化",
      ],
    },
    events: eventRows(analysis),
    sources: sourceRows(code),
    boundaries: [
      "历史分位只描述市场定价位置，不证明当前应给予同样倍数。",
      "趋势指标只描述历史价格与成交事实，不预测未来。",
      `法定年报证据已完成 ${annualEvidence.completedCount} / ${annualEvidence.requestedYears} 年。`,
      valuation.internalRange
        ? "条件化价值区间依赖增长、利润率、WACC 和永续增长假设，必须结合敏感性结果与证伪条件使用。"
        : "估值假设、历史分位、同业比较和第二种模型尚未全部闭环，本页不生成内部目标价。",
      "行动队列和补证任务用于指导研究，不绕过联合决策门禁生成买卖指令。",
    ],
    quickFacts: quickFacts(metrics, statementChecks, annualEvidence, readiness),
    dataConflicts: [
      {
        label: "执行口径",
        value: `行动队列：${queue}`,
        note: "行动队列是唯一执行口径；旧规则信号和研究预警只用于历史对照与复核，发生冲突时不改变队列。",
      },
    ],
  };
}

async function main() {
  const stockHome = path.resolve(process.env.CODEX_STOCK_HOME || defaultStockHome);
  const backupPath = await latestBackupFile(stockHome);
  if (!backupPath) throw new Error("未找到可用的监控股票历史快照");
  const backup = await readJson(backupPath);
  const records = (backup?.records || []).filter((record) =>
    /^\d{6}$/.test(text(recordValue(record, "股票代码")).trim()),
  );
  if (!records.length) throw new Error("监控股票快照没有有效股票代码");
  const monitoredByCode = new Map(
    records.map((record) => [
      text(recordValue(record, "股票代码")).trim(),
      record,
    ]),
  );
  const researchCodes = await readdir(path.join(stockHome, "research"), {
    withFileTypes: true,
  })
    .then((entries) =>
      entries
        .filter((entry) => entry.isDirectory() && /^\d{6}$/.test(entry.name))
        .map((entry) => entry.name),
    )
    .catch(() => []);
  const renderableResearch = (
    await Promise.all(
      researchCodes.map(async (code) => {
        const directory = path.join(stockHome, "research", code);
        const [analysis, trend] = await Promise.all([
          readJson(path.join(directory, "analysis_latest.json")),
          readJson(path.join(directory, "trend_latest.json")),
        ]);
        return analysis && trend ? code : null;
      }),
    )
  ).filter(Boolean);
  const allCodes = [
    ...new Set([
      ...monitoredByCode.keys(),
      ...renderableResearch,
    ]),
  ];
  const prepared = allCodes.map((code) => ({
    record: monitoredByCode.get(code) || null,
    code,
    name: text(recordValue(monitoredByCode.get(code), "股票名称")).trim(),
  }));
  const histories = await mapLimit(
    prepared,
    FETCH_CONCURRENCY,
    ({ code, name }) => fetchPriceHistory(code, name),
  );
  const capitalFlows = await mapLimit(
    prepared,
    CAPITAL_FLOW_CONCURRENCY,
    async ({ code }, index) => {
      if (index > 0) await sleep(CAPITAL_FLOW_DELAY_MS);
      const asOfDate = histories[index]?.series?.at(-1)?.date || null;
      return fetchCapitalFlow(code, asOfDate);
    },
  );
  const reports = await mapLimit(
    prepared,
    FETCH_CONCURRENCY,
    async (item, index) =>
      buildReport(stockHome, item, histories[index], capitalFlows[index]),
  );
  const failures = histories
    .map((history, index) => ({ history, code: prepared[index].code }))
    .filter(({ history }) => history.source.status !== "fresh");
  const flowFailures = capitalFlows
    .map((flow, index) => ({ flow, code: prepared[index].code }))
    .filter(({ flow }) => flow.status === "unavailable");
  const flowFallbacks = reports
    .map((report) => ({ flow: report.capitalFlow, code: report.meta.code }))
    .filter(({ flow }) => flow?.status === "stale");

  await rm(outputRoot, { recursive: true, force: true });
  await mkdir(outputRoot, { recursive: true });
  await mapLimit(reports, FETCH_CONCURRENCY, (report) =>
    writeJson(path.join(outputRoot, `${report.meta.code}.json`), report),
  );

  console.log(
    `研判明细已生成：${reports.length} 只（监控池 ${monitoredByCode.size} 只，补充可研究股票 ${reports.length - monitoredByCode.size} 只），数据源 ${backupPath}，输出 ${outputRoot}`,
  );
  if (failures.length) {
    console.log(
      `有 ${failures.length} 只股票未取得前复权日线：${failures
        .map((item) => item.code)
        .join("、")}`,
    );
  }
  if (flowFailures.length) {
    console.log(
      `有 ${flowFailures.length} 只股票未取得资金流：${flowFailures
        .map((item) => item.code)
        .join("、")}`,
    );
  }
  if (flowFallbacks.length) {
    console.log(
      `有 ${flowFallbacks.length} 只股票本次未取得新资金流，已沿用旧快照：${flowFallbacks
        .map((item) => item.code)
        .join("、")}`,
    );
  }
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main().catch((error) => {
    if (error instanceof Error && error.stack) console.error(error.stack);
    console.error(
      `研判明细生成失败：${error instanceof Error ? error.message : String(error)}`,
    );
    process.exitCode = 1;
  });
}
