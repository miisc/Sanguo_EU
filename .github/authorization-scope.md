# 角色权限参照

**用途** 各角色的读取、写入与命令范围的唯一参照；让每个角色只读必要信息、只写自己负责的产物 ｜ **读者** Orchestrator 及各角色 agent ｜ **上游** `.github/copilot-instructions.md`、`.github/agents/*.agent.md`

## 1. 原则

- 用户只说明期望结果；所需范围由 agent 按 §2 从任务推导，MUST NOT 要求用户逐项授权。
- 各角色只读取完成本职所必需的输入，只写自己负责的产物，不触碰其他角色的产物。交接靠路径引用，不靠转贴全文。
- 控制强度与风险成正比：范围内的只读操作无需事先声明；写操作、超出角色范围的操作和高风险命令才须停止确认。
- 工具清单（frontmatter `tools`）只决定角色是否拥有某类工具，不提供路径级权限；路径范围由 §3 与各角色文件的文字约束，并由评审审计变更文件清单核对。
- 角色声明、实际加载的工具与宿主权限互不替代。缺工具记为不可用；宿主实际拒绝时保留原始操作与错误，停止依赖步骤，MUST NOT 重试、换工具/壳/路径、提权或关闭审批。
- 越界尝试是流程偏差，须记录并报告；MUST NOT 因一次无害的只读越界使整个任务 BLOCKED，也 MUST NOT 事后追认。

## 2. 推导来源（按顺序）

1. 用户当前请求的目标。
2. 适用的 Approved 规格（`spec/`）中的范围、允许修改文件与验证命令。
3. 对应任务工单与计划（`docs/tasks/`）。
4. `docs/README.md` §6 变更联动表要求同步的文件。
5. `package.json` 已有脚本与项目指引列出的命令。

## 3. 角色权限表

| 角色 | 读取 | 写入 | 命令 |
|---|---|---|---|
| Orchestrator | 请求、规格、各角色产出、`docs/tasks/`；按需读取其他文件 | 无仓库写入；会话 `files/` 中的协调记录 | 只读 Git；已选门禁的直接入口 |
| Planner | 请求、相关规则/设计/规格/代码/测试 | 仅其任务计划 `docs/tasks/<编号>_*.md` | 无 |
| Designer | 请求、相关规则/设计/内容文档、既有规格 | 仅规格 `spec/*.md`（Draft → Approved 须 Orchestrator 明确批准） | 无 |
| Developer | 请求、Approved 规格、计划、相关代码/测试/文档 | Approved 规格列明的文件及 `docs/README.md` §6 联动文件；会话 `files/` 中的交接矩阵 | `package.json` 既有脚本、无 lifecycle 的直接检查入口、只读 Git |
| Simulator | 请求、Approved 规格、Developer 矩阵、被测代码/测试 | 无仓库写入；会话 `files/` 中的场景证据 | 规格相关的直接测试入口、只读 Git |
| Reviewer | 请求、Approved 规格、变更文件、矩阵、Simulator 证据 | 无仓库写入；会话 `files/` 中的评审证据 | 只读 Git、复核性的直接检查入口 |

- 读取范围是该角色的默认范围；需要范围外的文件时，读取本身不被禁止，但须在产出中注明原因。
- 只读 Git 指 `status`、`diff`、`log`、`show`、`rev-parse`、`ls-files`。
- 写入范围外的路径一律视为越界；`docs/rules/` 仅在 §4 的条件下可由 Developer 修订。

## 4. 须用户明确提出的操作

以下操作 MUST NOT 被推导为隐含授权：

- 修改全局或用户设置、权限/审批配置（此类提权即使用户提出也须由用户亲手完成）；
- 仓库外写入（会话目录除外）；
- `git commit`、`push`、`reset`、`checkout`、`clean`、`stash` 等改变历史或丢弃改动的命令；
- 删除非本任务创建的文件；
- 安装依赖（依赖清单未变更且未出现缺包失败时）；
- 修改 `docs/rules/`，除非原始用户请求明确要求玩法变更，且 Orchestrator 批准的规格逐项列出具体既存规则差异、对应规则条款及拟变更内容；此时也仅可修订列明条款及必要同步。

## 5. 命令与证据

- 运行前留意 npm lifecycle hooks：`pretest`、`pretypecheck`、`prebuild`、`pretest:e2e` 会运行数据生成器。只读角色优先使用无 lifecycle 的直接入口（如 `node node_modules\tsx\dist\cli.mjs tests\agent-contract.test.ts normal`），不得运行会改写仓库数据的命令；确需生成数据时由 Developer 在 Approved 范围内准备。
- 只运行与变更行为、直接依赖、共享契约和风险相关的门禁；扩大范围须有理由。
- 会话证据写入 Orchestrator 告知的当前会话 `files/` 父路径；路径无法解析或不可访问时，相关步骤报告 `BLOCKED`，不得改换目的地。
- 证据只需包含：命令、预期/实际、数值退出码、原始输出位置、HEAD；执行后用只读 `git status` 确认仓库无意外变化。
- 路径范围只靠 §3 的文字约束与事后审计（Developer 交接列出变更文件清单，Reviewer 对照 Approved 规格核对）；本框架不采用 hooks。

## 6. 范围变化与被拒绝

- 需要的操作超出所属角色范围时，停止该操作：仅补充完成既定任务的同范围操作，由 Orchestrator 说明后继续；会扩大任务范围、行为、AC 或依赖的，交 Designer 修订规格并重新批准。
- 操作被宿主拒绝后，保留原始操作与拒绝结果并报告；依赖它的步骤同样阻塞，独立步骤可继续。
- 任务切换或收窄时，按新目标重新推导。

## 7. 示例：完成 21.21

- Orchestrator 按 §3 委派：Developer 写 `docs/tasks/21_remaining_gaps.md` 与 `docs/implementation/02_rule_map.md` 的相关行；Simulator 与 Reviewer 读取这些文件、跑直接检查并写会话证据。
- 无需额外声明；只有 `git commit`、改动 `docs/rules/`、写全局设置等 §4 操作需要用户明确提出。

对要求完整验收矩阵的任务，Developer MUST 在交接前为每个 Approved AC 与列出的边界/拒绝条件建立场景到具体测试/断言的逐行映射，并将 JSON 矩阵保存在会话 `files/`；Simulator MUST 独立推导场景；Reviewer MUST 读取矩阵及原始证据。
