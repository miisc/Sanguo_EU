# Developer 的权威规则先行门槛

- **状态：Approved**
- **来源需求：**用户明确授权的流程政策：“原始请求明确要求改变玩法、且 Orchestrator 已批准的规格列明具体规则变更时，Developer 才可先更新对应的权威规则，再实现批准范围；不得自行创规则、扩范围或绕过审批。其他限制保持不变。”
- **背景：**已批准任务 `spec/governor-auto-development-speed-3x.md` 要求实现前先更新 `docs/rules/01_time.md` 与 `docs/rules/03_economy.md` 中列明的条款；现行 Developer 合约对修改游戏规则的全面禁止阻断了该顺序。
- **范围：**仅定义 Developer 在满足严格前置条件时更新权威游戏规则的流程例外，并要求相关流程文件保持一致。此规格本身不修改游戏规则、不批准任何规则变更，也不授权实现该背景任务。

## 1. 要求

1. 只有同时满足以下条件，Developer 才可在实现前更新 `docs/rules/`：
   - 原始用户请求明确要求改变玩法；
   - Orchestrator 已明确批准的该任务规格，列出具体规则变更及对应的权威规则范围。
2. 规则编辑仅限批准规格列明的规则变更及其必要条款；`docs/README.md` §6 要求的同步仍适用，且 MUST 限于该批准变更所必需的同步。Developer MUST 先完成规则更新，再实现该规格批准的范围。
3. Developer MUST NOT 推断或创设未列明的规则、扩大规则或实现范围、把任务规格当作规则权威、修改批准规格以掩盖冲突，或绕过 Orchestrator 的明确批准及既有授权声明。
4. 发生规则差异时，Developer 仅可先修订 Orchestrator 明确批准的任务规格中逐项列明的、与原始用户需求一致的既存权威规则条款；此规则先行编辑不构成对实现的授权。Developer MUST NOT 以“冲突”为由自行裁定、改动未列明条款或扩大批准变更。原始用户请求必须明确要求玩法变更，且批准规格必须明确列出对应的具体规则变更；否则 Developer MUST 停止并报告 Orchestrator。
5. Developer MUST 在上述列明条款修订完成后、开始实现前，复核原始用户请求、完整 Approved 规格及当前权威规则，确认列明的规则变更已落入 `docs/rules/` 且不再存在未解决冲突。发现额外/未列明差异、歧义，或无法与原始用户请求及获批列明变更协调的冲突时，Developer MUST 停止受影响的规则编辑与实现并报告 Orchestrator；MUST NOT 自行改写需求或规格、推断新规则或继续实现。
6. 除上述严格限定的规则先行步骤外，Developer 的既有角色权限、Approved 门槛、任务范围、授权范围推导、同步义务及 Simulator/Reviewer 职责边界均保持不变。此例外不允许修改本规格未授权的规则、实现、测试或权限配置。

## 2. 影响范围与不适用项

- **目标：**`.github/agents/developer.agent.md` 的角色合约；同步检查 `.github/copilot-instructions.md`、`.github/authorization-scope.md`、`docs/tasks/00_task_template.md`、`spec/README.md` 及 `tests/agent-contract.ts`、`tests/agent-contract.test.ts`，仅修改维持政策一致与可验证所必需的内容。Developer 的 `workflow-contract:v1` 元数据 MUST 包含稳定字段 `authoritativeRuleUpdateGate`，值 MUST 精确为 `explicit-gameplay-request-and-approved-listed-rule-differences-only`；`tests/agent-contract.ts` MUST 将该字段和值列为 Developer 必需契约，`tests/agent-contract.test.ts` MUST 覆盖其正常校验及缺失/弱化时的拒绝。
- **相关约束：**`docs/README.md` §1–§2、§6–§7；`docs/rules/` 仍是唯一游戏规则权威。流程/agent 门禁变更的同步范围依 `docs/README.md` §6。
- **UI：Not applicable。**本任务只调整角色流程，不改变玩家界面。
- **数据/状态：Not applicable。**不改变游戏状态、存档或运行数据。
- **玩法及游戏规则：Not applicable（本任务）。**目标是规约未来受限的规则编辑流程；本任务不改变任何玩法规则，也不授权修改 `docs/rules/`。Gameplay 规则修改只有在第 1 节双重前置条件满足时，才属于未来具体任务。
- **游戏 ID / R、UI、A、F 追踪：Not applicable。**不新增游戏规则、交互、动作或流程 ID；不要求更新玩法映射。

