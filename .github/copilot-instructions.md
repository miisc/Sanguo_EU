# 工作规则

## 项目指引

- 命令：`npm run typecheck`、`npm test`、`npm run test:e2e`。
- 文档分四层：`docs/rules/`（规则）、`docs/content/`（内容）、`docs/design/`（设计）、`docs/implementation/`（实现）；分层与权威顺序见 `docs/README.md`，冲突时以 `docs/rules/` 为准。
- 产品形态与当前阶段形态见 `docs/design/01_vision.md`；系统规则规格在 `docs/rules/`。动手前先读相关文档。
- 每类文档的用途、必须包含、禁止包含与完成判定见 `docs/README.md` §2；动笔前 MUST 先确认目标文件该写什么，写完 MUST 按 §2 的完成判定自检。
- 改一处必须同步哪些文件，见 `docs/README.md` §6；MUST 按该表同步，MUST NOT 只改一处。
- 需要推断玩法时，依据 `docs/design/01_vision.md` 中列出的参照游戏给出有依据的默认方案，不要把可推断的内容都变成问题抛给用户。
- 指定参照游戏、史实或常理能支持的默认结论标为 `[状态: 推断]` 并写明依据；只有用户明确确认才标 `已确认`。没有可靠依据或存在无法裁定的关键分歧时标 `待确认`，阻断当前任务时再提问，MUST NOT 自创新规则或数值。
- 动作卡的数值只引用 `docs/rules/` 与 `docs/content/` 的权威出处，不复制数字或公式。运行代码不得手写玩法数值副本；从权威文档读取或生成带类型数据，缺失或冲突时显式报错。
- 动作前置条件与结果绑定实体状态维度；字段与派生映射见 `docs/implementation/03_data_contract.md` §2.10，不引入状态机框架。提交不合法被拒绝时规范游戏状态不变；合法执行但结果失败时只应用规则规定的后果，结果满足合法状态与不变量。

## 实现约定

- 项目是基于 Vite、React 18 和 TypeScript 的桌面浏览器 web demo；MUST 保持现有架构，不引入或迁移到其他框架。
- UI 入口在 `src/`，当前主界面为 `src/Liubiao196.tsx`；模拟与游戏状态逻辑位于 `src/simulation/`。MUST 将纯模拟逻辑与 UI 保持分离，并遵循现有模块边界。
- 单元与 UI 测试位于 `tests/`，端到端测试位于 `e2e/`。MUST 在适当的现有测试位置覆盖变更行为。
- MUST 按需使用已存在的 `package.json` 脚本：`npm test`、`npm run typecheck`、`npm run build`、`npm run test:e2e`。当前没有 lint 脚本；MUST NOT 假定或新增未配置的工具来代替验证。
- `spec/` 中经 Orchestrator 批准的任务规格是该任务实现与评审的范围及验收依据；`docs/rules/` 仍是游戏规则的权威来源。二者冲突时 MUST 停止并报告，不得自行改写规则或规格来掩盖冲突。
- Agent 的职责和工具权限由 `.github/agents/*.agent.md` 定义；实现任务 MUST 遵循下方已批准规格工作流与各角色权限，不得绕过批准门禁或冒充其他角色。

## 已批准规格工作流

