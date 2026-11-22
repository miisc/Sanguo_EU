# 城市可调守军分兵种建模 + 按兵种独立校验与守恒（任务规格）

- **状态**：`Approved`（Orchestrator 已批准）
- **批准记录**：Orchestrator 于本轮明确批准本规格；批准依据为已核对 `docs/implementation/02_rule_map.md` §0 / §2 工作队列、`docs/rules/04_military.md` §1.1、`docs/README.md` §1.1 与用户原始需求「启用 multi-agents 开始实现任务列表的下一个 feature」；Q1 / Q2 已由 Orchestrator 按 `docs/README.md` §1.1 裁定（见 §14）。批准前要求的 5 项修正（真实命令名、Q1 / Q2 裁定、§6.1 收敛、状态与批准记录）均已完成。
- **角色与阶段**：Designer 起草；遵循 Orchestrator → Planner → Designer → Developer → Reviewer 工作流（`.github/copilot-instructions.md`「实现约定」、`.github/agents/designer.agent.md`）。
- **状态约束**：本规格为 `Approved`，是 Developer 实现与 Reviewer 评审的范围及验收依据（`spec/README.md` §「Authority and scope」）；状态由 Orchestrator 明确指示从 `Draft` 变更。任何范围、硬边界、迁移裁定、Q1 / Q2 裁定或基线门禁的后续变更 MUST 经 Orchestrator 重新批准，MUST NOT 由实现或评审阶段自行改写。
- **工具边界（本规格起草 / 修订阶段）**：Designer 本轮只创建 / 修订本文件，不修改 `spec/README.md`、`docs/**`、`src/**`、`tests/**`、`e2e/**`、`package.json` 或任何其它文件；不实现生产代码或测试；不把任务实现细节写进 `docs/rules/`（`.github/agents/designer.agent.md`）。下文第 13 节「文档联动清单」是 **Developer 实现阶段**须同步的文档，不是 Designer 本轮的改动范围。

---

## 1. 来源需求与上游计划

- **用户原始需求**：「启用 multi-agents 开始实现任务列表的下一个 feature」。
- **Orchestrator 已批准的计划（本规格不得扩张或缩减）**：下一个 feature = `docs/tasks/16_campaign_composition_snapshot.md` 的**「城市可调守军分兵种建模 + 按兵种独立校验与守恒」单一垂直切片**。
- **切片定位依据（Orchestrator 验证与裁定）**：
  - `docs/implementation/02_rule_map.md` §0 规定自动执行时把 §2 表格按序当工作队列、不得跳过未完成行；§2 首行即 `R-MIL-001` / `R-MAP-002`，处理策略明写「`tasks/16` 的分兵种校验可先行」。
  - `docs/README.md` §1.1 允许「不消费待确认数值的独立切片可继续」；`docs/tasks/16_campaign_composition_snapshot.md` §2 亦写明分兵种库存结构与校验不消费训练数值、可独立推进。
  - 任务 17（立嗣）及 18/19/20/21 排在更后，本轮一律不动。
- **规格边界**：本规格只记录任务级需求与验收依据，不创建或重新定义游戏规则；游戏行为的唯一权威来源仍是 `docs/rules/`（`spec/README.md` §「Authority and scope」、`docs/README.md` §1）。若本规格与 `docs/rules/` 或用户原始需求冲突，agents MUST 停止并通过 Orchestrator 与 Designer 解决，不得自行改写规则或规格掩盖冲突。
- **批准状态**：见文件头「状态」与「批准记录」；本规格已由 Orchestrator 批准为 `Approved`，范围、硬边界、迁移裁定、Q1 / Q2 裁定与基线门禁按批准内容执行。

---

## 2. 追踪 ID

按 `docs/tasks/00_task_template.md` §1 登记，所有 ID 均可在其权威文件中查到；本轮为单一垂直切片，**不得**把切片完成标成任一整条规则完成。

| 类别 | ID | 权威位置 | 本切片关联 |
|---|---|---|---|
| 规则 | `R-MIL-001` | `docs/implementation/02_rule_map.md` §1 | 主追踪行；仅 §1.1 分兵种校验切片 |
| 规则 | `R-MAP-002` | 同上 | 主追踪行；调兵分兵种独立校验（`docs/rules/02_map.md` §4） |
| 规则 | `R-MIL-002`、`R-MIL-003`、`R-MIL-005`、`R-ECO-004` | 同上 | 伤亡分摊、占领/战败返回、撤军、单城/全境征募等守恒路径 |
| 交互 | `UI-MIL-001`、`UI-MIL-002`、`UI-CITY-001`、`UI-GOV-001` | `docs/design/02_ui.md` §6 | 出征/调兵编组、单城/全境征募 |
| 动作 | `A-MIL-001`、`A-MIL-002`、`A-MIL-003`、`A-ECO-001`、`A-ECO-002` | `docs/design/04_actions.md` §2、§3、§4、§17、§23 | 出征、调兵、撤军、单城/全境征募 |
| 流程 | `F-MIL-001`、`F-MIL-002`、`F-SYS-001`、`F-ECO-001` | `docs/design/05_flows.md` §1、§8、§6、§4 | 出征链路、撤军与战败恢复、存读档一致性、月初经济/NPC 行动 |

> 约束：切片落地后 `02_rule_map.md` §1 中 `R-MIL-001`、`R-MAP-002` 的状态 MUST 仍按 §0「状态只允许 `待实现` / `已实现` / `已决策不实现`」保持 `待实现`（可在备注登记分兵种切片已落地、训练度快照与其余验收待核验），MUST NOT 标成整条 `已实现`；`R-ECO-004` 等关联行的状态与备注、测试入口按 `docs/README.md` §6 联动表同步。

---

## 3. 范围

### 3.1 In-Scope（本任务 MUST 完成，严格限于以下 6 条）