## 3. 验收标准与具体测试用例

| AC | 可判定标准 | 测试用例 |
|---|---|---|
| AC-1 | 规则编辑的许可必须要求“原始请求明确要求玩法变更”与“Orchestrator 已批准规格列明具体规则变更”同时成立；仅有 Approved 任务规格不充分。 | TC-1：两条件均成立时，确认仅先编辑规格列明的权威规则范围，完成必要同步后才实现批准范围。TC-2：规格 Approved 但原始请求未要求玩法变更，Developer 不得编辑规则或继续依赖该编辑的实现。 |
| AC-2 | 仅当原始用户请求明确要求玩法变更、且 Orchestrator Approved 规格逐项列出具体的既存规则差异和对应规则条款时，Developer 才可先修订这些列明条款；修订后、实现前 MUST 确认不存在未解决冲突。额外/未列明差异、歧义或不能协调的冲突 MUST 阻止进一步规则编辑与实现并上报。 | TC-3：Approved 规格已批准但原始用户请求未明确要求玩法变更，或规格未列具体规则差异/条款；确认不修改规则、不实施并上报。TC-4：原请求明确要求玩法变更，规格列明具体既存差异及规则条款；确认 Developer 只先改这些条款，并在实现前复核确认已无未解决冲突后才实施批准范围。TC-5：另发现未列明冲突、歧义，或列明规则变化无法与原始请求协调；确认立即停止后续规则编辑与实现并上报，不自行扩项、改写或裁定。 |
| AC-3 | 该例外不改变其他 Developer 边界，且规则与实现的先后次序明确。 | TC-6：核对同步后的角色合约仍要求 Approved 规格、既有授权声明及范围限制；规则先行后只实现批准范围，Simulator/Reviewer 职责仍不由 Developer 冒领。 |
| AC-4 | Developer 的 workflow-contract 元数据必须含精确字段/值 `authoritativeRuleUpdateGate: "explicit-gameplay-request-and-approved-listed-rule-differences-only"`；`tests/agent-contract.ts` 必须要求该值，且 `tests/agent-contract.test.ts` 的 normal/rejection 检查必须分别证明有效契约可通过、缺失或放宽该字段会被拒绝。 | TC-7：normal 检查验证仓库 Developer 契约包含精确必需值且整体通过。TC-8：rejection 分别删除该字段、替换为缺少“原始玩法请求”或放宽列明差异范围的值；每种变体均须产生针对该字段的确定性失败，不能因其他契约字段有效而通过。 |

## 4. 验证选择

- **直接相关检查：**同步更新 `tests/agent-contract.ts` 的 Developer 必需字段校验及 `tests/agent-contract.test.ts` 的 normal/rejection 用例。使用已有本地检查入口 `npx tsx tests/agent-contract.test.ts normal` 与 `npx tsx tests/agent-contract.test.ts rejection`，分别验证有效仓库契约、字段缺失及弱化值拒绝；当前 `tests/agent-contract.ts` 只检查 workflow-contract 元数据，未验证本门槛，因此不得声称未更新前的既有检查已覆盖该门槛。两者是 `tests/agent-contract.test.ts` 已提供的调用方式，不新增工具或依赖。
- **文档检查：**按 `docs/README.md` §2 完成判定通读新增及实际修改的流程文件；按 §6 核对流程门禁所需同步范围及交叉表述，确认 `docs/rules/` 仍为唯一规则权威、批准与授权门槛未被削弱。
- **`package.json` 脚本：**`npm test`、`npm run typecheck`、`npm run build`、`npm run test:e2e` 对本流程文档变更均 **Not applicable**：本任务不改应用行为；上述两个既有定向契约检查直接覆盖新增验收，避免无关全套门禁。若实施中扩大到脚本覆盖范围或共享代码契约，须由 Orchestrator 重新选择门禁并说明理由。
- **重要遗漏 / 风险：**本任务不运行宽泛应用/e2e 检查；不改 `docs/rules/`、生产代码或游戏状态。若定向契约检查无法覆盖新政策的拒绝情形，或同步发现权威文件间存在无法协调的冲突，记录为 `BLOCKED` 并交 Orchestrator，不得以检查未运行视为通过。
