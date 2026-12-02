# 任务：多 Agent 框架权限与上下文精简

**用途** 记录框架权限与上下文精简的实施范围、已落地项与剩余项 ｜ **读者** 框架维护者、Orchestrator 及各角色 agent ｜ **上游** `.github/copilot-instructions.md`、`.github/authorization-scope.md`、`spec/orchestrator-three-step-simplification.md`

## 0. 基本信息

- 负责人：框架维护者；目标分支：执行时确定；状态：执行中。
- 范围只含 `.github/`、`tests/agent-contract*`、`docs/tasks/00_task_template.md`、`spec/README.md` 与本计划；不涉及游戏代码、`docs/rules/`、全局设置与依赖。

## 1. 追踪 ID

- 规则 ID / 交互 ID / 动作 ID / 流程 ID：`N/A`，纯框架/流程任务，不涉及玩法。

## 2. 需求边界

- In-Scope：
  1. 权限单一来源：`.github/authorization-scope.md` 的角色权限表是读取/写入/命令范围的唯一参照，各角色文件与根指引引用它。
  2. 上下文与交接精简：各角色只读必要输入、只写自有产物；去掉逐命令声明、全量指纹、捕获自检等仪式，改为风险比例控制。
  3. Planner 可写自己的计划到 `docs/tasks/`；契约同步为 `task-plan-only`。
- Non-Goals：引入路径沙箱；修改用户或全局设置；关闭审批；改动游戏规则或代码。
- 依赖前提：`docs/README.md` §3 索引、§6 联动表。

## 3. 实施任务

| 序号 | 任务 | 影响文件 | 状态 |
|---|---|---|---|
| 1 | 角色权限表与风险比例原则 | `.github/authorization-scope.md` | 已完成 |
| 2 | 根指引与各角色文件移除仪式、引用权限表 | `.github/copilot-instructions.md`、`.github/agents/*.agent.md` | 已完成 |
| 3 | Planner 获得 `edit` 并限定为任务计划 | `.github/agents/planner.agent.md` | 已完成 |
| 4 | 契约与测试同步（Planner、策略值、证据字段） | `tests/agent-contract.ts`、`tests/agent-contract.test.ts` | 已完成 |
| 5 | 模板、规格说明与索引同步 | `docs/tasks/00_task_template.md`、`spec/README.md`、`docs/README.md` §3 | 已完成 |
| 6 | 不采用 hooks；路径范围只靠文字约束与事后审计（用户决定） | — | 已取消 |

## 4. 风险与边界

- 工具清单只管角色是否拥有某类工具，路径级约束靠权限表文字与评审审计，不是沙箱。
- hooks 不采用；路径范围靠文字约束与评审审计，不是沙箱。
- 声明 `edit` 不等于子会话实际加载该工具；Planner 子会话缺写工具时，计划只能由具备写入能力的调用环境产出，不得用 shell 变通。
- 旧 Approved 规格（`spec/framework-permission-boundaries.md` 等）不修改；本次只替换通用默认要求。

## 5. 测试与门禁

- `node node_modules\tsx\dist\cli.mjs tests\agent-contract.test.ts normal` 与 `... rejection`：覆盖契约字段、frontmatter 工具与策略一致性。
- 默认不运行 `npm test` / `npm run typecheck`（其 `pre*` 钩子会运行数据生成器，且本任务不改应用代码）。没有 lint 脚本。
- 契约测试不解析权限表等散文文件，评审须直接阅读。

## 6. 完成定义

- 契约正常与拒绝两组测试通过；`docs/README.md` §3 含本计划条目。
- 权限表、根指引与各角色文件在读取/写入/命令范围上互不矛盾；不再要求逐命令声明、全量指纹或捕获自检。
- 路径范围由文字约束与评审审计保证，无硬性拦截。
