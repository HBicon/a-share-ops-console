# 大A数据哨兵运行手册

## 启动前

1. 确认 Node.js 版本不低于 20。
2. 确认 `CODEX_STOCK_HOME` 指向大A运行目录，默认是 `~/.codex/stock`。
3. 确认当前用户拥有读取日志、快照、质量报告和研究目录的权限。

## 启动

```bash
npm start
```

默认地址：`http://127.0.0.1:4321`。

## 故障处理

| 现象 | 检查 | 禁止动作 |
| --- | --- | --- |
| 页面显示没有运行记录 | `CODEX_STOCK_HOME/logs` 是否存在 | 不要伪造日志 |
| 最近备份为 0 | 查看最近快照与失败日志 | 不要把 0 条当成空表清理 |
| 本地研究报告未显示 | 检查 `CODEX_STOCK_HOME/research/<股票代码>/` 下是否存在 `*_latest.json` | 不要伪造研究文件 |
| 页面显示旧格式待同步 | 等待下一次成功的大A日更生成新行动指引 | 不要手工修改快照材料绕过门禁 |
| 端口被占用 | 设置 `PORT=4322` 后重启 | 不要结束未知进程 |

## 发布前检查

```bash
npm run check
npm test
git status --short
```

检查仓库中不存在 `.env`、日志、股票快照、Token、Webhook 或 mcporter 配置。
