# 会话交接

更新时间：2026-12-07T18:19:50+08:00

## 当前目标

提供大A本机动态控制台、GitHub Pages 公网静态版，以及覆盖全部监控股票的统一个人研判明细。

## 项目现状

- 项目根目录：`/Users/hz/Documents/ChatGPT/定时技能/a-share-ops-console`
- 本机生产地址：`http://127.0.0.1:4321`
- 公网地址：`https://hbicon.github.io/a-share-ops-console/`
- 研判统一入口：`/stock/?code=<六位股票代码>`
- 默认数据目录：`~/.codex/stock`
- 页面只读取大A本地产物，不连接钉钉。
- 公网静态版由 `site/` 发布到 GitHub Pages。

## 已完成

- 行动队列所有记录新增“研判明细”入口。
- 研判页由单只样例改为股票代码驱动的统一页面。
- 当前为 70 只监控股票和 4 只补充研究股票生成 74 份研判 JSON。
- 研判包含五年财务、价格趋势、历史估值、条件化区间、证据门禁和来源边界。
- 数据不足时显示缺口；`001232` 仅展示 84 个真实交易日。
- 修复负值财务柱状图，银行和证券样本无 SVG 错误。
- 74 只研判页完成手机浏览器全量回归。
- 70 条行动队列记录分页入口全部验证。
- 静态站点桌面、手机、兼容跳转和行动队列点击链路完成验收。
- 自动测试 13 项全部通过。

## 关键决策

- 使用原生 Web 与 Node.js 同源只读 API。
- 不读取 `config/`，不连接钉钉，不包含写接口。
- GitHub Pages 发布前生成只读快照并替换本机绝对路径。
- 行动队列使用相对路径 `./stock/?code=<代码>`，兼容本机与 GitHub Pages 子路径。
- 个股页使用代码路由和独立 JSON，避免复制 74 份页面代码。
- `candidate` 或研究门禁未放行时，不生成仓位、目标价或确定性交易动作。
- 缺失数据保持为空并标注来源状态，不通过推断补齐。

## 未完成事项

- Git 提交、推送、Pages 部署和 LaunchAgent 安装目录同步尚未执行。
- 资金流及部分研究证据仍有真实数据缺口。

## 下一步

- 提交本轮变更并推送。
- 等待 GitHub Pages 部署，验证统一研判页面、JSON 和行动队列入口。
- 同步本机 LaunchAgent 安装目录并运行 `launchctl kickstart -k gui/$(id -u)/com.hbicon.a-share-ops-console`。

## 验证命令

```bash
npm run check
npm test
npm run build:static
curl -fsS http://127.0.0.1:4321/api/health
curl -fsS 'http://127.0.0.1:4321/stock/?code=000333'
curl -fsS 'https://hbicon.github.io/a-share-ops-console/stock/?code=000333'
```