1. 把城市可调守军从合计 `number` 改为**三兵种库存结构**（步兵 / 骑兵 / 水军，均为非负整数）；总兵力由三者求和派生。固定守军（`fixedGarrison`）不在本条范围内，保持合计标量（固定守军口径见 §5 FR-1 与 §7）。
2. `launch-campaign`（出征）、`move-garrison`（调兵）、单城/全境征募、NPC 与顾问建议**共用同一套按兵种独立校验与原子扣减**；任一兵种超额即**整笔拒绝**，且规范状态（资源、兵力、冷却、RNG、日志、通知）完全不变；某兵种提交数量**刚好等于**该兵种库存 MUST 允许。
3. 战斗伤亡（含 `docs/rules/04_military.md` §4 的兵种比例分摊与余数补足）、战败返回、友军/己方目标直接入城、占领、调兵抵达、事件增减守军、撤军等**所有守军增减路径保持三兵种守恒**，不出现用步兵库存编出骑兵/水军。
4. `move-garrison` 命令与在途实体 `Liubiao196Transfer` 当前只有 `troops` 合计，而 `A-MIL-002` 动作卡的输入参数要求步/骑/水军三项；本轮把该命令与在途实体扩展到同一三兵种结构，并按 `docs/rules/02_map.md` §4 对调兵做分兵种独立校验。出征实体 `Liubiao196Campaign` 已经分兵种，**无需改结构**。
5. UI 出征/调兵编组各兵种滑条上限**分别**取该城对应兵种可调守军，超额时禁用并说明原因。
6. 存档 `version` **19 → 20 显式迁移 + 加载校验**，至少 1 个迁移成功用例 + 1 个非法存档拒绝用例。

### 3.2 Out-of-Scope / Non-Goals（硬边界，MUST NOT 越界）

- **训练度数值切片**：不实现训练度初值 / 上限 / 成本 / 冷却 / 倍率、训练动作 `A-MIL-006`、`Campaign.trainingAtLaunch` 快照及任何依赖 `docs/tasks/18_document_numeric_sources.md` 来源核验的数值切片（`docs/rules/04_military.md` §2.1 相关参数标 `待确认`；`docs/implementation/03_data_contract.md` §2.8 的 `training` / `trainingAtLaunch` / `civicWorks` 字段本轮 MUST NOT 落地为已实现字段）。
- **后续任务**：不实现任务 17 / 18 / 19 / 20 / 21 的任何子项。
- **新玩法规则**：不新增兵种克制、战术、每日补给或水军征募规则（`docs/rules/04_military.md` §1「本规格的限制」明确 MUST NOT；`docs/rules/03_economy.md` §5 只定义步/骑征募，水军库存保持 0 是规则既定边界；`docs/rules/06_npc.md` §2、§5 规定 NPC 只征募步兵、临战征募不征募骑兵）。
- **不夸大完成度**：不得把切片完成标成整条 `R-MIL-001` / `R-MAP-002` 完成（见 §2 约束与 §11 验收总标准）。
- **情报系统**：不借机扩展情报系统；`Liubiao196IntelligenceReport.movableGarrison` 口径见 §10（本轮保持不变）。
- **规则正文**：不改 `docs/rules/` 的游戏规则正文。
- **数值纪律**：数值只引用权威出处（`docs/rules/`、`docs/content/`），本规格 MUST NOT 定义新的玩法数值或公式，运行代码 MUST NOT 手写玩法数值副本（`.github/copilot-instructions.md`「项目指引」、`docs/README.md` §4）。

---

## 4. 受影响模块与依赖

只读核对的源码事实（本规格起草阶段确认，不改代码）：

| 事实 | 位置 |
|---|---|
| `Liubiao196City.movableGarrison: number`（合计） | `src/simulation/liubiao196.ts:11`（另见 `:37`、初始生成 `:794`、事件增减 `:1631`、征募增加 `:2203,:2222`、扣减 `:2071,:2172`、加载校验 `:2548`） |
| `Liubiao196Campaign` 已含 `infantry/cavalry/navy`（已分兵种） | `src/simulation/liubiao196.ts:49-52`（加载校验 `:2765`） |
| `Liubiao196Transfer.troops: number`（合计） | `src/simulation/liubiao196.ts:53-56`（抵达入城 `:895`、加载校验 `:2785`） |
| `Liubiao196IntelligenceReport.movableGarrison: number`（合计） | `src/simulation/liubiao196.ts:34-38`（写入 `:2333`、加载校验 `:3078`） |
| `move-garrison` 命令含 `troops`（合计） | `src/simulation/liubiao196.ts:161`（校验/扣减 `:2154-2175`） |
| `launch-campaign` 命令含 `infantry/cavalry/navy` | `src/simulation/liubiao196.ts:162`（按合计校验 `source.movableGarrison < troops`、按合计扣减 `:2067,:2071`） |
| `recruit` / `recruit-muster` 分配含 `infantry/cavalry`（无水军） | `src/simulation/liubiao196.ts:65,:159,:160,:2178,:2189-2227` |
| 战斗结算、友军入城、占领、战败返回、伤亡分摊 | `src/simulation/liubiao196.ts:823-859`（占领/返回把三兵种合并为单一 `survivors` 合计） |
| 守方两槽伤亡分摊与 `preserveSurvivor` 语义 | `src/simulation/liubiao196.ts:801-814,:840`（`allocateBattleLosses([fixedGarrison, movableGarrison], … , !won)`） |
| NPC / 历史 / 顾问建议构造命令 | `src/simulation/liubiao196.ts:1101,:1155-1173,:1477,:1659,:1710,:1768`（出征编组统一 `infantry: troops, cavalry: 0, navy: 0`） |
| `version: 19`、读档接受 4–19、迁移入口 | `src/simulation/liubiao196.ts:111,:772,:2348-2354,:2913` |
| 出征/调兵编组 UI | `src/Liubiao196.tsx:149,:167,:517-524`（沿用上次编组按合计截取）、`:554`（调兵提交 `troops`）、`:856-894`（城市快捷军事弹窗：调兵单一 `transferTroops` number、出征三个 number 共用合计 `max`） |
| 验证脚本 | `package.json`：`typecheck` / `test` / `test:e2e` / `build` |

