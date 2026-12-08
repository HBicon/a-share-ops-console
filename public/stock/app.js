const state = {
  data: null,
  code: "",
  priceRange: 250,
  financialView: "scale",
  priceHover: null,
};

const elements = {
  railCode: document.querySelector("#rail-code"),
  railName: document.querySelector("#rail-name"),
  asof: document.querySelector("#asof"),
  companyCode: document.querySelector("#company-code"),
  companyMarket: document.querySelector("#company-market"),
  companyIndustry: document.querySelector("#company-industry"),
  companyName: document.querySelector("#company-name"),
  companyBusiness: document.querySelector("#company-business"),
  quotePrice: document.querySelector("#quote-price"),
  quoteChange: document.querySelector("#quote-change"),
  quoteOpen: document.querySelector("#quote-open"),
  quoteHigh: document.querySelector("#quote-high"),
  quoteLow: document.querySelector("#quote-low"),
  quoteAmount: document.querySelector("#quote-amount"),
  quoteTurnover: document.querySelector("#quote-turnover"),
  quoteCap: document.querySelector("#quote-cap"),
  companyMark: document.querySelector("#company-mark"),
  overviewFundamental: document.querySelector("#overview-fundamental"),
  overviewFundamentalDetail: document.querySelector("#overview-fundamental-detail"),
  overviewValuation: document.querySelector("#overview-valuation"),
  overviewValuationDetail: document.querySelector("#overview-valuation-detail"),
  overviewTrend: document.querySelector("#overview-trend"),
  overviewTrendDetail: document.querySelector("#overview-trend-detail"),
  fundamentalTag: document.querySelector("#fundamental-tag"),
  trendTag: document.querySelector("#trend-tag"),
  gateTag: document.querySelector("#gate-tag"),
  verdictTitle: document.querySelector("#verdict-title"),
  verdictSummary: document.querySelector("#verdict-summary"),
  researchScore: document.querySelector("#research-score"),
  quickFacts: document.querySelector("#quick-facts"),
  trendStats: document.querySelector("#trend-stats"),
  capitalFlow: document.querySelector("#capital-flow"),
  capitalFlowSource: document.querySelector("#capital-flow-source"),
  capitalFlowNote: document.querySelector("#capital-flow-note"),
  dayDown: document.querySelector("#day-down"),
  dayStats: document.querySelector("#day-stats"),
  priceLevels: document.querySelector("#price-levels"),
  priceChart: document.querySelector("#price-chart"),
  priceSource: document.querySelector("#price-source"),
  priceTooltip: document.querySelector("#price-tooltip"),
  financialChart: document.querySelector("#financial-chart"),
  financialChartLegend: document.querySelector("#financial-chart-legend"),
  financialChartTitle: document.querySelector("#financial-chart-title"),
  financialChartUnit: document.querySelector("#financial-chart-unit"),
  qualityLabel: document.querySelector("#quality-label"),
  qualityReasons: document.querySelector("#quality-reasons"),
  growthReadout: document.querySelector("#growth-readout"),
  workingCapitalReadout: document.querySelector("#working-capital-readout"),
  capexReadout: document.querySelector("#capex-readout"),
  financialTableBody: document.querySelector("#financial-table-body"),
  valuationBars: document.querySelector("#valuation-bars"),
  externalLabel: document.querySelector("#external-label"),
  externalReference: document.querySelector("#external-reference"),
  externalBoundary: document.querySelector("#external-boundary"),
  internalValueTitle: document.querySelector("#internal-value-title"),
  internalValueDetail: document.querySelector("#internal-value-detail"),
  valueGateBadge: document.querySelector("#value-gate-badge"),
  valuationAssumptions: document.querySelector("#valuation-assumptions"),
  peerStatus: document.querySelector("#peer-status"),
  peerReason: document.querySelector("#peer-reason"),
  evidenceLedger: document.querySelector("#evidence-ledger"),
  financialSectionNote: document.querySelector("#financial-section-note"),
  valuationSectionNote: document.querySelector("#valuation-section-note"),
  evidenceSectionTitle: document.querySelector("#evidence-section-title"),
  evidenceSectionNote: document.querySelector("#evidence-section-note"),
  evidenceSectionBadge: document.querySelector("#evidence-section-badge"),
  queueBadge: document.querySelector("#queue-badge"),
  blockerList: document.querySelector("#blocker-list"),
  taskList: document.querySelector("#task-list"),
  riskFindings: document.querySelector("#risk-findings"),
  events: document.querySelector("#events"),
  sourceGrid: document.querySelector("#source-grid"),
  boundaryList: document.querySelector("#boundary-list"),
  generatedAt: document.querySelector("#generated-at"),
  rawJson: document.querySelector("#raw-json"),
};

const numberFormatter = new Intl.NumberFormat("zh-CN", {
  maximumFractionDigits: 2,
});
const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const dateTimeFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatNumber(value, digits = 2) {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  return Number.isFinite(number)
    ? new Intl.NumberFormat("zh-CN", { maximumFractionDigits: digits }).format(number)
    : String(value);
}

function formatPrice(value) {
  return formatNumber(value, 2);
}

function formatRatio(value, digits = 1) {
  if (value === null || value === undefined || value === "") return "—";
  return `${(Number(value) * 100).toFixed(digits)}%`;
}

function formatSignedRatio(value, digits = 2) {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value) * 100;
  return `${number > 0 ? "+" : ""}${number.toFixed(digits)}%`;
}

function formatSignedNumber(value, digits = 2) {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  return `${number > 0 ? "+" : ""}${formatNumber(number, digits)}`;
}

function formatMoney(value) {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  if (Math.abs(number) >= 100_000_000) return `${(number / 100_000_000).toFixed(2)} 亿`;
  if (Math.abs(number) >= 10_000) return `${(number / 10_000).toFixed(2)} 万`;
  return formatNumber(number);
}

