const state = {
  data: null,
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
  fundamentalTag: document.querySelector("#fundamental-tag"),
  trendTag: document.querySelector("#trend-tag"),
  gateTag: document.querySelector("#gate-tag"),
  verdictTitle: document.querySelector("#verdict-title"),
  verdictSummary: document.querySelector("#verdict-summary"),
  researchScore: document.querySelector("#research-score"),
  quickFacts: document.querySelector("#quick-facts"),
  trendStats: document.querySelector("#trend-stats"),
  capitalFlow: document.querySelector("#capital-flow"),
  dayDown: document.querySelector("#day-down"),
  dayStats: document.querySelector("#day-stats"),
  priceLevels: document.querySelector("#price-levels"),
  priceChart: document.querySelector("#price-chart"),
  priceTooltip: document.querySelector("#price-tooltip"),
  financialChart: document.querySelector("#financial-chart"),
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
  valuationAssumptions: document.querySelector("#valuation-assumptions"),
  peerStatus: document.querySelector("#peer-status"),
  peerReason: document.querySelector("#peer-reason"),
  evidenceLedger: document.querySelector("#evidence-ledger"),
  blockerList: document.querySelector("#blocker-list"),
  taskList: document.querySelector("#task-list"),
  riskFindings: document.querySelector("#risk-findings"),
  events: document.querySelector("#events"),
  sourceGrid: document.querySelector("#source-grid"),
  boundaryList: document.querySelector("#boundary-list"),
  generatedAt: document.querySelector("#generated-at"),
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
  document.title = `${company.name} ${company.code} · 个人研判`;
  elements.railCode.textContent = company.code;
  elements.railName.textContent = company.name;
  elements.asof.textContent = `数据截至 ${formatDate(meta.dataAsOf)} · ${meta.snapshotLabel}`;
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
  const max = Math.max(...data.capitalFlow.map((item) => Math.abs(item.value)), 1);
  elements.capitalFlow.innerHTML = data.capitalFlow
    .map((item) => {
      const width = Math.max(2, (Math.abs(item.value) / max) * 50);
      return `
        <div class="flow-row">
          <span>${escapeHtml(item.window)}</span>
          <div class="flow-track" aria-label="${escapeHtml(item.window)}净流出${Math.abs(
            item.value,
          )}亿元">
            <i class="flow-fill" style="width:${width}%;transform:translateX(-100%)"></i>
          </div>
          <strong>${formatSignedNumber(item.value)} 亿</strong>
        </div>`;
    })
    .join("");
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
    ["总股本", `${(market.sharesOutstanding / 100_000_000).toFixed(2)} 亿`],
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
  ];
  const max = Math.max(...levels.map((level) => level.value));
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
  const relative = data.trend.relativeStrength;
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

function buildLineChart(series, movingAverages, count) {
  const start = Math.max(0, series.length - count);
  const rows = series.slice(start);
  const ma20 = movingAverages.ma20.slice(start);
  const ma60 = movingAverages.ma60.slice(start);
  const ma120 = movingAverages.ma120.slice(start);
  const width = 900;
  const height = 348;
  const plot = { left: 53, top: 17, right: 13, bottom: 31 };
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

  const tickIndexes = [...new Set(Array.from({ length: 6 }, (_, index) =>
    Math.round((index / 5) * (rows.length - 1)),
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
    const { rows, xAt, plot } = state.priceHover;
    const viewX = ((event.clientX - rect.left) / rect.width) * 900;
    const ratio = clamp((viewX - plot.left) / (900 - plot.left - plot.right), 0, 1);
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
    const relativeX = (x / 900) * rect.width;
    const tooltipWidth = 176;
    const left =
      relativeX + tooltipWidth + 20 > rect.width
        ? Math.max(0, relativeX - tooltipWidth - 12)
        : relativeX + 12;
    elements.priceTooltip.style.left = `${left}px`;
    elements.priceTooltip.style.top = `${clamp(
      (top / 348) * rect.height,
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
  const movingAverages = {
    ma20: addMovingAverage(data.priceSeries.map((row) => row.close), 20),
    ma60: addMovingAverage(data.priceSeries.map((row) => row.close), 60),
    ma120: addMovingAverage(data.priceSeries.map((row) => row.close), 120),
  };
  buildLineChart(data.priceSeries, movingAverages, state.priceRange);
}

function renderFinancialTable(data) {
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
  const width = 900;
  const height = 286;
  const plot = { left: 53, top: 35, right: 12, bottom: 31 };
  const plotWidth = width - plot.left - plot.right;
  const plotHeight = height - plot.top - plot.bottom;
  const series = [
    { key: "revenue", label: "营业收入", color: "#245a49" },
    { key: "parentNetProfit", label: "归母净利", color: "#c28b3e" },
    { key: "operatingCashflow", label: "经营现金流", color: "#83988f" },
  ];
  const max = Math.max(...rows.flatMap((row) => series.map((item) => row[item.key])));
  const yAt = (value) => plot.top + plotHeight - (value / max) * plotHeight;
  const groupWidth = plotWidth / rows.length;
  const barWidth = Math.min(27, groupWidth / 5.3);
  const grid = Array.from({ length: 4 }, (_, index) => {
    const ratio = index / 3;
    const value = max * (1 - ratio);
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
          const y = yAt(value);
          const x = groupStart + seriesIndex * (barWidth + 3.5);
          return `
            <rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${barWidth.toFixed(
              2,
            )}" height="${(plot.top + plotHeight - y).toFixed(2)}" rx="2.5" fill="${item.color}" />
            <text class="chart-axis-label" x="${(x + barWidth / 2).toFixed(
              2,
            )}" y="${(y - 5).toFixed(2)}" text-anchor="middle">${formatNumber(value, 0)}</text>`;
        })
        .join("");
      return `${rects}<text class="chart-axis-label" x="${center}" y="${
        height - 8
      }" text-anchor="middle">${row.year}</text>`;
    })
    .join("");
  const legend = series
    .map(
      (item, index) => `
        <rect x="${plot.left + index * 110}" y="12" width="9" height="9" rx="2" fill="${item.color}" />
        <text class="chart-axis-label" x="${plot.left + 15 + index * 110}" y="20">${item.label}</text>`,
    )
    .join("");
  elements.financialChart.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="五年营业收入、归母净利和经营现金流柱状图">
      ${legend}${grid}${bars}
    </svg>`;
}

function buildReturnsChart(data) {
  const rows = [...data].reverse();
  const width = 900;
  const height = 286;
  const plot = { left: 53, top: 34, right: 12, bottom: 31 };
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
  const legend = series
    .map(
      (item, index) => `
        <line x1="${plot.left + index * 110}" x2="${plot.left + 17 + index * 110}" y1="17" y2="17" stroke="${
          item.color
        }" stroke-width="2.5" />
        <text class="chart-axis-label" x="${plot.left + 23 + index * 110}" y="20">${item.label}</text>`,
    )
    .join("");
  elements.financialChart.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="五年毛利率、ROE与ROIC趋势图">
      ${legend}${grid}${paths}${yearLabels}
    </svg>`;
}

