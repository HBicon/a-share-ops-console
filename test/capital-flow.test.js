import test from "node:test";
import assert from "node:assert/strict";
import {
  parseCapitalFlowKlines,
  parseTencentCapitalFlow,
  resolveCapitalFlow,
} from "../scripts/build-stock-research-reports.mjs";

test("资金流解析计算 3/5/10 日主力净流入和正流入天数", () => {
  const klines = Array.from({ length: 10 }, (_, index) => {
    const day = String(index + 1).padStart(2, "0");
    const mainNetInflow = (index + 1) * 100_000_000;
    return `2026-11-${day},${mainNetInflow},0,0,0,0,1.0,0,0,0,0,10,0.5`;
  });

  const flow = parseCapitalFlowKlines(klines);

  assert.equal(flow.status, "fresh");
  assert.equal(flow.asOf, "2026-11-10");
  assert.deepEqual(
    flow.items.map(({ window, value, positiveDays }) => ({
      window,
      value,
      positiveDays,
    })),
    [
      { window: "3日", value: 27, positiveDays: 3 },
      { window: "5日", value: 40, positiveDays: 5 },
      { window: "10日", value: 55, positiveDays: 10 },
    ],
  );
});

test("资金流交易日不足时只返回已有窗口", () => {
  const flow = parseCapitalFlowKlines([
    "2026-12-03,100000000,0,0,0,0,1,0,0,0,0,10,1",
    "2026-12-04,-50000000,0,0,0,0,-1,0,0,0,0,10,-1",
    "2026-12-07,200000000,0,0,0,0,2,0,0,0,0,10,2",
  ]);

  assert.equal(flow.status, "partial");
  assert.deepEqual(flow.items, [
    { window: "3日", value: 2.5, positiveDays: 2, days: 3 },
  ]);
});

test("腾讯资金流解析截至行情日过滤盘中记录并计算涨跌幅", () => {
  const payload = {
    code: 0,
    data: {
      historyFundFlow: {
        oneDayKlineList: [
          { date: "2026-12-01", mainNetIn: "100000000", price: "10" },
          { date: "2026-12-02", mainNetIn: "-50000000", price: "9.8" },
          { date: "2026-12-03", mainNetIn: "200000000", price: "10.2" },
          { date: "2026-12-04", mainNetIn: "300000000", price: "10.5" },
          { date: "2026-12-05", mainNetIn: "-100000000", price: "10.3" },
          { date: "2026-12-08", mainNetIn: "999000000", price: "11" },
        ],
      },
    },
  };

  const flow = parseTencentCapitalFlow(payload, "2026-12-05");

  assert.equal(flow.status, "partial");
  assert.equal(flow.source.provider, "tencent");
  assert.equal(flow.asOf, "2026-12-05");
  assert.equal(flow.rows.length, 5);
  assert.equal(flow.latest.changePercent, -1.9048);
  assert.deepEqual(flow.items, [
    { window: "3日", value: 4, positiveDays: 2, days: 3 },
    { window: "5日", value: 4.5, positiveDays: 3, days: 5 },
  ]);
});

test("本次抓取失败时沿用旧资金流并标记 stale", () => {
  const previous = {
    status: "fresh",
    asOf: "2026-12-05",
    items: [{ window: "3日", value: 1.2, positiveDays: 2, days: 3 }],
    rows: [{ date: "2026-12-05", mainNetInflow: 120000000 }],
    source: { provider: "tencent", status: "fresh" },
    note: "旧数据",
  };
  const current = {
    status: "unavailable",
    source: { provider: "tencent", reason: "接口限流" },
  };

  const flow = resolveCapitalFlow(current, previous, "2026-12-08");

  assert.equal(flow.status, "stale");
  assert.equal(flow.asOf, "2026-12-05");
  assert.match(flow.note, /不代表 2026-12-08 已取得新数据/);
  assert.equal(flow.source.reason, "接口限流");
});
