# 任务：分兵种守军与出征训练度快照

**用途** 实现既有军事规则的库存校验与战斗快照 ｜ **读者** 实现者、验收者 ｜ **上游** `docs/rules/04_military.md`、`docs/rules/02_map.md` ｜ **下游** 模拟、UI、存档与测试

## 0. 基本信息

- 负责人：待分配；目标分支：执行时确定；优先级：P1；状态：待执行（部分切片落地：分兵种切片、训练度快照切片已落地并通过验收，见 §7；整条 `R-MIL-001` / `R-MAP-002` 完成判定与其余验收仍待 `21.21`，任务整体未标完成）。
- 上一轮登记（历史记录，`docs/tasks/18_document_numeric_sources.md` 训练参数来源核验与状态裁定单一垂直切片）：该切片核验结论仍为 `待确认`，**未解除**训练度快照阻塞；`training` 字段初始化、`trainingAtLaunch` 快照消费与训练数值验收仍未实现、未验收。任务整体状态仍为「待执行」，MUST NOT 标成整条任务完成。
- 本轮登记（训练度单一垂直切片，依据 `spec/training-degree-implementation.md`）：用户 2026-11-15 授权对四组待确认数值合理推断后，上一轮「训练度快照阻塞」已解除（见 `docs/tasks/18` §2.4「用户授权推断后已解除」）；本切片已落地 `training` 字段初始化与旧档注入 `50`、`Campaign.trainingAtLaunch` 发起锁定与结算消费、公式各调用点同步（攻方用发起快照、守方用结算时值、固定守军部分恒 600 不受训练度影响）、用例 20–22 数值验收、20→21 显式迁移与加载校验。训练参数数值状态均为 `[状态: 推断]`（非来源核验通过、非用户明确确认，独立依据与局限见 `docs/tasks/18` §2.4）。任务整体仍「待执行（部分切片落地）」：整条 `R-MIL-001` / `R-MAP-002` 完成判定与其余验收仍待 `21.21`，MUST NOT 标成整条任务完成。

## 1. 追踪 ID

- 规则：`R-MIL-001`、`R-MAP-002`、`R-MIL-007`。
- 交互：`UI-MIL-001`、`UI-MIL-002`、`UI-MIL-005`。
- 动作：`A-MIL-001`、`A-MIL-002`、`A-MIL-006`。
- 流程：`F-MIL-001`、`F-MIL-003`。

## 2. 需求边界

- In-Scope：城市可调守军分兵种建模；征募、出征、调兵、伤亡、返回与入城保持兵种一致；发起时锁定训练度并在战斗读取；共享玩家/NPC 校验。
- Non-Goals：新增兵种克制、战术、每日补给或其他军事规则。
- 依赖：`docs/rules/04_military.md` §1.1–§4、`docs/rules/02_map.md` §4、`docs/rules/03_economy.md` §5、`docs/implementation/03_data_contract.md` §2.8、§2.10；训练度数值核验依赖 `docs/tasks/18_document_numeric_sources.md`。
- 待确认数值与阻断切片：分兵种库存结构与校验不消费训练数值，可独立推进；训练度初始化、上限、加成、快照消费及其数值验收原依赖 `docs/rules/04_military.md` §2.1 的参数核验，用户 2026-11-15 授权合理推断后该依赖已解除（`[状态: 推断]`，见 `docs/tasks/18` §2.4），训练度快照切片已落地并验收。旧存档只有合计兵力，不能猜出兵种；数据迁移仍须先按 `docs/README.md` §1.1–§1.2 确定显式迁移或拒绝方案。

## 3. 输入与验收

- Given：出发城各兵种库存不同，存在总数足够但某兵种不足的提交。
- When：出征或调兵。
- Then：按各兵种独立检查并原子扣减；库存刚好足够时允许，超过该兵种库存时拒绝，即使总兵力足够。
- 提交拒绝：任何资格、兵种或资源失败后资源、兵力、冷却、RNG、日志与通知不变。
- 合法执行失败：战败后伤亡与返回仅遵循 `docs/rules/04_military.md` §3–§5。
- 快照机制验收：发起后改变出发城训练度，抵达战斗仍使用发起值 `trainingAtLaunch`；守方使用结算时值。训练数值为 `[状态: 推断]`（用户 2026-11-15 授权，见 `docs/tasks/18` §2.4），非来源核验通过、非用户明确确认。
- 数值来源：`docs/rules/04_military.md` §2–§4、`docs/rules/03_economy.md` §5–§6，禁止手写第二份数值。

## 4. 实现映射

- 入口：`src/simulation/liubiao196.ts`、`src/Liubiao196.tsx`。
- 字段：城市分兵种可调守军；城市训练度 `training` 与 `Campaign.trainingAtLaunch` 字段、初始化、发起时快照建立与战斗消费已由训练度快照切片实施（20→21 显式迁移）。结构变化递增版本并显式迁移或拒绝。
- 同步：规则引用卡与流程、`docs/implementation/01_architecture.md`、`docs/implementation/02_rule_map.md`、`docs/implementation/03_data_contract.md` 及本任务。

## 5. 测试门禁

- 模拟/UI：`tests/liubiao196.test.ts`、`tests/liubiao196-ui.test.tsx`；E2E：`e2e/mvp.spec.ts`。
- 命令：`npm run typecheck`、`npm test`、`npm run test:e2e`；有数据生成时加 `npm run build`。
- 旧存档迁移成功与拒绝、各兵种边界、快照变化和战后兵种守恒必须可执行验证。

