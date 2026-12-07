const state = {
  dashboard: null,
  records: [],
  queue: "全部",
  search: "",
  page: 1,
  pageSize: 20,
  pagination: null,
  loadingRecords: false,
  staticCache: new Map(),
};

const staticMode = document.querySelector('meta[name="data-mode"]')?.content === "static";

const elements = {
  globalMessage: document.querySelector("#global-message"),
  lastRefresh: document.querySelector("#last-refresh"),
  refreshButton: document.querySelector("#refresh-button"),
  refreshLocalButton: document.querySelector("#refresh-local-button"),
  diagnosisCard: document.querySelector("#diagnosis-card"),
  diagnosisSeverity: document.querySelector("#diagnosis-severity"),
  diagnosisConfidence: document.querySelector("#diagnosis-confidence"),
  diagnosisTitle: document.querySelector("#diagnosis-title"),
  diagnosisSummary: document.querySelector("#diagnosis-summary"),
  diagnosisCode: document.querySelector("#diagnosis-code"),
  evidenceList: document.querySelector("#evidence-list"),
  actionList: document.querySelector("#action-list"),
  metricRecords: document.querySelector("#metric-records"),
  metricRecordsNote: document.querySelector("#metric-records-note"),
  metricAlerts: document.querySelector("#metric-alerts"),
  metricAlertsNote: document.querySelector("#metric-alerts-note"),
  metricResearch: document.querySelector("#metric-research"),
  metricResearchNote: document.querySelector("#metric-research-note"),
  metricQuality: document.querySelector("#metric-quality"),
  metricQualityNote: document.querySelector("#metric-quality-note"),
  freshnessBadge: document.querySelector("#freshness-badge"),
  freshnessRing: document.querySelector("#freshness-ring"),
  freshnessLabel: document.querySelector("#freshness-label"),
  freshnessNote: document.querySelector("#freshness-note"),
  backupTime: document.querySelector("#backup-time"),
  backupFile: document.querySelector("#backup-file"),
  updatedRecords: document.querySelector("#updated-records"),
  sourceSnapshot: document.querySelector("#source-snapshot"),
  sourceQuality: document.querySelector("#source-quality"),
  sourceLogs: document.querySelector("#source-logs"),
  sourceResearch: document.querySelector("#source-research"),
  dataModeBadge: document.querySelector("#data-mode-badge"),
  sourceBoundary: document.querySelector("#source-boundary"),
  runsBody: document.querySelector("#runs-body"),
  runCount: document.querySelector("#run-count"),
  queueFilter: document.querySelector("#queue-filter"),
  recordSearch: document.querySelector("#record-search"),
  queueChips: document.querySelector("#queue-chips"),
  recordsBody: document.querySelector("#records-body"),
  paginationSummary: document.querySelector("#pagination-summary"),
  pageIndicator: document.querySelector("#page-indicator"),
  prevPage: document.querySelector("#prev-page"),
  nextPage: document.querySelector("#next-page"),
  qualityStatus: document.querySelector("#quality-status"),
  qualityScore: document.querySelector("#quality-score"),
  qualityReason: document.querySelector("#quality-reason"),
  qualityNote: document.querySelector("#quality-note"),
  qualityMarket: document.querySelector("#quality-market"),
  qualityResearch: document.querySelector("#quality-research"),
  qualityValue: document.querySelector("#quality-value"),
  qualityFormat: document.querySelector("#quality-format"),
  footerTime: document.querySelector("#footer-time"),
  recordDialog: document.querySelector("#record-dialog"),
  dialogClose: document.querySelector("#dialog-close"),
  dialogCode: document.querySelector("#dialog-code"),
  dialogTitle: document.querySelector("#dialog-title"),
  dialogContent: document.querySelector("#dialog-content"),
};

const numberFormatter = new Intl.NumberFormat("zh-CN", {
  maximumFractionDigits: 2,
});
const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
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

function formatNumber(value) {
  return value === null || value === undefined || value === "" ? "—" : numberFormatter.format(value);
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : dateFormatter.format(date);
}

function formatChange(value) {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return String(value);
  return `${number > 0 ? "+" : ""}${number.toFixed(2)}%`;
}

function formatChangeAmount(value) {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return String(value);
  return `${number > 0 ? "+" : ""}${number.toFixed(2)}`;
}