function formatVolume(value) {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  return number >= 10_000 ? `${(number / 10_000).toFixed(2)} 万手` : `${formatNumber(number)} 手`;
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00+08:00`);
  return Number.isNaN(date.getTime()) ? String(value) : dateFormatter.format(date);
}

function formatShortDate(value) {
  const text = String(value || "");
  return text.length >= 10 ? text.slice(5).replace("-", "/") : text;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function safePath(points) {
  let started = false;
  return points
    .map((point) => {
      if (!point) {
        started = false;
        return "";
      }
      const command = started ? "L" : "M";
      started = true;
      return `${command}${point.x.toFixed(2)},${point.y.toFixed(2)}`;
    })
    .filter(Boolean)
    .join(" ");
}

function addMovingAverage(values, window) {
  const output = Array(values.length).fill(null);
  let sum = 0;
  for (let index = 0; index < values.length; index += 1) {
    sum += values[index];
    if (index >= window) sum -= values[index - window];
    if (index >= window - 1) output[index] = sum / window;
  }
  return output;
}

function renderShell(data) {
  const { meta, company, market, signal } = data;
  document.title = `${company.name} ${company.code} · 研判明细`;
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute(
      "content",
      `${company.name} ${company.code} 个人研究可视化报表：五年财务、历史估值、价格趋势与研究证据边界。`,
    );
  elements.railCode.textContent = company.code;
  elements.railName.textContent = company.name;
  elements.asof.textContent = `数据截至 ${formatDate(meta.dataAsOf)} · ${meta.snapshotLabel}`;
  elements.companyMark.textContent = company.name.slice(0, 1) || "A";
  elements.companyCode.textContent = company.code;
  elements.companyMarket.textContent = company.market;
  elements.companyIndustry.textContent = company.industry;
  elements.companyName.textContent = company.name;
  elements.companyBusiness.textContent = company.business;
  elements.quotePrice.textContent = formatPrice(market.price);
  elements.quoteChange.textContent = `${formatSignedNumber(market.changeAmount)}  ${formatSignedRatio(
    market.changePercent,
  )}`;
  elements.quoteChange.className = `quote-change ${market.changePercent >= 0 ? "up" : "down"}`;
  elements.quoteOpen.textContent = formatPrice(market.open);
  elements.quoteHigh.textContent = formatPrice(market.high);
  elements.quoteLow.textContent = formatPrice(market.low);
  elements.quoteAmount.textContent = formatMoney(market.amount);
  elements.quoteTurnover.textContent = formatRatio(market.turnover, 2);
  elements.quoteCap.textContent = formatMoney(market.marketCap);

  elements.fundamentalTag.textContent = signal.fundamentalLabel;
  elements.trendTag.textContent = signal.trendLabel;
  elements.gateTag.textContent = signal.researchStatusLabel;
  elements.verdictTitle.textContent = signal.title;
  elements.verdictSummary.textContent = signal.summary;
  elements.researchScore.textContent = formatNumber(signal.score, 0);
  elements.generatedAt.textContent = `快照生成于 ${dateTimeFormatter.format(
    new Date(meta.generatedAt),
  )}`;
  elements.rawJson.href = `./data/${encodeURIComponent(company.code)}.json`;
}

function renderOverviewLens(data) {
  const latest = data.financials[0] || {};
  const pe = data.valuation.historical.find((item) => item.id === "pe_ttm");
  const fundamentalParts = [
    latest.roe !== null && latest.roe !== undefined
      ? `ROE ${formatRatio(latest.roe)}`
      : null,
    latest.roic !== null && latest.roic !== undefined
      ? `ROIC ${formatRatio(latest.roic)}`
      : null,
    latest.cashConversion !== null && latest.cashConversion !== undefined
      ? `净现比 ${formatNumber(latest.cashConversion, 2)}`
      : null,
  ].filter(Boolean);
  elements.overviewFundamental.textContent =
    data.evidence.financialQuality.description ||
    data.signal.fundamentalLabel.replace("财务质量：", "");
  elements.overviewFundamentalDetail.textContent =
    fundamentalParts.join(" · ") || "核心财务指标尚未完整。";

  elements.overviewValuation.textContent = data.valuation.internalRange
    ? `条件化区间 ${formatPrice(data.valuation.internalRange.low)}—${formatPrice(
        data.valuation.internalRange.high,
      )} 元`
    : pe
      ? `PE-TTM ${formatNumber(pe.current)} 倍，处于 ${formatRatio(pe.percentile)} 分位`
      : "历史估值序列尚未接入";
  elements.overviewValuationDetail.textContent = data.valuation.internalRange
    ? `基准 ${formatPrice(data.valuation.internalRange.base)} 元 · ${data.valuation.peer.label}`
    : `${data.valuation.peer.label} · 内部区间未放行`;

  elements.overviewTrend.textContent = `${data.trend.label}，${data.signal.queue}`;
  elements.overviewTrendDetail.textContent = [
    data.trend.pricePercentile250d !== null
      ? `250 日位置 ${formatRatio(data.trend.pricePercentile250d)}`
      : null,
    data.trend.return120d !== null
      ? `120 日涨跌 ${formatSignedRatio(data.trend.return120d)}`
      : null,
    data.trend.relativeStrength?.excess_return !== undefined
      ? `相对沪深300 ${formatSignedRatio(data.trend.relativeStrength.excess_return)}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

function renderQuickFacts(data) {
  elements.quickFacts.innerHTML = data.quickFacts
    .map(
      (fact) => `
        <article class="fact-card ${escapeHtml(fact.tone)}">
          <span>${escapeHtml(fact.label)}</span>
          <strong>${escapeHtml(fact.value)}</strong>
          <small>${escapeHtml(fact.note)}</small>
        </article>`,
    )
    .join("");
}

function renderCapitalFlow(data) {
  const flow = data.capitalFlow || {};
  const items = Array.isArray(flow) ? flow : flow.items || [];
  const provider =
    flow.source?.provider === "tencent"
      ? "腾讯证券"
      : flow.source?.provider === "eastmoney"
        ? "东方财富"
        : "本地研究";
  elements.capitalFlowSource.textContent =
    flow.status === "fresh"
      ? `${provider} · 主力资金`
      : flow.status === "partial"
        ? `${provider} · 部分历史`
        : flow.status === "stale"
          ? `${provider} · 历史回退`
          : "资金流不可用";
  if (!items.length) {
    elements.capitalFlow.innerHTML = `
      <div class="empty-state compact">
        <strong>${escapeHtml(flow.label || "资金流数据未接入")}</strong>
        <span>${escapeHtml(flow.note || "本地研究快照没有该股票的资金流字段。")}</span>
      </div>`;
    elements.capitalFlowNote.textContent =
      flow.note || "资金流缺口保留为空，不使用推测值补齐。";
    return;
  }
  const max = Math.max(...items.map((item) => Math.abs(item.value)), 1);
  elements.capitalFlow.innerHTML = items
    .map((item) => {
      const direction = Number(item.value) < 0 ? "negative" : "positive";
      const movement = Number(item.value) < 0 ? "净流出" : "净流入";
      const width = Math.max(2, (Math.abs(item.value) / max) * 50);
      return `
        <div class="flow-row" title="${escapeHtml(
          `${item.window}中 ${item.positiveDays ?? "—"} 个交易日主力净流入`,
        )}">
          <span>${escapeHtml(item.window)}</span>
          <div class="flow-track" aria-label="${escapeHtml(item.window)}主力${movement}${Math.abs(
            item.value,
          )}亿元">
            <i class="flow-fill ${direction}" style="width:${width}%;${
              direction === "negative" ? "transform:translateX(-100%)" : ""
            }"></i>
          </div>
          <strong class="${direction}">${formatSignedNumber(item.value)} 亿</strong>
        </div>`;
    })
    .join("");
  elements.capitalFlowNote.textContent =
    flow.note || "资金流只描述历史交易行为，不单独构成买卖条件。";
}

function renderDaySnapshot(data) {
  const { market } = data;
  elements.dayDown.textContent = formatSignedRatio(market.changePercent);
  elements.dayStats.innerHTML = [
    ["昨收", formatPrice(market.previousClose)],
    ["振幅", formatRatio(market.amplitude, 2)],
    ["成交量", formatVolume(market.volume)],
    ["PE-TTM", `${formatNumber(market.peTtm, 2)} 倍`],
    ["PB-MRQ", `${formatNumber(market.pbMrq, 2)} 倍`],
    [
      "总股本",
      Number.isFinite(Number(market.sharesOutstanding)) && market.sharesOutstanding
        ? `${(Number(market.sharesOutstanding) / 100_000_000).toFixed(2)} 亿`
        : "—",
    ],
    ["盈利收益率", formatRatio(market.earningsYield, 2)],
    ["账面收益率", formatRatio(market.bookYield, 2)],
  ]
    .map(
      ([label, value]) => `
        <div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`,
    )
    .join("");
}

function renderPriceLevels(data) {
  const current = data.market.price;
  const levels = [
    { label: "60 日低点", value: data.trend.levels.support_60d, type: "support" },
    { label: "当前价", value: current, type: "current" },
    { label: "MA20", value: data.trend.movingAverages.ma20, type: "average" },
    { label: "MA60", value: data.trend.movingAverages.ma60, type: "average" },
    { label: "MA120", value: data.trend.movingAverages.ma120, type: "average" },
    { label: "60 日高点", value: data.trend.levels.resistance_60d, type: "resistance" },
  ].filter((level) => Number.isFinite(Number(level.value)));
  if (!levels.length) {
    elements.priceLevels.innerHTML =
      '<div class="empty-state compact"><strong>价格刻度缺失</strong><span>本地趋势文件没有均线和区间数据。</span></div>';
    return;
  }
  const max = Math.max(...levels.map((level) => Number(level.value)));
  elements.priceLevels.innerHTML = levels
    .map(
      (level) => `
        <div class="level-row ${escapeHtml(level.type)}">
          <span>${escapeHtml(level.label)}</span>
          <div class="level-bar"><i style="width:${clamp((level.value / max) * 100, 2, 100)}%"></i></div>
          <strong>${formatPrice(level.value)}</strong>
        </div>`,
    )
    .join("");
}

function renderTrendStats(data) {
  const relative = data.trend.relativeStrength || {};
  elements.trendStats.innerHTML = [
    {
      label: "趋势评分",
      value: `${formatNumber(data.trend.score, 1)} / 100`,
      tone: data.trend.score < 35 ? "bad" : data.trend.score > 65 ? "good" : "",
    },
    {
      label: "250 日位置",
      value: formatRatio(data.trend.pricePercentile250d, 1),
      tone: data.trend.pricePercentile250d < 0.2 ? "bad" : "",
    },
    {
      label: "ATR / 股价",
      value: formatRatio(data.trend.atr14ToPrice, 1),
      tone: data.trend.atr14ToPrice > 0.06 ? "bad" : "",
    },
    {
      label: "近 120 日",
      value: formatSignedRatio(data.trend.return120d),
      tone: data.trend.return120d < 0 ? "bad" : "good",
    },
    {
      label: "相对沪深300",
      value: formatSignedRatio(relative.excess_return),
      tone: relative.excess_return < 0 ? "bad" : "good",
    },
  ]
    .map(
      (item) => `
        <div class="trend-stat">
          <span>${escapeHtml(item.label)}</span>
          <strong class="${escapeHtml(item.tone)}">${escapeHtml(item.value)}</strong>
        </div>`,
    )
    .join("");
}

function measuredChartWidth(container) {
  return Math.max(280, Math.round(container.clientWidth || 900));
}

function buildLineChart(series, movingAverages, count) {
  const start = Math.max(0, series.length - count);
  const rows = series.slice(start);
  const ma20 = movingAverages.ma20.slice(start);
  const ma60 = movingAverages.ma60.slice(start);
  const ma120 = movingAverages.ma120.slice(start);
  const width = measuredChartWidth(elements.priceChart);
  const height = Math.round(clamp(width * 0.46, 245, 348));
  const plot = {
    left: width < 420 ? 47 : 53,
    top: 17,
    right: width < 420 ? 9 : 13,
    bottom: 31,
  };
  const plotWidth = width - plot.left - plot.right;
  const plotHeight = height - plot.top - plot.bottom;
  const candidates = rows.flatMap((row, index) => [
    row.close,
    ma20[index],
    ma60[index],
    ma120[index],
  ]);
  const valid = candidates.filter((value) => Number.isFinite(value));
  const rawMin = Math.min(...valid);
  const rawMax = Math.max(...valid);
  const padding = (rawMax - rawMin || 1) * 0.08;
  const min = rawMin - padding;
  const max = rawMax + padding;
  const xAt = (index) => plot.left + (index / Math.max(1, rows.length - 1)) * plotWidth;
  const yAt = (value) => plot.top + ((max - value) / (max - min || 1)) * plotHeight;

  const linePoints = (values) =>
    values.map((value, index) =>
      Number.isFinite(value) ? { x: xAt(index), y: yAt(value) } : null,
    );
  const closePoints = linePoints(rows.map((row) => row.close));
  const closePath = safePath(closePoints);
  const areaPath = `${closePath} L${xAt(rows.length - 1).toFixed(2)},${(
    plot.top + plotHeight
  ).toFixed(2)} L${xAt(0).toFixed(2)},${(plot.top + plotHeight).toFixed(2)} Z`;
  const gridLines = Array.from({ length: 4 }, (_, index) => {
    const ratio = index / 3;
    const value = max - (max - min) * ratio;
    const y = plot.top + plotHeight * ratio;
    return `
      <line class="chart-grid-line" x1="${plot.left}" x2="${width - plot.right}" y1="${y}" y2="${y}" />
      <text class="chart-axis-label" x="${plot.left - 8}" y="${y + 3}" text-anchor="end">${formatPrice(
        value,
      )}</text>`;
  }).join("");

  const tickCount = width < 420 ? 4 : width < 620 ? 5 : 6;
  const tickIndexes = [...new Set(Array.from({ length: tickCount }, (_, index) =>
    Math.round((index / (tickCount - 1)) * (rows.length - 1)),
  ))];
  const xLabels = tickIndexes
    .map(
      (index) =>
        `<text class="chart-axis-label" x="${xAt(index)}" y="${height - 8}" text-anchor="${
          index === 0 ? "start" : index === rows.length - 1 ? "end" : "middle"
        }">${formatShortDate(rows[index].date)}</text>`,
    )
    .join("");

  state.priceHover = {
    rows,
    xAt,
    width,
    height,
    plot,
  };

  elements.priceChart.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="价格走势与20日、60日、120日均线">
      <defs>
        <linearGradient id="price-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#2f7961" stop-opacity="0.18" />
          <stop offset="75%" stop-color="#2f7961" stop-opacity="0.035" />
          <stop offset="100%" stop-color="#2f7961" stop-opacity="0" />
        </linearGradient>
      </defs>
      ${gridLines}
      ${xLabels}
      <path class="chart-area-close" d="${areaPath}" />
      <path class="chart-path-ma120" d="${safePath(linePoints(ma120))}" />
      <path class="chart-path-ma60" d="${safePath(linePoints(ma60))}" />
      <path class="chart-path-ma20" d="${safePath(linePoints(ma20))}" />
      <path class="chart-path-close" d="${closePath}" />
      <g data-chart-hover hidden>
        <line class="chart-crosshair" y1="${plot.top}" y2="${plot.top + plotHeight}" />
        <circle class="chart-point" r="5" />
      </g>
      <rect
        data-chart-overlay
        x="${plot.left}"
        y="${plot.top}"
        width="${plotWidth}"
        height="${plotHeight}"
        fill="transparent"
      />
    </svg>`;
  attachPriceHover();
}

function attachPriceHover() {
  const svg = elements.priceChart.querySelector("svg");
  if (!svg || !state.priceHover) return;
  const overlay = svg.querySelector("[data-chart-overlay]");
  const hoverGroup = svg.querySelector("[data-chart-hover]");
  const crosshair = hoverGroup.querySelector(".chart-crosshair");
  const point = hoverGroup.querySelector(".chart-point");

  const update = (event) => {
    const rect = svg.getBoundingClientRect();
    const { rows, xAt, width, height, plot } = state.priceHover;
    const viewX = ((event.clientX - rect.left) / rect.width) * width;
    const ratio = clamp((viewX - plot.left) / (width - plot.left - plot.right), 0, 1);
    const index = Math.round(ratio * (rows.length - 1));
    const row = rows[index];
    if (!row) return;
    const x = xAt(index);
    const rowIndex = state.data.priceSeries.findIndex((item) => item.date === row.date);
    const globalRow = state.data.priceSeries[rowIndex];
    const yScaleRange = {
      top: Number(svg.querySelector(".chart-grid-line").getAttribute("y1")),
    };
    const allGridLines = [...svg.querySelectorAll(".chart-grid-line")];
    const top = Number(allGridLines[0].getAttribute("y1"));
    const bottom = Number(allGridLines.at(-1).getAttribute("y1"));
    const values = svg
      .querySelector(".chart-path-close")
      .getAttribute("d")
      .match(/-?\d+(?:\.\d+)?/g)
      ?.map(Number) || [];
    const closeY = values[index * 2 + 1] ?? top;
    hoverGroup.hidden = false;
    hoverGroup.removeAttribute("hidden");
    crosshair.setAttribute("x1", x);
    crosshair.setAttribute("x2", x);
    point.setAttribute("cx", x);
    point.setAttribute("cy", closeY);
    elements.priceTooltip.hidden = false;
    elements.priceTooltip.innerHTML = `
      <strong>${escapeHtml(formatDate(globalRow.date))}</strong>
      <dl>
        <div><dt>收盘</dt><dd>${formatPrice(globalRow.close)}</dd></div>
        <div><dt>涨跌</dt><dd>${formatSignedRatio(globalRow.changePercent / 100)}</dd></div>
        <div><dt>最高</dt><dd>${formatPrice(globalRow.high)}</dd></div>
        <div><dt>最低</dt><dd>${formatPrice(globalRow.low)}</dd></div>
        <div><dt>成交额</dt><dd>${formatMoney(globalRow.amount)}</dd></div>
        <div><dt>换手</dt><dd>${formatRatio(globalRow.turnover / 100)}</dd></div>
      </dl>`;
    const relativeX = (x / width) * rect.width;
    const tooltipWidth = 176;
    const left =
      relativeX + tooltipWidth + 20 > rect.width
        ? Math.max(0, relativeX - tooltipWidth - 12)
        : relativeX + 12;
    elements.priceTooltip.style.left = `${left}px`;
    elements.priceTooltip.style.top = `${clamp(
      (top / height) * rect.height,
      0,
      rect.height - 130,
    )}px`;
    void yScaleRange;
    void bottom;
  };

  overlay.addEventListener("pointermove", update);
  overlay.addEventListener("pointerdown", update);
  overlay.addEventListener("pointerleave", () => {
    hoverGroup.hidden = true;
    elements.priceTooltip.hidden = true;
  });
}

function renderPriceChart(data) {
  if (!Array.isArray(data.priceSeries) || data.priceSeries.length < 2) {
    elements.priceChart.innerHTML = `
      <div class="empty-state">
        <strong>前复权日线未取得</strong>
        <span>${escapeHtml(
          data.priceSource?.reason || "本次构建无法取得历史行情，趋势摘要仍使用本地缓存。",
        )}</span>
      </div>`;
    return;
  }
  const movingAverages = {
    ma20: addMovingAverage(data.priceSeries.map((row) => row.close), 20),
    ma60: addMovingAverage(data.priceSeries.map((row) => row.close), 60),
    ma120: addMovingAverage(data.priceSeries.map((row) => row.close), 120),
  };
  buildLineChart(data.priceSeries, movingAverages, state.priceRange);
}

function renderFinancialTable(data) {
  if (!data.financials.length) {
    elements.financialTableBody.innerHTML =
      '<tr><td colspan="9"><div class="empty-row">没有可展示的结构化年度财务</div></td></tr>';
    return;
  }
  elements.financialTableBody.innerHTML = data.financials
    .map(
      (row) => `
        <tr>
          <td>${row.year}</td>
          <td>${formatNumber(row.revenue)} 亿</td>
          <td>${formatNumber(row.parentNetProfit)} 亿</td>
          <td>${formatNumber(row.operatingCashflow)} 亿</td>
          <td>${formatRatio(row.grossMargin)}</td>
          <td>${formatRatio(row.roe)}</td>
          <td>${formatRatio(row.roic)}</td>
          <td>${formatNumber(row.cashConversion, 2)}</td>
          <td>${formatRatio(row.debtRatio)}</td>
        </tr>`,
    )
    .join("");
}

function buildBarChart(data) {
  const rows = [...data].reverse();
  const width = measuredChartWidth(elements.financialChart);
  const height = Math.round(clamp(width * 0.37, 210, 286));
  const plot = {
    left: width < 420 ? 47 : 53,
    top: 38,
    right: width < 420 ? 8 : 12,
    bottom: 31,
  };
  const plotWidth = width - plot.left - plot.right;
  const plotHeight = height - plot.top - plot.bottom;
  const series = [
    { key: "revenue", label: "营业收入", color: "#245a49" },
    { key: "parentNetProfit", label: "归母净利", color: "#c28b3e" },
    { key: "operatingCashflow", label: "经营现金流", color: "#83988f" },
  ];
  const values = rows
    .flatMap((row) => series.map((item) => Number(row[item.key])))
    .filter(Number.isFinite);
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const range = max - min || 1;
  const yAt = (value) =>
    plot.top + plotHeight - ((Number(value) - min) / range) * plotHeight;
  const zeroY = yAt(0);
  const groupWidth = plotWidth / rows.length;
  const barWidth = Math.min(27, groupWidth / 5.3);
  const grid = Array.from({ length: 4 }, (_, index) => {
    const ratio = index / 3;
    const value = max - range * ratio;
    const y = plot.top + plotHeight * ratio;
    return `
      <line class="chart-grid-line" x1="${plot.left}" x2="${width - plot.right}" y1="${y}" y2="${y}" />
      <text class="chart-axis-label" x="${plot.left - 8}" y="${y + 3}" text-anchor="end">${formatNumber(
        value,
        0,
      )}</text>`;
  }).join("");
  const bars = rows
    .map((row, rowIndex) => {
      const center = plot.left + groupWidth * (rowIndex + 0.5);
      const groupStart = center - (series.length * barWidth + 7) / 2;
      const rects = series
        .map((item, seriesIndex) => {
          const value = row[item.key];
          if (!Number.isFinite(Number(value))) return "";
          const y = yAt(value);
          const barY = Math.min(y, zeroY);
          const barHeight = Math.abs(y - zeroY);
          const x = groupStart + seriesIndex * (barWidth + 3.5);
          return `
            <rect x="${x.toFixed(2)}" y="${barY.toFixed(2)}" width="${barWidth.toFixed(
              2,
            )}" height="${barHeight.toFixed(2)}" rx="2.5" fill="${item.color}" />
            <text class="chart-axis-label chart-bar-value" x="${(x + barWidth / 2).toFixed(
              2,
            )}" y="${(y + (Number(value) < 0 ? 13 : -5)).toFixed(
              2,
            )}" text-anchor="middle">${formatNumber(value, 0)}</text>`;
        })
        .join("");
      return `${rects}<text class="chart-axis-label" x="${center}" y="${
        height - 8
      }" text-anchor="middle">${row.year}</text>`;
    })
    .join("");
  renderFinancialLegend(series, "bar");
  elements.financialChart.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="五年营业收入、归母净利和经营现金流柱状图">
      ${grid}${bars}
    </svg>`;
}

function buildReturnsChart(data) {
  const rows = [...data].reverse();
  const width = measuredChartWidth(elements.financialChart);
  const height = Math.round(clamp(width * 0.37, 210, 286));
  const plot = {
    left: width < 420 ? 47 : 53,
    top: 34,
    right: width < 420 ? 8 : 12,
    bottom: 31,
  };
  const plotWidth = width - plot.left - plot.right;
  const plotHeight = height - plot.top - plot.bottom;
  const series = [
    { key: "grossMargin", label: "毛利率", color: "#c28b3e" },
    { key: "roe", label: "ROE", color: "#245a49" },
    { key: "roic", label: "ROIC", color: "#6d7e9a" },
  ];
  const rawMax = Math.max(...rows.flatMap((row) => series.map((item) => row[item.key])));
  const max = Math.ceil(rawMax * 10) / 10 + 0.05;
  const xAt = (index) => plot.left + (index / (rows.length - 1)) * plotWidth;
  const yAt = (value) => plot.top + plotHeight - (value / max) * plotHeight;
  const grid = Array.from({ length: 4 }, (_, index) => {
    const ratio = index / 3;
    const value = max * (1 - ratio);
    const y = plot.top + plotHeight * ratio;
    return `
      <line class="chart-grid-line" x1="${plot.left}" x2="${width - plot.right}" y1="${y}" y2="${y}" />
      <text class="chart-axis-label" x="${plot.left - 8}" y="${y + 3}" text-anchor="end">${formatRatio(
        value,
        0,
      )}</text>`;
  }).join("");
  const paths = series
    .map((item) => {
      const points = rows.map((row, index) => ({ x: xAt(index), y: yAt(row[item.key]) }));
      return `
        <path d="${safePath(points)}" fill="none" stroke="${item.color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
        ${points
          .map(
            (point, index) =>
              `<circle cx="${point.x}" cy="${point.y}" r="3.5" fill="${item.color}" stroke="#fffdf8" stroke-width="2"><title>${rows[index].year} ${item.label} ${formatRatio(
                rows[index][item.key],
                1,
              )}</title></circle>`,
          )
          .join("")}`;
    })
    .join("");
  const yearLabels = rows
    .map(
      (row, index) =>
        `<text class="chart-axis-label" x="${xAt(index)}" y="${height - 8}" text-anchor="middle">${
          row.year
        }</text>`,
    )
    .join("");
  renderFinancialLegend(series, "line");
  elements.financialChart.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="五年毛利率、ROE与ROIC趋势图">
      ${grid}${paths}${yearLabels}
    </svg>`;
}

