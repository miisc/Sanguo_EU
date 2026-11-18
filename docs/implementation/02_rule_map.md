# 规则追踪映射

**层级** `implementation/` ｜ **用途** 建立规则条目到交互、动作、流程、代码入口与测试用例的追踪映射 ｜ **读者** 实现者、验收者、自动化 agent ｜ **上游** 全部 `rules/`、`design/02_ui.md`、`design/04_actions.md`、`design/05_flows.md` ｜ **下游** `docs/tasks/00_task_template.md`、实现与测试

> 本文是规则实现追踪表，不重新定义规则。规则正文以 `rules/` 为准，代码现状以 `implementation/01_architecture.md` 为准。

## 0. 使用方式

- 每条可实现规则必须至少映射到一个动作或流程，且至少映射到一个测试入口。
- 状态只允许三种：`待实现`、`已实现`、`已决策不实现`。
- 本表的状态是实现覆盖度，不是规则确认状态；规则的 `推断 / 待确认 / 已确认` 继承其权威正文，MUST NOT 因标注调整重置已验证的实现，也 MUST NOT 将推断自动升级为用户确认。实体字段与派生状态绑定见 `implementation/03_data_contract.md` §2.10。
- 状态变更时，MUST 同步 `docs/tasks/` 中对应任务和本表。
- 规则编号语义稳定；废弃编号标记为 `Deprecated`，MUST NOT 复用。
- 自动执行时若用户未指定工单，MUST 将 §2 按表格顺序视为工作队列：选择第一条尚未完成的差异，按“处理策略”拆成单一垂直切片，并先依 `docs/tasks/00_task_template.md` 生成工单；完成并更新本表后再取下一条。遇到依赖项时 MUST 先完成依赖行；MUST NOT 跳过未完成行自行挑选更大范围。
- 工单中的待核验项 MUST 先核对当前运行链与测试，再判定实际缺口；暂缓项 MUST NOT 自动恢复实施。工单子任务状态与本表的规则实现覆盖状态分别维护。

## 1. 规则编号与映射

