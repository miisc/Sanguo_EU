# 任务：分兵种守军与出征训练度快照

**用途** 实现既有军事规则的库存校验与战斗快照 ｜ **读者** 实现者、验收者 ｜ **上游** `docs/rules/04_military.md`、`docs/rules/02_map.md` ｜ **下游** 模拟、UI、存档与测试

## 0. 基本信息

- 负责人：待分配；目标分支：执行时确定；优先级：P1；状态：待执行（分兵种切片可先行；训练数值依赖子切片阻塞）。

## 1. 追踪 ID

- 规则：`R-MIL-001`、`R-MAP-002`、`R-MIL-007`。
- 交互：`UI-MIL-001`、`UI-MIL-002`、`UI-MIL-005`。
- 动作：`A-MIL-001`、`A-MIL-002`、`A-MIL-006`。
- 流程：`F-MIL-001`、`F-MIL-003`。

## 2. 需求边界

- In-Scope：城市可调守军分兵种建模；征募、出征、调兵、伤亡、返回与入城保持兵种一致；发起时锁定训练度并在战斗读取；共享玩家/NPC 校验。
- Non-Goals：新增兵种克制、战术、每日补给或其他军事规则。
- 依赖：`docs/rules/04_military.md` §1.1–§4、`docs/rules/02_map.md` §4、`docs/rules/03_economy.md` §5、`docs/implementation/03_data_contract.md` §2.8、§2.10；训练度数值核验依赖 `docs/tasks/18_document_numeric_sources.md`。
- 待确认数值与阻断切片：分兵种库存结构与校验不消费训练数值，可独立推进；训练度初始化、上限、加成、快照消费及其数值验收依赖 `docs/rules/04_military.md` §2.1 的参数核验，来源确认前 MUST NOT 实现或验收。旧存档只有合计兵力，不能猜出兵种；数据迁移仍须先按 `docs/README.md` §1.1–§1.2 确定显式迁移或拒绝方案。

## 3. 输入与验收

- Given：出发城各兵种库存不同，存在总数足够但某兵种不足的提交。
- When：出征或调兵。
- Then：按各兵种独立检查并原子扣减；库存刚好足够时允许，超过该兵种库存时拒绝，即使总兵力足够。
- 提交拒绝：任何资格、兵种或资源失败后资源、兵力、冷却、RNG、日志与通知不变。
- 合法执行失败：战败后伤亡与返回仅遵循 `docs/rules/04_military.md` §3–§5。
- 快照机制验收：来源核验后，发起后改变出发城训练度，抵达战斗仍使用发起值；守方使用结算时值。依赖数值的测试数据不得在核验前固化为本任务验收常量。
- 数值来源：`docs/rules/04_military.md` §2–§4、`docs/rules/03_economy.md` §5–§6，禁止手写第二份数值。

## 4. 实现映射

- 入口：`src/simulation/liubiao196.ts`、`src/Liubiao196.tsx`。
- 字段：城市分兵种可调守军；训练度与 `Campaign.trainingAtLaunch` 字段及初始化待数值核验后实施。结构变化递增版本并显式迁移或拒绝。
- 同步：规则引用卡与流程、`docs/implementation/01_architecture.md`、`docs/implementation/02_rule_map.md`、`docs/implementation/03_data_contract.md` 及本任务。

## 5. 测试门禁

- 模拟/UI：`tests/liubiao196.test.ts`、`tests/liubiao196-ui.test.tsx`；E2E：`e2e/mvp.spec.ts`。
- 命令：`npm run typecheck`、`npm test`、`npm run test:e2e`；有数据生成时加 `npm run build`。
- 旧存档迁移成功与拒绝、各兵种边界、快照变化和战后兵种守恒必须可执行验证。

## 6. 完成定义

- 对应切片符合规则，拒绝与执行失败区分；读档确定性不变；文档、数据契约、追踪与测试同步。
- 不把该切片完成标成整个 `R-MIL-001` 或 `R-MAP-002` 完成，需核对其余验收。

## 7. 结果记录

- 尚未执行；当前事实：城市只有合计可调守军，出征只校验总数，无训练度快照。分兵种切片可先行；训练度字段初始化与数值消费依赖任务 18 的来源核验。
