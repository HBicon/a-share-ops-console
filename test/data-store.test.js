import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  loadDashboardData,
  normalizeRecord,
  redactSensitiveText,
} from "../server/data-store.js";

async function writeJson(filePath, payload) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(payload), "utf8");
}

test("空查询结果与前次快照矛盾时识别为瞬时读空", async (context) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "stock-ops-test-"));
  context.after(() => rm(root, { recursive: true, force: true }));

  await writeJson(path.join(root, "logs", "daily_success_20261202_170800.json"), {
    ok: true,
    timestamp: "2026-12-02T17:08:00+08:00",
    stats: { records: 70, updated_today: 70 },
    monitor: { monitor_count: 70, action_guidance_count: 70 },
    components: [],
  });
  await writeJson(path.join(root, "logs", "daily_failure_20261203_160151.json"), {
    ok: false,
    timestamp: "2026-12-03T16:01:51+08:00",
    error: "股票历史备份失败：监控股票池没有记录，停止备份",
    components: [
      {
        name: "历史备份",
        ok: false,
        returncode: 1,
        output_tail: "监控股票池没有记录",
      },
    ],
  });
  await writeJson(
    path.join(root, "data", "stock_history", "stock_data_2026-12-02_20261202_170638.json"),
    {
      backup_time: "2026-12-02T17:06:38+08:00",
      record_count: 1,
      records: [
        {
          recordId: "rec-1",
          cells: {
            股票代码: "603855",
            股票名称: "华荣股份",
            当前价: 18.52,
            当日涨幅: 0.43,
            操作建议: "【禁止参与】暂不参与。",
          },
        },
      ],
    },
  );

  const data = await loadDashboardData(root);
  assert.equal(data.diagnosis.code, "transient_empty_query");
  assert.equal(data.diagnosis.severity, "critical");
  assert.equal(data.latestBackup.recordCount, 1);
  assert.equal(data.summary.actionGuidance, 70);
  assert.equal(data.summary.latestUpdatedRecords, 70);
  assert.match(data.diagnosis.summary, /查询链路瞬时读空/);
  assert.match(data.diagnosis.summary, /尚不能进一步确定/);
});

test("成功运行且质量健康时返回健康诊断", async (context) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "stock-ops-healthy-"));
  context.after(() => rm(root, { recursive: true, force: true }));
  await writeJson(path.join(root, "logs", "daily_success_20261202_170800.json"), {
    ok: true,
    timestamp: "2026-12-02T17:08:00+08:00",
    stats: { records: 70, updated_today: 70, operation_advice_filled: 70 },
    monitor: { monitor_count: 70, action_guidance_count: 70 },
    components: [],
  });
  await writeJson(path.join(root, "state", "quality", "latest.json"), {
    status: "healthy",
    score: 100,
    summary: { warnings: 0 },
  });

  const data = await loadDashboardData(root);
  assert.equal(data.diagnosis.code, "healthy");
  assert.equal(data.status.latestRunStatus, "success");
});

test("记录归一化会提取行动队列且不推断缺失价格", () => {
  const record = normalizeRecord({
    recordId: "rec-2",
    cells: {
      股票代码: "000001",
      股票名称: "平安银行",
      当前价: "-",
      "当日涨幅%": "-",
      操作建议: "【补齐研究证据】不生成目标价。",
    },
  });
  assert.equal(record.queue, "补齐研究证据");
  assert.equal(record.price, "-");
  assert.equal(record.changePercent, "-");
});

test("敏感文本会隐藏 Webhook 和 Token", () => {
  const output = redactSensitiveText(
    "webhook=https://example.test/hook token=abc123 https://oapi.dingtalk.com/robot/send?access_token=secret",
  );
  assert.doesNotMatch(output, /abc123/);
  assert.doesNotMatch(output, /access_token=secret/);
  assert.match(output, /已隐藏/);
});

test("本地大A研究文件会补充记录覆盖与来源汇总", async (context) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "stock-ops-research-"));
  context.after(() => rm(root, { recursive: true, force: true }));
  await writeJson(
    path.join(root, "data", "stock_history", "stock_data_2026-12-02_20261202_170638.json"),
    {
      backup_time: "2026-12-02T17:06:38+08:00",
      records: [
        {
          recordId: "rec-1",
          cells: {
            股票代码: "000001",
            股票名称: "平安银行",
            当前价: 12.11,
          },
        },
      ],
    },
  );
  const researchRoot = path.join(root, "research", "000001");
  await writeJson(path.join(researchRoot, "analysis_latest.json"), {
    generated_at: "2026-12-02T10:00:00+08:00",
    value_judgment_readiness: {
      status: "decision_ready",
      conclusion_allowed: true,
      decision_readiness: 1,
    },
  });
  await writeJson(path.join(researchRoot, "decision_latest.json"), {
    generated_at: "2026-12-02T10:01:00+08:00",
    status: "action_ready",
    action: "wait_for_portfolio",
    action_label: "等待组合放行",
    decision_allowed: true,
    trend: {
      classification: "strong_uptrend",
      label: "强上行趋势",
      score: 91.2,
      as_of: "2026-12-02",
    },
  });
  await writeJson(path.join(researchRoot, "trend_latest.json"), {
    generated_at: "2026-12-02T10:02:00+08:00",
    status: "calculated",
    as_of: "2026-12-02",
    trend: { classification: "strong_uptrend", score: 91.2 },
  });
  await writeJson(path.join(researchRoot, "annual_evidence_latest.json"), {
    generated_at: "2026-12-02T10:03:00+08:00",
    year: 2025,
    evidence_path: "annual/2025.json",
  });

  const data = await loadDashboardData(root);
  assert.equal(data.meta.source.id, "big-a-local-artifacts");
  assert.equal(data.sources.research.companies, 1);
  assert.equal(data.sources.research.decision, 1);
  assert.equal(data.sources.research.trend, 1);
  assert.equal(data.records[0].research.coverage.count, 4);
  assert.equal(data.records[0].research.decision.actionLabel, "等待组合放行");
  assert.equal(data.records[0].research.trend.label, "强上行趋势");
  assert.equal(data.records[0].research.annualEvidence.year, 2025);
});

test("趋势文件只有英文分类时也会转换为中文标签", async (context) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "stock-ops-trend-label-"));
  context.after(() => rm(root, { recursive: true, force: true }));
  await writeJson(
    path.join(root, "data", "stock_history", "stock_data_2026-12-02_20261202_170638.json"),
    {
      backup_time: "2026-12-02T17:06:38+08:00",
      records: [{ recordId: "rec-1", cells: { 股票代码: "000001", 股票名称: "平安银行" } }],
    },
  );
  await writeJson(path.join(root, "research", "000001", "trend_latest.json"), {
    status: "calculated",
    trend: { classification: "range", score: 48.8 },
  });

  const data = await loadDashboardData(root);
  assert.equal(data.records[0].research.trend.label, "区间震荡");
});