## 6. 完成定义

- 对应切片符合规则，拒绝与执行失败区分；读档确定性不变；文档、数据契约、追踪与测试同步。
- 不把该切片完成标成整个 `R-MIL-001` 或 `R-MAP-002` 完成，需核对其余验收。
- 分兵种切片按已批准规格 `spec/campaign-garrison-by-troop.md` §15 验收：TC-1~TC-10 全部通过、相对既有基线不新增失败、§13 文档联动已同步（已完成）。
- 训练度快照切片按已批准规格 `spec/training-degree-implementation.md` 验收：字段初始化、`trainingAtLaunch` 发起锁定与战斗消费、数值用例与 20→21 迁移已通过（已完成；数值为 `[状态: 推断]`）。
- 整条任务完成定义：`R-MIL-001` / `R-MAP-002` 其余验收经 `tasks/21_remaining_gaps.md` `21.21` 逐项核验后方可判定；当前任务整体仍待执行 / 待核验。
- 历史记录：分兵种切片当轮 DoD 曾注明「训练度快照 / 数值切片不在本轮 DoD 内，仍待任务 18 来源核验后执行」；该依赖已于用户 2026-11-15 授权推断后解除，训练度快照切片其后已落地。

## 7. 结果记录

- 上一轮记录（历史）：状态：待执行（整体）。本轮仅完成「城市可调守军分兵种建模 + 按兵种独立校验与守恒」单一垂直切片，按已批准规格 `spec/campaign-garrison-by-troop.md` 实现；训练度快照 / 数值切片仍阻塞于 `docs/tasks/18_document_numeric_sources.md` 来源核验，未实现、未验收。
- 已落地：`City.movableGarrison` 三兵种库存（总兵力派生求和）；`launch-campaign` / `move-garrison` / `recruit` / `recruit-muster` / NPC 出征与临战 / 顾问建议共用按兵种独立校验与原子扣减；`Liubiao196Transfer` 与 `move-garrison` 改为三兵种；守军增减全路径逐兵种守恒；Q1 战斗守方伤亡总量、胜负与战报口径不变并按 `rules/04_military.md` §4 比例下钻到三兵种；Q2 事件正向守军注入步兵、负向按比例分摊并钳制 ≥ 0；UI 出征/调兵各兵种输入上限分别取对应库存、零库存禁用并说明具体兵种、沿用上次编组按兵种截取；情报报告 `movableGarrison` 保持合计口径。
- 迁移裁定：存档 `version` 19→20，读档接受 4–20，旧 `city.movableGarrison` 合计与旧 `transfer.troops` 合计全量注入步兵、骑/水军置 0，4–18 先经既有链升 19 再升 20，迁移后重跑完整加载校验，非法存档整档拒绝且当前状态不变；此为非零行为变化（旧存档不区分兵种，已征募骑兵语义注入步兵，后续可编组兵种分布改变），MUST NOT 报告为零行为变化。
- 测试：`tests/liubiao196.test.ts` 新增 TC-1~TC-8 / TC-10，`tests/liubiao196-ui.test.tsx` 新增 TC-9，本轮新增/修改测试全部通过；相对既有基线不新增失败（既有 UI 测试失败与既有 `TS2769` 按规格 §12 保持原状，未借机修复）。
- 剩余（历史，分兵种切片记录时点）：训练度字段初始化、快照消费及数值验收——已由下方训练度单一垂直切片完成；当前剩余仅为 `R-MIL-001` / `R-MAP-002` 整条规则完成判定及其余验收，待 `tasks/21_remaining_gaps.md` `21.21` 核验。
- 上一轮登记（历史记录）：`docs/tasks/18_document_numeric_sources.md` 训练参数来源核验与状态裁定单一垂直切片结论仍 `待确认`（权威缺口登记，见其 §2 / §7），**未解除**本任务训练度快照阻塞：`training` 字段初始化、`trainingAtLaunch` 快照消费与训练数值验收仍未实现、未验收；本切片未改任何运行代码、未改本任务既有成果。任务整体仍「待执行」，MUST NOT 标成整条任务完成。该结论保留为历史记录，用户 2026-11-15 授权推断后阻断已解除（见 `docs/tasks/18` §2.4）。
- 本轮结果（训练度单一垂直切片，依据 `spec/training-degree-implementation.md`）：用户 2026-11-15 授权推断解除上一轮来源核验阻塞后，训练度快照切片已落地——`City.training`（初值 / 旧档 `50`）、`City.civicWorks`、`Campaign.trainingAtLaunch`（发起锁定）字段初始化；攻方用 `trainingAtLaunch`、守方用结算时 `target.training`，固定守军部分恒 `600` 不受训练度影响，公式各调用点同步、UI 健康缩放与模拟对齐、初值 50 乘数 1.0 零回归；用例 20–22 数值验收、20→21 显式迁移与完整加载校验通过。数值状态均为 `[状态: 推断]`（非来源核验通过、非用户明确确认，独立依据与局限见 `docs/tasks/18` §2.4）。
- 状态：待执行（部分切片落地）。分兵种切片与训练度快照切片均已落地；整条 `R-MIL-001` / `R-MAP-002` 完成判定与其余验收仍待 `tasks/21_remaining_gaps.md` 子任务 `21.21` 按当前运行链与真实测试逐项裁定，MUST NOT 标成整条任务完成。
