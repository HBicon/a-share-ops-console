# 下一步

更新时间：2026-12-08T11:10:00+08:00

## 下一任务

- 提交图表清晰度修复并发布 GitHub Pages。
- 发布后以 1 倍和 2 倍像素密度复核公网行情图、财务图与图例。
- 后续每次大A日更成功后执行 `npm run build:static` 并发布最新快照。
- 继续补齐资金流、年报证据、同业估值和经复核的估值假设。

## 验收标准

- `https://hbicon.github.io/a-share-ops-console/stock/?code=000333` 可访问并完成渲染。
- `https://hbicon.github.io/a-share-ops-console/stock/300308/` 可跳转到统一页面。
- 公网行动队列所有分页均显示“研判明细”入口。
- 公网页面显示“行动队列是唯一执行口径”，旧规则信号标记为不具执行权。
- `603298` 等持有管理股票的目标参照提醒不得出现“分批减仓”动作。
- 公网快照不包含本机路径、日志原文、Token、Webhook 或 mcporter 配置。
- 研判页侧栏图标为 20px，提示图标为 16–18px，描边为 2.2px。
- 1440px 与 390px 下图标清楚、文字对齐且无横向溢出。
- 手机图表 `viewBox` 宽度与容器宽度一致，不再使用固定 900px 画布整体缩放。
- 价格图、财务图、规模/回报切换和手机图例均清晰可读。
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