function setGlobalMessage(message = "", type = "") {
  elements.globalMessage.textContent = message;
  elements.globalMessage.className = `global-message${message ? ` visible ${type}` : ""}`;
}

async function api(path, options = {}) {
  if (staticMode && path.startsWith("/api/")) {
    return staticApi(path);
  }
  const response = await fetch(path, {
    ...options,
    headers: { Accept: "application/json", ...(options.headers || {}) },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.detail || data.error || `请求失败：${response.status}`);
  }
  return data;
}

async function fetchStatic(name) {
  if (!state.staticCache.has(name)) {
    state.staticCache.set(
      name,
      fetch(`./data/${name}.json`, {
        headers: { Accept: "application/json" },
        cache: "no-cache",
      }).then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data.error || `静态数据读取失败：${response.status}`);
        }
        return data;
      }),
    );
  }
  return state.staticCache.get(name);
}

async function staticApi(requestPath) {
  const requestUrl = new URL(requestPath, window.location.href);
  if (requestUrl.pathname === "/api/dashboard") return fetchStatic("dashboard");
  if (requestUrl.pathname === "/api/runs") return fetchStatic("runs");
  if (requestUrl.pathname === "/api/quality") return fetchStatic("quality");
  if (requestUrl.pathname === "/api/sources") return fetchStatic("sources");
  if (requestUrl.pathname === "/api/records") {
    const payload = await fetchStatic("records");
    const search = String(requestUrl.searchParams.get("search") || "").trim().toLowerCase();
    const queue = String(requestUrl.searchParams.get("queue") || "全部");
    const page = Math.max(1, Number(requestUrl.searchParams.get("page") || 1));
    const pageSize = Math.min(
      100,
      Math.max(10, Number(requestUrl.searchParams.get("pageSize") || 20)),
    );
    const filtered = (payload.items || []).filter((record) => {
      const queueMatch = queue === "全部" || record.queue === queue;
      const haystack =
        `${record.code} ${record.name} ${record.industry} ${record.suggestion}`.toLowerCase();
      return queueMatch && (!search || haystack.includes(search));
    });
    const start = (page - 1) * pageSize;
    return {
      items: filtered.slice(start, start + pageSize),
      pagination: {
        page,
        pageSize,
        total: filtered.length,
        pages: Math.max(1, Math.ceil(filtered.length / pageSize)),
      },
    };
  }
  throw new Error("静态页面请求了不存在的接口");
}

function configureDataSourceMode() {
  if (!staticMode) return;
  elements.dataModeBadge.textContent = "公开静态快照";
  elements.refreshButton.innerHTML =
    '<svg><use href="#icon-refresh"></use></svg>重新载入';
  elements.refreshButton.title = "重新读取已发布的静态快照";
  elements.refreshLocalButton.innerHTML =
    '<svg><use href="#icon-database"></use></svg>查看股票研究池';
  elements.refreshLocalButton.title = "静态页面不会读取发布后的本机更新";
  elements.sourceBoundary.textContent =
    "当前展示发布时生成的大A本地只读快照；页面不登录、不直连、不写入钉钉，也不会自动读取发布后的本机更新。";
}

function renderDiagnosis(diagnosis) {
  const severityClass = diagnosis.severity === "success" ? "success" : diagnosis.severity === "critical" ? "critical" : "";
  elements.diagnosisCard.className = `incident ${severityClass}`;
  elements.diagnosisSeverity.className = `severity-pill ${severityClass}`;
  elements.diagnosisSeverity.textContent =
    diagnosis.severity === "critical" ? "需要处理" : diagnosis.severity === "success" ? "运行健康" : "请关注";
  elements.diagnosisConfidence.textContent = `置信度 ${diagnosis.confidence || "未知"}`;
  elements.diagnosisTitle.textContent = diagnosis.title;
  elements.diagnosisSummary.textContent = diagnosis.summary;
  elements.diagnosisCode.textContent = diagnosis.code || "—";
  elements.evidenceList.innerHTML = (diagnosis.evidence || [])
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("");
  elements.actionList.innerHTML = (diagnosis.actions || [])
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("");
}

