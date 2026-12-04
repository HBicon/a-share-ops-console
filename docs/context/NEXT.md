# 下一步

更新时间：2026-12-04

## 下一任务

- 后续大A数据日更成功后，执行 `npm run build:static` 并提交更新后的 `site/`。
- 保持本机动态版与公网快照版并行验证。

## 验收标准

- 公网快照不包含本机绝对路径、日志原文、Token、Webhook 或 mcporter 配置。
- 公网地址 `https://hbicon.github.io/a-share-ops-console/` 可返回页面和静态 JSON。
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

## 验证命令

```bash
npm run check
npm test
npm run build:static
git status --short
gh run list --repo HBicon/a-share-ops-console
curl -I https://hbicon.github.io/a-share-ops-console/
```