- **目标代码入口**：`src/simulation/liubiao196.ts`（类型、命令校验、结算、加载/迁移）、`src/Liubiao196.tsx`（编组滑条与提交参数）。
- **测试入口**：`tests/liubiao196.test.ts`（模拟/迁移/确定性）、`tests/liubiao196-ui.test.tsx`（编组上限与禁用）、`e2e/mvp.spec.ts`（涉及 UI 时）。
- **依赖前提**：`docs/implementation/03_data_contract.md` §5 迁移策略（明确默认值注入）、§6 变更模板；`docs/tasks/15_city_intelligence_fog.md` §7（旧存档不伪造历史信息的迁移先例）。本切片**不依赖** `docs/tasks/18_document_numeric_sources.md` 的任何数值核验（§3.2）。

---

## 5. 功能需求（可测试，FR-*）

### FR-1 三兵种库存结构（数据/状态）
- `Liubiao196City` 的可调守军 MUST 由合计 `number` 改为步 / 骑 / 水军三个独立非负整数字段；三者 MUST 各自满足 `docs/implementation/03_data_contract.md` §2.1 的非负整数约束，总兵力 MUST 由三者求和派生，MUST NOT 再持久化一份可独立写入的合计兵力字段（避免双份权威）。
- `fixedGarrison` MUST 保持合计标量；理由：`docs/rules/04_military.md` §2 把固定守军与可调守军分别计入守方防御，§4–§5 把固定守军与可调守军分别结算伤亡，Orchestrator 计划只要求可调守军分兵种。
- 全局不变量仍按 `docs/implementation/03_data_contract.md` §3：资源与守军非负、引用闭包、决定性。

### FR-2 按兵种独立校验与原子扣减（共用）
- `launch-campaign`、`move-garrison`、单城征募 `recruit`、全境征募 `recruit-muster`、NPC 战略/临战动作、顾问建议生成的动作参数 MUST 共用**同一套**按兵种独立校验与原子扣减路径，MUST NOT 为玩家 / NPC / 建议各写一份规则（`.github/copilot-instructions.md`「实现约定」、`docs/implementation/01_architecture.md` §5.1 第 4 条「规则唯一」）。
- 提交校验收据：`docs/rules/04_military.md` §1.1（出征各兵种非负整数、三兵种合计 ≥ 1、任一兵种超过出发城该兵种可调守军即失败且状态不变）、`docs/rules/02_map.md` §4（调兵任一兵种超过出发城该兵种可调守军即失败且状态不变）、`docs/rules/03_economy.md` §1.1、§5（执行资格、征募成本、动员上限、整笔不部分执行）、`docs/rules/06_npc.md` §2、§4、§5、§8（NPC 与玩家同口径、建议只读不消耗 RNG）。
- 任一兵种超额 MUST **整笔拒绝**，规范状态 MUST 完全不变——逐项含资源（金钱 / 粮草）、三兵种兵力、冷却、`rngState`、`log`、`notifications`（`.github/copilot-instructions.md`「项目指引」第 13 条、`docs/implementation/01_architecture.md` §5.4、`docs/implementation/03_data_contract.md` §2.10「校验落点」）。
- 某兵种提交数量**恰好等于**该兵种库存 MUST 允许（边界包含，不允许写成严格小于）。
- 征募 MUST 继续按 `docs/rules/03_economy.md` §5 只产生步兵 / 骑兵；水军库存除本规格定义的迁移与结构外保持规则既定边界，**MUST NOT** 新增水军征募规则或把合计兵力擅自编成骑兵 / 水军。

### FR-3 所有守军增减路径的三兵种守恒
- 下列路径 MUST 逐兵种增减、保持总兵力 = 三兵种之和，且 MUST NOT 把三兵种合并回单一合计、MUST NOT 用某一兵种库存抵充另一兵种：
  - 出征扣减、调兵扣减（`docs/rules/04_military.md` §1.1、`docs/rules/02_map.md` §4）；
  - 单城 / 全境征募入城（`docs/rules/03_economy.md` §5）；
  - 战斗伤亡，含 `docs/rules/04_military.md` §4「按各兵种现有兵力比例分摊」与「剩余名额按步兵、骑兵、水军的固定顺序补给仍有余量的兵种」的余数补足（守方两槽 → 三兵种下钻口径见 §14 Q1）；
  - 战败返回、友军 / 己方目标直接入城、占领（`docs/rules/04_military.md` §5、`docs/rules/02_map.md` §4）；
  - 调兵抵达入城（`docs/rules/02_map.md` §4、`docs/rules/01_time.md` §4）；
  - 事件增减守军（`docs/rules/07_events.md` §4 效果字段为「可调守军」、钳制「不得低于 0」；兵种注入口径见 §14 Q2）；
  - 撤军（`docs/rules/04_military.md` §1.2：损失按 §4 兵种比例分摊与余数补足、剩余兵力返城入可调守军）；
  - 除上列路径之外的其它既有守军增减点，以 `src/simulation/liubiao196.ts` 现有路径清单为准逐项核对。
- **提交拒绝 vs 合法执行结果**：超额一律是「提交不合法被拒绝」，规范状态完全不变；战败、伤亡、占领是**合法执行后的规则结果**，MUST 只按 `docs/rules/04_military.md` §3–§5 结算并满足上述守恒，MUST NOT 统一解释为状态不变（`docs/README.md` §4 提交拒绝与合法执行失败的区分条款、`docs/tasks/00_task_template.md` §3）。
- 守方伤亡分摊 MUST 按 §14 Q1 已裁定的「总量不变、下钻到兵种」两步口径执行；事件增减守军的兵种注入 MUST 按 §14 Q2 已裁定口径执行；固定守军仍按 `docs/rules/04_military.md` §5 单独扣减标量，胜负判定、攻 / 守方伤亡总数、战报中的战前守军合计口径 MUST NOT 改变。两项裁定均复用 `docs/rules/04_military.md` §4 既有分摊规则，不新增公式、不改 `docs/rules/` 正文。

