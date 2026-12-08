import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";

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
  assert.match(app, /旧规则信号/);
  assert.match(app, /未过联合门禁，不生效/);
  assert.match(app, /aria-pressed/);
  assert.match(app, /setQueue\(button\.dataset\.queue\)/);
  assert.match(app, /IntersectionObserver/);
  assert.match(app, /研判明细/);
  assert.match(app, /\.\/stock\/\?code=/);
  assert.doesNotMatch(app, /\/api\/live-check/);
  assert.doesNotMatch(app, /webhook|access_token/i);
});

test("页面明确展示大A本地产物边界", async () => {
  const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
  assert.match(html, /大A本地数据源/);
  assert.match(html, /不连接钉钉表单/);
  assert.match(html, /行动队列是唯一执行口径/);
  assert.match(html, /旧规则信号仅保留历史对照/);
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

test("统一研判明细页具备交互图表、代码路由和证据边界", async () => {
  const [html, app, rawData] = await Promise.all([
    readFile(new URL("../public/stock/index.html", import.meta.url), "utf8"),
    readFile(new URL("../public/stock/app.js", import.meta.url), "utf8"),
    readFile(new URL("../public/stock/data/300308.json", import.meta.url), "utf8"),
  ]);
  const data = JSON.parse(rawData);

  assert.match(html, /价格趋势与均线/);
  assert.match(html, /五年经营质量/);
  assert.match(html, /历史估值位置/);
  assert.match(html, /研究结论与证据边界/);
  assert.match(html, /个人研判结论摘要/);
  assert.match(html, /id="capital-flow-source"/);
  assert.match(app, /data-range/);
  assert.match(app, /renderValuation/);
  assert.match(app, /腾讯证券|东方财富/);
  assert.match(app, /new URLSearchParams\(window\.location\.search\)/);
  assert.match(app, /fetch\(`\.\/data\/\$\{encodeURIComponent\(requestedCode\)\}\.json`/);
  assert.doesNotMatch(app, /webhook|access_token|dingtalk/i);

  assert.equal(data.company.code, "300308");
  assert.equal(data.signal.decisionAllowed, false);
  assert.equal(data.financials.length, 5);
  assert.equal(data.evidence.statementChecks.passed, data.evidence.statementChecks.total);
  assert.equal(data.evidence.annualEvidence.completedCount, 1);
  assert.equal(data.valuation.peer.status, "missing_configuration");
  assert.equal(data.valuation.internalRange, null);
  assert.ok(data.priceSeries.length >= 200);
  assert.equal(data.capitalFlow.status, "fresh");
  assert.equal(data.capitalFlow.items.length, 3);
  assert.ok(data.capitalFlow.items.every((item) => Number.isFinite(item.value)));
});

test("统一研判明细页使用清晰、统一且可对齐的图标系统", async () => {
  const [html, css] = await Promise.all([
    readFile(new URL("../public/stock/index.html", import.meta.url), "utf8"),
    readFile(new URL("../public/stock/styles.css", import.meta.url), "utf8"),
  ]);

  assert.match(css, /--icon-sm:\s*16px/);
  assert.match(css, /--icon-md:\s*18px/);
  assert.match(css, /--icon-lg:\s*22px/);
  assert.match(css, /--icon-stroke:\s*2\.2/);
  assert.match(css, /svg\s*\{[^}]*display:\s*block/s);
  assert.match(css, /svg\s*\{[^}]*shape-rendering:\s*geometricPrecision/s);
  assert.match(css, /\.nav-icon\s*\{[^}]*place-items:\s*center/s);
  assert.match(css, /\.nav-icon svg\s*\{[^}]*width:\s*20px;[^}]*height:\s*20px/s);
  assert.equal((html.match(/class="nav-icon"/g) || []).length, 6);
  assert.doesNotMatch(css, /\.rail-nav svg\s*\{[^}]*width:\s*16px/s);
});

test("研判图表按容器真实宽度重绘，避免移动端整体缩放发虚", async () => {
  const [app, css] = await Promise.all([
    readFile(new URL("../public/stock/app.js", import.meta.url), "utf8"),
    readFile(new URL("../public/stock/styles.css", import.meta.url), "utf8"),
  ]);

  assert.match(app, /function measuredChartWidth\(container\)/);
  assert.match(app, /container\.clientWidth/);
  assert.match(app, /new ResizeObserver\(redraw\)/);
  assert.match(app, /observer\.observe\(elements\.priceChart\)/);
  assert.match(app, /observer\.observe\(elements\.financialChart\)/);
  assert.match(app, /renderFinancialLegend\(series, "bar"\)/);
  assert.match(app, /renderFinancialLegend\(series, "line"\)/);
  assert.doesNotMatch(app, /const width = 900/);
  assert.match(css, /\.chart-axis-label\s*\{[^}]*font-size:\s*11px/s);
  assert.match(css, /@media \(max-width: 560px\)\s*\{[^}]*\.chart-bar-value\s*\{[^}]*display:\s*none/s);
});

test("其他监控股票也生成结构一致的研判明细", async () => {
  const [rawData, files] = await Promise.all([
    readFile(new URL("../public/stock/data/000333.json", import.meta.url), "utf8"),
    readFile(new URL("../public/stock/data/600519.json", import.meta.url), "utf8"),
  ]);
  const meide = JSON.parse(rawData);
  const maotai = JSON.parse(files);

  for (const data of [meide, maotai]) {
    assert.match(data.company.code, /^\d{6}$/);
    assert.equal(data.financials.length, 5);
    assert.ok(data.priceSeries.length >= 200);
    assert.ok(Array.isArray(data.valuation.historical));
    assert.ok(Array.isArray(data.evidence.tasks));
    assert.ok(data.boundaries.length >= 4);
  }
  assert.equal(meide.company.name, "美的集团");
  assert.equal(maotai.company.name, "贵州茅台");
  assert.ok(meide.valuation.internalRange);
  assert.ok(maotai.valuation.internalRange);
});

test("全部个股研判文件完整且覆盖银行、保险、证券和短历史样本", async () => {
  const dataDirectory = new URL("../public/stock/data/", import.meta.url);
  const files = (await readdir(dataDirectory))
    .filter((fileName) => fileName.endsWith(".json"))
    .sort();
  assert.ok(files.length >= 74);

  const reports = await Promise.all(
    files.map(async (fileName) =>
      JSON.parse(await readFile(new URL(fileName, dataDirectory), "utf8")),
    ),
  );
  const codes = reports.map((report) => report.company.code);
  assert.equal(new Set(codes).size, codes.length);

  for (const [index, report] of reports.entries()) {
    assert.equal(`${report.company.code}.json`, files[index]);
    assert.equal(report.financials.length, 5);
    assert.ok(Array.isArray(report.priceSeries));
    assert.ok(report.priceSeries.length || report.priceSource.status !== "fresh");
    assert.ok(report.sources.length > 0);
    assert.ok(report.boundaries.length >= 4);
  }

  const byCode = new Map(reports.map((report) => [report.company.code, report]));
  assert.equal(byCode.get("000001").company.industry, "银行");
  assert.equal(byCode.get("601318").company.industry, "保险");
  assert.equal(byCode.get("600030").company.companyType, "证券");
  assert.equal(byCode.get("001232").trend.classification, "insufficient_history");
  assert.ok(byCode.get("001232").priceSeries.length < 200);
});
