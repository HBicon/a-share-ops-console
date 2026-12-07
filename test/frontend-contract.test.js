import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("页面包含诊断、运行、股票、质量四个核心区域", async () => {
  const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
  assert.match(html, /id="diagnosis-title"/);
  assert.match(html, /id="runs"/);
  assert.match(html, /id="records"/);
  assert.match(html, /id="quality"/);
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /监控股票/);
  assert.match(html, /预警记录/);
  assert.match(html, /研究闭环/);
  assert.match(html, /质量门禁/);
});

test("前端只调用大A本地产物接口且不连接钉钉", async () => {
  const app = await readFile(new URL("../public/app.js", import.meta.url), "utf8");
  assert.match(app, /\/api\/dashboard/);
  assert.match(app, /\/api\/records/);
  assert.match(app, /formatChangeAmount\(record\.changeAmount\)/);
  assert.match(app, /data-label="研究覆盖"/);
  assert.match(app, /aria-pressed/);
  assert.match(app, /setQueue\(button\.dataset\.queue\)/);
  assert.match(app, /IntersectionObserver/);
  assert.doesNotMatch(app, /\/api\/live-check/);
  assert.doesNotMatch(app, /webhook|access_token/i);
});

test("页面明确展示大A本地产物边界", async () => {
  const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
  assert.match(html, /大A本地数据源/);
  assert.match(html, /不连接钉钉表单/);
  assert.match(html, /name="data-mode" content="dynamic"/);
  assert.doesNotMatch(html, /只读复检钉钉表/);
});

test("静态发布链路使用相对资源路径和 GitHub Pages 数据文件", async () => {
  const [html, app, workflow, buildScript] = await Promise.all([
    readFile(new URL("../public/index.html", import.meta.url), "utf8"),
    readFile(new URL("../public/app.js", import.meta.url), "utf8"),
    readFile(new URL("../.github/workflows/pages.yml", import.meta.url), "utf8"),
    readFile(new URL("../scripts/build-static.mjs", import.meta.url), "utf8"),
  ]);
  assert.match(html, /href="\.\/styles\.css"/);
  assert.match(html, /href="\.\/favicon\.svg"/);
  assert.match(html, /src="\.\/app\.js"/);
  assert.match(app, /fetchStatic\("records"\)/);
  assert.match(app, /state\.staticCache\.clear\(\)/);
  assert.match(app, /重新载入公开静态快照/);
  assert.match(workflow, /actions\/upload-pages-artifact@v3/);
  assert.match(workflow, /path: site/);
  assert.match(buildScript, /content="static"/);
});

test("中际旭创个人研判页具备完整数据、交互图表和证据边界", async () => {
  const [html, app, rawData] = await Promise.all([
    readFile(new URL("../public/stock/300308/index.html", import.meta.url), "utf8"),
    readFile(new URL("../public/stock/300308/app.js", import.meta.url), "utf8"),
    readFile(new URL("../public/stock/300308/data.json", import.meta.url), "utf8"),
  ]);
  const data = JSON.parse(rawData);

  assert.match(html, /价格趋势与均线/);
  assert.match(html, /五年经营质量/);
  assert.match(html, /历史估值位置/);
  assert.match(html, /结论为什么还没有放行/);
  assert.match(html, /个人研判结论摘要/);
  assert.match(app, /data-range/);
  assert.match(app, /renderValuation/);
  assert.match(app, /fetch\("\.\/data\.json"/);
  assert.doesNotMatch(app, /webhook|access_token|dingtalk/i);

  assert.equal(data.company.code, "300308");
  assert.equal(data.signals ?? data.signal.decisionAllowed, false);
  assert.equal(data.financials.length, 5);
  assert.equal(data.evidence.statementChecks.passed, data.evidence.statementChecks.total);
  assert.equal(data.evidence.annualEvidence.completedCount, 1);
  assert.equal(data.valuation.peer.status, "missing_configuration");
  assert.equal(data.valuation.internalRange, null);
  assert.ok(data.priceSeries.length >= 200);
  assert.ok(data.capitalFlow.every((item) => item.value < 0));
});
