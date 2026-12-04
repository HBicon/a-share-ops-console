# 下一步

更新时间：2026-12-04

## 下一任务

- 将仓库切换为公开并部署 GitHub Pages。
- 验证公网页面和 `site/data/` 资源可从外网读取。

## 验收标准

- 公网快照不包含本机绝对路径、日志原文、Token、Webhook 或 mcporter 配置。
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
- `test/data-store.test.js`
- `test/frontend-contract.test.js`

## 验证命令

```bash
npm run check
npm test
npm run build:static
git status --short
gh run list --repo HBicon/a-share-ops-console
```