function renderSummary(data) {
  const { summary, status, latestBackup, quality, qualityWarnings } = data;
  elements.metricRecords.textContent = formatNumber(summary.latestBackupCount);
  elements.metricRecordsNote.textContent =
    `${summary.monitorRecords} 只可展示 · 快照${status.freshness.label}`;
  elements.metricAlerts.textContent = formatNumber(summary.alerts);
  elements.metricAlerts.className = Number(summary.alerts) > 0 ? "attention" : "positive";
  elements.metricAlertsNote.textContent =
    `投资池 ${summary.investableRecords} · 行动指引 ${summary.actionGuidance}`;
  elements.metricResearch.textContent =
    `${formatNumber(summary.fullyResearchedRecords)}/${formatNumber(summary.monitorRecords)}`;
  elements.metricResearchNote.textContent =
    `${summary.researchedRecords} 只已连接本地研究 · 四类证据齐全`;
  elements.metricQuality.textContent = summary.qualityScore === null ? "—" : `${summary.qualityScore}`;
  elements.metricQualityNote.textContent =
    `${quality?.status || "未知"} · 内容门禁不替代数据新鲜度`;

  elements.freshnessBadge.textContent = status.freshness.label;
  elements.freshnessRing.className = `freshness-ring ${status.freshness.level}`;
  elements.freshnessLabel.textContent = status.freshness.label;
  elements.freshnessNote.textContent =
    status.freshness.ageHours === null
      ? "无法计算快照时间"
      : `距最近快照约 ${status.freshness.ageHours.toFixed(1)} 小时`;
  elements.backupTime.textContent = formatDateTime(latestBackup?.backupTime);
  elements.backupFile.textContent = latestBackup?.fileName || "—";
  elements.updatedRecords.textContent = `${summary.latestUpdatedRecords} 条`;
  elements.footerTime.textContent = `数据生成于 ${formatDateTime(data.meta.generatedAt)}`;
}

function renderSources(sources) {
  const snapshot = sources?.snapshot;
  const quality = sources?.quality;
  const runLogs = sources?.runLogs;
  const research = sources?.research;
  elements.sourceSnapshot.textContent = snapshot
    ? `${snapshot.count} 条 · ${formatDateTime(snapshot.updatedAt)}`
    : "未发现本地快照";
  elements.sourceQuality.textContent = quality
    ? `${quality.status} · ${formatDateTime(quality.updatedAt)}`
    : "未发现质量报告";
  elements.sourceLogs.textContent = runLogs
    ? `${runLogs.count} 次 · 最近 ${formatDateTime(runLogs.latestAt)}`
    : "未发现运行日志";
  elements.sourceResearch.textContent = research
    ? `${research.companies} 家 · 决策 ${research.decision} · 趋势 ${research.trend} · 年报证据 ${research.annualEvidence}`
    : "未发现研究报告";
}

function renderRuns(runs) {
  elements.runCount.textContent = `共 ${runs.length} 条`;
  if (!runs.length) {
    elements.runsBody.innerHTML = '<tr><td colspan="6"><div class="empty-row">暂无日更运行记录</div></td></tr>';
    return;
  }
  elements.runsBody.innerHTML = runs
    .slice(0, 12)
    .map(
      (run) => `
        <tr>
          <td data-label="状态"><span class="run-status ${run.status === "failure" ? "failure" : ""}">${run.status === "failure" ? "失败" : "成功"}</span></td>
          <td data-label="运行时间">${escapeHtml(formatDateTime(run.timestamp))}</td>
          <td data-label="记录数">${escapeHtml(formatNumber(run.stats.records))}</td>
          <td data-label="更新数">${escapeHtml(formatNumber(run.stats.updatedToday))}</td>
          <td data-label="失败步骤"${run.failedStep ? "" : ' class="mobile-empty"'}>${escapeHtml(run.failedStep || "无")}</td>
          <td data-label="耗时">${run.durationSeconds ? `${run.durationSeconds.toFixed(1)} 秒` : "—"}</td>
        </tr>`,
    )
    .join("");
}

