# 规则追踪映射

**层级** `implementation/` ｜ **用途** 建立规则条目到交互、动作、流程、代码入口与测试用例的追踪映射 ｜ **读者** 实现者、验收者、自动化 agent ｜ **上游** 全部 `rules/`、`design/02_ui.md`、`design/04_actions.md`、`design/05_flows.md` ｜ **下游** `docs/tasks/00_task_template.md`、实现与测试

> 本文是规则实现追踪表，不重新定义规则。规则正文以 `rules/` 为准，代码现状以 `implementation/01_architecture.md` 为准。

## 0. 使用方式

- 每条可实现规则必须至少映射到一个动作或流程，且至少映射到一个测试入口。
- 状态只允许三种：`待实现`、`已实现`、`已决策不实现`。
- 状态变更时，MUST 同步 `docs/tasks/` 中对应任务和本表。
- 规则编号语义稳定；废弃编号标记为 `Deprecated`，MUST NOT 复用。

## 1. 规则编号与映射

| 规则 ID | 规则锚点 | 交互 ID | 动作 ID | 流程 ID | 代码入口（目标） | 测试入口（目标） | 状态 | 备注 |
|---|---|---|---|---|---|---|---|---|
| `R-SCALE-001` | `rules/00_scale.md` §1~§4 | `UI-CITY-001` | `A-ECO-001` | `F-ECO-001` | `src/simulation/core.ts`, `src/simulation/liubiao196.ts` | `tests/core.test.ts` | 待实现 | 全局计量与取整口径 |
| `R-TIME-001` | `rules/01_time.md` §2 | `UI-TIME-001` | `A-TIME-001` | `F-TIME-001` | `src/simulation/timeController.ts` | `tests/timeController.test.ts` | 待实现 | 日历与闰年 |
| `R-TIME-002` | `rules/01_time.md` §3 | `UI-TIME-001` | `A-TIME-001` | `F-TIME-001` | `src/simulation/timeController.ts` | `tests/timeController.test.ts` | 待实现 | 速度仅影响频率 |
| `R-TIME-003` | `rules/01_time.md` §4~§5 | `UI-TIME-001` | `A-TIME-001` | `F-TIME-001` | `src/simulation/liubiao196.ts` | `tests/timeController.test.ts` | 待实现 | 每日 1~12 步与月初 1~6 步；代码缺每日第 6 步秋收与第 12 步野望判定（现于每条命令后判定），月初缺第 6 步健康判定 |
| `R-TIME-004` | `rules/01_time.md` §6 | `UI-TIME-001` | `A-TIME-001` | `F-ECO-001` | `src/simulation/liubiao196.ts` | `tests/timeController.test.ts` | 待实现 | 秋收时序 |
| `R-TIME-005` | `rules/01_time.md` §7 | `UI-EVT-001` | `A-EVT-001` | `F-TIME-001` | `src/Liubiao196.tsx`, `src/simulation/liubiao196.ts` | `tests/liubiao196-ui.test.tsx` | 已实现 | 自动暂停与恢复 |
| `R-TIME-006` | `rules/01_time.md` §8 | `UI-SYS-001` | `A-SYS-001`, `A-SYS-002` | `F-SYS-001` | `src/Liubiao196.tsx` | `tests/liubiao196.test.ts` | 已实现 | 存读档确定性 |
| `R-MAP-001` | `rules/02_map.md` §1~§3 | `UI-MIL-001` | `A-MIL-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 节点与道路须与 `content/01_world.md` §3 一致；代码为 32 城 / 37 路 |
| `R-MAP-002` | `rules/02_map.md` §4 | `UI-MIL-001` | `A-MIL-001`, `A-MIL-002`, `A-PER-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 路线选定与锁定 |
| `R-MAP-003` | `rules/02_map.md` §4（到达己方直入） | `UI-MIL-001` | `A-MIL-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 已知差异项 |
| `R-ECO-001` | `rules/03_economy.md` §1~§2 | `UI-CITY-001` | `A-ECO-001` | `F-ECO-001` | `src/simulation/liubiao196.ts` | `tests/core.test.ts` | 待实现 | 月度收入 |
| `R-ECO-002` | `rules/03_economy.md` §3 | `UI-CITY-001` | `A-ECO-001` | `F-ECO-001` | `src/simulation/liubiao196.ts` | `tests/core.test.ts` | 待实现 | 人口增长与治安 |
| `R-ECO-003` | `rules/03_economy.md` §4 | `UI-TIME-001` | `A-TIME-001` | `F-ECO-001` | `src/simulation/liubiao196.ts` | `tests/timeController.test.ts` | 待实现 | 秋收入账 |
| `R-ECO-004` | `rules/03_economy.md` §5 | `UI-CITY-001`, `UI-GOV-001` | `A-ECO-001`, `A-ECO-002` | `F-ECO-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 单城/全境征募 |
| `R-ECO-005` | `rules/03_economy.md` §6 | `UI-MIL-001`, `UI-MIL-002` | `A-MIL-001`, `A-MIL-002` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 行军粮草与局势加成 |
| `R-MIL-001` | `rules/04_military.md` §1~§3 | `UI-MIL-001` | `A-MIL-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 胜负判定；§1.1 分兵种校验为已知差异项 |
| `R-MIL-002` | `rules/04_military.md` §4 | `UI-MIL-001` | `A-MIL-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 伤亡分摊 |
| `R-MIL-003` | `rules/04_military.md` §5~§6 | `UI-MIL-001` | `A-MIL-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 占领/撤退与动员关系 |
| `R-MIL-004` | `rules/04_military.md` §5.1~§5.2 | `UI-MIL-001` | `A-MIL-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 全军覆没时的战死判定与城破撤离；代码未实现 |
| `R-DIP-001` | `rules/05_diplomacy.md` §1~§2 | `UI-DIP-001`, `UI-DIP-002` | `A-DIP-001`, `A-DIP-002` | `F-DIP-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 提议生命周期 |
| `R-DIP-002` | `rules/05_diplomacy.md` §3~§4 | `UI-DIP-001` | `A-DIP-001` | `F-DIP-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 第 7 日回应与接受条件；回应日未锁定、联姻恒拒为已知差异项 |
| `R-DIP-003` | `rules/05_diplomacy.md` §5~§6 | `UI-DIP-001`, `UI-DIP-002` | `A-DIP-001`, `A-DIP-002` | `F-DIP-001` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196-ui.test.tsx` | 待实现 | 条约效力与通知 |
| `R-NPC-001` | `rules/06_npc.md` §1~§4 | `UI-TIME-001`, `UI-CITY-001` | `A-TIME-001`, `A-GOV-001` | `F-ECO-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | NPC 月初战略已实现；§3.1 玩家任命太守为已知差异项 |
| `R-NPC-002` | `rules/06_npc.md` §5 | `UI-TIME-001` | `A-TIME-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现 | 临战征募 |
| `R-EVT-001` | `rules/07_events.md` §2 | `UI-EVT-001` | `A-TIME-001` | `F-EVT-001` | `src/simulation/eventCatalog.ts`, `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现 | 历史事件单次检查 |
| `R-EVT-002` | `rules/07_events.md` §3 | `UI-EVT-001` | `A-TIME-001` | `F-EVT-001` | `src/simulation/rng.ts`, `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现 | 月初抽取与冷却 |
| `R-EVT-003` | `rules/07_events.md` §4 | `UI-EVT-001` | `A-EVT-001` | `F-EVT-001` | `src/simulation/eventCatalog.ts`, `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现 | 事件效果钳制 |
| `R-CHA-001` | `rules/08_character.md` §2 | `UI-PER-002` | `A-TIME-001` | `F-TIME-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 年龄与寿限；生卒年取 `content/01_world.md` §3.7，状态未建模 |
| `R-CHA-002` | `rules/08_character.md` §3~§4 | `UI-PER-002` | `A-TIME-001` | `F-TIME-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 月初第 6 步健康判定与有效属性；状态无 health 字段 |
| `R-CHA-003` | `rules/08_character.md` §5~§7 | `UI-PER-002` | `A-TIME-001` | `F-TIME-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 死亡处理、君主继承与玩家接替 |
| `R-AMB-001` | `rules/09_ambition.md` §1~§2 | `UI-AMB-001` | `A-TIME-001` | `F-AMB-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 持有者与野望记录；代码只有单条 ambition 字段 |
| `R-AMB-002` | `rules/09_ambition.md` §3 | `UI-AMB-001` | `A-TIME-001` | `F-AMB-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 每日第 12 步判定、奖励与暂停；代码在每条命令后判定 |
| `R-AMB-003` | `rules/09_ambition.md` §4~§6 | `UI-AMB-001` | `A-TIME-001` | `F-AMB-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 生成、终止与进度显示 |
| `R-IDN-001` | `rules/10_identity.md` §1~§3 | `UI-PER-002` | `A-PER-002`–`A-PER-007`（权限校验） | `F-TIME-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 身份即时推导与权限表 |
| `R-IDN-002` | `rules/10_identity.md` §4~§5 | `UI-PER-002` | `A-PER-002`, `A-PER-003`, `A-PER-004`, `A-PER-005` | `F-TIME-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 名望与个人行动 |
| `R-IDN-003` | `rules/10_identity.md` §6 | `UI-PER-002` | `A-PER-006`, `A-PER-007` | `F-TIME-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 起兵与自立；依赖 `rules/04_military.md` §5.2 撤离 |

未标注为“已实现”的条目尚未逐条对照代码核验；核验后按 §0 更新状态。

## 2. 缺口与决策记录

与 `implementation/01_architecture.md` §6 一一对应。

| 关联 ID | 类型 | 说明 | 处理策略 |
|---|---|---|---|
| `R-TIME-003`, `R-TIME-004`, `R-ECO-003` | 规则-实现差异 | 9 月 1 日秋收未接入每日结算 | 先改回归测试，再接入第 6 步 |
| `R-ECO-005` | 规则-实现差异 | 出征行军粮草未乘行军天数 | 先补测试，再改扣粮公式 |
| `R-MAP-003` | 规则-实现差异 | 到达时目标已归己方应直入城，不触发战斗 | 先补测试，再改结算分支 |
| `R-MIL-001` | 规则-实现差异 | 可调守军未分兵种记录与校验 | 先补数据契约与存档迁移，再改校验 |
| `R-DIP-002` | 规则-实现差异 | 回应未锁定第 7 日；联姻恒被拒绝 | 先补测试，再改 NPC 回应判定 |
| `R-NPC-001` | 规则-实现差异 | 玩家任命太守不校验驻地与已任官职，并改写驻地 | 先补测试，再改任命校验 |
| `R-MAP-001` | 内容-实现差异 | 代码场景规模小于 `content/01_world.md` | 按内容层补齐场景数据并提升存档版本 |
| `R-AMB-001`~`R-AMB-003` | 规则-实现差异 | 野望链只有三种类型与单条 `ambition` 字段，无链序号与已完成列表；判定在每条命令后执行，而非每日第 12 步 | 按 `rules/09_ambition.md` 改判定时点、记录结构与奖励口径 |
| `R-CHA-001`~`R-CHA-003` | 规则-实现差异 | 状态无出生年、卒年与健康字段；疾病、君主继承与玩家接替未实现 | 按 `implementation/03_data_contract.md` §2.8 补字段并递增存档版本 |
| `R-MIL-004` | 规则-实现差异 | 全军覆没的战死判定与城破撤离未实现 | 先在战斗结算补分支测试，再改结算与撤离 |
| `R-IDN-001`~`R-IDN-003` | 规则-实现差异 | 身份转换（仕官、下野、起兵、自立）与个人行动（自身移动、拜访）均未实现；身份只按势力归属推得，无名望、好感与信任状态 | 按 `design/04_actions.md` §8–§16 的卡片补命令与校验，并按 `implementation/03_data_contract.md` §2.8 补字段 |

## 3. 维护规约

- 新增规则时，MUST 在本表新增一行并分配新 `R-*` 编号。
- 拆分规则时，旧编号保留并标记 `Deprecated`，新编号追加，MUST NOT 覆盖旧行。
- 任何任务开始前，必须在 `docs/tasks/` 工单中引用至少一个 `R-*`、`A-*`、`F-*`、`UI-*`。
- 任务完成后，MUST 更新本表状态与备注，并补上测试入口。