### FR-4 调兵命令与在途实体扩展
- `move-garrison` 命令 MUST 由 `troops` 合计改为步 / 骑 / 水军三项；`Liubiao196Transfer` 在途实体 MUST 由 `troops` 合计改为同一三兵种结构；`Liubiao196RecruitmentAllocation` 等已分兵种结构保持不变。
- 行军粮草仍按 `docs/rules/03_economy.md` §6「兵力 × 行军天数」计算，其中兵力取三兵种求和；MUST NOT 因结构变化改写粮草口径。
- 调兵 MUST 按 `docs/rules/02_map.md` §4 做分兵种独立校验；`A-MIL-002` 动作卡（`docs/design/04_actions.md` §3）的输入参数已经是步/骑/水军三项，本轮是让实现对齐已定形态，MUST NOT 改写动作卡的规则口径。
- 出征实体 `Liubiao196Campaign` 已分兵种，MUST NOT 改其结构；`src/simulation/liubiao196.ts` 中构造 `launch-campaign` 的 NPC / 历史 / 建议路径当前一律 `infantry: troops, cavalry: 0, navy: 0`，本轮 MUST 改为受各兵种库存约束的合法编组，并仍经同一校验路径。

### FR-5 存档 19 → 20 显式迁移与加载校验
- `version` MUST 由 `19` 递增为 `20`；读档 MUST 接受 4–20，并沿用 `docs/implementation/03_data_contract.md` §5「按序串联 N→N+1、不允许跨版本猜测补齐」：4–18 先经既有迁移链升到 19，再应用 19→20。
- 迁移裁定见 §9；迁移后 MUST 按 `docs/implementation/03_data_contract.md` §4 重跑完整加载校验，至少含：各兵种为非负整数、三兵种合计等于旧合计、引用闭包、城市 / 在途实体 / 情报报告结构合法。
- 非法存档（任一兵种为负 / 非整数 / 缺失、三兵种合计与原始合计不符、引用悬挂、结构类型错误等）MUST 整档拒绝，按 `docs/implementation/01_architecture.md` §2.3 保持当前运行状态不变并给出明确错误，MUST NOT 部分载入、静默修复或回退初始状态。
- 存读档一致性按 `docs/rules/01_time.md` §8、`docs/design/05_flows.md` §6（`F-SYS-001`）：保存→读取→继续相同命令序列 MUST 与不中断运行得到相同状态；迁移 MUST NOT 消耗 RNG、MUST NOT 改写 `log` / `notifications` 内容。

---

## 6. UI 行为

- 出征编组（`UI-MIL-001` / `A-MIL-001`）与调兵编组（`UI-MIL-002` / `A-MIL-002`）的各兵种输入上限 MUST **分别**取该城对应兵种可调守军；MUST NOT 仍用合计可调守军作为每个兵种的上限，也 MUST NOT 用「合计 − 已选其它兵种」交叉抵扣（当前 `src/Liubiao196.tsx:517-524`、`:891-893` 的合计截取口径须替换）。
- 某兵种上限为 0 或提交超额时，该输入 / 确认按钮 MUST 禁用并说明**具体原因与相关兵种数值**（沿用 `docs/design/02_ui.md` §5.5 末段对禁用原因的既有形态要求）；MUST NOT 只给笼统「兵力不足」提示。
- 「沿用上次编组」（`docs/design/02_ui.md` §5.2、`src/Liubiao196.tsx:517-524`）MUST 按**各兵种**分别截取到该城对应兵种库存，MUST NOT 按合计截取。
- 城市快捷军事弹窗当前「调兵」为单一 `transferTroops` number 输入（`src/Liubiao196.tsx:856-869`），MUST 改为三个兵种输入；出征三个 number 输入（`:891-893`，其中水军当前无 `max`）MUST 各自带对应兵种上限。
- 显示总兵力处 MUST 由三兵种求和派生；城市详情、地图信息卡、战报中只读的「守军 / 观测守军」合计展示保持可读，MUST NOT 借机扩展为情报分兵种展示（见 §10）。
- **Not applicable**：训练度显示 / 训练入口（`UI-MIL-005`）——本轮不实现训练动作与训练数值，`docs/design/02_ui.md` §5.5 已要求「训练参数来源核验前不得把待确认默认值呈现为已裁定要求」，本切片不改动该入口，理由见 §3.2 训练度硬边界。
- **Not applicable**：情报详情的分兵种守军展示——`docs/design/02_ui.md` §8.3、`docs/rules/02_map.md` §7 未要求分兵种展示，且扩展情报系统属硬边界外，理由见 §10。

---

## 7. 数据 / 状态行为

- 规范状态唯一事实来源仍是 `Liubiao196State`；UI 草稿（编组、征兵令）不进入存档（`docs/implementation/01_architecture.md` §1.2、§3.2）。本轮只把**可调守军**与**在途调兵**由合计标量改为三兵种结构，其余字段（固定守军、动员比例、资源、RNG、通知、日志、情报报告）结构不变。
- 原子拒绝与原子结算按 `.github/copilot-instructions.md`「实现约定」第 13 条、`docs/implementation/01_architecture.md` §5.1：前置校验拒绝时 MUST 不提交新状态；合法执行的结果（含规则定义的执行失败）整体原子提交。
- 确定性（`docs/implementation/01_architecture.md` §5.1 第 2、5 条、`docs/implementation/03_data_contract.md` §3）：相同初始状态 + 相同命令序列 + 相同 RNG 状态 MUST 产生深度相等状态；集合遍历与结算顺序稳定；UI 重绘 / 倍速不进入模拟输入。
- 迁移 MUST 只做「结构重排 + 明确默认值注入」，MUST NOT 改写行为语义或玩法数值（`docs/implementation/03_data_contract.md` §5）；由此产生的旧存档行为变化按 §9 显式声明，MUST NOT 宣称零行为变化。

