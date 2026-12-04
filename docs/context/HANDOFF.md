# 会话交接

更新时间：2026-12-04

## 当前目标

已完成大A本地产物网页控制台，并将代码发布到 GitHub 私有仓库。

## 项目现状

- 项目根目录：`/Users/hz/Documents/ChatGPT/定时技能/a-share-ops-console`
- 本机地址：`http://127.0.0.1:4321`
- 默认数据目录：`~/.codex/stock`
- 页面只读取大A本地产物，不连接钉钉。

## 已完成

- 运行总览、失败诊断、运行历史、数据源覆盖、监控股票、研究覆盖和质量门禁。
- 个股详情展示分析、联合决策、趋势和年报证据文件状态。
- 桌面表格与移动端卡片两种布局。
- 涨跌金额、当日涨幅和中文趋势标签。
- 9 项自动测试和真实数据桌面/移动端截图验收。

## 关键决策

- 使用原生 Web 与 Node.js 同源只读 API。
- 不读取 `config/`，不连接钉钉，不包含任何写接口。
- GitHub 只发布代码，不发布运行数据。

## 未完成事项

- 创建私有 GitHub 仓库并确认 CI。

## 下一步

- 提交初始代码，推送仓库，检查 GitHub Actions。
- 后续可从 `NEXT.md` 继续演进。

## 验证命令

```bash
npm run check
npm test
CODEX_STOCK_HOME="$HOME/.codex/stock" npm start
curl -fsS http://127.0.0.1:4321/api/health
```
