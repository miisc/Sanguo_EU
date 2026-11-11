# 规则追踪映射

**层级** `implementation/` ｜ **用途** 建立规则条目到交互、动作、流程、代码入口与测试用例的追踪映射 ｜ **读者** 实现者、验收者、自动化 agent ｜ **上游** 全部 `rules/`、`design/02_ui.md`、`design/04_actions.md`、`design/05_flows.md` ｜ **下游** `docs/tasks/00_task_template.md`、实现与测试

> 本文是规则实现追踪表，不重新定义规则。规则正文以 `rules/` 为准，代码现状以 `implementation/01_architecture.md` 为准。

## 0. 使用方式

- 每条可实现规则必须至少映射到一个动作或流程，且至少映射到一个测试入口。
- 状态只允许三种：`待实现`、`已实现`、`已决策不实现`。
- 状态变更时，MUST 同步 `docs/tasks/` 中对应任务和本表。
- 规则编号语义稳定；废弃编号标记为 `Deprecated`，MUST NOT 复用。
- 自动执行时若用户未指定工单，MUST 将 §2 按表格顺序视为工作队列：选择第一条尚未完成的差异，按“处理策略”拆成单一垂直切片，并先依 `docs/tasks/00_task_template.md` 生成工单；完成并更新本表后再取下一条。遇到依赖项时 MUST 先完成依赖行；MUST NOT 跳过未完成行自行挑选更大范围。

## 1. 规则编号与映射