function renderQueueOptions(queueCounts) {
  const queueOrder = [
    "退出管理",
    "等待组合放行",
    "等待趋势确认",
    "补齐研究证据",
    "持有管理",
    "禁止参与",
    "未分类",
  ];
  const rank = (queue) => {
    const index = queueOrder.indexOf(queue);
    return index === -1 ? queueOrder.length : index;
  };
  const entries = Object.entries(queueCounts).sort(
    (left, right) => rank(left[0]) - rank(right[0]) || right[1] - left[1],
  );
  elements.queueFilter.innerHTML = [
    '<option value="全部">全部队列</option>',
    ...entries.map(([queue]) => `<option value="${escapeHtml(queue)}">${escapeHtml(queue)}</option>`),
  ].join("");
  const total = entries.reduce((sum, [, count]) => sum + count, 0);
  elements.queueChips.innerHTML = [
    ["全部", total],
    ...entries,
  ]
    .map(
      ([queue, count]) => `
        <button
          class="queue-chip${queue === state.queue ? " active" : ""}"
          type="button"
          data-queue="${escapeHtml(queue)}"
          aria-pressed="${queue === state.queue}"
        >
          ${escapeHtml(queue)}<strong>${count}</strong>
        </button>`,
    )
    .join("");
  for (const button of elements.queueChips.querySelectorAll("[data-queue]")) {
    button.addEventListener("click", () => setQueue(button.dataset.queue));
  }
}

function syncQueueControls() {
  elements.queueFilter.value = state.queue;
  for (const button of elements.queueChips.querySelectorAll("[data-queue]")) {
    const active = button.dataset.queue === state.queue;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  }
}

function setQueue(queue) {
  if (state.queue === queue) return;
  state.queue = queue;
  state.page = 1;
  syncQueueControls();
  loadRecords();
}

function renderQuality(quality, warnings) {
  const status = quality?.status || "unknown";
  elements.qualityStatus.textContent = status;
  elements.qualityStatus.className = `status-badge ${status === "healthy" ? "success" : status === "critical" ? "critical" : ""}`;
  elements.qualityScore.textContent = quality?.score ?? "—";
  elements.qualityScore.className = Number(quality?.score) >= 90 ? "positive" : "negative";
  elements.qualityReason.textContent = quality?.reason || "未读取到质量门禁结论";
  elements.qualityNote.textContent = `质量检查 ${quality?.summary?.checks ?? "—"} 项，关键异常 ${quality?.summary?.critical ?? "—"} 项。`;
  const valueOf = (value) => (value === true ? "允许" : value === false ? "阻断" : "未知");
  elements.qualityMarket.textContent = valueOf(quality?.safety?.safe_for_market_monitoring);
  elements.qualityResearch.textContent = valueOf(quality?.safety?.safe_for_research);
  elements.qualityValue.textContent = valueOf(quality?.safety?.safe_for_value_conclusion);
  elements.qualityFormat.textContent =
    `缺失 ${warnings.missingGuidance || 0} / 旧格式待同步 ${warnings.legacyGuidanceFormat || 0}`;
}

function renderRecords() {
  if (state.loadingRecords) {
    elements.recordsBody.innerHTML = '<tr><td colspan="7"><div class="loading-row">正在筛选行情快照…</div></td></tr>';
    return;
  }
  if (!state.records.length) {
    elements.recordsBody.innerHTML = '<tr><td colspan="7"><div class="empty-row">没有匹配的股票记录</div></td></tr>';
  } else {
    elements.recordsBody.innerHTML = state.records
      .map(
        (record, index) => `
          <tr>
            <td>
              <div class="stock-cell">
                <span class="stock-avatar">${escapeHtml(record.name.slice(0, 2) || "—")}</span>
                <span>
                  <strong>${escapeHtml(record.name || "未命名")}</strong>
                  <small>${escapeHtml(record.code || "—")} · ${escapeHtml(record.industry || "行业未填")}</small>
                </span>
              </div>
            </td>
            <td data-label="现价 / 涨跌">
              <strong>${escapeHtml(formatNumber(record.price))}</strong>
              <span class="${Number(record.changePercent) > 0 ? "positive" : Number(record.changePercent) < 0 ? "negative" : "neutral"}">
                ${escapeHtml(formatChangeAmount(record.changeAmount))} / ${escapeHtml(formatChange(record.changePercent))}
              </span>
            </td>
            <td data-label="估值">PE ${escapeHtml(formatNumber(record.pe))} · PB ${escapeHtml(formatNumber(record.pb))}</td>
            <td data-label="旧规则信号">
              <span class="legacy-signal">${escapeHtml(record.suggestion || "未分类")}</span>
              <small class="table-subtext">未过联合门禁，不生效</small>
            </td>
            <td data-label="研究覆盖">
              <span class="coverage-badge level-${record.research?.coverage?.count || 0}">${record.research?.coverage?.count || 0}/4</span>
              <small class="table-subtext">${escapeHtml(record.research?.trend?.label || "无本地研究")}</small>
            </td>
            <td data-label="行动队列">
              <div class="queue-actions">
                <span class="queue-label">${escapeHtml(record.queue)}</span>
                <a
                  class="detail-button detail-link"
                  href="./stock/?code=${encodeURIComponent(record.code || "")}"
                  aria-label="查看${escapeHtml(record.name || record.code)}研判明细"
                >研判明细</a>
                <button class="detail-button" type="button" data-record-index="${state.page * state.pageSize + index}">查看</button>
              </div>
            </td>
            <td data-label="数据状态">${escapeHtml(record.dataStatus || "未标记")}</td>
          </tr>`,
      )
      .join("");
  }

  const pagination = state.pagination || { page: 1, pages: 1, total: 0, pageSize: state.pageSize };
  elements.paginationSummary.textContent = `共 ${pagination.total} 条，当前 ${state.records.length} 条`;
  elements.pageIndicator.textContent = `${pagination.page} / ${pagination.pages}`;
  elements.prevPage.disabled = pagination.page <= 1;
  elements.nextPage.disabled = pagination.page >= pagination.pages;

  for (const button of elements.recordsBody.querySelectorAll("[data-record-index]")) {
    button.addEventListener("click", () => {
      const record = state.records[Number(button.dataset.recordIndex) - state.page * state.pageSize];
      if (record) openRecord(record);
    });
  }
}

