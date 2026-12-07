# 下一步

更新时间：2026-12-07T18:19:50+08:00

## 下一任务

- 提交并推送统一研判明细与行动队列入口。
- 等待 GitHub Pages 部署并验证 74 个静态研判 JSON。
- 同步 `/Users/hz/Library/Application Support/a-share-ops-console` 并重启本机 LaunchAgent。
- 后续每次大A日更成功后执行 `npm run build:static`，提交快照并发布。

## 验收标准

- `https://hbicon.github.io/a-share-ops-console/stock/?code=000333` 可访问并完成渲染。
- `https://hbicon.github.io/a-share-ops-console/stock/300308/` 可跳转到统一页面。
- 公网行动队列所有分页均显示“研判明细”入口。
- 公网快照不包含本机路径、日志原文、Token、Webhook 或 mcporter 配置。
- `npm run check` 与 `npm test` 全部通过。
- GitHub Actions 的 CI 与 Pages 部署均成功。

## 相关文件

- `public/app.js`
- `public/stock/index.html`
- `public/stock/app.js`
- `public/stock/styles.css`
- `public/stock/data/`
- `scripts/build-stock-research-reports.mjs`
- `scripts/build-static.mjs`
- `site/stock/`
- `test/frontend-contract.test.js`
- `.github/workflows/pages.yml`

## 验证命令

```bash
npm run check
npm test
npm run build:static
git status --short
gh run list --repo HBicon/a-share-ops-console
curl -I 'https://hbicon.github.io/a-share-ops-console/stock/?code=000333'
curl -I https://hbicon.github.io/a-share-ops-console/stock/data/000333.json
```