| 规则 ID | 规则锚点 | 交互 ID | 动作 ID | 流程 ID | 代码入口（目标） | 测试入口（目标） | 状态 | 备注 |
|---|---|---|---|---|---|---|---|---|
| `R-SCALE-001` | `rules/00_scale.md` §1~§4 | `UI-CITY-001` | `A-ECO-001` | `F-ECO-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 全局计量与取整口径；Phase 0 `core.ts` 不属于当前运行链 |
| `R-TIME-001` | `rules/01_time.md` §2 | `UI-TIME-001` | `A-TIME-001` | `F-TIME-001` | `src/simulation/timeController.ts` | `tests/timeController.test.ts` | 待实现 | 日历与闰年 |
| `R-TIME-002` | `rules/01_time.md` §3 | `UI-TIME-001` | `A-TIME-001` | `F-TIME-001` | `src/simulation/timeController.ts` | `tests/timeController.test.ts` | 待实现 | 速度仅影响频率 |
| `R-TIME-003` | `rules/01_time.md` §4~§5 | `UI-TIME-001` | `A-TIME-001` | `F-TIME-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现 | 每日步骤与月初结算顺序已接入；君主野望在第 12 步判定 |
| `R-TIME-004` | `rules/01_time.md` §6 | `UI-TIME-001` | `A-TIME-001` | `F-ECO-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现 | 9 月 1 日每日第 6 步秋收；与月收入分开入账 |
| `R-TIME-005` | `rules/01_time.md` §7 | `UI-EVT-001`, `UI-SYS-002` | `A-EVT-001`, `A-SYS-003` | `F-TIME-001`, `F-CHA-001` | `src/Liubiao196.tsx`, `src/simulation/liubiao196.ts` | `tests/liubiao196-ui.test.tsx`, `tests/liubiao196.test.ts` | 待实现 | 固定刘表开局下的自动暂停已实现；按当前玩家身份与浪人本人判定通知相关性尚未实现 |
| `R-TIME-006` | `rules/01_time.md` §8 | `UI-SYS-001` | `A-SYS-001`, `A-SYS-002` | `F-SYS-001` | `src/Liubiao196.tsx` | `tests/liubiao196.test.ts` | 已实现 | 存读档确定性 |
| `R-MAP-001` | `rules/02_map.md` §1~§3 | `UI-MIL-001` | `A-MIL-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 节点与道路须与 `content/01_world.md` §3 一致；代码为 32 城 / 37 路 |
| `R-MAP-002` | `rules/02_map.md` §4 | `UI-MIL-001` | `A-MIL-001`, `A-MIL-002`, `A-PER-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 路线选定与锁定 |
| `R-MAP-003` | `rules/02_map.md` §4（到达己方直入） | `UI-MIL-001` | `A-MIL-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现 | 目标城到达时若已归进攻方，部队并入可调守军，保留固定守军且不发生战斗 |
| `R-MAP-004` | `rules/02_map.md` §7 | `UI-MAP-001` | `A-INT-001` | `F-INT-001` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx` | 已实现 | 自城/一跳视野、观测记录、30/90 日时效、未知信息遮蔽与观察者清理 |
| `R-ECO-001` | `rules/03_economy.md` §1~§2 | `UI-CITY-001` | `A-ECO-001` | `F-ECO-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 月度收入 |
| `R-ECO-002` | `rules/03_economy.md` §3 | `UI-CITY-001` | `A-ECO-001` | `F-ECO-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 人口增长与治安 |
| `R-ECO-003` | `rules/03_economy.md` §4 | `UI-TIME-001` | `A-TIME-001` | `F-ECO-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现 | 秋收产量按结算时人口入账，月粮收入照常结算 |
| `R-ECO-004` | `rules/03_economy.md` §1.1、§5 | `UI-CITY-001`, `UI-GOV-001` | `A-ECO-001`, `A-ECO-002` | `F-ECO-001` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx`, `e2e/mvp.spec.ts` | 待实现 | 单城/全境征募；本城执行资格及在途排除已接入，共用于出征、调兵、NPC 与建议；无驻将分配整笔拒绝 |
| `R-ECO-005` | `rules/03_economy.md` §6 | `UI-MIL-001`, `UI-MIL-002` | `A-MIL-001`, `A-MIL-002` | `F-MIL-001` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx` | 已实现 | 出征与调兵均按兵力乘道路天数扣粮；荆州局势加成向上取整，玩家出征界面按目标路线自动计算并展示最低粮草 |
| `R-MIL-001` | `rules/04_military.md` §1~§3 | `UI-MIL-001` | `A-MIL-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 胜负判定；§1.1 分兵种校验与 §2 出征训练度快照为已知差异项 |
| `R-MIL-002` | `rules/04_military.md` §4 | `UI-MIL-001` | `A-MIL-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 伤亡分摊 |
| `R-MIL-003` | `rules/04_military.md` §5~§6 | `UI-MIL-001` | `A-MIL-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 占领/撤退与动员关系 |
| `R-MIL-004` | `rules/04_military.md` §5.1~§5.2 | `UI-MIL-001` | `A-MIL-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 全军覆没时的战死判定与城破撤离；代码未实现 |
| `R-DIP-001` | `rules/05_diplomacy.md` §1~§2、§9 | `UI-DIP-001`, `UI-DIP-002`, `UI-DIP-003`, `UI-DIP-004` | `A-DIP-001`, `A-DIP-002`, `A-DIP-004`–`A-DIP-006` | `F-DIP-001`–`F-DIP-005` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 劝降并入清理情报已接入；停战、劝降与借兵的待回应类型未建模 |
| `R-DIP-002` | `rules/05_diplomacy.md` §3~§4 | `UI-DIP-001`, `UI-DIP-004` | `A-DIP-001`, `A-DIP-004`–`A-DIP-006` | `F-DIP-001`–`F-DIP-004` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 第 7 日回应与接受条件；回应日未锁定、联姻恒拒、停战/劝降/借兵分支未实现 |
| `R-DIP-003` | `rules/05_diplomacy.md` §5~§11 | `UI-DIP-001`–`UI-DIP-004` | `A-DIP-002`–`A-DIP-007` | `F-DIP-001`–`F-DIP-005` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196-ui.test.tsx`, `tests/liubiao196.test.ts` | 待实现 | 条约、停战、赠礼、劝降、借兵、断交及相关冷却 |
| `R-NPC-001` | `rules/06_npc.md` §1~§4 | `UI-TIME-001`, `UI-CITY-001` | `A-TIME-001`, `A-GOV-001` | `F-ECO-001` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx` | 已实现 | NPC 月初战略与玩家太守任命规则均有单测覆盖 |
| `R-NPC-002` | `rules/06_npc.md` §5 | `UI-TIME-001` | `A-TIME-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现 | 临战征募 |
| `R-NPC-003` | `rules/06_npc.md` §8 | `UI-GOV-003` | `A-GOV-003`, `A-GOV-004` | `F-NPC-001` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx` | 待实现 | 七类官职、任免、NPC 补位已实现；顾问建议覆盖当前可提交动作，完整候选动作集与持久观测风险仍待实现 |
| `R-NPC-004` | `rules/06_npc.md` §9 | `UI-PER-003`, `UI-PER-004`, `UI-GOV-003` | `A-PER-008`–`A-PER-013`, `A-GOV-003`, `A-GOV-004` | `F-NPC-001`, `F-PER-001`, `F-CHA-002` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 婚配/纳妾/收养/出生、任免、外交提议/条约、死亡/继承、攻击/占领记忆已接入；登用、赠礼、援助、俘虏处置等未接入 |
| `R-EVT-001` | `rules/07_events.md` §2 | `UI-EVT-001` | `A-TIME-001` | `F-EVT-001` | `src/simulation/eventCatalog.ts`, `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现 | 历史事件单次检查 |
| `R-EVT-002` | `rules/07_events.md` §3 | `UI-EVT-001` | `A-TIME-001` | `F-EVT-001` | `src/simulation/rng.ts`, `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 固定刘表开局下的月初抽取与冷却已实现；无玩家势力时的空候选集尚未实现 |
| `R-EVT-003` | `rules/07_events.md` §4 | `UI-EVT-001` | `A-EVT-001` | `F-EVT-001` | `src/simulation/eventCatalog.ts`, `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx`, `e2e/mvp.spec.ts` | 已实现 | 事件效果钳制；选择后立即显示实际变化，结果确认前暂停，未确认结果随存档恢复，确认不重复施加效果 |
| `R-CHA-001` | `rules/08_character.md` §2 | `UI-PER-002` | `A-TIME-001` | `F-TIME-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现 | 生卒年、年龄与寿限已建模并迁移；UI 显示年龄 |
| `R-CHA-002` | `rules/08_character.md` §3~§4 | `UI-PER-002` | `A-TIME-001` | `F-TIME-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现 | 月初第 6 步健康判定、有效属性与行动资格已接入；UI 显示健康状态 |
| `R-CHA-003` | `rules/08_character.md` §5~§7 | `UI-PER-002` | `A-TIME-001` | `F-TIME-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 疾病死亡、家庭关系收尾、指定继承人即位、玩家接替、无副将死亡主将零统率和无君主行动停止已接入；被俘清理等边界仍缺 |
| `R-CHA-004` | `rules/08_character.md` §9~§10 | `UI-PER-004` | `A-PER-010`, `A-PER-011`, `A-PER-013` | `F-CHA-002` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx` | 待实现 | 同势力婚配、纳妾、收养、生育、子女字段与详情已接入；浪人婚配和完整继承/被俘边界仍缺 |
| `R-CHA-005` | `rules/08_character.md` §11 | `UI-PER-004` | `A-PER-012` | `F-CHA-002` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx` | 已实现 | 教育重点命令、家庭详情入口、默认重点与年度属性成长均已覆盖 |
| `R-AMB-001` | `rules/09_ambition.md` §1~§2 | `UI-AMB-001` | `A-TIME-001` | `F-AMB-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | s196 玩家君主与 NPC 君主持有者、目标和历史已实现；武将/浪人玩家身份仍为差异 |
| `R-AMB-002` | `rules/09_ambition.md` §3 | `UI-AMB-001` | `A-TIME-001` | `F-AMB-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 君主野望第 12 步判定、奖励、玩家暂停与 NPC 非阻断动态已实现；被俘暂停未接入 |
| `R-AMB-003` | `rules/09_ambition.md` §4~§6 | `UI-AMB-001` | `A-TIME-001` | `F-AMB-001` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx` | 待实现 | s196 君主目标生成、历史初始目标与进度摘要已实现；武将/浪人目标和 s200/s208 初始目标未实现 |
| `R-IDN-001` | `rules/10_identity.md` §1~§3 | `UI-PER-002` | `A-PER-002`–`A-PER-007`（权限校验） | `F-IDN-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 身份即时推导与权限表、剧本/人物开局选择未实现；`scenarioId` 字段存在但当前只支持 `s196` |
| `R-IDN-002` | `rules/10_identity.md` §4~§5 | `UI-PER-002`, `UI-PER-003` | `A-PER-002`, `A-PER-003`, `A-PER-004`, `A-PER-005`, `A-PER-008`, `A-PER-009` | `F-IDN-001`, `F-PER-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 声望变化与个人行动未接入；关系行动及拜访/登用/人物赠礼冷却记录未建模 |
| `R-IDN-003` | `rules/10_identity.md` §6 | `UI-PER-002` | `A-PER-006`, `A-PER-007` | `F-IDN-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 起兵与自立；依赖 `rules/04_military.md` §5.2 撤离 |

未标注为“已实现”的条目尚未逐条对照代码核验；核验后按 §0 更新状态。

## 2. 缺口与决策记录

覆盖 `implementation/01_architecture.md` §6 的全部规则/内容差异；同一实现切片可关联多个规则 ID。

| 关联 ID | 类型 | 说明 | 处理策略 |
|---|---|---|---|
| `R-MIL-001` | 规则-实现差异 | 可调守军未分兵种记录与校验；出征未锁定发起时训练度 | 先补数据契约与存档迁移，再改校验和战斗快照 |
| `R-DIP-001` | 规则-实现差异 | `Proposal.action` 仅有求和、结盟、联姻，停战、劝降与借兵提议未建模 | 扩展提议类型与存档校验 |
| `R-DIP-002` | 规则-实现差异 | 回应未锁定第 7 日；联姻恒被拒绝；新增提议类型没有回应分支 | 先补测试，再改 NPC 回应判定 |
| `R-DIP-003` | 规则-实现差异 | 势力赠礼、劝降、借兵、断交及人物行动冷却未写入状态 | 先补数据契约与存档迁移，再实现冷却校验 |
| `R-NPC-003` | 规则-实现差异 | 七类官职、玩家任免与 NPC 补位已完成；只读建议目前仅覆盖已建模命令，且使用当前可见范围而非持久观测记录 | 随其他动作与情报记录实现扩展完整候选集、观测日期与风险计算 |
| `R-NPC-004` | 规则-实现差异 | 婚配、纳妾、收养、出生、任命/免职、外交提议/条约、死亡/继承、攻击/占领已写入知情人物记忆并可存档；登用、赠礼、援助、俘虏处置、释放等事件记忆尚未接入 | 复用已验证的观察者、序号和裁剪机制接入其他已有规则事件 |
| `R-MAP-001` | 内容-实现差异 | 代码场景规模小于 `content/01_world.md` | 按内容层补齐场景数据并提升存档版本 |
| `R-AMB-001`~`R-AMB-003` | 规则-实现差异 | s196 君主野望链已实现；武将/浪人野望、被俘暂停与 s200/s208 初始目标仍缺 | 等待身份行动与被俘状态建模后，按 `rules/09_ambition.md`、`content/04_ambitions.md` 补齐剩余身份及剧本 |
| `R-CHA-003` | 规则-实现差异 | 指定继承人、家庭继承排序、玩家接替、家庭关系收尾、无副将死亡主将零统率和无君主势力停止 NPC 行动已接入；被俘死亡清理等边界未完整实现 | 补齐被俘状态后补剩余死亡边界测试 |
| `R-CHA-004` | 规则-实现差异 | 同势力婚配、纳妾、收养、生育、子女字段与教育已接入；浪人婚配依赖无所属身份状态，完整继承/被俘边界仍缺 | 补齐身份状态和被俘机制后完成对应家庭、继承分支 |
| `R-MIL-004` | 规则-实现差异 | 全军覆没的战死判定与城破撤离未实现 | 先在战斗结算补分支测试，再改结算与撤离 |
| `R-IDN-001`~`R-IDN-003` | 规则-实现差异 | 身份转换与个人行动未实现；剧本/人物开局选择未实现（状态含 `scenarioId`，但仅接受 `s196`）；身份只按固定玩家势力处理；声望字段已建模但规则要求的变化未接入，行动冷却与好感/信任关系行动未完整实现 | 按 `design/04_actions.md` §8–§16 的卡片补命令与校验，并按 `implementation/03_data_contract.md` §2.8 补字段 |
| `R-TIME-005`, `R-EVT-002` | 规则-实现差异 | 暂停与随机事件只支持固定刘表玩家势力，未按玩家身份动态判定，也没有浪人无势力分支 | 接入身份与剧本选择后，补暂停相关性和空候选集测试 |

## 3. 维护规约

- 新增规则时，MUST 在本表新增一行并分配新 `R-*` 编号。
- 拆分规则时，旧编号保留并标记 `Deprecated`，新编号追加，MUST NOT 覆盖旧行。
- 任何任务开始前，必须在 `docs/tasks/` 工单中引用至少一个 `R-*`、`A-*`、`F-*`、`UI-*`。
- 任务完成后，MUST 更新本表状态与备注，并补上测试入口。