---

## 8. 边界用例

（三类均适用，无整体 `Not applicable` 类别；`Not applicable` 的子项已在 §6 标注。）

- **B1 总数够、单兵种不够**：出发城步兵充足、骑兵不足，提交骑兵数 ≤ 合计但 > 骑兵库存 → MUST 整笔拒绝，状态完全不变。
- **B2 刚好足够**：某兵种提交数恰好等于该兵种库存 → MUST 允许；扣减后该兵种为 0，其余兵种与合计派生值一致。
- **B3 零库存兵种**：水军库存为 0 时提交水军 > 0 → MUST 拒绝（规则既定边界，无「用步兵凑水军」路径）。
- **B4 三兵种合计为 0 的出征**：MUST 按 `docs/rules/04_military.md` §1.1「三兵种合计 MUST 大于等于 1」拒绝。
- **B5 全境征募部分城市超额**：任一城市某兵种 / 动员 / 资源不合法 → 整笔拒绝，MUST NOT 有城市被扣款或增兵（`docs/rules/03_economy.md` §5）。
- **B6 伤亡余数补足**：伤亡在步 / 骑 / 水军间按 `docs/rules/04_military.md` §4 分摊并按固定顺序补足余数后，三兵种剩余值 MUST 均非负、总减少量等于伤亡数，MUST NOT 出现负库存或跨兵种挪用。
- **B7 占领 / 战败返回 / 直接入城 / 调兵抵达 / 撤军**：结算后目标城或出发城的可调守军 MUST 仍为三兵种结构，且等于「原三兵种 + 逐兵种增量」，MUST NOT 退化为单一合计（对应 `src/simulation/liubiao196.ts:827,:846,:848,:895` 现有合并点）。
- **B8 事件增减守军**：按 §14 Q2 已裁定口径——`effect.soldiers > 0` 增量全量注入**步兵**、骑 / 水军不变；`effect.soldiers < 0` 按 `docs/rules/04_military.md` §4 兵种比例分摊与余数补足在 `[步兵, 骑兵, 水军]` 上扣减；钳制后任一兵种 ≥ 0，三兵种合计不足扣减时只扣到 0，MUST NOT 出现负库存或跨兵种挪用。
- **B9 迁移 19→20 与非法存档**：见 §9、§11。
- **Not applicable**：训练度快照变化、训练成本 / 冷却 / 上限、兵种克制、战术、每日补给、水军征募——均属 §3.2 硬边界，本切片不产生相应用例。

---

## 9. 旧存档迁移裁定（Orchestrator 直接推断落地，不回抛确认）

> `[状态: 推断][来源: docs/implementation/03_data_contract.md §5 + docs/tasks/15_city_intelligence_fog.md §7 + 既有守军生成路径][依据: 迁移契约允许明确默认值注入；旧存档只有合计兵力、无法还原兵种分布，不允许猜测历史分布]`

- **方案**：采用 **19 → 20 显式迁移 + 明确默认值注入**。
  - 旧 `city.movableGarrison` 合计**全量注入步兵**，骑兵、水军置 0；
  - 旧 `transfer.troops` 合计同样**全量注入步兵**，骑兵、水军置 0；
  - 已分兵种的 `Liubiao196Campaign` 与 `Liubiao196RecruitmentAllocation` 不改写其兵种数值；
  - `fixedGarrison`、`intelligenceReports` 等其余结构按原值保留。
- **迁移后校验**：按 `docs/implementation/03_data_contract.md` §4 重跑完整加载校验——各兵种非负整数、三兵种合计等于旧合计、引用闭包、城市 / 在途实体 / 情报报告结构合法；任一步失败即按 `docs/implementation/03_data_contract.md` §4 与 `docs/implementation/01_architecture.md` §2.3 整档拒绝。
- **必须显式声明的行为变化（MUST NOT 宣称零行为变化）**：旧存档中不区分兵种，玩家已征募的骑兵会被注入为步兵，骑兵 / 水军库存变为 0；因此旧存档加载后，**后续可编组的兵种分布发生改变**（原合计兵力仍守恒，但不再是骑兵 / 水军）。规格 MUST 把这一点写进迁移说明与验收用例，MUST NOT 表述为「零行为变化 / 完全等价」。
- **为何不选择「拒绝加载 version < 20」**：当前读档接受 4–19（源码 `src/simulation/liubiao196.ts:2351`、文档 `docs/implementation/01_architecture.md` §3.1、`docs/implementation/03_data_contract.md` §1）；拒绝旧版本会切断 4–19 存档可读性，且 `docs/implementation/03_data_contract.md` §5 已允许「明确默认值注入」作为合法迁移手段，`docs/tasks/15_city_intelligence_fog.md` §7 亦以「不伪造更早期未知信息、只按可确定状态注入」处理过同类旧存档缺口。
- **4–18 存档**：先经既有迁移链升到 19 再应用 19→20；`version < 15` 的存档本就不含 `transfers`（源码 `:2366`），其空数组按既有规则保持，MUST NOT 为其凭空生成在途调兵。

---

## 10. 情报报告口径裁定