| 规则 ID | 规则锚点 | 交互 ID | 动作 ID | 流程 ID | 代码入口（目标） | 测试入口（目标） | 状态 | 备注 |
|---|---|---|---|---|---|---|---|---|
| `R-SCALE-001` | `rules/00_scale.md` §1~§5 | `UI-CITY-001` | `A-ECO-001` | `F-ECO-001` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx` | 待实现 | 按 `spec/r-scale-001.md` 对当前运行链逐项核验；人口零值、事件下限、月粮农业项、资源归属、动员/增长率、round-half-up、随机事件城防范围及征募原子拒绝有实现/测试证据；战斗伤亡规则例有真实结算测试，但其他百分数字段的完整精度/边界与未实现的城防工程写入仍有未验证项，因此不标整条已实现；零人口征募预览已防止非有限值；Phase 0 `core.ts` 不属于当前运行链 |
| `R-TIME-001` | `rules/01_time.md` §2 | `UI-TIME-001` | `A-TIME-001` | `F-TIME-001` | `src/simulation/liubiao196.ts` (`createLiubiao196State`, `daysInMonth`, `advanceDay`, `applyLiubiao196Command`) | `tests/liubiao196.test.ts` | 已实现 | `spec/r-time-001.md` TC-1–TC-9 本轮真实命令日历核验通过：默认开局/首日金粮、公历闰年与世纪例外、30/31 日月末、月界收入仅一次及复用 196-12-31→197-01-01；矩阵和限制见 `tasks/21_remaining_gaps.md` §7。仅表示 R-TIME-001 覆盖，不代表 R-TIME-002 或 `21.21` 完成 |
| `R-TIME-002` | `rules/01_time.md` §3 | `UI-TIME-001` | `A-TIME-001` | `F-TIME-001` | `src/simulation/timeController.ts` | `tests/timeController.test.ts` | 待实现 | 速度仅影响频率 |
| `R-TIME-003` | `rules/01_time.md` §4~§5 | `UI-TIME-001` | `A-TIME-001` | `F-TIME-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现 | 每日步骤与月初结算顺序已接入；君主野望在第 12 步判定 |
| `R-TIME-004` | `rules/01_time.md` §6 | `UI-TIME-001` | `A-TIME-001` | `F-ECO-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现 | 9 月 1 日每日第 6 步秋收；与月收入分开入账 |
| `R-TIME-005` | `rules/01_time.md` §7 | `UI-EVT-001`, `UI-SYS-002` | `A-EVT-001`, `A-SYS-003` | `F-TIME-001`, `F-CHA-001` | `src/Liubiao196.tsx`, `src/simulation/liubiao196.ts` | `tests/liubiao196-ui.test.tsx`, `tests/liubiao196.test.ts` | 待实现 | 固定刘表开局下的自动暂停已实现；按当前玩家身份与浪人本人判定通知相关性尚未实现；天下动态期限待 `tasks/18_document_numeric_sources.md` 核验 |
| `R-TIME-006` | `rules/01_time.md` §8 | `UI-SYS-001` | `A-SYS-001`, `A-SYS-002` | `F-SYS-001` | `src/Liubiao196.tsx` | `tests/liubiao196.test.ts` | 已实现 | 存读档确定性 |
| `R-MAP-001` | `rules/02_map.md` §1~§3 | `UI-MIL-001` | `A-MIL-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 节点与道路须与 `content/01_world.md` §3 一致；代码为 32 城 / 37 路 |
| `R-MAP-002` | `rules/02_map.md` §4 | `UI-MIL-001` | `A-MIL-001`, `A-MIL-002`, `A-PER-001` | `F-MIL-001` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx`, `src/styles.css` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx`, `tests/jiangling-fixture.ts`, `e2e/mvp.spec.ts`（`Jiangling`） | 待实现 | 路线选定与锁定；`move-garrison` 命令 / `Liubiao196Transfer` 已按步/骑/水军三兵种建模、按兵种独立校验与守恒，城市快捷弹窗调兵改为三兵种输入，旧存档 19→20 显式迁移已完成；训练度快照数值消费切片已落地，用户 2026-11-15 授权推断后依赖已解除；江陵真实命令占领后，从襄阳选点与两种确认已有模拟/UI/浏览器回归，已修复编组提示框拦截地图指针（保留取消按钮）及己方/非相邻目标原因反馈；此切片不包含求和/结盟/停战条件，不代表完整外交合规；其余验收待 `tasks/21_remaining_gaps.md` 子任务 `21.21` 核验，本行状态保持 `待实现`、未标整条完成 |
| `R-MAP-003` | `rules/02_map.md` §4（到达己方直入） | `UI-MIL-001` | `A-MIL-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现 | 目标城到达时若已归进攻方，部队并入可调守军，保留固定守军且不发生战斗 |
| `R-MAP-004` | `rules/02_map.md` §7 | `UI-MAP-001` | `A-INT-001` | `F-INT-001` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx`, `e2e/mvp.spec.ts`（`Jiangling`） | 已实现 | 自城/一跳视野、观测记录、30/90 日时效、未知信息遮蔽与观察者清理；出征不可选信息卡先判当前情报，未知/旧情报仅提示情报不足；指针悬停支持禁用目标；新增江陵真实占领后刷新、隐藏规范数据变更不影响反馈、浏览/选点不改规范状态回归 |
| `R-ECO-001` | `rules/03_economy.md` §1~§2 | `UI-CITY-001` | `A-ECO-001` | `F-ECO-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 月度收入 |
| `R-ECO-002` | `rules/03_economy.md` §3 | `UI-CITY-001` | `A-ECO-001` | `F-ECO-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 人口增长与治安 |
| `R-ECO-003` | `rules/03_economy.md` §4 | `UI-TIME-001` | `A-TIME-001` | `F-ECO-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现 | 秋收产量按结算时人口入账，月粮收入照常结算 |
| `R-ECO-004` | `rules/03_economy.md` §1.1、§5 | `UI-CITY-001`, `UI-GOV-001` | `A-ECO-001`, `A-ECO-002` | `F-ECO-001` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx`, `e2e/mvp.spec.ts` | 待实现 | 单城/全境征募；本城执行资格及在途排除已接入，共用于出征、调兵、NPC 与建议；无驻将分配整笔拒绝；征募入城按步/骑/水军逐兵种守恒（水军不由征募产生），旧存档 19→20 迁移完成 |
| `R-ECO-005` | `rules/03_economy.md` §6 | `UI-MIL-001`, `UI-MIL-002` | `A-MIL-001`, `A-MIL-002` | `F-MIL-001` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx`, `e2e/mvp.spec.ts`（`Jiangling`） | 已实现 | 出征与调兵均按兵力乘道路天数扣粮；荆州局势加成向上取整，玩家出征界面按目标路线自动计算并展示最低粮草；江陵选点切片复用粮草计算，已知合法目标仅因势力库存不足时信息卡提示行军预计天数与库存缺口，拒绝与预览不改变规范状态 |
| `R-MIL-001` | `rules/04_military.md` §1~§3 | `UI-MIL-001` | `A-MIL-001` | `F-MIL-001` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx` | 待实现 | 胜负判定；§1.1 分兵种校验已落地（可调守军三兵种库存、按兵种独立校验与原子扣减、全路径守恒，旧存档 19→20 显式迁移）；训练度快照切片已落地（字段初始化、`trainingAtLaunch` 发起锁定与结算消费、数值验收），用户 2026-11-15 授权推断后来源核验依赖已解除；整条 `R-MIL-001` 完成判定与其余验收仍待 `tasks/21_remaining_gaps.md` 子任务 `21.21` 按当前运行链与真实测试逐项裁定，本行状态保持 `待实现`、MUST NOT 标整条完成 |
| `R-MIL-002` | `rules/04_military.md` §4 | `UI-MIL-001` | `A-MIL-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 伤亡分摊；守方两槽伤亡总量、胜负判定与战报口径不变，可调守军损失按 §4 兵种比例分摊 + 余数步→骑→水军补足下钻到三兵种逐项扣减；其余验收待核验 |
| `R-MIL-003` | `rules/04_military.md` §5~§6 | `UI-MIL-001` | `A-MIL-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 占领/撤退与动员关系；占领、友军/己方目标直接入城、战败返回、调兵抵达、事件增减、撤军、NPC 补兵等守军增减路径已逐兵种守恒；其余验收待核验 |
| `R-MIL-004` | `rules/04_military.md` §5.1~§5.2 | `UI-MIL-001` | `A-MIL-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 全军覆没时的战死判定与城破撤离；代码未实现 |
| `R-DIP-001` | `rules/05_diplomacy.md` §1~§2、§9 | `UI-DIP-001`, `UI-DIP-002`, `UI-DIP-003`, `UI-DIP-004` | `A-DIP-001`, `A-DIP-002`, `A-DIP-004`–`A-DIP-006` | `F-DIP-001`–`F-DIP-005` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 劝降并入清理情报已接入；停战、劝降与借兵的待回应类型未建模 |
| `R-DIP-002` | `rules/05_diplomacy.md` §3~§4 | `UI-DIP-001`, `UI-DIP-004` | `A-DIP-001`, `A-DIP-004`–`A-DIP-006` | `F-DIP-001`–`F-DIP-004` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 第 7 日回应与接受条件；回应日未锁定、联姻恒拒、停战/劝降/借兵分支未实现 |
| `R-DIP-003` | `rules/05_diplomacy.md` §5~§11 | `UI-DIP-001`–`UI-DIP-004` | `A-DIP-002`–`A-DIP-007` | `F-DIP-001`–`F-DIP-005` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196-ui.test.tsx`, `tests/liubiao196.test.ts` | 待实现 | 条约、停战、赠礼、劝降、借兵、断交及相关冷却 |
| `R-NPC-001` | `rules/06_npc.md` §1~§4 | `UI-TIME-001`, `UI-CITY-001` | `A-TIME-001`, `A-GOV-001` | `F-ECO-001` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx` | 已实现 | NPC 月初战略与玩家太守任命规则均有单测覆盖；NPC 月度训练已落地（经同一 `train-troops` 命令、阈值 `60`），训练阈值与成本为 `[状态: 推断]`（用户 2026-11-15 授权合理推断，来源与独立依据见 `docs/tasks/18` §2.4，非来源核验通过、非用户明确确认）；用户授权推断后上一轮「训练数值待核验」依赖已解除；本行为实现覆盖状态、不代表数值已确认，也不代表整条规则完成 |
| `R-NPC-002` | `rules/06_npc.md` §5 | `UI-TIME-001` | `A-TIME-001` | `F-MIL-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现 | 临战征募 |
| `R-NPC-003` | `rules/06_npc.md` §8 | `UI-GOV-003` | `A-GOV-003`, `A-GOV-004` | `F-NPC-001` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx` | 待实现 | 七类官职、任免、NPC 补位已实现；顾问建议覆盖当前可提交动作，完整候选动作集与持久观测风险仍待实现 |
| `R-NPC-004` | `rules/06_npc.md` §9 | `UI-PER-003`, `UI-PER-004`, `UI-GOV-003` | `A-PER-008`–`A-PER-013`, `A-GOV-003`, `A-GOV-004` | `F-NPC-001`, `F-PER-001`, `F-CHA-002` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 婚配/纳妾/收养/出生、任免、外交提议/条约、死亡/继承、攻击/占领记忆已接入；登用、赠礼、援助、俘虏处置等未接入 |
| `R-EVT-001` | `rules/07_events.md` §2 | `UI-EVT-001` | `A-TIME-001` | `F-EVT-001` | `src/simulation/eventCatalog.ts`, `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现 | 历史事件单次检查 |
| `R-EVT-002` | `rules/07_events.md` §3 | `UI-EVT-001` | `A-TIME-001` | `F-EVT-001` | `src/simulation/rng.ts`, `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 固定刘表开局下的月初抽取与冷却已实现；无玩家势力时的空候选集尚未实现 |
| `R-EVT-003` | `rules/07_events.md` §4 | `UI-EVT-001` | `A-EVT-001` | `F-EVT-001` | `src/simulation/eventCatalog.ts`, `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx`, `e2e/mvp.spec.ts` | 已实现 | 事件效果钳制；选择后立即显示实际变化，结果确认前暂停，未确认结果随存档恢复，确认不重复施加效果 |
| `R-CHA-001` | `rules/08_character.md` §2 | `UI-PER-002` | `A-TIME-001` | `F-TIME-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现 | 生卒年、年龄与寿限已建模并迁移；UI 显示年龄 |
| `R-CHA-002` | `rules/08_character.md` §3~§4 | `UI-PER-002` | `A-TIME-001` | `F-TIME-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 已实现（数值来源待核验） | 月初第 6 步健康判定、有效属性与行动资格已接入；现有参数仅为实现现值，不是权威来源；数值核验见 `tasks/18_document_numeric_sources.md` |
| `R-CHA-003` | `rules/08_character.md` §5~§7 | `UI-PER-002`, `UI-GOV-002`, `UI-SYS-002` | `A-TIME-001`, `A-GOV-002`, `A-SYS-003` | `F-TIME-001`, `F-CHA-001` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx` | 待实现 | 疾病死亡、家庭关系收尾、指定继承人即位、玩家接替、无副将死亡主将零统率和无君主行动停止已接入；立嗣命令整体拒绝，见 `tasks/17_designated_heir_candidates.md`；被俘清理等边界仍缺 |
| `R-CHA-004` | `rules/08_character.md` §9~§10 | `UI-PER-004` | `A-PER-010`, `A-PER-011`, `A-PER-013` | `F-CHA-002` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx` | 待实现 | 同势力婚配、纳妾、收养、生育、子女字段与详情已接入；浪人婚配和完整继承/被俘边界仍缺 |
| `R-CHA-005` | `rules/08_character.md` §11 | `UI-PER-004` | `A-PER-012` | `F-CHA-002` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx` | 已实现 | 教育重点命令、家庭详情入口、默认重点与年度属性成长均已覆盖 |
| `R-AMB-001` | `rules/09_ambition.md` §1~§2 | `UI-AMB-001` | `A-TIME-001` | `F-AMB-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | s196 玩家君主与 NPC 君主持有者、目标和历史已实现；武将/浪人玩家身份仍为差异 |
| `R-AMB-002` | `rules/09_ambition.md` §3 | `UI-AMB-001` | `A-TIME-001` | `F-AMB-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 君主野望第 12 步判定、奖励、玩家暂停与 NPC 非阻断动态已实现；被俘暂停未接入 |
| `R-AMB-003` | `rules/09_ambition.md` §4~§6 | `UI-AMB-001` | `A-TIME-001` | `F-AMB-001` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx` | 待实现 | s196 君主目标生成、历史初始目标与进度摘要已实现；武将/浪人目标和 s200/s208 初始目标未实现 |
| `R-IDN-001` | `rules/10_identity.md` §1~§3 | `UI-PER-002` | `A-PER-002`–`A-PER-007`（权限校验） | `F-IDN-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 身份即时推导与权限表、剧本/人物开局选择未实现；`scenarioId` 字段存在但当前只支持 `s196` |
| `R-IDN-002` | `rules/10_identity.md` §4~§5 | `UI-PER-002`, `UI-PER-003` | `A-PER-002`, `A-PER-003`, `A-PER-004`, `A-PER-005`, `A-PER-008`, `A-PER-009` | `F-IDN-001`, `F-PER-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 声望变化与个人行动未接入；关系行动及拜访/登用/人物赠礼冷却记录未建模 |
| `R-IDN-003` | `rules/10_identity.md` §6 | `UI-PER-002` | `A-PER-006`, `A-PER-007` | `F-IDN-001` | `src/simulation/liubiao196.ts` | `tests/liubiao196.test.ts` | 待实现 | 起兵与自立；依赖 `rules/04_military.md` §5.2 撤离 |
| `R-ECO-006` | `rules/03_economy.md` §8 | `UI-CITY-002`, `UI-CITY-004` | `A-ECO-003`, `A-ECO-004`, `A-ECO-008` | `F-ECO-002` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx`, `e2e/mvp.spec.ts` | 待实现 | 本切片发展商业、发展农业、独立持久化冷却与 v22 迁移已实现；修筑城防仍未实现，故整条规则保持待实现；`tasks/21_remaining_gaps.md` 子任务 `21.01` |
| `R-ECO-007` | `rules/03_economy.md` §3、§9 | `UI-CITY-003` | `A-ECO-005`, `A-ECO-006`, `A-ECO-007` | `F-ECO-003` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx` | 待实现 | 民生、安抚/赈济/临时征税与冷却；`tasks/21_remaining_gaps.md` 子任务 `21.02` |
| `R-MIL-005` | `rules/04_military.md` §1.2 | `UI-MIL-003` | `A-MIL-003` | `F-MIL-002` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx` | 待实现 | 在途撤军与召回（仍待实现）；既有撤军返兵路径已按步/骑/水军三兵种返还原城；`tasks/21_remaining_gaps.md` 子任务 `21.04` |
| `R-MIL-006` | `rules/04_military.md` §5.3 | `UI-MIL-004` | `A-MIL-004`, `A-MIL-005` | `F-PRI-001` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx` | 待实现 | 被俘判定、处置与赎金；NPC 俘获玩家人物的届满处置优先使用专门分支；`tasks/21_remaining_gaps.md` 子任务 `21.06` |
| `R-MIL-007` | `rules/04_military.md` §2.1 | `UI-MIL-005` | `A-MIL-006` | `F-MIL-003` | `src/simulation/liubiao196.ts`, `src/Liubiao196.tsx` | `tests/liubiao196.test.ts`, `tests/liubiao196-ui.test.tsx` | 已实现 | 训练守军动作、冷却与训练度成长（`train-troops`）已落地并有模拟 / UI / 迁移测试覆盖；训练参数为 `[状态: 推断]`（用户 2026-11-15 授权合理推断，非来源核验通过、非用户明确确认，独立依据与局限见 `docs/tasks/18` §2.4），推断数值局限已登记；本行仅表示该切片实现覆盖，`R-MIL-001` / `R-MAP-002` 整条完成判定与其余验收仍待 `tasks/21_remaining_gaps.md` 子任务 `21.21`；确认状态 MUST NOT 冒充整条规则完成 |

未标注为“已实现”的条目不代表整条规则都缺失。备注已指出的差异按相应工单处理；其余尚未逐验收项核验的覆盖由 `tasks/21_remaining_gaps.md` 子任务 `21.21` 核对后按 §0 更新状态。

## 2. 缺口与决策记录

覆盖 `implementation/01_architecture.md` §6 与 `implementation/03_data_contract.md` §2.8–§2.10 的全部已知差异；同一实现切片可关联多个规则 ID。未逐项核验的规则、历史门禁和暂缓要求单独登记，不作为已证实代码缺失。剩余子任务的状态、依赖与完成条件见 `tasks/21_remaining_gaps.md` §3。

| 关联 ID | 类型 | 说明 | 处理策略 |
|---|---|---|---|
| `R-MIL-001`, `R-MAP-002` | 规则-实现差异 | 分兵种切片已落地（可调守军为步/骑/水军三兵种库存、按兵种独立校验与守恒，旧存档 19→20 显式迁移已完成）；剩余差异为出征未锁定发起时训练度 | `tasks/16_campaign_composition_snapshot.md` 登记分兵种切片结果；用户 2026-11-15 授权对四组待确认数值合理推断后，训练字段初始化与快照数值消费的依赖**已解除**，训练度单一垂直切片已落地（字段初始化、`trainingAtLaunch` 消费、数值验收）；上一轮「阻断不解除」结论保留为历史记录（见 `docs/tasks/18` §2.1–§2.3 与 §2.4「用户授权推断后已解除」）；`docs/tasks/18` 全量数值迁移与生成入口仍待执行；其余验收待 `tasks/21_remaining_gaps.md` 子任务 `21.21` 核验；分兵种切片与训练度切片完成均不视为整条 `R-MIL-001` / `R-MAP-002` 完成，状态保持 `待实现` |
| `R-DIP-001` | 规则-实现差异 | `Proposal.action` 仅有求和、结盟、联姻，停战、劝降与借兵提议未建模 | 待执行 `tasks/21_remaining_gaps.md` 子任务 `21.07`，扩展提议类型与存档校验 |
| `R-DIP-002` | 规则-实现差异 | 回应未锁定第 7 日；联姻恒被拒绝；新增提议类型没有回应分支 | 待执行 `tasks/21_remaining_gaps.md` 子任务 `21.08`，先补测试，再改 NPC 回应判定 |
| `R-DIP-003` | 规则-实现差异 | 停战与外交冷却未建模；普通条约和停战的出征限制需分别落实；势力赠礼、劝降、借兵、断交尚未完整按规则结算 | 待执行 `tasks/21_remaining_gaps.md` 子任务 `21.09`–`21.10`，先补对应结构/迁移，再按切片实现；人物行动冷却由 `21.14` 承接 |
| `R-NPC-003` | 规则-实现差异 | 七类官职、玩家任免与 NPC 补位已完成；只读建议目前仅覆盖已建模命令，且使用当前可见范围而非持久观测记录 | 待执行 `tasks/21_remaining_gaps.md` 子任务 `21.19`，随动作切片扩展完整候选集、观测日期与风险计算 |
| `R-NPC-004` | 规则-实现差异 | 婚配、纳妾、收养、出生、任命/免职、外交提议/条约、死亡/继承、攻击/占领已写入知情人物记忆并可存档；拜访、登用、赠礼、援助、断交、俘虏处置、释放等事件记忆尚未完整接入 | 待执行 `tasks/21_remaining_gaps.md` 子任务 `21.20`，复用已验证的观察者、序号和裁剪机制；先核对各事件现有覆盖，不重复已有写入 |
| `R-MAP-001` | 内容-实现差异 | 代码场景规模小于 `content/01_world.md`，历史统计口径需与内容实体逐项核对 | 待执行 `tasks/21_remaining_gaps.md` 子任务 `21.11`，使用权威文档数据补齐场景并显式迁移 |
| `R-AMB-001`~`R-AMB-003` | 规则-实现差异 | s196 君主野望链已实现；武将/浪人野望、被俘暂停与 s200/s208 初始目标仍缺 | 待执行 `tasks/21_remaining_gaps.md` 子任务 `21.18`，按身份、被俘及剧本的实际依赖切片补齐 |
| `R-CHA-003` | 规则-实现差异 | 指定继承人即位、家庭继承排序、玩家接替、家庭关系收尾、无副将死亡主将零统率和无君主势力停止 NPC 行动已接入；主动立嗣与被俘死亡清理等边界未完整实现 | 主动立嗣由 `tasks/17_designated_heir_candidates.md` 承接；被俘生命周期由 `tasks/21_remaining_gaps.md` 子任务 `21.06` 承接，剩余死亡/接替边界由 `21.17` 承接；不把切片完成视为整条规则完成 |
| `R-CHA-004` | 规则-实现差异 | 同势力婚配、纳妾、收养、生育、子女字段与教育已接入；浪人婚配依赖无所属身份状态，完整继承/被俘边界仍缺 | 待执行 `tasks/21_remaining_gaps.md` 子任务 `21.17`，补齐身份与被俘依赖后验证剩余家庭分支 |
| `R-MIL-004` | 规则-实现差异 | 全军覆没的战死判定与城破撤离未实现 | 待执行 `tasks/21_remaining_gaps.md` 子任务 `21.05`，先补战斗分支测试，再改结算与撤离 |
| `R-IDN-001`~`R-IDN-003` | 规则-实现差异 | 身份转换与个人行动未实现；剧本/人物开局选择未实现（状态含 `scenarioId`，但仅接受 `s196`）；身份只按固定玩家势力处理；声望字段已建模但规则要求的变化未接入，行动冷却与好感/信任关系行动未完整实现 | 待执行 `tasks/21_remaining_gaps.md` 子任务 `21.12`–`21.15`，按剧本、身份基础、个人动作、起兵自立分切片执行 |
| `R-TIME-005`, `R-EVT-002` | 规则-实现差异 | 暂停与随机事件只支持固定刘表玩家势力，未按玩家身份动态判定，也没有浪人无势力分支 | 待执行 `tasks/21_remaining_gaps.md` 子任务 `21.16`，先接入身份基础，再补暂停相关性和空候选集测试 |
| `R-SCALE-001`, `R-ECO-001`, `R-CHA-002`, `R-EVT-003`, `R-AMB-003`, `R-MAP-001`, `R-MIL-007`, `R-NPC-001`, `R-TIME-005` | 文档-数据来源差异 | 运行代码手写玩法系数与场景数值，UI 重复计算部分规则，没有权威文档读取/生成链；默认精确数值部分缺具体出处 | 待执行 `tasks/18_document_numeric_sources.md`；逐系统核对来源并迁移，禁止直接把代码现值当权威；用户 2026-11-15 授权推断后，四组数值（训练参数、天下动态 12 秒、健康数值、60/100 口径）已统一标 `[状态: 推断]` 并附独立依据与局限（见 `docs/tasks/18` §2.4），相关依赖切片**已解除**；`docs/tasks/18` 全量数值迁移与文档读取 / 生成入口仍待执行，默认精确数值的推断 ≠ 来源核验通过；测试入口为 §1 对应模拟 / UI 测试及构建；上一轮 `待确认` 结论保留为历史记录 |
| `R-SCALE-001`, `R-IDN-002`, `R-DIP-002`, `R-CHA-003` | 自动验收缺口 | 没有动作卡完整字段、状态绑定、规则引用与逐验收项测试映射的自动检查；“合法执行失败”尚不能仅靠文字引用证明覆盖 | 待执行 `tasks/19_automatic_spec_checks.md`；新增结构检查与可执行验收映射，输出仅包含冲突，缺测试映射不能报告通过；新检查入口在实现后登记 |
| `R-IDN-001`, `R-NPC-003`, `R-CHA-003`, `R-MIL-001` | 动作覆盖待核对 | `select-player-character`、`designate-heir`、`appease-bloc` 是会报错的占位命令，不能从联合类型推断为玩家可执行入口；官职免职等入口与卡片需双向核对；出征卡副将选填而命令参数必填 | 待执行 `tasks/20_player_action_coverage.md`；核对真实 UI 提交路径、参数与既有规则，有规则的缺卡补组装，无规则的占位不自创玩法；测试入口沿用模拟/UI/E2E，未核对项保持待核对 |
| `R-ECO-006`, `R-ECO-007` | 状态/动作实现差异 | 城市工程、民生及其行动冷却字段尚未建模 | 待执行 `tasks/21_remaining_gaps.md` 子任务 `21.01`–`21.02`，数值从权威文档消费，先补结构和迁移再接动作 |
| `R-MIL-007` | 状态/动作实现差异 | 训练字段、训练动作冷却与成长尚未建模；对应训练参数待来源核验 | 参数核验由 `tasks/18_document_numeric_sources.md` 承接；字段 / 快照由 `tasks/16_campaign_composition_snapshot.md` 承接；训练动作由 `tasks/21_remaining_gaps.md` 子任务 `21.03` 承接；用户 2026-11-15 授权推断后训练参数依赖**已解除**，`21.03` 训练守军动作 / 冷却 / 成长已落地并标 `已实现`（推断数值局限见 `docs/tasks/18` §2.4）；`docs/tasks/18` 全量数值迁移仍待后续切片；上一轮 `待确认` 结论保留为历史记录，阻断已解除 |
| `R-MIL-005` | 状态/动作实现差异 | 在途出征召回尚未实现 | 待执行 `tasks/21_remaining_gaps.md` 子任务 `21.04`，独立检查生命周期、返兵及出发城归属 |
| `R-MIL-006` | 状态/动作实现差异 | 被俘字段、判定、处置、赎金与清理尚未建模 | 待执行 `tasks/21_remaining_gaps.md` 子任务 `21.06`，先落实字段、加载与显式迁移，再接被俘相关资格和动作 |
| `R-SCALE-001`, `R-TIME-002`, `R-MAP-002`, `R-ECO-001`, `R-ECO-002`, `R-ECO-004`, `R-MIL-001`, `R-MIL-002`, `R-MIL-003` | 实现覆盖待核验 | 这些追踪行尚未逐验收项核对，不代表每项都已证实缺失；部分切片已实现 | 待核验 `tasks/21_remaining_gaps.md` 子任务 `21.21`，按当前运行链和真实测试逐项裁定，保留已有实现证据；`R-TIME-001` 日历切片已独立记录于 §1 和 `tasks/21_remaining_gaps.md` §7 |
| `R-TIME-002`, `R-TIME-005`, `R-AMB-002` | 历史测试门禁待核验 | 历史工单记载初始暂停时钟、外国通知分类和野望 UI 断言失败，本次未重跑 | 待核验 `tasks/21_remaining_gaps.md` 子任务 `21.22`，先确认当前复现与归属，不把历史记录当当前结论 |
| `R-IDN-001`；界面形态以 `design/02_ui.md` §2、§6 为准 | 菜单形态待核验 | 菜单与指定品类参照需核对 | `tasks/21_remaining_gaps.md` 子任务 `21.23` 待核验菜单，不新增玩法 |

## 3. 维护规约

- 新增规则时，MUST 在本表新增一行并分配新 `R-*` 编号。
- 拆分规则时，旧编号保留并标记 `Deprecated`，新编号追加，MUST NOT 覆盖旧行。
- 任何任务开始前，必须在 `docs/tasks/` 工单中引用至少一个 `R-*`、`A-*`、`F-*`、`UI-*`。
- 任务完成后，MUST 更新本表状态与备注，并补上测试入口。