function renderFinancialLegend(series, shape) {
  elements.financialChartLegend.innerHTML = series
    .map(
      (item) => `
        <span>
          <i class="${escapeHtml(shape)}" style="--legend-color:${escapeHtml(item.color)}"></i>
          ${escapeHtml(item.label)}
        </span>`,
    )
    .join("");
}

function renderFinancialChart(data) {
  if (!data.financials.length) {
    elements.financialChartLegend.innerHTML = "";
    elements.financialChart.innerHTML =
      '<div class="empty-state"><strong>年度财务数据不足</strong><span>当前没有可绘制的结构化年度记录。</span></div>';
    return;
  }
  if (state.financialView === "returns") {
    elements.financialChartTitle.textContent = "毛利率、ROE 与 ROIC";
    elements.financialChartUnit.textContent = "单位：%";
    buildReturnsChart(data.financials);
  } else {
    elements.financialChartTitle.textContent = "收入、归母净利与经营现金流";
    elements.financialChartUnit.textContent = "单位：亿元";
    buildBarChart(data.financials);
  }
}

function renderFinancialNarrative(data) {
  const latest = data.financials[0];
  if (!latest) {
    elements.qualityLabel.textContent = "待补证";
    elements.qualityReasons.innerHTML = "";
    elements.growthReadout.textContent = "多年财务尚未完整。";
    elements.workingCapitalReadout.textContent = "营运资金字段尚未完整。";
    elements.capexReadout.textContent = "资本开支和自由现金流证据尚未完整。";
    return;
  }
  elements.qualityLabel.textContent =
    data.evidence.financialQuality.label === "strong"
      ? "强"
      : data.evidence.financialQuality.label === "mixed"
        ? "中性"
        : data.evidence.financialQuality.label === "weak"
          ? "弱"
          : data.evidence.financialQuality.label;
  elements.qualityReasons.innerHTML = (data.evidence.financialQuality.reasons || [])
    .map((reason) => `<li>${escapeHtml(reason)}</li>`)
    .join("");
  elements.growthReadout.textContent =
    data.financialNarrative?.growth ||
    `${latest.year} 年收入增长 ${formatRatio(latest.revenueGrowth)}，归母净利增长 ${formatRatio(
      latest.profitGrowth,
    )}，毛利率 ${formatRatio(latest.grossMargin)}。`;
  elements.workingCapitalReadout.textContent =
    data.financialNarrative?.workingCapital ||
    `存货同比增长 ${formatRatio(latest.inventoryGrowth)}，应收增长 ${formatRatio(
      latest.receivablesGrowth,
    )}。需要核对订单、备货和回款节奏。`;
  const finding = data.evidence.findings?.[0]?.fact || "在建工程与资本开支上升，需要验证项目回报。";
  elements.capexReadout.textContent =
    data.financialNarrative?.capex ||
    `${finding} 需要继续检查工程进度、利息资本化、转固条件和产能利用率。`;
  elements.financialSectionNote.textContent =
    `结构化三表 ${data.financials.length} 个年度，勾稽通过 ${data.evidence.statementChecks.passed}/${data.evidence.statementChecks.total} 项；法定年报证据 ${data.evidence.annualEvidence.completedCount}/${data.evidence.annualEvidence.requestedYears} 年。`;
}