function renderFinancialChart(data) {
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
  elements.qualityLabel.textContent =
    data.evidence.financialQuality.label === "strong" ? "强" : data.evidence.financialQuality.label;
  elements.qualityReasons.innerHTML = data.evidence.financialQuality.reasons
    .map((reason) => `<li>${escapeHtml(reason)}</li>`)
    .join("");
  elements.growthReadout.textContent = `2025 年收入增长 ${formatRatio(
    latest.revenueGrowth,
  )}，归母净利增长 ${formatRatio(latest.profitGrowth)}，毛利率提升至 ${formatRatio(
    latest.grossMargin,
  )}；经营现金流覆盖净利润 ${formatRatio(latest.cashConversion, 0)}。`;
  elements.workingCapitalReadout.textContent = `存货同比增长 ${formatRatio(
    latest.inventoryGrowth,
  )}，应收增长 ${formatRatio(
    latest.receivablesGrowth,
  )}。需要核对订单、备货和回款节奏，排除增长放缓后的库存与减值风险。`;
  const finding = data.evidence.findings?.[0]?.fact || "在建工程与资本开支上升，需要验证项目回报。";
  elements.capexReadout.textContent = `${finding} 需要继续检查工程进度、利息资本化、转固条件和产能利用率。`;
}

function renderValuation(data) {
  elements.valuationBars.innerHTML = data.valuation.historical
    .map((item) => {
      const percentile = clamp(item.percentile, 0, 1);
      const tone = percentile < 0.2 ? "low" : percentile > 0.8 ? "high" : "";
      const displayValue =
        item.id === "peg_car" ? formatNumber(item.current, 2) : `${formatNumber(item.current, 2)} 倍`;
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
    .join("");

  const external = data.valuation.externalReference;
  elements.externalLabel.textContent = external.label;
  elements.externalReference.textContent = `${formatPrice(
    external.value,
  )}（${formatSignedRatio(external.impliedChange)}）`;
  elements.valuationAssumptions.innerHTML = data.valuation.assumptions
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
  const peerCheck = data.valuation.peer.status === "missing_configuration" ? 0 : 1;
  const assumptionsReady = 0;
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
      value: `${annualEvidence.reconciliationPassed} / ${annualEvidence.reconciliationPassed}`,
      ratio: annualEvidence.reconciliationConflicted
        ? annualEvidence.reconciliationPassed /
          (annualEvidence.reconciliationPassed + annualEvidence.reconciliationConflicted)
        : 1,
      tone: "good",
    },
    {
      label: "固定同业池",
      value: peerCheck ? "已配置" : "0 / 3",
      ratio: peerCheck,
      tone: "bad",
    },
    {
      label: "估值假设复核",
      value: assumptionsReady ? "已复核" : "0 / 3",
      ratio: assumptionsReady,
      tone: "bad",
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
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("");

  elements.taskList.innerHTML = data.evidence.tasks
    .map((task) => `<li>${escapeHtml(task)}</li>`)
    .join("");

  elements.riskFindings.innerHTML = (data.evidence.findings || [])
    .map(
      (finding) => `
        <div class="risk-finding">
          <strong>${escapeHtml(finding.fact)}</strong>
          <p>${escapeHtml(finding.why)}</p>
        </div>`,
    )
    .join("");

  elements.events.innerHTML = data.events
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
    .join("");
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
            <svg><use href="#icon-external"></use></svg>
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
    const response = await fetch("./data.json", { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`静态数据返回 ${response.status}`);
    const data = await response.json();
    state.data = data;
    renderShell(data);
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
    configureNavigation();
  } catch (error) {
    renderError(error);
  }
}

main();
