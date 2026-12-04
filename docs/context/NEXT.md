# 下一步

更新时间：2026-12-04

## 下一任务

- 提交代码并创建 GitHub 私有仓库 `HBicon/a-share-ops-console`。
- 检查 GitHub Actions 在 Node.js 20、22、24 上的运行结果。

## 验收标准

- 仓库不包含本地股票数据、日志、研究底稿、Token、Webhook 或 mcporter 配置。
- `npm run check` 与 `npm test` 全部通过。
- GitHub Actions 的三个 Node.js 版本全部通过。

## 相关文件

- `server/data-store.js`
- `server/index.js`
- `public/index.html`
- `public/app.js`
- `public/styles.css`
- `test/data-store.test.js`
- `test/frontend-contract.test.js`

## 验证命令

```bash
npm run check
npm test
git status --short
gh run list --repo HBicon/a-share-ops-console
```