function renderValuation(data) {
  const historical = data.valuation.historical || [];
  elements.valuationBars.innerHTML = historical.length
    ? historical
        .map((item) => {
          const percentile = clamp(item.percentile, 0, 1);
          const tone = percentile < 0.2 ? "low" : percentile > 0.8 ? "high" : "";
          const displayValue =
            item.id === "peg_car"
              ? formatNumber(item.current, 2)
              : `${formatNumber(item.current, 2)} 倍`;
          return `
          <div class="valuation-row">
            <div class="valuation-label">
              <strong>${escapeHtml(item.label)}</strong>
              <small>当前 ${displayValue}</small>
            </div>
            <div class="valuation-track" aria-label="${escapeHtml(
              item.label,
            )}当前处于历史${(percentile * 100).toFixed(1)}%分位">
              <i class="valuation-range" style="left:10%;width:80%"></i>
              <i class="valuation-pin ${tone}" style="left:${(percentile * 100).toFixed(2)}%"></i>
            </div>
            <div class="valuation-percentile">
              <strong class="${tone}">${(percentile * 100).toFixed(1)}%</strong>
              <span>历史分位</span>
            </div>
          </div>`;
        })
        .join("")
    : '<div class="empty-state compact"><strong>历史估值分位缺失</strong><span>本地研究文件没有可复核的五年估值序列。</span></div>';

  const external = data.valuation.externalReference;
  elements.externalLabel.textContent = external.label;
  elements.externalReference.textContent =
    external.value === null || external.value === undefined
      ? "未获取到可复核参考价"
      : `${formatPrice(external.value)}${
          external.impliedChange === null ||
          external.impliedChange === undefined
            ? ""
            : `（${formatSignedRatio(external.impliedChange)}）`
        }`;
  elements.externalBoundary.textContent =
    external.boundary || "外部参考价不进入本地交易门禁。";

  const range = data.valuation.internalRange;
  elements.valueGateBadge.textContent = range ? "条件化放行" : "未放行";
  elements.valueGateBadge.classList.toggle("danger", !range);
  elements.internalValueTitle.textContent = range
    ? `${formatPrice(range.low)}—${formatPrice(range.high)} 元`
    : data.valuation.internalRangeLabel;
  elements.internalValueDetail.textContent = range
    ? `基准 ${formatPrice(range.base)} 元 · ${range.method} · 结果依赖假设与敏感性条件`
    : "缺少经复核的增长、利润率、WACC、永续增长率或第二种模型。";
  elements.valuationSectionNote.textContent = range
    ? `已形成 ${data.valuation.statusLabel}；区间只用于条件化研究，不替代假设复核和组合风险预算。`
    : `${data.valuation.statusLabel}；历史分位只描述过去定价位置。`;

  elements.valuationAssumptions.innerHTML = (data.valuation.assumptions || [])
    .map(
      (item) => `
        <div class="assumption-row">
          <span>${escapeHtml(item.status)}</span>
          <p><strong>${escapeHtml(item.label)}：</strong>${escapeHtml(item.detail)}</p>
        </div>`,
    )
    .join("");
  elements.peerStatus.textContent = data.valuation.peer.label;
  elements.peerReason.textContent = data.valuation.peer.reason;
}

