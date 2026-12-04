# 技术决策

只保留当前仍然有效的决策；替换旧决策时写明被哪项新决策替代。

## 2026-12-04：只读取大A本地产物

- 决策：网页数据源固定为大A本地的 `logs/`、`data/stock_history/`、`state/` 和 `research/` 文件。
- 原因：用户明确要求直接展示大A技能数据，钉钉表单仅参考信息组织方式。
- 影响：页面没有钉钉直连、登录、写表和消息推送；数据时效取决于大A本地日更产物。
- 相关文件：`server/data-store.js`、README.md

## 2026-12-04：使用原生 Web 与 Node.js 同源只读 API

- 决策：前端使用 HTML/CSS/JS，后端使用 Node.js 读取本机文件并提供只读 API。
- 原因：个人本机工具不需要前端构建链或数据库，降低依赖和部署复杂度。
- 影响：需要本机运行 Node.js；GitHub Pages 只能发布代码说明，不能替代完整本地运行。
- 相关文件：`server/index.js`、`public/`、package.json

## 2026-12-04：移动端使用股票卡片

- 决策：桌面保留表格，560px 以下把每只股票渲染为双列信息卡片。
- 原因：横向表格会隐藏研究覆盖、趋势和行动队列，无法满足手机快速决策。
- 影响：桌面信息密度和移动端可读性分别优化。
- 相关文件：`public/app.js`、`public/styles.css`

## 2026-12-04：GitHub Pages 使用公开发布快照

- 决策：仓库公开发布；GitHub Pages 只部署 `site/` 中生成后的只读快照。
- 原因：用户要求可直接访问的公网链接，而浏览器无法通过公网访问本机 `~/.codex/stock`。
- 影响：公网数据是发布时快照，不会自动更新；本机绝对路径在构建时替换为占位符。
- 相关文件：`scripts/build-static.mjs`、`.github/workflows/pages.yml`、README.md