function openRecord(record) {
  const research = record.research || {};
  const coverage = research.coverage || {};
  elements.dialogCode.textContent = `${record.code} · ${record.queue}`;
  elements.dialogTitle.textContent = record.name;
  elements.dialogContent.innerHTML = `
    <dl class="dialog-grid">
      <div><dt>现价</dt><dd>${escapeHtml(formatNumber(record.price))}</dd></div>
      <div><dt>涨跌金额</dt><dd>${escapeHtml(formatChangeAmount(record.changeAmount))}</dd></div>
      <div><dt>当日涨幅</dt><dd>${escapeHtml(formatChange(record.changePercent))}</dd></div>
      <div><dt>旧规则信号（仅复盘）</dt><dd>${escapeHtml(record.suggestion)}</dd></div>
      <div><dt>PE / PB / ROE</dt><dd>${escapeHtml(formatNumber(record.pe))} / ${escapeHtml(formatNumber(record.pb))} / ${escapeHtml(formatNumber(record.roe))}</dd></div>
      <div><dt>目标价</dt><dd>${escapeHtml(formatNumber(record.targetPrice))}</dd></div>
      <div><dt>止损价</dt><dd>${escapeHtml(formatNumber(record.stopPrice))}</dd></div>
      <div><dt>建议仓位</dt><dd>${escapeHtml(formatNumber(record.position))}</dd></div>
      <div><dt>K 线组合</dt><dd>${escapeHtml(record.kline || "—")}</dd></div>
      <div><dt>本地研究覆盖</dt><dd>${coverage.count || 0}/4 · 分析 ${coverage.analysis ? "有" : "无"} · 决策 ${coverage.decision ? "有" : "无"}</dd></div>
      <div><dt>趋势分类</dt><dd>${escapeHtml(research.trend?.label || "无本地趋势文件")}</dd></div>
      <div><dt>联合决策（执行口径）</dt><dd>${escapeHtml(research.decision?.actionLabel || "无本地决策文件")}</dd></div>
      <div><dt>价值判断门禁</dt><dd>${escapeHtml(research.analysis?.status || "无本地分析文件")}</dd></div>
      <div><dt>年报证据</dt><dd>${escapeHtml(research.annualEvidence?.year ? `${research.annualEvidence.year} 年` : "无本地年报证据")}</dd></div>
      <div><dt>最新研究生成</dt><dd>${escapeHtml(formatDateTime(research.latestArtifactAt))}</dd></div>
    </dl>
    ${
      record.queue === "未分类" && record.guidance
        ? '<p class="dialog-note">这条行动建议来自快照旧格式，尚不能自动归入统一队列。等待下一次成功日更同步后，再按新格式展示。</p>'
        : ""
    }
    <h3>条件化行动指引</h3>
    <div class="dialog-guidance">${escapeHtml(record.guidance || "暂无行动指引")}</div>
  `;
  elements.recordDialog.showModal();
}