function renderEvidence(data) {
  const { statementChecks, annualEvidence, readiness } = data.evidence;
  const peerComplete = data.valuation.peer.status === "complete";
  const readinessComponents = Array.isArray(data.evidence.readiness?.components)
    ? data.evidence.readiness.components
    : [];
  const assumptionsReady = readinessComponents.some(
    (item) => item.id === "valuation_assumptions" && item.status === "pass",
  );
  const reconciliationTotal =
    annualEvidence.reconciliationPassed +
    annualEvidence.reconciliationConflicted +
    annualEvidence.reconciliationUnresolved;
  const ledger = [
    {
      label: "结构化五年财务",
      value: `${data.financials.length} / 5`,
      ratio: data.financials.length / 5,
      tone: "good",
    },
    {
      label: "三表勾稽",
      value: `${statementChecks.passed} / ${statementChecks.total}`,
      ratio: statementChecks.passed / statementChecks.total,
      tone: "good",
    },
    {
      label: "法定年报 PDF",
      value: `${annualEvidence.completedCount} / ${annualEvidence.requestedYears}`,
      ratio: annualEvidence.completedCount / annualEvidence.requestedYears,
      tone: "warn",
    },
    {
      label: "年报主表核对",
      value: `${annualEvidence.reconciliationPassed} / ${reconciliationTotal}`,
      ratio: reconciliationTotal
        ? annualEvidence.reconciliationPassed / reconciliationTotal
        : 0,
      tone: "good",
    },
    {
      label: "固定同业池",
      value: peerComplete ? "已完成" : "未完成",
      ratio: peerComplete ? 1 : 0,
      tone: peerComplete ? "good" : "bad",
    },
    {
      label: "估值假设复核",
      value: assumptionsReady ? "已复核" : "0 / 3",
      ratio: assumptionsReady,
      tone: assumptionsReady ? "good" : "bad",
    },
  ];
  elements.evidenceLedger.innerHTML = ledger
    .map(
      (item) => `
        <div class="evidence-row ${escapeHtml(item.tone)}">
          <span>${escapeHtml(item.label)}</span>
          <div class="evidence-progress"><i style="width:${clamp(item.ratio * 100, 0, 100)}%"></i></div>
          <strong>${escapeHtml(item.value)}</strong>
        </div>`,
    )
    .join("");

  const blockers = readiness.blockers?.length
    ? readiness.blockers
    : [
        "价值判断状态为 insufficient_evidence",
        "缺少经复核假设计算的价值区间",
        "缺少组合风险预算结果",
      ];
  elements.blockerList.innerHTML = blockers
    .slice(0, 5)
    .map(
      (item) =>
        `<li>${escapeHtml(
          typeof item === "string"
            ? item
            : `${item.label || "证据缺口"}：${item.evidence || item.next_step || "待补证"}`,
        )}</li>`,
    )
    .join("");

  elements.taskList.innerHTML = (data.evidence.tasks || [])
    .map((task) => `<li>${escapeHtml(task)}</li>`)
    .join("");

  elements.riskFindings.innerHTML = (data.evidence.findings || []).length
    ? data.evidence.findings
    .map(
      (finding) => `
        <div class="risk-finding">
          <strong>${escapeHtml(finding.fact)}</strong>
          <p>${escapeHtml(finding.why)}</p>
        </div>`,
    )
    .join("")
    : '<div class="empty-state compact"><strong>没有新增财务异常</strong><span>仍需结合业务、行业和估值假设判断。</span></div>';

  elements.events.innerHTML = (data.events || []).length
    ? data.events
    .map(
      (event) => `
        <div class="event-item">
          <span>${escapeHtml(event.type)}</span>
          <div>
            <strong>${escapeHtml(event.label)} · ${escapeHtml(event.status)}</strong>
            <p>${escapeHtml(event.note)}</p>
          </div>
        </div>`,
    )
    .join("")
    : '<div class="empty-state compact"><strong>暂无已落盘事件</strong><span>后续公告由大A日更与研究联动更新。</span></div>';

  const allowed = Boolean(data.signal.decisionAllowed);
  elements.evidenceSectionTitle.textContent = allowed
    ? "研究结论已经形成，边界仍需遵守"
    : "结论为什么还没有放行";
  elements.evidenceSectionNote.textContent = allowed
    ? "证据门禁允许形成条件化研究结论；最终动作仍受趋势、组合风险预算和价格条件约束。"
    : "公司数据可以计算，但投资结论需要业务、行业、年报、估值与组合风险共同闭环。";
  elements.evidenceSectionBadge.textContent = allowed ? "条件化研究" : "仅研究模式";
  elements.evidenceSectionBadge.classList.toggle("danger", !allowed);
  elements.queueBadge.textContent = data.signal.queue;
}

