
<!-- BEGIN CODEX CONTEXT CONTINUITY -->
## 项目上下文持续管理（自动执行）

本项目使用 `docs/context/` 保存跨会话状态。处理需要持续迭代的开发任务时，按以下规则自动执行，不需要用户提醒：

1. 开始任务前运行 `./scripts/context-brief`，读取当前目标、决策、下一步和 Git 状态。
2. 使用 `rg` 定位代码，只读取完成任务所需的文件；大型日志和临时分析放入 `work/`。
3. 每完成一个可验收子任务，更新 `docs/context/CURRENT.md` 和 `NEXT.md`。
4. 新增或改变技术决策时，更新 `DECISIONS.md` 并记录原因和影响。
5. 最终回复前更新交接文档并运行 `./scripts/context-close`；检查失败时先修正。
6. 阶段完成、上下文接近上限或准备切换方向时，重写 `HANDOFF.md`，使其可直接启动新会话。
7. 上下文文档只保留当前有效信息，历史细节通过 Git 提交记录追溯；不得写入密钥和大段原始日志。

如果当前环境不能直接创建新会话，准备好 `HANDOFF.md` 后提示用户可以新开会话继续。
<!-- END CODEX CONTEXT CONTINUITY -->