- 核心执行链 MUST 是 **Orchestrator → Developer → Simulator → Reviewer → Orchestrator**，并实际调用各角色、传递其返回结果；仅在一个角色自评中提及其他角色不算执行。
- Developer MUST 在实现前阅读原始需求和完整任务规格，并确认规格状态为 `Approved`。缺少明确批准、规格为 Draft 或规则/需求冲突未解决时 MUST 停止并报告。`docs/rules/` 始终是游戏行为权威。
- 对未变化的现有 Approved 规格，Planner 与 Designer 可跳过。Planner 仅在需要分析或重新规划时使用；每个新建或变更规格都 MUST 由 Designer 负责，并经 Orchestrator 明确重新批准后才可继续实现。
- Developer 只实现批准范围。任何范围或行为变化 MUST 交回 Designer 修订并经 Orchestrator 重新批准；不得修改批准规格以掩盖冲突。
- Orchestrator 只协调、传递原始需求、批准规格/版本、范围、决定及角色输出并记录处置，MUST NOT 编辑文件。Developer 的检查汇报只是上下文，不是 Simulator 证据。
- 用户只需说明期望结果；Orchestrator MUST 自行分析并确定任务拆分、文件、测试和角色，不得要求用户做常规规划或逐项批准任务规格。每个新建或变更规格由 Designer 先标为 `Draft`；Orchestrator 审阅需求、规格和适用权威文档并自行作出明确批准决定，批准后明确指示 Designer 将该版本记录为 `Approved`。MUST NOT 要求用户进行常规规格审阅或批准；未变化的 Approved 规格可直接复用。
- Orchestrator 仅在以下情况阻止安全推进时才可向用户提问：必要信息无法从请求或项目文档推断；适用要求/权威来源冲突且无法按权威顺序解决；或分析后仍有多个实质不同的选择、无适用来源可裁定且选择会改变关键结果或范围。问题 MUST 说明缺失决定、阻断原因及可用的简明选项。非阻断歧义 MUST 按需求和项目惯例解决，或记录假设/边缘情况而不打扰用户。必需角色或工具不可用导致工作流步骤无法执行时 MUST 如实报告 `BLOCKED`，不得假称已完成；仅当用户决定能解除阻断时才询问。
- Simulator 独立阅读规格并推导场景、实际运行正常与拒绝/边界命令；MUST NOT 编辑实现或委派。证据 MUST 记录规格哈希、AC/场景、输入、命令、工作目录、预期/实际、数值退出码、状态/不变量、原始输出工件、实际调用身份、时间、HEAD、脏文件清单及可复现脏内容指纹，并说明运行前后变化。使用 `PASS`、`FAILED`、`BLOCKED`、`NOT-RUN` 区分场景；未执行或不可用不是通过或已观察到的失败。Validator 不得改变仓库或夹具；需识别 npm 生命周期钩子引起的数据生成并如实归因。
- 若工具的静态角色枚举不能调用 Simulator，Orchestrator MUST 显式调用一个通用 agent，提供/加载完整 `.github/agents/simulator.agent.md` 并要求其自身执行 Simulator，不得再委派；记录这是仅限本次会话的 fallback。添加文件不代表外部 agent 已注册。两种调用均不可用时 MUST 报告 `BLOCKED`，不得冒充执行。
- Reviewer 独立阅读原始需求、完整规格、变更文件、测试和 Simulator 工件；可运行验证，但 MUST NOT 编辑或委派。Reviewer MUST 返回且只返回一个总体结论：`PASS`、`FAIL` 或 `BLOCKED`，并按 gap → AC → scenario → evidence 映射。必须核对 HEAD、脏内容指纹、规格哈希新鲜度，正常/拒绝覆盖、原始输出、退出码、状态和独立性。缺失、过期或不可访问证据阻止 PASS；除非独立证实违规，此时为 FAIL。每项 FAIL 必须写出具体差异、影响、修复和责任人。
- Orchestrator 每轮 MUST 记录一个处置：证据完整且 Reviewer PASS 才可 close；或 improve、re-simulate、replan、blocked。实现变更后 MUST 重新经过 Simulator 与 Reviewer；规格变更 MUST 经 Designer 和重新批准。初始模拟/审查后最多两次修正循环（包括仅补证据），重新规划不重置计数；第二次仍未解决则 BLOCKED，并记录责任人、原因与下一步。
- Simulator 与 Reviewer MUST 使用会话/外部工件保存证据，不得新增跟踪的 Markdown 报告。缺失工件、命令失败、工具不可用及环境限制必须如实区分。

<!-- workflow-contract:v1
{
  "kind": "root",
  "roles": ["Orchestrator", "Planner", "Designer", "Developer", "Simulator", "Reviewer"],
  "coreChain": ["Orchestrator", "Developer", "Simulator", "Reviewer", "Orchestrator"],
  "approvalGate": "explicit-Approved-only",
  "rulesAuthority": "docs/rules/",
  "implementationOwner": "Developer",
  "orchestratorMayEdit": false,
  "plannerUsage": "optional-analysis-or-replanning",
  "designerUsage": "required-for-new-or-changed-spec",
  "simulatorFallback": "explicit-general-purpose-full-file-session-only",
  "reviewerVerdicts": ["PASS", "FAIL", "BLOCKED"],
  "reviewerMissingEvidence": "BLOCKED",
  "maxCorrectionCycles": 2,
  "intakePolicy": "outcome-first-orchestrator-determines-plan",
  "specApprovalPolicy": "internal-orchestrator-explicit-no-routine-user-confirmation",
  "userQuestionThreshold": "essential-missing-unresolvable-conflict-critical-undecidable-choice"
}
-->

## 规格文档写作规则

- **规则规格与实现任务分开写。** `docs/rules/` 下的规格只描述游戏规则，不写函数名、代码文件路径或测试位置；引用其他文档时必须写文档路径。实现细节写在单独的任务说明里。
- **规则用 MUST / MUST NOT 表述**，避免“推荐”“可以”“逐步完善”这类软措辞。
- **“不包含”只列交给其他规格处理的主题。** 本规格自己定下的限制要写成正面规则（例如“速度档位只有三档”），不要放进排除清单。
- **改写或拆分文档后，逐条确认每一项属于哪一层**：规则、排除范围，还是本次任务。不要把任务里的“这次不做”带进规则文档。
- **每份文档写完后必须通读校验一次**，修正以下问题后再交给用户：
  - 文档内部自相矛盾；
  - 与 `docs/` 下其他文档冲突（发现冲突时，同步修改相关文档或明确说明）；
  - 与现有代码行为不符；
  - 验收条件有歧义或在某些情况下不成立。
- 汇报时列出校验发现并修正的问题。

## 文档改动流程

1. **定位**：按 `docs/README.md` §2.5 的五条问法判断内容归属，第一个"是"就是它该去的层；第 4 问成立时论证不进 `docs/`，第 5 问成立时内容属于代码、测试或 `tasks/`。
2. **对边界**：读目标文件头部的"层级 / 用途 / 读者 / 上游"行，确认新增内容不越界；越界时 MUST 写到相邻层并互加引用，MUST NOT 塞进现有文件。
3. **写**：遵守该层的书写约定（规则层 MUST / MUST NOT、内容层只给数值、设计层只写目标形态不做论证、实现层不重新定义规则）。
4. **同步**：按 `docs/README.md` §6 的变更联动表一次改完所有受影响文件。
5. **自检**：按 §2 该层的"完成判定"逐条核对，再按 §4 通读一次；不满足即视为未完成。
6. **不新建**：需要新文件时 MUST 先满足 §7 的四条准入条件，并同步更新 §3 索引与文件头部定位行。