function renderSources(data) {
  elements.sourceGrid.innerHTML = data.sources
    .map(
      (source) => `
        <a class="source-card" href="${escapeHtml(source.url)}" ${
          /^https?:/.test(source.url) ? 'target="_blank" rel="noreferrer"' : ""
        }>
          <div class="source-card-top">
            <span>${escapeHtml(source.tag)}${source.official ? " · 官方" : ""}</span>
            <svg aria-hidden="true"><use href="#icon-external"></use></svg>
          </div>
          <strong>${escapeHtml(source.label)}</strong>
          <p>${escapeHtml(source.detail)}</p>
          <small>${source.official ? "优先使用法定披露原文" : "作为市场或研究辅助数据"}</small>
        </a>`,
    )
    .join("");
  elements.boundaryList.innerHTML = data.boundaries
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("");
}

function configureControls(data) {
  document.querySelectorAll("[data-range]").forEach((button) => {
    button.addEventListener("click", () => {
      state.priceRange = Number(button.dataset.range);
      document.querySelectorAll("[data-range]").forEach((item) => {
        item.setAttribute("aria-pressed", String(item === button));
      });
      renderPriceChart(data);
    });
  });

  document.querySelectorAll("[data-financial-view]").forEach((button) => {
    button.addEventListener("click", () => {
      state.financialView = button.dataset.financialView;
      document.querySelectorAll("[data-financial-view]").forEach((item) => {
        item.setAttribute("aria-pressed", String(item === button));
      });
      renderFinancialChart(data);
    });
  });
}

