# 任务：多 Agent 框架精简

**用途** 记录多 Agent 框架从“证据审计”转向“结构化完成清单”的范围与结果 ｜ **读者** 框架维护者、Orchestrator 及各角色 agent ｜ **上游** `.github/copilot-instructions.md`、`.github/authorization-scope.md`、`spec/README.md`

## 0. 基本信息

- 负责人：框架维护者；状态：已完成。
- 范围只含 `.github/`、`tests/agent-contract*`、`tests/test-harness.ts`、`docs/tasks/00_task_template.md`、`spec/README.md` 与本记录；不涉及游戏代码、`docs/rules/`、全局设置与依赖。

## 1. 追踪 ID

- 规则 ID / 交互 ID / 动作 ID / 流程 ID：`N/A`，纯框架任务，不涉及玩法。

## 2. 背景与目标

- 旧框架的重点是证明“已运行的东西有记录”：规格哈希、工作区指纹、逐条命令声明、会话目录证据和 Simulator/Reviewer 交接。`21.02` 中代码与测试基本完成，却因 Reviewer 读不到另一个 agent 写在会话目录里的证据而 `BLOCKED`。
- 新目标：agent 根据用户的简短描述自主完成任务，并且在需求仍有未实现部分时不会自认为完成。

## 3. 实施结果

| 序号 | 变更 | 影响文件 |
|---|---|---|
| 1 | 角色由 6 个减为 4 个：Orchestrator、Designer、Developer、Verifier；Planner 并入 Orchestrator/Designer，Simulator 与 Reviewer 合并为 Verifier | `.github/agents/*.agent.md` |
| 2 | 结构化完成清单 `spec/<task>.checklist.json`：每项有出处、可判定结果、层级、依赖与状态；全部 `verified` 才算完成 | `spec/README.md`、`.github/copilot-instructions.md` |
| 3 | Verifier 先找清单漏项再逐项核实；按 `layer` 分逻辑与 UI 两个实例；证据写在清单内，不依赖跨 agent 文件 | `.github/agents/verifier.agent.md` |
| 4 | 缺口驱动循环替代“两轮修正后 BLOCKED”：同一项连续两次修正仍为 `gap` 才停止 | `.github/copilot-instructions.md`、`.github/agents/orchestrator.agent.md` |
| 5 | 权限只约束写操作；删除哈希、指纹、逐条命令声明、会话证据路径预检 | `.github/authorization-scope.md` |
| 6 | 测试少而准：`TEST_FILTER` 定向运行；收尾各门禁最多一次；无关失败记录但不阻塞 | `tests/test-harness.ts`、`.github/copilot-instructions.md` |
| 7 | 契约测试缩为 4 个：角色文件一致、拒绝违规角色、仓库清单结构、清单校验规则 | `tests/agent-contract.ts`、`tests/agent-contract.test.ts` |

## 4. 边界

- 旧 Approved 规格与历史任务记录中的 Simulator/Reviewer 表述作为历史保留，不改写。
- 清单校验只检查结构；行为是否正确由 Verifier 判断。
- 路径范围靠文字约束和核查时对照 `git status`，不采用 hooks 或沙箱。

## 5. 验证

- `npx tsx tests/agent-contract.test.ts`：框架契约与清单校验。
- `npx tsc --noEmit`：类型检查。
