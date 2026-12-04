import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import os from "node:os";

const RUN_FILE_PATTERN = /^daily_(success|failure)_(\d{8})_(\d{6})\.json$/;
const BACKUP_FILE_PATTERN = /^stock_data_(\d{4}-\d{2}-\d{2})_(\d{8})_(\d{6})\.json$/;
const SECRET_PATTERNS = [
  /(webhook|token|secret|password|authorization)(["'\s:=]+)[^\s,"'}]+/gi,
  /https:\/\/oapi\.dingtalk\.com\/robot\/send\?access_token=[^\s"'}]+/gi,
];
const TREND_LABELS = {
  strong_uptrend: "强上行趋势",
  uptrend: "上行趋势",
  strong_downtrend: "强下行趋势",
  downtrend: "下行趋势",
  range: "区间震荡",
  insufficient_history: "历史数据不足",
};

export function redactSensitiveText(value) {
  let output = String(value ?? "");
  for (const pattern of SECRET_PATTERNS) {
    output = output.replace(pattern, "$1$2[已隐藏]");
  }
  return output;
}

async function readJson(filePath, fallback = null) {
  try {
    return JSON.parse(await readFile(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

async function listFiles(directory, predicate) {
  try {
    const entries = await readdir(directory, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && predicate(entry.name))
      .map((entry) => path.join(directory, entry.name));
  } catch {
    return [];
  }
}

async function pathExists(filePath) {
  try {
    await stat(filePath);
    return true;
  } catch {
    return false;
  }
}

async function readJsonWithMeta(filePath, fallback = null) {
  try {
    const [raw, metadata] = await Promise.all([
      readFile(filePath, "utf8"),
      stat(filePath),
    ]);
    return {
      data: JSON.parse(raw),
      updatedAt: metadata.mtime.toISOString(),
    };
  } catch {
    return {
      data: fallback,
      updatedAt: null,
    };
  }
}

function parseTimestampFromName(filePath, status, dateText, timeText) {
  const year = dateText.slice(0, 4);
  const month = dateText.slice(4, 6);
  const day = dateText.slice(6, 8);
  const hour = timeText.slice(0, 2);
  const minute = timeText.slice(2, 4);
  const second = timeText.slice(4, 6);
  return {
    status,
    fileName: path.basename(filePath),
    timestamp: `${year}-${month}-${day}T${hour}:${minute}:${second}+08:00`,
    sortKey: Number(`${dateText}${timeText}`),
  };
}

function componentSummary(components = []) {
  return components.map((component) => ({
    name: redactSensitiveText(component.name),
    ok: Boolean(component.ok),
    returncode: component.returncode ?? null,
    detail: redactSensitiveText(component.output_tail || "").slice(-1200),
  }));
}

function normalizeRun(raw, metadata) {
  const components = componentSummary(raw.components || []);
  const firstFailure =
    components.find((component) => !component.ok) ||
    (raw.ok === false
      ? {
          name: redactSensitiveText(raw.failed_step || "未知步骤"),
          ok: false,
          detail: redactSensitiveText(raw.error || "未提供错误信息"),
        }
      : null);
  const stats = raw.stats || {};
  const monitor = raw.monitor || {};

  return {
    id: metadata.fileName,
    status: raw.ok === false || metadata.status === "failure" ? "failure" : "success",
    timestamp: raw.timestamp || raw.finished_at || metadata.timestamp,
    sortKey: metadata.sortKey,
    durationSeconds: Number(raw.elapsed_seconds || 0),
    failedStep: firstFailure?.name || null,
    error: redactSensitiveText(raw.error || firstFailure?.detail || ""),
    components,
    stats: {
      records: Number(stats.records || monitor.monitor_count || 0),
      valid: Number(stats.valid || 0),
      updatedToday: Number(stats.updated_today || 0),
      investable: Number(monitor.investable_count || 0),
      alerts: Number(monitor.alert_count || 0),
      actionGuidance: Number(monitor.action_guidance_count || 0),
      operationAdviceFilled: Number(stats.operation_advice_filled || 0),
    },
    monitor,
  };
}

function normalizeBackup(raw, filePath) {
  const records = Array.isArray(raw.records) ? raw.records : [];
  return {
    fileName: path.basename(filePath),
    backupTime: raw.backup_time || null,
    recordCount: Number(raw.record_count ?? records.length),
    records: records.map(normalizeRecord).filter((record) => record.code || record.name),
  };
}

function textCell(cells, key) {
  const value = cells?.[key];
  if (value && typeof value === "object") {
    return value.name || value.text || value.id || "";
  }
  return value ?? "";
}

function numberCell(cells, key) {
  const value = textCell(cells, key);
  if (value === "" || value === null) return null;
  const parsed = Number(String(value).replaceAll(",", "").replace("%", ""));
  return Number.isFinite(parsed) ? parsed : value;
}

export function normalizeRecord(record) {
  const cells = record?.cells || {};
  const guidance = String(textCell(cells, "操作建议") || "").trim();
  const match = guidance.match(/^【([^】]+)】/);
  return {
    recordId: record?.recordId || "",
    code: String(textCell(cells, "股票代码") || "").trim(),
    name: String(textCell(cells, "股票名称") || "").trim(),
    industry: String(textCell(cells, "行业") || "").trim(),
    price: numberCell(cells, "当前价"),
    changeAmount: numberCell(cells, "涨跌金额"),
    changePercent: numberCell(cells, "当日涨幅%"),
    pe: numberCell(cells, "PE"),
    pb: numberCell(cells, "PB"),
    roe: numberCell(cells, "ROE%"),
    score: numberCell(cells, "综合评分"),
    suggestion: String(textCell(cells, "交易建议") || "未分类").trim(),
    position: numberCell(cells, "建议仓位%"),
    targetPrice: numberCell(cells, "目标价"),
    stopPrice: numberCell(cells, "止损价"),
    kline: String(textCell(cells, "K 线组合") || "").trim(),
    updatedAt: String(textCell(cells, "更新时间") || "").trim(),
    dataStatus: String(textCell(cells, "数据状态") || "").trim(),
    guidance,
    queue: match?.[1] || "未分类",
  };
}

function normalizeDecision(data) {
  if (!data) return null;
  return {
    status: data.status || "unknown",
    action: data.action || "unknown",
    actionLabel: data.action_label || data.action || "未知行动",
    readinessStatus: data.readiness_status || "unknown",
    decisionAllowed: Boolean(data.decision_allowed),
    generatedAt: data.generated_at || null,
  };
}

function normalizeTrend(data, decisionData) {
  const decisionTrend = decisionData?.trend || {};
  if (!data && !decisionTrend.classification && !decisionTrend.label) return null;
  const classification = data?.trend?.classification || decisionTrend.classification || "unknown";
  return {
    status: data?.status || decisionTrend.status || "unknown",
    classification,
    label:
      data?.trend?.label ||
      decisionTrend.label ||
      TREND_LABELS[classification] ||
      classification ||
      "趋势未分类",
    score: data?.trend?.score ?? decisionTrend.score ?? null,
    asOf: data?.as_of || decisionTrend.as_of || null,
    generatedAt: data?.generated_at || decisionData?.generated_at || null,
  };
}

function normalizeAnalysis(data) {
  if (!data) return null;
  const readiness = data.value_judgment_readiness || {};
  return {
    status: readiness.status || "unknown",
    verdict: readiness.verdict || "",
    conclusionAllowed: Boolean(readiness.conclusion_allowed),
    decisionReadiness: readiness.decision_readiness ?? null,
    annualEvidenceYears: Array.isArray(data.annual_evidence_history)
      ? data.annual_evidence_history.length
      : Number(data.annual_evidence_history?.years?.length || 0),
    generatedAt: data.generated_at || null,
  };
}

async function loadResearchArtifacts(root, codes) {
  const researchRoot = path.join(root, "research");
  const uniqueCodes = [...new Set(codes.filter((code) => /^\d{6}$/.test(code)))];
  const directoryCodes = await listDirectoryNames(researchRoot, (name) => /^\d{6}$/.test(name));
  const artifactNames = [
    "analysis_latest.json",
    "decision_latest.json",
    "trend_latest.json",
    "annual_evidence_latest.json",
  ];

  const coverageEntries = await Promise.all(
    directoryCodes.map(async (code) => {
      const checks = await Promise.all(
        artifactNames.map((name) => pathExists(path.join(researchRoot, code, name))),
      );
      return [
        code,
        {
          analysis: checks[0],
          decision: checks[1],
          trend: checks[2],
          annualEvidence: checks[3],
          count: checks.filter(Boolean).length,
        },
      ];
    }),
  );
  const coverageByCode = new Map(coverageEntries);

  const details = await Promise.all(
    uniqueCodes.map(async (code) => {
      const directory = path.join(researchRoot, code);
      const [analysis, decision, trend, annualEvidence] = await Promise.all([
        readJsonWithMeta(path.join(directory, "analysis_latest.json")),
        readJsonWithMeta(path.join(directory, "decision_latest.json")),
        readJsonWithMeta(path.join(directory, "trend_latest.json")),
        readJsonWithMeta(path.join(directory, "annual_evidence_latest.json")),
      ]);
      const coverage = coverageByCode.get(code) || {
        analysis: Boolean(analysis.data),
        decision: Boolean(decision.data),
        trend: Boolean(trend.data),
        annualEvidence: Boolean(annualEvidence.data),
        count: [analysis.data, decision.data, trend.data, annualEvidence.data].filter(Boolean).length,
      };
      return [
        code,
        {
          coverage,
          analysis: normalizeAnalysis(analysis.data),
          decision: normalizeDecision(decision.data),
          trend: normalizeTrend(trend.data, decision.data),
          annualEvidence: annualEvidence.data
            ? {
                year: annualEvidence.data.year || null,
                generatedAt: annualEvidence.data.generated_at || null,
                evidencePath: annualEvidence.data.evidence_path || "",
              }
            : null,
          latestArtifactAt: [
            analysis.updatedAt,
            decision.updatedAt,
            trend.updatedAt,
            annualEvidence.updatedAt,
          ]
            .filter(Boolean)
            .sort()
            .at(-1) || null,
        },
      ];
    }),
  );

  const totals = {
    companies: directoryCodes.length,
    analysis: coverageEntries.filter(([, value]) => value.analysis).length,
    decision: coverageEntries.filter(([, value]) => value.decision).length,
    trend: coverageEntries.filter(([, value]) => value.trend).length,
    annualEvidence: coverageEntries.filter(([, value]) => value.annualEvidence).length,
  };
  return {
    byCode: new Map(details),
    totals,
  };
}

async function listDirectoryNames(directory, predicate) {
  try {
    const entries = await readdir(directory, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isDirectory() && predicate(entry.name))
      .map((entry) => entry.name);
  } catch {
    return [];
  }
}

function attachResearch(records, research) {
  return records.map((record) => {
    const item = research.byCode.get(record.code) || null;
    return {
      ...record,
      research: item
        ? {
            coverage: item.coverage,
            analysis: item.analysis,
            decision: item.decision,
            trend: item.trend,
            annualEvidence: item.annualEvidence,
            latestArtifactAt: item.latestArtifactAt,
          }
        : {
            coverage: {
              analysis: false,
              decision: false,
              trend: false,
              annualEvidence: false,
              count: 0,
            },
            analysis: null,
            decision: null,
            trend: null,
            annualEvidence: null,
            latestArtifactAt: null,
          },
    };
  });
}

function queueCounts(records) {
  return records.reduce((counts, record) => {
    counts[record.queue] = (counts[record.queue] || 0) + 1;
    return counts;
  }, {});
}

function buildDiagnosis({ latestRun, previousSuccessfulRun, latestBackup, progress, quality }) {
  if (progress?.status === "running") {
    return {
      severity: "info",
      code: "run_in_progress",
      title: "日更正在运行",
      summary: `当前执行到「${progress.current_step || "未知步骤"}」，请等待本次运行结束。`,
      confidence: "高",
      evidence: [
        `运行开始于 ${progress.started_at || "未知时间"}`,
        `最近一次状态更新 ${progress.updated_at || "未知时间"}`,
      ],
      actions: ["等待当前运行完成并刷新页面", "不要同时启动第二个日更实例"],
    };
  }

  if (!latestRun) {
    return {
      severity: "warning",
      code: "no_run_data",
      title: "尚未发现日更记录",
      summary: "本地日志目录中没有可解析的 daily_success 或 daily_failure 文件。",
      confidence: "中",
      evidence: ["未读取到日更结果文件", "请确认 CODEX_STOCK_HOME 指向本机大A运行目录"],
      actions: ["检查 CODEX_STOCK_HOME", "执行一次大A日更生成诊断日志"],
    };
  }

  if (latestRun.status === "success") {
    const warningCount = Number(quality?.summary?.warnings || 0);
    return {
      severity: warningCount > 0 ? "warning" : "success",
      code: warningCount > 0 ? "success_with_warnings" : "healthy",
      title: warningCount > 0 ? "最近日更成功，但存在质量警告" : "最近日更健康",
      summary: `已完成 ${latestRun.stats.records} 条监控记录，行动指引覆盖 ${latestRun.stats.actionGuidance || latestRun.stats.operationAdviceFilled} 条。`,
      confidence: "高",
      evidence: [
        `运行时间：${latestRun.timestamp}`,
        `数据质量评分：${quality?.score ?? "未知"}`,
        `质量警告：${warningCount}`,
      ],
      actions: warningCount > 0 ? ["查看质量警告并确认是否需要补证"] : ["保持当前运行节奏"],
    };
  }

  const emptyRead =
    /没有记录|0\s*条|empty|record.*0/i.test(latestRun.error) ||
    latestRun.failedStep === "历史备份";
  if (emptyRead && latestBackup?.recordCount > 0) {
    return {
      severity: "critical",
      code: "transient_empty_query",
      title: "这次 0 条与最近快照相矛盾",
      summary:
        "失败日志中的查询返回空结果，但最近快照仍有记录。现有证据支持“查询链路瞬时读空”，尚不能进一步确定是钉钉、查询桥接还是网络层。",
      confidence: "高",
      evidence: [
        `最近成功备份：${latestBackup.recordCount} 条（${latestBackup.backupTime || latestBackup.fileName}）`,
        `失败步骤：${latestRun.failedStep || "历史备份"}`,
        `失败日志：${latestRun.error}`,
        previousSuccessfulRun
          ? `上一成功运行的监控记录数：${previousSuccessfulRun.stats.records}`
          : "未找到上一成功运行记录",
      ],
      actions: [
        "先核对查询链路，不把 0 条当成空表执行覆盖或清理",
        "对空结果增加有限次只读复检，并在连续为空时报警",
        "重新读取大A最新落盘产物，并检查大A查询适配层；保留本次失败日志作为异常证据",
      ],
    };
  }

  const combined = `${latestRun.failedStep || ""} ${latestRun.error}`.toLowerCase();
  let title = "日更在数据链路失败";
  let summary = "根据日志无法进一步细分根因，需要结合失败组件与服务状态排查。";
  let code = "unclassified_failure";
  if (/配置|config|未找到|not found|不存在/.test(combined)) {
    title = "运行配置或依赖缺失";
    summary = "失败信息指向配置、命令或运行依赖缺失。";
    code = "configuration_error";
  } else if (/timeout|超时|econn|gateway|network|socket|连接/.test(combined)) {
    title = "外部数据服务连接异常";
    summary = "失败信息符合网络超时、网关或连接重置特征。";
    code = "network_error";
  } else if (/权限|auth|unauthorized|forbidden|401|403/.test(combined)) {
    title = "服务授权或访问权限异常";
    summary = "失败信息指向授权失效或无权访问当前数据集。";
    code = "authorization_error";
  }

  return {
    severity: "critical",
    code,
    title,
    summary,
    confidence: "中",
    evidence: [
      `运行时间：${latestRun.timestamp}`,
      `失败步骤：${latestRun.failedStep || "未知步骤"}`,
      `错误摘要：${latestRun.error || "未提供错误摘要"}`,
    ],
    actions: ["先阅读失败组件日志", "确认问题层后再修复或重跑", "禁止在根因不明时覆盖现有数据"],
  };
}

function freshness(backupTime) {
  if (!backupTime) return { level: "unknown", ageHours: null, label: "无备份时间" };
  const timestamp = Date.parse(backupTime);
  if (!Number.isFinite(timestamp)) {
    return { level: "unknown", ageHours: null, label: "备份时间无效" };
  }
  const ageHours = Math.max(0, (Date.now() - timestamp) / 3_600_000);
  if (ageHours <= 30) return { level: "fresh", ageHours, label: "新鲜" };
  if (ageHours <= 72) return { level: "aging", ageHours, label: "需关注" };
  return { level: "stale", ageHours, label: "已过期" };
}

function guidanceQuality(records) {
  return {
    missingGuidance: records.filter((record) => !record.guidance).length,
    legacyGuidanceFormat: records.filter(
      (record) => record.guidance && !record.guidance.startsWith("【"),
    ).length,
  };
}

export async function loadDashboardData(stockHome = process.env.CODEX_STOCK_HOME || path.join(os.homedir(), ".codex", "stock")) {
  const root = path.resolve(stockHome);
  const logsDir = path.join(root, "logs");
  const backupsDir = path.join(root, "data", "stock_history");
  const progressPath = path.join(root, "state", "daily", "latest-progress.json");

  const [runFiles, backupFiles, progressRaw, qualityRaw] = await Promise.all([
    listFiles(logsDir, (name) => RUN_FILE_PATTERN.test(name)),
    listFiles(backupsDir, (name) => BACKUP_FILE_PATTERN.test(name)),
    readJson(progressPath, null),
    readJson(path.join(root, "state", "quality", "latest.json"), null),
  ]);

  const runs = (
    await Promise.all(
      runFiles.map(async (filePath) => {
        const raw = await readJson(filePath, null);
        const match = RUN_FILE_PATTERN.exec(path.basename(filePath));
        if (!raw || !match) return null;
        return normalizeRun(raw, parseTimestampFromName(filePath, match[1], match[2], match[3]));
      }),
    )
  )
    .filter(Boolean)
    .sort((left, right) => right.sortKey - left.sortKey);

  const sortedBackupFiles = backupFiles
    .map((filePath) => {
      const match = BACKUP_FILE_PATTERN.exec(path.basename(filePath));
      return match ? { filePath, sortKey: Number(`${match[2]}${match[3]}`) } : null;
    })
    .filter(Boolean)
    .sort((left, right) => right.sortKey - left.sortKey);

  const latestBackupRaw = sortedBackupFiles[0]
    ? await readJson(sortedBackupFiles[0].filePath, null)
    : null;
  const latestBackup = latestBackupRaw
    ? normalizeBackup(latestBackupRaw, sortedBackupFiles[0].filePath)
    : null;

  const latestRun = runs[0] || null;
  const previousSuccessfulRun = runs.find((run) => run.status === "success") || null;
  const research = await loadResearchArtifacts(
    root,
    (latestBackup?.records || []).map((record) => record.code),
  );
  const records = attachResearch(latestBackup?.records || [], research);
  const lastCompletedRun =
    latestRun?.status === "success" ? latestRun : previousSuccessfulRun;
  const quality = qualityRaw
    ? {
        status: qualityRaw.status || qualityRaw.report?.status || "unknown",
        score: qualityRaw.score ?? qualityRaw.report?.score ?? null,
        summary: qualityRaw.summary || qualityRaw.report?.summary || {},
        safety: qualityRaw.safety || qualityRaw.report?.safety || {},
        reason: qualityRaw.reason || qualityRaw.report?.reason || "",
      }
    : null;

  const [snapshotMetadata, qualityMetadata] = await Promise.all([
    sortedBackupFiles[0]
      ? stat(sortedBackupFiles[0].filePath).catch(() => null)
      : null,
    stat(path.join(root, "state", "quality", "latest.json")).catch(() => null),
  ]);

  return {
    meta: {
      productName: "大A数据哨兵",
      generatedAt: new Date().toISOString(),
      stockHomeLabel: path.basename(root),
      readOnly: true,
      source: {
        id: "big-a-local-artifacts",
        label: "大A技能本地产物",
        description: "页面只读取大A技能已生成的快照、日志、质量报告和研究文件。",
        externalWrite: false,
      },
    },
    status: {
      latestRunStatus: latestRun?.status || "unknown",
      currentProgressStatus: progressRaw?.status || "unknown",
      freshness: freshness(latestBackup?.backupTime),
    },
    summary: {
      monitorRecords: records.length,
      latestBackupCount: latestBackup?.recordCount || 0,
      latestUpdatedRecords: lastCompletedRun?.stats.updatedToday || 0,
      investableRecords: lastCompletedRun?.stats.investable || 0,
      alerts: lastCompletedRun?.stats.alerts || 0,
      actionGuidance:
        lastCompletedRun?.stats.actionGuidance ||
        lastCompletedRun?.stats.operationAdviceFilled ||
        0,
      qualityScore: quality?.score ?? null,
      runCount: runs.length,
      researchedRecords: records.filter((record) => record.research.coverage.count > 0).length,
      fullyResearchedRecords: records.filter((record) => record.research.coverage.count === 4).length,
    },
    queueCounts: queueCounts(records),
    qualityWarnings: guidanceQuality(records),
    diagnosis: buildDiagnosis({
      latestRun,
      previousSuccessfulRun,
      latestBackup,
      progress: progressRaw,
      quality,
    }),
    latestBackup: latestBackup
      ? {
          fileName: latestBackup.fileName,
          backupTime: latestBackup.backupTime,
          recordCount: latestBackup.recordCount,
        }
      : null,
    progress: progressRaw
      ? {
          runId: progressRaw.run_id,
          status: progressRaw.status,
          currentStep: progressRaw.current_step,
          startedAt: progressRaw.started_at,
          updatedAt: progressRaw.updated_at,
          steps: (progressRaw.steps || []).map((step) => ({
            name: redactSensitiveText(step.name),
            status: step.status,
            updatedAt: step.updated_at,
            detail: redactSensitiveText(step.detail || ""),
          })),
        }
      : null,
    quality,
    sources: {
      snapshot: {
        label: "行情与监控快照",
        file: latestBackup?.fileName || null,
        updatedAt: snapshotMetadata?.mtime?.toISOString() || null,
        count: latestBackup?.recordCount || 0,
      },
      quality: {
        label: "质量门禁报告",
        file: quality ? "state/quality/latest.json" : null,
        updatedAt: qualityMetadata?.mtime?.toISOString() || null,
        status: quality?.status || "unknown",
      },
      runLogs: {
        label: "日更运行日志",
        count: runs.length,
        latestAt: runs[0]?.timestamp || null,
      },
      research: {
        label: "研究报告",
        ...research.totals,
      },
    },
    runs: runs.slice(0, 30),
    records,
  };
}

export async function loadDashboardSummary(stockHome) {
  const data = await loadDashboardData(stockHome);
  return {
    meta: data.meta,
    status: data.status,
    summary: data.summary,
    queueCounts: data.queueCounts,
    qualityWarnings: data.qualityWarnings,
    diagnosis: data.diagnosis,
    latestBackup: data.latestBackup,
    quality: data.quality,
    sources: data.sources,
  };
}

export async function readLatestProgress(stockHome) {
  const root = path.resolve(stockHome);
  return readJson(path.join(root, "state", "daily", "latest-progress.json"), null);
}