function configureResponsiveCharts(data) {
  let lastWidth = measuredChartWidth(elements.priceChart);
  let frame = 0;

  const redraw = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const nextWidth = measuredChartWidth(elements.priceChart);
      if (nextWidth === lastWidth) return;
      lastWidth = nextWidth;
      renderPriceChart(data);
      renderFinancialChart(data);
    });
  };

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(redraw);
    observer.observe(elements.priceChart);
    observer.observe(elements.financialChart);
  }
  window.addEventListener("resize", redraw, { passive: true });
}

function configureNavigation() {
  const links = [...document.querySelectorAll(".rail-nav a")];
  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((left, right) => right.intersectionRatio - left.intersectionRatio)[0];
      if (!visible) return;
      links.forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === `#${visible.target.id}`);
      });
    },
    { rootMargin: "-18% 0px -64% 0px", threshold: [0, 0.15, 0.5] },
  );
  sections.forEach((section) => observer.observe(section));
}

function renderError(error) {
  const message = `数据载入失败：${error instanceof Error ? error.message : String(error)}`;
  elements.verdictTitle.textContent = "报表数据暂不可用";
  elements.verdictSummary.textContent = message;
  elements.priceChart.innerHTML = `<div class="empty-state">${escapeHtml(message)}</div>`;
  elements.financialChart.innerHTML = `<div class="empty-state">${escapeHtml(message)}</div>`;
}

async function main() {
  try {
    const requestedCode = new URLSearchParams(window.location.search).get("code") || "";
    if (!/^\d{6}$/.test(requestedCode)) {
      throw new Error("请从行动队列或股票列表打开研判明细，并在 URL 中提供六位股票代码。");
    }
    state.code = requestedCode;
    const response = await fetch(`./data/${encodeURIComponent(requestedCode)}.json`, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error(`静态数据返回 ${response.status}`);
    const data = await response.json();
    state.data = data;
    renderShell(data);
    renderOverviewLens(data);
    renderQuickFacts(data);
    renderCapitalFlow(data);
    renderDaySnapshot(data);
    renderPriceLevels(data);
    renderTrendStats(data);
    renderPriceChart(data);
    renderFinancialChart(data);
    renderFinancialNarrative(data);
    renderFinancialTable(data);
    renderValuation(data);
    renderEvidence(data);
    renderSources(data);
    configureControls(data);
    configureResponsiveCharts(data);
    configureNavigation();
  } catch (error) {
    renderError(error);
  }
}

main();
