# 会话交接

更新时间：2026-12-04

## 当前目标

提供大A本机动态控制台与 GitHub Pages 公网静态版。

## 项目现状

- 项目根目录：`/Users/hz/Documents/ChatGPT/定时技能/a-share-ops-console`
- 本机地址：`http://127.0.0.1:4321`
- 公网地址：`https://hbicon.github.io/a-share-ops-console/`
- 默认数据目录：`~/.codex/stock`
- 页面只读取大A本地产物，不连接钉钉。
- 公网静态版由 `site/` 发布到 GitHub Pages。

## 已完成

- 运行总览、失败诊断、运行历史、数据源覆盖、监控股票、研究覆盖和质量门禁。
- 个股详情展示分析、联合决策、趋势和年报证据文件状态。
- 桌面表格与移动端卡片两种布局。
- 涨跌金额、当日涨幅和中文趋势标签。
- 9 项自动测试和真实数据桌面/移动端截图验收。
- 静态快照构建、脱敏、Pages 工作流和子路径布局验收。
- GitHub Pages 线上页面与静态 JSON 资源已通过 HTTP 200 和截图验收。
- 已按用户反馈重做视觉，页面调整为暖白研究终端。
- 已按产品大师的看板设计原则重构首屏指标、队列筛选、运行记录和公开快照交互。
- 手机端运行记录已由横向表格改为完整卡片。

## 关键决策

- 使用原生 Web 与 Node.js 同源只读 API。
- 不读取 `config/`，不连接钉钉，不包含任何写接口。
- GitHub Pages 发布前生成只读快照并替换本机绝对路径。
- UI 采用暖白背景、深绿侧栏和编辑式金融研究风格。
- 首屏优先展示监控规模、预警、研究闭环与质量门禁；运行状态在下钻区域展示。
- 行动队列按钮、导航高亮和静态快照按钮均使用真实交互状态。

## 未完成事项

- 当前没有阻塞项。

## 下一步

- 公网版本已发布，可直接使用上述 Pages 地址。
- 更新大A数据后执行 `npm run build:static` 并提交 `site/`。

## 验证命令

```bash
npm run check
npm test
npm run build:static
CODEX_STOCK_HOME="$HOME/.codex/stock" npm start
curl -fsS http://127.0.0.1:4321/api/health
```