async function loadRecords() {
  state.loadingRecords = true;
  renderRecords();
  const params = new URLSearchParams({
    search: state.search,
    queue: state.queue,
    page: String(state.page),
    pageSize: String(state.pageSize),
  });
  try {
    const data = await api(`/api/records?${params}`);
    state.records = data.items;
    state.pagination = data.pagination;
  } catch (error) {
    state.records = [];
    state.pagination = { page: 1, pages: 1, total: 0, pageSize: state.pageSize };
    setGlobalMessage(`股票记录读取失败：${error.message}`, "error");
  } finally {
    state.loadingRecords = false;
    renderRecords();
  }
}

async function loadDashboard({ showSuccess = false } = {}) {
  elements.refreshButton.disabled = true;
  elements.lastRefresh.textContent = "正在刷新";
  setGlobalMessage("");
  try {
    const dashboard = await api("/api/dashboard");
    state.dashboard = dashboard;
    renderDiagnosis(dashboard.diagnosis);
    renderSummary(dashboard);
    const runs = await api("/api/runs");
    renderRuns(runs.items || []);
    renderSummary(dashboard);
    renderSources(dashboard.sources);
    renderQueueOptions(dashboard.queueCounts);
    renderQuality(dashboard.quality, dashboard.qualityWarnings);
    await loadRecords();
    const now = new Date();
    elements.lastRefresh.textContent = staticMode
      ? `快照生成于 ${dateFormatter.format(new Date(dashboard.meta.generatedAt))}`
      : `刷新于 ${dateFormatter.format(now)}`;
    if (showSuccess) {
      setGlobalMessage(
        staticMode ? "已重新载入公开静态快照。" : "本地状态已刷新。",
        "success",
      );
    }
  } catch (error) {
    setGlobalMessage(`本地数据读取失败：${error.message}`, "error");
    elements.lastRefresh.textContent = "刷新失败";
    elements.runsBody.innerHTML = '<tr><td colspan="6"><div class="empty-row">无法读取运行记录</div></td></tr>';
    elements.recordsBody.innerHTML = '<tr><td colspan="7"><div class="empty-row">无法读取股票记录</div></td></tr>';
  } finally {
    elements.refreshButton.disabled = false;
  }
}

let searchTimer;
elements.refreshButton.addEventListener("click", () => {
  if (staticMode) state.staticCache.clear();
  loadDashboard({ showSuccess: true });
});
elements.refreshLocalButton.addEventListener("click", () => {
  if (staticMode) {
    document.querySelector("#records").scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  loadDashboard({ showSuccess: true });
});
elements.recordSearch.addEventListener("input", (event) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.search = event.target.value.trim();
    state.page = 1;
    loadRecords();
  }, 220);
});
elements.queueFilter.addEventListener("change", (event) => {
  setQueue(event.target.value);
});
elements.prevPage.addEventListener("click", () => {
  if (state.page > 1) {
    state.page -= 1;
    loadRecords();
  }
});
elements.nextPage.addEventListener("click", () => {
  if (state.pagination && state.page < state.pagination.pages) {
    state.page += 1;
    loadRecords();
  }
});
elements.dialogClose.addEventListener("click", () => elements.recordDialog.close());
elements.recordDialog.addEventListener("click", (event) => {
  if (event.target === elements.recordDialog) elements.recordDialog.close();
});

const navLinks = [...document.querySelectorAll(".nav-item")];
for (const link of navLinks) {
  link.addEventListener("click", () => {
    for (const item of navLinks) item.classList.remove("active");
    link.classList.add("active");
  });
}

const sectionLinks = new Map(
  navLinks.map((link) => [link.dataset.section, link]),
);
const observedSections = [...sectionLinks.keys()]
  .map((id) => document.getElementById(id))
  .filter(Boolean);

if ("IntersectionObserver" in window && observedSections.length) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((left, right) => right.intersectionRatio - left.intersectionRatio)[0];
      if (!visible) return;
      for (const link of navLinks) {
        link.classList.toggle("active", link.dataset.section === visible.target.id);
      }
    },
    {
      rootMargin: "-18% 0px -68% 0px",
      threshold: [0, 0.08, 0.2, 0.5],
    },
  );
  for (const section of observedSections) sectionObserver.observe(section);
}

configureDataSourceMode();
loadDashboard();
