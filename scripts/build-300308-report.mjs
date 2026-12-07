import { readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const workspaceRoot = path.resolve(projectRoot, "..");
const stockResearchRoot = path.join(os.homedir(), ".codex", "stock", "research", "300308");
const outputPath = path.join(projectRoot, "public", "stock", "300308", "data.json");

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, "utf8"));
}

function round(value, digits = 4) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? Number(number.toFixed(digits)) : null;
}

function parseKline(row) {
  const [date, open, close, high, low, volume, amount, amplitude, changePercent, changeAmount, turnover] =
    row.split(",");
  return {
    date,
    open: Number(open),
    close: Number(close),
    high: Number(high),
    low: Number(low),
    volume: Number(volume),
    amount: Number(amount),
    amplitude: Number(amplitude),
    changePercent: Number(changePercent),
    changeAmount: Number(changeAmount),
    turnover: Number(turnover),
  };
}

function financialRow(metrics) {
  return {
    year: metrics.year,
    revenue: round(metrics.revenue / 100_000_000, 2),
    parentNetProfit: round(metrics.parent_net_profit / 100_000_000, 2),
    operatingCashflow: round(metrics.operating_cashflow / 100_000_000, 2),
    freeCashflow: round(metrics.free_cashflow / 100_000_000, 2),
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

const [analysis, evidence, financials, rawKline] = await Promise.all([
  readJson(path.join(workspaceRoot, "work", "300308_analysis.json")),
  readJson(path.join(workspaceRoot, "work", "300308_evidence_analysis.json")),
  readJson(path.join(stockResearchRoot, "financials.json")),
  readJson(path.join(workspaceRoot, "work", "300308_kline_raw.json")),
]);

const metrics = evidence.metrics.slice(0, 5).map(financialRow);
const latest = metrics[0];
const relativeValuation = analysis.relative_valuation;
const valuationMetrics = relativeValuation.historical.metrics;
const trend = analysis.trend_analysis;
const readiness = evidence.value_judgment_readiness;
const annualProof = evidence.annual_evidence;
const decision = analysis.investment_decision;
const kline = rawKline.data.klines.map(parseKline);
const latestDay = kline.at(-1);

const report = {
  meta: {
    title: "中际旭创 · 个人研判",
    code: "300308",
    market: "深市创业板",
    generatedAt: new Date().toISOString(),
    dataAsOf: trend.as_of,
    mode: "personal_research",
    snapshotLabel: "个人研究快照",
    notice: "本页用于个人研究记录，不构成投资建议、收益承诺或自动交易指令。",
  },
  company: {
    name: "中际旭创",
    code: "300308",
    market: "深市创业板",
    listingDate: "2012-04-10",
    industry: "通信设备 · 光通信器件",
    business:
      "高端光通信收发模块的研发、生产及销售，产品覆盖光通信收发模块、光组件与汽车光电子。",
    controller: "王伟修",
    employees: 11625,
    website: "https://www.innolight.com/",
  },
  market: {
    price: latestDay.close,
    changeAmount: latestDay.changeAmount,
    changePercent: latestDay.changePercent / 100,
    open: latestDay.open,
    high: latestDay.high,
    low: latestDay.low,
    previousClose: round(latestDay.close - latestDay.changeAmount, 2),
    amplitude: latestDay.amplitude / 100,
    turnover: latestDay.turnover / 100,
    volume: latestDay.volume,
    volumeUnit: "手",
    amount: latestDay.amount,
    marketCap: financials.quote.total_market_cap,
    floatMarketCap: financials.quote.float_market_cap,
    sharesOutstanding: financials.quote.shares_outstanding,
    peTtm: valuationMetrics.pe_ttm.current,
    pbMrq: valuationMetrics.pb_mrq.current,
    quotePe: financials.quote.pe_ratio,
    quotePb: financials.quote.pb_ratio,
    earningsYield: evidence.valuation_context.earnings_yield,
    bookYield: evidence.valuation_context.book_yield,
  },
  signal: {
    title: "财务很强，价格很弱；研究门禁尚未放行",
    summary:
      "五年成长与资本回报处于强势区间，但当前价格位于空头结构、主力资金连续净流出。证据层尚未完成多年年报、业务、同业与估值假设复核，因此只形成研究判断，不输出目标价和仓位。",
    fundamentalLabel: "财务质量：强",
    trendLabel: "趋势：下行",
    researchStatus: decision.status,
    researchStatusLabel: "仅研究，不生成交易动作",
    decisionAllowed: decision.decision_allowed,
    queue: decision.action_guidance.queue,
    score: decision.score,
  },
  financials: metrics,
  capitalFlow: [
    { window: "3 日", value: -36.5, unit: "亿元" },
    { window: "5 日", value: -79.24, unit: "亿元" },
    { window: "10 日", value: -41.15, unit: "亿元" },
  ],
  valuation: {
    status: "reference_only",
    statusLabel: "估值假设未复核",
    currentPrice: latestDay.close,
    externalReference: {
      label: "问财机构目标均价",
      value: 407.55,
      impliedChange: -0.005,
      verified: false,
      boundary: "外部页面聚合口径，不能替代内在价值计算和假设复核。",
    },
    internalRange: null,
    internalRangeLabel: "暂不生成内部目标价",
    historical: Object.entries(valuationMetrics).map(([id, item]) => ({
      id,
      label: {
        pe_ttm: "PE-TTM",
        pe_lar: "PE-LAR",
        pb_mrq: "PB-MRQ",
        pcf_ocf_ttm: "PCF-OCF",
        ps_ttm: "PS-TTM",
        peg_car: "PEG-CAR",
      }[id],
      current: item.current,
      p10: item.p10,
      median: item.median,
      p90: item.p90,
      percentile: item.percentile,
    })),
    peer: {
      status: relativeValuation.peer.status,
      label: "同业池尚未配置",
      reason: relativeValuation.peer.reason,
    },
    assumptions: [
      {
        label: "收入与订单",
        status: "待验证",
        detail: "需要订单、客户集中度、产品结构、价格与产能利用率证据。",
      },
      {
        label: "FCFF 利润率",
        status: "待复核",
        detail: "2025 年自由现金流改善明显，但 2021—2024 波动较大。",
      },
      {
        label: "WACC / 永续增长",
        status: "缺失",
        detail: "缺少经复核假设计算，不生成内部价值区间。",
      },
    ],
  },
  trend: {
    classification: trend.trend.classification,
    label: "下行趋势",
    score: trend.trend.score,
    pricePercentile250d: trend.current.price_percentile_250d,
    atr14ToPrice: trend.current.atr14_to_price,
    return120d: trend.trend.return_120d,
    maxDrawdown250d: trend.trend.max_drawdown_250d,
    volumeRatio: trend.current.volume_ratio_5_20,
    movingAverages: trend.moving_averages,
    levels: trend.levels,
    relativeStrength: trend.relative_strength,
    trendGate: decision.company_type_policy.trend_gate,
  },
  priceSeries: kline,
  evidence: {
    financialQuality: {
      label: decision.fundamental_quality.label,
      score: decision.fundamental_quality.score,
      reasons: decision.fundamental_quality.reasons,
    },
    statementChecks: {
      total: evidence.statement_checks.length,
      passed: evidence.statement_checks.filter((item) => item.status === "通过").length,
      years: [...new Set(evidence.statement_checks.map((item) => item.year))].sort((a, b) => b - a),
    },
    annualEvidence: {
      completedYears: evidence.annual_evidence_history.completed_years,
      completedCount: evidence.annual_evidence_history.completed_count,
      requestedYears: evidence.annual_evidence_history.requested_years,
      status: evidence.annual_evidence_history.status,
      pageCount: annualProof.page_count,
      tableCount: annualProof.table_count,
      fieldsLocated: annualProof.evidence_fields_located,
      fieldsTotal: annualProof.evidence_fields_total,
      reconciliationPassed: annualProof.reconciliation.passed,
      reconciliationConflicted: annualProof.reconciliation.conflicted,
      reconciliationUnresolved: annualProof.reconciliation.unresolved,
      auditOpinion: annualProof.audit_opinion,
      pdfSha256: annualProof.pdf_sha256,
    },
    findings: evidence.findings,
    readiness: {
      status: readiness.status,
      conclusionAllowed: readiness.conclusion_allowed,
      checklist: evidence.research_checklist,
      blockers: decision.blockers,
      boundary: readiness.boundary,
    },
    tasks: decision.action_guidance.evidence_tasks.slice(0, 8),
    recheckTriggers: decision.action_guidance.recheck_triggers,
  },
  events: [
    {
      label: "回购及进展公告",
      type: "公告",
      status: "待原文复核",
      note: "问财页面显示相关公告，需以巨潮资讯公告原文确认金额、期限和进度。",
    },
    {
      label: "指数调整纳入",
      type: "指数事件",
      status: "待官方复核",
      note: "问财页面提及恒生科技指数调整，需以指数公司正式公告核验生效日期与影响。",
    },
    {
      label: "光模块厂商排名",
      type: "行业描述",
      status: "非官方口径",
      note: "页面简介转述行业排名，需回到研究机构原报告确认统计年度、市场范围和排名方法。",
    },
  ],
  sources: [
    {
      label: "问财个股页",
      detail: "行情快照、资金流、机构参考价与事件线索",
      url: "https://www.iwencai.com/stock-analysis?stockCode=300308&marketId=33",
      official: false,
      tag: "页面快照",
    },
    {
      label: "巨潮资讯",
      detail: "2025 年年度报告 PDF、审计意见与主表核对",
      url: "https://www.cninfo.com.cn/new/index",
      official: true,
      tag: "法定披露",
    },
    {
      label: "东方财富",
      detail: "前复权日线、历史估值序列与行情摘要",
      url: "https://quote.eastmoney.com/sz300308.html",
      official: false,
      tag: "市场数据",
    },
    {
      label: "大A技能",
      detail: "三表勾稽、财务指标、趋势与联合研究门禁",
      url: "../",
      official: false,
      tag: "本地计算",
    },
  ],
  boundaries: [
    "历史分位只描述市场定价位置，不证明当前应给予同样倍数。",
    "趋势指标只描述历史价格与成交事实，不预测未来。",
    "2025 年报证据已完成 1/5 年，尚不能视作五年年报精读完成。",
    "同业池为空，当前不具备可靠横向估值比较。",
    "估值假设与组合风险预算未完成，因此不生成内部目标价、仓位和买卖指令。",
  ],
  quickFacts: [
    {
      label: "五年财务",
      value: "5 / 5",
      note: "结构化年度数据",
      tone: "good",
    },
    {
      label: "三表勾稽",
      value: `${evidence.statement_checks.filter((item) => item.status === "通过").length} / ${evidence.statement_checks.length}`,
      note: "全部通过",
      tone: "good",
    },
    {
      label: "法定 PDF",
      value: "1 / 5",
      note: "2025 年已核对",
      tone: "warn",
    },
    {
      label: "研究门禁",
      value: "未放行",
      note: "仅研究模式",
      tone: "bad",
    },
  ],
  dataConflicts: [
    {
      label: "PE 口径差异",
      value: `历史序列 ${round(valuationMetrics.pe_ttm.current, 2)} 倍 / 行情摘要 ${financials.quote.pe_ratio} 倍`,
      note: "本页估值分位使用 TTM 历史序列；行情摘要采用供应商即时口径，需在正式研究前统一。",
    },
  ],
};

await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.log(`已生成 ${outputPath}`);
