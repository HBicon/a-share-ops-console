# 下一步

更新时间：2026-12-07

## 下一任务

- 等待 `data: refresh dashboard snapshot for 2026-12-07` 对应 GitHub Pages 部署完成。
- 用公网页面和静态 JSON 核验日期、监控记录数、运行状态与质量状态。
- 考虑增加个股详情中的价值区间可视化、证据缺口分层和条件化行动说明。
- 增加键盘导航与队列筛选的浏览器交互回归。

## 验收标准

- 公网快照不包含本机绝对路径、日志原文、Token、Webhook 或 mcporter 配置。
- 公网地址 `https://hbicon.github.io/a-share-ops-console/` 可返回页面和静态 JSON。
- 线上 `dashboard.json` 的 `generatedAt` 为 `2026-12-07`，最近备份为 70 条。
- `npm run check` 与 `npm test` 全部通过。
- CI 与 Pages 部署工作流全部通过。

## 相关文件

- `server/data-store.js`
- `server/index.js`
- `public/index.html`
- `public/app.js`
- `public/styles.css`
- `scripts/build-static.mjs`
- `.github/workflows/pages.yml`
- `site/`
- `test/data-store.test.js`
- `test/frontend-contract.test.js`
- `/Users/hz/.codex/stock/lib/stock_common.py`
- `/Users/hz/.codex/stock/bin/backup_stock_history.py`

## 验证命令

```bash
npm run check
npm test
npm run build:static
git status --short
gh run list --repo HBicon/a-share-ops-console
curl -I https://hbicon.github.io/a-share-ops-console/
```