- **裁定**：`Liubiao196IntelligenceReport.movableGarrison` 本轮**保持合计 `number` 口径不变**（`docs/implementation/03_data_contract.md` §2.9、源码 `src/simulation/liubiao196.ts:34-38,:2333,:3078`）。
- **理由**：
  - `docs/rules/02_map.md` §7 要求当前可见城市的「可调守军 MUST 以当前状态精确呈现」；三兵种求和得到的合计是对该城可调守军的精确派生，合计口径满足该要求，规则并未要求按兵种呈现。
  - `docs/design/02_ui.md` §5.3、§8.3、§8.4 与 `docs/design/04_actions.md` §39（`A-INT-001`）的情报形态均以「观测数值 / 时效」为口径，未定义分兵种情报字段；扩展为分兵种会改动情报记录结构、观测写入与加载校验，属于**借机扩展情报系统**，超出本切片范围（§3.2 硬边界）。
  - 保持合计可避免为情报报告再引入一次存档迁移与字段变更，符合 `docs/implementation/03_data_contract.md` §2.9 现有结构约束。
- **实现要求**：情报观测写入 `movableGarrison` 时 MUST 取该城三兵种之和，MUST NOT 只取步兵或任一单兵种；情报报告的加载校验、时效、观察者清理 MUST 保持既有行为，MUST NOT 借本轮改动调整 `R-MAP-004` / `F-INT-001` 的判定。

---

## 11. 验收标准与具体测试用例

完成判据以 §12 门禁为准。测试用例 MUST 落在 `tests/liubiao196.test.ts`、`tests/liubiao196-ui.test.tsx`，涉及 UI 端到端时落在 `e2e/mvp.spec.ts`；用例 MUST 以具体规则小节为输入，MUST NOT 在规格或测试里固化待核验数值（§3.2、`docs/tasks/16_campaign_composition_snapshot.md` §3）。

| 用例 | 覆盖点 | Given / When / Then（等价判定） |
|---|---|---|
| **TC-1 超额拒绝状态不变** | In-Scope 2、FR-2 | Given 出发城三兵种库存已知、存在一笔「总数够但某兵种超额」的出征或调兵提交；When 提交；Then 命令被拒绝，逐项断言资源、三兵种兵力、冷却、`rngState`、`log`、`notifications` 与提交前深度相等（覆盖玩家命令路径） |
| **TC-2 刚好足够允许** | In-Scope 2、FR-2、B2 | Given 某兵种提交数 = 该兵种库存；When 提交；Then 允许，该兵种扣减为 0，其余兵种不变，合计派生值正确 |
| **TC-3 单兵种独立（总数够、单兵种不够）** | B1、B3 | Given 步兵充足、骑兵 / 水军为 0；When 提交骑兵或水军 > 0；Then 整笔拒绝，状态不变，且不存在「用步兵库存编出骑兵 / 水军」的合法路径 |
| **TC-4 三兵种守恒（全路径）** | In-Scope 3、FR-3、B6、B7、§14 Q1 | 对出征扣减、调兵扣减、单城 / 全境征募、战斗伤亡（含 `docs/rules/04_military.md` §4 比例分摊与余数补足，守方按 §14 Q1 两步口径）、战败返回、友军 / 己方目标直接入城、占领、调兵抵达、事件增减、撤军分别构造前后状态；Then 每条路径前后各兵种分别守恒、总兵力 = 三兵种和、无负库存、无跨兵种挪用、无退化为单一合计；守方两步分摊后固定守军损失 + 可调守军损失总额与攻 / 守方伤亡总数 MUST 与结构变化前一致，战报战前守军合计口径不变 |
| **TC-5 玩家 / NPC / 顾问共用校验** | In-Scope 2、FR-2、FR-4 | Given 同一「按兵种超额」编组；When 分别经玩家命令、NPC 月初战略 / 临战 / 历史出征、顾问建议动作参数路径；Then 三路径经同一校验被同样拒绝；顾问建议 MUST NOT 输出超出任一兵种库存的编组，且建议只读不消耗 RNG、不提交动作（`docs/rules/06_npc.md` §8、`docs/design/04_actions.md` §41） |
| **TC-6 旧存档迁移成功** | In-Scope 6、FR-5、§9 | Given 一个合法 `version: 19` 存档（含 `city.movableGarrison` 合计与 `transfer.troops` 合计）；When 加载；Then 升为 `version: 20`，旧合计全量注入步兵、骑 / 水军为 0，三兵种合计 = 旧合计，各兵种非负整数，引用闭包通过，完整加载校验通过；迁移不消耗 RNG、不改写 `log` / `notifications` |
| **TC-7 非法存档拒绝** | In-Scope 6、FR-5 | Given `version: 20` 但某兵种为负 / 非整数 / 缺失、或三兵种合计与原始合计不符、或引用悬挂的存档；When 加载；Then 整档拒绝并返回明确错误，当前运行状态不变（不部分载入、不静默修复、不回退初始状态） |
| **TC-8 确定性 / 存读档一致** | FR-5、`F-SYS-001` | Given 相同初始状态 + 种子 + 命令序列；When 直接推进 vs 保存→读取→继续推进；Then 两者规范状态深度相等；`version: 20` 存档再次读档结构不变；读档不改变手动暂停状态（`docs/rules/01_time.md` §8、`docs/design/05_flows.md` §6） |
| **TC-9 UI 各兵种上限与禁用** | In-Scope 5、§6 | Given 某城三兵种库存不同（含某兵种为 0）；When 打开出征 / 调兵编组；Then 各兵种输入上限分别等于该城对应兵种库存，超额 / 零库存时禁用并说明具体兵种原因，「沿用上次编组」按各兵种分别截取 |
| **TC-10 迁移后行为变化声明** | §9 | Given 含「已征募骑兵」语义的旧合计存档；When 迁移后继续编组；Then 规格与测试明确记录后续可编组兵种已改变（骑兵 / 水军为 0、合计守恒），MUST NOT 报告为零行为变化 |

**验收总标准**：
- 上述用例覆盖「超额拒绝状态不变、刚好足够允许、三兵种守恒、旧存档迁移成功与非法拒绝、玩家 / NPC / 顾问共用校验、确定性 / 存读档一致」全部六类（Orchestrator 指定）。
- 拒绝 MUST 不改变规范状态；合法执行失败（战败等）MUST 只应用 `docs/rules/04_military.md` §3–§5 规定后果并满足状态不变量（`docs/tasks/00_task_template.md` §3、§6）。
- 本切片完成 MUST NOT 被报告为整条 `R-MIL-001` / `R-MAP-002` / 任务 16 完成。

