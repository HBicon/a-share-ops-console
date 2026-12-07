# 下一步

更新时间：2026-12-07T17:35:00+08:00

## 下一任务

- 提交并发布中际旭创个人研判页，验证 GitHub Pages 新地址。
- 后续大A日更成功后，先重建个股报表数据，再发布 `site/` 静态快照。
- 若需要形成内部价值区间，先补齐 2021—2025 法定年报证据、固定同业池、两种估值模型和组合风险预算。

## 验收标准

- 公网快照不包含本机绝对路径、日志原文、Token、Webhook 或 mcporter 配置。
- 公网地址 `https://hbicon.github.io/a-share-ops-console/stock/300308/` 可返回页面、脚本、样式和静态 JSON。
- 2026-12-07 线上 `dashboard.json` 已验证为当天快照，最近备份 70 条。
- `npm run check` 与 `npm test` 全部通过。
- CI 与 Pages 部署工作流全部通过。

## 相关文件

- `server/data-store.js`
- `server/index.js`
- `public/index.html`
- `public/app.js`
- `public/styles.css`
- `public/stock/300308/`
- `scripts/build-static.mjs`
- `scripts/build-300308-report.mjs`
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
playwright screenshot --channel chrome --viewport-size "1440,1000" --full-page http://127.0.0.1:4322/stock/300308/ work/qa/300308-desktop.png
git status --short
gh run list --repo HBicon/a-share-ops-console
curl -I https://hbicon.github.io/a-share-ops-console/stock/300308/
curl -I https://hbicon.github.io/a-share-ops-console/stock/300308/data.json
```
