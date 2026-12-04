import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("页面包含诊断、股票、质量三个核心区域", async () => {
  const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
  assert.match(html, /id="diagnosis-title"/);
  assert.match(html, /id="records"/);
  assert.match(html, /id="quality"/);
  assert.match(html, /aria-live="polite"/);
});

test("前端只调用大A本地产物接口且不连接钉钉", async () => {
  const app = await readFile(new URL("../public/app.js", import.meta.url), "utf8");
  assert.match(app, /\/api\/dashboard/);
  assert.match(app, /\/api\/records/);
  assert.match(app, /formatChangeAmount\(record\.changeAmount\)/);
  assert.match(app, /data-label="研究覆盖"/);
  assert.doesNotMatch(app, /\/api\/live-check/);
  assert.doesNotMatch(app, /webhook|access_token/i);
});

test("页面明确展示大A本地产物边界", async () => {
  const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
  assert.match(html, /大A本地数据源/);
  assert.match(html, /不连接钉钉表单/);
  assert.doesNotMatch(html, /只读复检钉钉表/);
});