---

## 12. 基线失败（固化）与门禁

### 12.1 已实测基线失败（Orchestrator 亲自复核，本规格 MUST 作为基线失败明确固化）

- `npm run typecheck` → **Exit 2**：8 处 `TS2769`，全部在 `tests/liubiao196-ui.test.tsx` 的 71 / 72 / 77 / 79 / 80 / 81 / 82 行（`exact` 不属于 `ByRoleOptions`）。
- `npm test` → **Exit 1**：`11 test(s) failed`，全部是既有 UI 测试；模拟类测试通过。
- `npm run test:e2e` → 历史记录为 **9/12 通过、3 项既有失败**（见 `docs/tasks/15_city_intelligence_fog.md` §7、`docs/tasks/21_remaining_gaps.md` 子任务 `21.22`：初始暂停时钟、外国通知分类、野望 UI 断言）；**本轮未重跑，不得声称通过或仍失败**，也不得把历史记录当当前测试结论。

### 12.2 门禁判据

按 `docs/tasks/00_task_template.md` §5「门禁已有与本任务无关的失败 MUST 记录基线失败并保持改动范围，不得借机修复无关问题」，本切片完成判据 MUST 写成：

- **相对上述基线不得新增失败**；
- **本轮新增 / 修改的测试必须全部通过**；
- **不得把基线失败报告为通过，也不得借机修复基线失败**（不修改 `tests/liubiao196-ui.test.tsx` 中与本任务无关的既有断言 / `exact` 用法，不调整 E2E 历史失败项）。

### 12.3 验证命令（只能是 `package.json` 中真实存在的脚本）

- `npm run typecheck`
- `npm test`
- `npm run test:e2e`（任务涉及 UI，适用；结果相对历史基线判定，按 §12.1 不声称通过或仍失败）
- `npm run build`（`package.json` 中存在；本切片不新增构建期文档读取或数据生成，故**本轮不强制**，仅在实现引入数据生成时按 `docs/tasks/00_task_template.md` §5 追加）

> MUST NOT 写入不存在的 `spec-check` 或 `lint` 命令，MUST NOT 报告规格自动检查通过（`docs/tasks/00_task_template.md` §5、`docs/tasks/19_automatic_spec_checks.md` 尚未实现；`package.json` 无 lint 脚本，见 `.github/copilot-instructions.md`「实现约定」）。

---

## 13. 文档联动清单（Developer 实现阶段须同步；Designer 本轮不改）

按 `docs/README.md` §6 变更联动表与 `docs/tasks/00_task_template.md` §4、§6 执行；以下为**实现阶段**的同步义务，不改变本规格起草阶段的工具边界。

| 文档 | 须同步内容 |
|---|---|
| `docs/implementation/01_architecture.md` | §3.1 字段表：`version` 改为 `20`、读档接受 4–20，`cities` / `transfers` 字段描述改为三兵种可调守军；全文 `version: 19` / 「版本仍为 19」表述（§2.1、§3.1、§4.3、§6.3 末段等）同步；**§6.1 首行差异 MUST 收敛更新、不得整行删除**：更新该行规则要求 / 代码现状 / 影响，写明分兵种切片已落地（可调守军已为三兵种结构、按兵种独立校验与守恒），仅保留「出征未锁定发起时训练度（依赖 `tasks/18_document_numeric_sources.md` 来源核验）」这一剩余差异，MUST NOT 丢失训练度快照追踪（训练度差异在 §6.1 另有 `rules/04_military.md §2` 行，收敛时按文档实际行结构合并去重、避免重复登记）；按 §6「修复后 MUST 删除对应行」仅适用于已完全消除的差异 |
| `docs/implementation/02_rule_map.md` | §1 中 `R-MIL-001`、`R-MAP-002`、`R-MIL-002`、`R-MIL-003`、`R-MIL-005`、`R-ECO-004` 等行的状态、备注与测试入口；**§2 首行 `R-MIL-001` / `R-MAP-002` 处理策略只收敛分兵种部分**（分兵种切片已落地、旧存档 19→20 显式迁移已完成），保留「训练字段初始化与快照数值消费须先完成 `tasks/18_document_numeric_sources.md` 来源核验」及其余验收待核验；**不得把整条 `R-MIL-001` 标为完成，状态 MUST 保持 `待实现`，MUST NOT 标成整条规则完成**（§2 约束） |
| `docs/implementation/03_data_contract.md` | §1 顶层表 `version` / 读档范围；§2.1 `City.movableGarrison` 改三兵种；§2.6 `Transfer` 改三兵种；§2.10 `S-CITY-CONTROL` / `S-CAMPAIGN-LIFE` / `S-TRANSFER-LIFE` 的「分兵种库存与校验待实现」表述；§5 迁移策略登记 19→20；§6 变更模板记录变更字段 / 不变量影响 / 迁移方案 / 测试覆盖；**§2.8 训练度字段与 §2.9 情报报告结构保持不变** |
| `docs/tasks/16_campaign_composition_snapshot.md` | §0 状态、§6 DoD、§7 结果记录：登记分兵种切片结果、迁移裁定与测试；状态仍为「待执行」（训练数值切片阻塞），**不标成整条任务完成** |
| `docs/design/02_ui.md` | 若需同步：§5.5 军事编组（各兵种上限分别取对应兵种库存、超额禁用与原因、沿用上次编组按兵种截取）、§6 交互 ID 表 `UI-MIL-001` / `UI-MIL-002` 描述；MUST NOT 改动情报形态（§8.3 / §8.4） |
| `docs/design/04_actions.md` | 若需同步：核对 `A-MIL-001` / `A-MIL-002` / `A-ECO-001` / `A-ECO-002` 卡的输入参数与拒绝原因；`A-MIL-002` 输入参数已为步/骑/水军三项，原则上**无需改正文**，仅确认对 `docs/rules/04_military.md` §1.1 与 `docs/rules/02_map.md` §4 的引用一致 |
| `docs/design/05_flows.md` | 若需同步：核对 `F-MIL-001`、`F-MIL-002`（§5 再编组「校验口径不变」）、`F-SYS-001`、`F-ECO-001` 中守军守恒与存读档一致性的引用；原则不改阶段链与分支矩阵 |
| 根 `README.md` | 若需同步：核对「当前功能」中与守军 / 出征 / 调兵 / 存档版本相关的描述 |
| `docs/rules/**` | **不改**游戏规则正文（§3.2 硬边界）；若实现发现规则缺口，MUST 先补 `docs/rules/` 再继续，MUST NOT 用实现描述代替规则 |

---

## 14. 裁定与知悉项

> 以下为 Orchestrator 审阅后的裁定与需 Reviewer 知悉的口径项。Orchestrator 的**旧存档迁移裁定**与 `docs/rules/` 已确认规则未发现直接冲突，迁移裁定按 §9 原样落地。Q1 / Q2 已由 Orchestrator 按 `docs/README.md` §1.1 直接推断裁定（不回抛确认），Q3 / Q4 保留为知悉项；所有项均**不改动 `docs/rules/` 正文、不新增玩法规则**。

- **Q1（已裁定）守方伤亡分摊：总量不变、下钻到兵种**
  > `[状态: 推断][来源: docs/rules/04_military.md §4–§5 + 现有两槽分摊实现][依据: 已确认条款的同类口径；结构变化 MUST NOT 改写战斗结果总量]`
  - 第一步：保持现有 `[fixedGarrison, 可调守军合计]` 两槽分摊（含 `preserveSurvivor` 语义，见 `src/simulation/liubiao196.ts:801-814,:840`）完全不变，得到固定守军损失与可调守军损失总额；
  - 第二步：把「可调守军损失总额」沿 `docs/rules/04_military.md` §4 既有兵种比例分摊规则下钻到 `[步兵, 骑兵, 水军]`——每兵种取 `向下取整(可调守军损失总额 × 该兵种兵力 / 可调守军总兵力)`，剩余名额按步 → 骑 → 水军固定顺序补给仍有余量的兵种；逐兵种扣减，MUST NOT 产生负库存或跨兵种挪用（复用现有 `allocateBattleLosses` 的同一算法，非新增公式）；
  - 固定守军仍按 `docs/rules/04_military.md` §5 单独扣减标量；胜负判定、攻 / 守方伤亡总数、战报中的战前守军合计口径 MUST NOT 改变；
  - 不新增公式、不改 `docs/rules/` 正文；FR-3 / TC-4 按本裁定验收。
- **Q2（已裁定）事件增减守军的兵种注入**
  > `[状态: 推断][来源: docs/rules/07_events.md §4 + docs/content/02_events.md §2 + 既有守军生成 / 迁移默认口径][依据: 「可调守军 MUST NOT 低于 0」的钳制要求；旧存档与既有生成路径对无法还原的兵种分布一律注入步兵，不允许猜测分布]`
  - `effect.soldiers > 0`：增量全量注入**步兵**，骑 / 水军不变；
  - `effect.soldiers < 0`：按 `docs/rules/04_military.md` §4 的兵种比例分摊与余数补足规则在 `[步兵, 骑兵, 水军]` 上扣减；钳制后任一兵种 ≥ 0，三兵种合计不足扣减时只扣到 0，MUST NOT 出现负库存或跨兵种挪用；
  - `effect.soldiers` 的权威数值仍只取 `docs/content/02_events.md` §2，MUST NOT 新增兵种生成规则；
  - FR-3 / B8 按本裁定验收。
- **Q3（知悉项，不阻断）**：`docs/implementation/03_data_contract.md` §5 字面要求「迁移器不得修改行为语义，只允许结构重排、字段重命名、明确默认值注入」，而 §9 裁定明确「会改变旧存档中已征募骑兵的后续可编组兵种」。Orchestrator 已按 `docs/README.md` §1.1 直接推断落地、援引 §5「明确默认值注入」为依据，并要求声明非零行为变化；本规格照此落地并在 §9 / TC-10 显式声明，MUST NOT 改裁定，也 MUST NOT 把该变化表述为零行为变化。此处记录张力以供 Reviewer 知悉，不作为阻断性规则冲突。
- **Q4（知悉项 / 范围澄清）**：`A-MIL-002` 动作卡输入参数已要求三兵种，而当前 `move-garrison` 命令 / `Liubiao196Transfer` 只有 `troops` 合计，属**实现落后于已定设计形态**，不是规则冲突；本轮按 FR-4 让实现对齐，不改写动作卡规则口径（见 §13 联动清单）。

---

## 15. 完成定义要点（对齐 `docs/tasks/00_task_template.md` §6）

- 分兵种校验与守恒行为与 `docs/rules/04_military.md` §1.1、§4、§5、`docs/rules/02_map.md` §4、`docs/rules/03_economy.md` §1.1、§5、`docs/rules/06_npc.md` §2、§4、§5、§8、`docs/rules/07_events.md` §4 一致，引用具体 `R-*` / 小节。
- 提交拒绝不改变规范状态；合法执行结果只应用规则规定后果且满足 `docs/implementation/03_data_contract.md` §3 全局不变量。
- 不消费 / 不固化 `docs/tasks/18_document_numeric_sources.md` 待核验数值；玩法数值无手写副本。
- 新增 / 修改测试全部通过、相对 §12.1 基线不新增失败；§13 文档联动清单全部同步；`02_rule_map` / `01_architecture` / `03_data_contract` / `tasks/16` 状态与测试入口已更新且未夸大整条规则完成。
