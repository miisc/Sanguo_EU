# 城破人物撤离 · 最小切片（Gap 21.05 / §5.2）任务实现规格

- **状态：`Approved`**（Orchestrator 于 2026-11-21 显式批准；§11 已登记 U1–U10 裁定记录，裁定是对既有规则的落地解释，不改规则正文）。
- **来源需求：**本轮自主循环 iteration 7/10 的 Designer 切片。具体缺口为 `docs/tasks/21_remaining_gaps.md:33` 子任务 `21.05`（全军覆没战死与城破人物撤离，状态「部分完成」）的剩余最小切片「§5.2 城中人物撤离（含出发城易主副将）」。同 gap 的 §5.1 攻方全军覆没战死切片已按批准规格 `spec/battle-death-21-05.md` 实现。
- **任务性质：**把已确定的游戏规则转写为可测的任务规格。本规格**不创设、不改写游戏规则**；游戏行为唯一权威是 `docs/rules/04_military.md` §5.2（`:119-127`）、§5.1:113、§5（`:96-102`）、§7 用例 11–15（`:167-171`），目的地口径遵循 `docs/rules/02_map.md` §4（`:32-43`）、§6 用例 4（`:56`），暂停判定遵循 `docs/rules/01_time.md` §7.1。
- **追踪 ID：**`R-MIL-004`（`docs/implementation/02_rule_map.md:40`、`:86`，锚点 `docs/rules/04_military.md` §5.1–§5.2）；交互 `UI-MIL-001`、动作 `A-MIL-001`、流程 `F-MIL-001`（ID 定义见 `docs/design/02_ui.md`、`docs/design/04_actions.md:43/:67`、`docs/design/05_flows.md:17`）。
- **Designer 工具边界：**本轮 Designer 只创建/编辑本文件 `spec/city-fall-evacuation-21-05.md`；**不修改** `docs/`、`src/`、`tests/`、`e2e/`、`package.json`、其它 `spec/` 或任何状态文件；不委派；不实现代码或测试。
- **依赖前提（G8 已就绪）：**`Person.captive` 显式字段、`factionId: string | null`、22→23 显式迁移与 v23 整档校验已完成（`src/simulation/liubiao196.ts:33/:35-36`、`:2940-2946`、`:3112-3160`；`docs/implementation/03_data_contract.md:21/:93-94/:171/:297-302`）。本切片**零新字段、零 version 变更、零迁移变更**，只消费上述既有字段；若实现中发现确需字段变更，MUST 停止并报告 Orchestrator。

---

## 1. 权威来源与当前边界

### 1.1 逐条规则锚点（仅引用，不改写）

| 规则锚点 | 本切片对应要求 |
|---|---|
| `docs/rules/04_military.md` §5.2:121 | 城市归属改变（战斗占领或事件）时，城内原归属势力人物 MUST 在同一步撤离。**本切片只覆盖战斗占领分支**（事件分支见 U3 / §2.3）。 |
| §5.2:122 | 撤离目标 MUST 为原势力当前控制城市中，从该城出发按 `02_map.md` §4 计算总天数最少者；并列取城市 ID 字典序最小者（专用算法见 FR-2、U1）。 |
| §5.2:123 | 原势力已无控制城市时，撤离人物 MUST 转为浪人：所属置空、官职解除、忠诚与好感不变、留原城（FR-4）。 |
| §5.2:124 | 撤离 MUST NOT 耗天/粮，MUST NOT 改属性、健康、忠诚、人物关系；驻地 MUST 变更为撤离目标城（FR-3/FR-8）。 |
| §5.2:125 | 撤离 MUST NOT 携带固定守军、可调守军、金钱或粮草（FR-8）。 |
| §5.2:126 | 新归属势力人物 MUST NOT 撤离；原守方太守撤离后该城 MUST 无太守（FR-1/FR-6/FR-10）。 |
| §5.2:127 | 撤离 MUST NOT 产生暂停通知，只写入日志与天下动态（FR-11）。 |
| §5.1:113 | 攻方全军覆没时副将 MUST NOT 战死、返出发城不带兵；**出发城已不属本方时该副将 MUST 按 §5.2 撤离**（本切片纳入，见 FR-7、U4）。 |
| §5:96-97 | 攻方胜时目标城立即归攻方、固定守军置 0、可调守军置攻方存活兵力；守方剩余兵力不保留/不转移。撤离 MUST NOT 叠加任何这些守军写入。 |
| §7 用例 11（`:167`） | 攻方获胜、守方守军结算后合计 > 0 时，守方驻城人物 MUST NOT 战死，MUST 撤离至原势力控制城市中道路天数最少者（FR-1/FR-2/FR-3）。 |
| §7 用例 12（`:168`） | 城市被占领且原势力已无其他城市时，城内原势力人物 MUST 转浪人、官职解除、留该城（FR-4）。 |
| §7 用例 13（`:169`） | 攻方获胜后，撤离人物 MUST NOT 携带该城固定守军、可调守军、金钱或粮草（FR-8）。 |
| §7 用例 14（`:170`） | 攻方获胜、撤离且原势力仍有控制城市时，该人物 MUST NOT 出现被俘状态，所属势力 MUST 保持原势力，官职 MUST 保持撤离前官职（FR-3、FR-9）。 |
| §7 用例 15（`:171`） | 守军合计 0 时 1 名太守被俘、另 2 人撤离；**21.06 未实现，本切片必须隔离**（FR-9、U2）。 |
| `docs/rules/02_map.md` §4:35/:38/:39/:41 | 路线只经己方城市、总天数最少、并列按城市 ID 序列字典序最小、不穿敌城/无主城。撤离只借用天数与并列口径，不实际行军（FR-2、U1）。 |
| `docs/rules/01_time.md` §7.1 | 玩家势力参与的战斗结算后暂停；无关 NPC 战斗不暂停只进天下动态。本切片 MUST NOT 改暂停判定。 |
| `docs/implementation/03_data_contract.md` §6.4（`:297-302`） | v23 字段/迁移/校验已就绪；`factionId: null` 有引用闭包约束（`:3112-3160`），浪人 MUST NOT 成为君主/继承人/在途/出征引用（FR-5、U8）。 |

### 1.2 通读冲突检查与关键代码事实

- Designer 逐条核对 §5.2 八条 MUST、§5.1:113、§5:96-102、§7 用例 11–15、`02_map.md` §4/§6 用例 4、`01_time.md` §7.1、`21_remaining_gaps.md:33`、`02_rule_map.md:40/:86`、`03_data_contract.md:21/:93-94/:171/:202-212/:297-302` 及真实代码落点后，**规则正文之间未发现直接矛盾**；本规格全部要求均为对既有规则的可测转写，未创设数值、未改写规则、未扩大范围。
- 需在 `Draft` 阶段登记的落地/边界问题共 10 项（U1–U10），见 §11；Designer 不自行裁决，保持 `Draft`。
- 关键代码事实（只读核对，Developer 实现时以源码为准；行号与任务书给的锚点略有偏移，以下为当前实际行号）：
  - `resolveCampaigns` 位于 `src/simulation/liubiao196.ts:981-1077`；攻方胜利时的归属/守军写入在 `:1019-1031`；`battleReport` 构造在 `:1033-1041`；`pause` 计算在 `:1042`；`notifications`/`log` 追加在 `:1047-1048`；§5.1 战死收尾在 `:1058-1074`。
  - 到达日出征在 `:982-984` 先按 `remainingDays <= 0` 移出 `campaigns`，同批多支按 `for...of` 逐支顺序结算、`next` 累积传递；主副将驻地更新在 `:1045-1046`（`won ? target.id : fromCityId`）——副将「出发城易主」判定 MUST 使用该时刻的 `next` 状态（FR-7）。
  - `getLiubiao196FriendlyRoute` 位于 `:254-288`，其 `:256` 要求起点与目标城均属同一势力，且 `:258` 只在己方城市集合内寻路；撤离起点（刚易主城）不满足该前提，故 MUST NOT 直接调用它，须用专用算法（FR-2、U1）。道路天数表 `liubiao196Roads` 在 `:241-252`。
  - `administrator` 是人物 `office` 枚举值（`:13`），「某城太守」由 `office === 'administrator' && cityId === 城ID` 推导（`:431/:444/:1337`），没有独立城市字段；「城无太守」应断言不存在满足该条件的人物（FR-6、U6）。
  - v23 校验 `:3112-3160`：`factionId=null` 合法但 `office` 必为 `none`（`:3123`）；不得作为势力君主/指定继承人（`:3147-3151`）、在途人物调动（`:3152-3154`）或出征主副将（`:3155-3159`）引用，否则整档拒绝（FR-5、U8）。
  - 天下动态由 `src/Liubiao196.tsx:212` 的 `worldNotifications`（`notifications.filter(!isLiubiao196PlayerNotification)`）与 `:1461-1462` 面板派生；撤离 MUST NOT 新增 notification，只追加 `log`，NPC 战斗既有 `battle-complete` 通知自然进入天下动态（FR-11）。
  - 战死切片既有断言：`spec/battle-death-21-05.md` TC-2/B6 在「攻方战败且出发城未易主」场景断言副将 `cityId = fromCityId`；本切片 FR-7 只改变「出发城已易主」边界，MUST NOT 改动该既有断言、主将战死判定、战报结构或暂停。

---

## 2. 范围

### 2.1 In-Scope（本切片 MUST 完成）

仅「战斗占领导致守军结算合计 > 0 时，原归属势力驻城人物撤离」以及「出发城已易主副将按 §5.2 撤离」，共 11 项硬要求：

1. **触发与对象**：在 `resolveCampaigns` 中攻方胜、目标城归属由原势力改为攻方、且守方固定守军 + 可调守军按 §4 结算后的合计 > 0 时，撤离 `cityId === 目标城.id && factionId === 原归属势力.id && status === 'alive'` 的全部人物。
2. **目的地算法**：在原势力当前控制的城市中，以刚易主城为起点，仅用道路拓扑与 `02_map.md` §4 天数口径选总天数最少者，并列取城市 ID 字典序最小者；不实际行军、不写路线、不耗天粮（见 U1）。
3. **撤离写入**：`cityId` 变更为目的地；`factionId`、`office`、`status`、`deathDate`、属性、健康、忠诚、好感、人物关系、`captive` 均保持原值（用例 14）。
4. **无城浪人**：原势力已无控制城市时，`factionId=null`、`office='none'`、`cityId` 留原城、忠诚/好感不变，并满足 v23 引用闭包（FR-5）。
5. **太守清理**：撤离后原城 MUST NOT 再有原势力的 `office='administrator'` 驻城人物；不新任命太守。
6. **副将出发城易主**：攻方全军覆没时副将依 §5.1:113 返城；若结算时出发城已不属 `campaign.factionId`，按同一 §5.2 口径撤离该副将（见 U4）。
7. **原子/不变量**：同一步完成、不耗天/粮/兵/RNG、不改属性/健康/忠诚/好感/关系、不带走守军/金粮、新势力人物不动。
8. **被俘边界隔离**：守军合计 = 0 时本切片 MUST NOT 改动任何人物（不撤离、不浪人、不写 `captive`），完整交给 `21.06`。
9. **日志与天下动态**：只追加日志与既有天下动态呈现；不新增 `notifications`、不改 `pause`、不扩 `Liubiao196BattleReport`。
10. **零 schema/version 变更**：只消费 v23 既有 `captive` / `factionId` 字段，不加字段、不改 `version`、不改迁移与加载校验结构。
11. **测试覆盖**：在模拟/UI/E2E 覆盖用例 11–14、并列字典序、多人物、无城浪人、太守清理、副将易主、被俘隔离、只读/确定性/不变量；UI 若有测试 **MUST NOT 用 `exact`**。

### 2.2 同步义务（Developer 实现阶段，Designer 本轮不改）

- 按 `docs/README.md` §6 联动登记受影响文档（§8）；其中 `02_rule_map.md` 的 `R-MIL-004` 与 `21_remaining_gaps.md` 的 `21.05` 状态由 Developer 在实现并有测试覆盖后按各自三态规则更新；Designer 本轮不改任何文档。

### 2.3 Out-of-Scope / 硬边界（MUST NOT 越界，留后续切片）

- **`content/02_events.md` 事件归属变化触发面**：§5.2:121 的另一分支不纳入（U3）；本切片只在 `resolveCampaigns` 战斗占领路径实现撤离，事件路径 MUST NOT 因此获得撤离行为。
- **§5.3 被俘判定与处置（21.06）**：用例 15（守军合计 0，太守被俘 + 2 人撤离）不纳入；本切片 MUST NOT 写 `Person.captive`、MUST NOT 制造悬挂被俘状态（FR-9、U2）。`spec/extinct-faction-id-tombstones.md`（Draft）的外交并入引用闭包亦不属本切片。
- **`21.13` 完整身份系统**：本切片只写 `factionId=null` 的浪人字段后果，不实现身份即时推导、浪人权限或身份转换动作。
- **不改规则正文/生成器/UI/version/schema**：MUST NOT 改 `docs/rules/**`、`docs/content/**`、数值生成器、generated 模块、`package.json` 脚本、持久化字段、version、迁移或加载校验结构；MUST NOT 新增玩法数值。
- **不扩战报**：MUST NOT 扩 `Liubiao196BattleReport`、MUST NOT 新增 `notifications`、MUST NOT 改 `pause` 判定与 `isLiubiao196PlayerNotification`（U5）。
- **不修复基线失败**：既有 `TS2769`、既存 UI 失败、E2E 历史失败一律保持（见 `docs/tasks/21_remaining_gaps.md:82/:134/:166`）；新增 UI 用例 MUST NOT 用 `exact`。
- **不新建 `docs/` 文档层文件**、不引入框架/状态机/EventBus。

### 2.4 重要边界说明（为何不产生悬挂状态）

- 用例 11/14 场景（守军合计 > 0）只改变撤离者 `cityId`；`factionId` 保持原势力且指向现存势力，`office` 保持原值，`captive` 保持 `null`，`cityId` 指向真实的原势力控制城市，故无跨实体悬挂引用；原城归属与守军已由既有 §5 战斗结算写入，撤离不叠加写入。
- 用例 12 场景（原势力无城）写 `factionId=null` 时，v23 校验要求该人物不得同时被君主/继承人/在途调动/出征主副将引用；FR-5 规定在同一步原子清理或更新这些引用，使结果能通过 `:3112-3160` 整档校验，不留下悬挂引用（具体清理口径待 U8 裁定）。
- 守军合计 = 0 的用例 15 被整体隔离：本切片不写任何人物字段，不产生被俘或半撤离状态；21.06 未实现前该场景保持既有战斗结算结果，不制造悬挂。
- 副将出发城易主场景的起点是真实城市（出发城），仅其归属已变；撤离目的地按 FR-2 计算，副将 `cityId` 始终指向有效城市；该分支在 §5.1 战死收尾之后追加，MUST NOT 改变主将战死/出征终止/战报结构（与战死切片衔接见 §1.2、U4）。

---

## 3. 受影响模块与依赖

> 以下落点为 Designer 起草阶段只读核对所得，用于定位，**不构成对 Developer 的额外授权**；实现以源码为准。

| 模块 / 依赖 | 位置（代码事实） | 本任务中的用途 |
|---|---|---|
| 战斗结算 `resolveCampaigns` | `src/simulation/liubiao196.ts:981-1077` | 主落点；攻方胜分支 `:1019-1031`、战报 `:1033-1041`、通知/日志 `:1047-1048`、战死收尾 `:1058-1074`。撤离 MUST 在同一次结算调用内完成。 |
| 守军结算与合计判定 | `attackerSurvivors`（`:1010-1014`）、`defenderFixedGarrison`/`defenderMovableGarrison`（`:1007`）、`allocateBattleLosses`（`:974-979`） | 触发条件「守军结算合计 > 0」= `defenderFixedGarrison + defenderMovableGarrison > 0`（用例 11/15 的分界）。MUST NOT 改既有结算公式。 |
| 城市归属写入 | `:1019-1031`（`won` 时 `ownerFactionId = campaign.factionId`、`fixedGarrison=0`、`movableGarrison=attackerSurvivors`） | 原归属势力 = `target.ownerFactionId`（写入前，即 `battleReport.defenderFactionId`，`:1035`）；撤离 MUST NOT 叠加守军/资源写入。 |
| 道路表与寻路 | `liubiao196Roads:241-252`、`getLiubiao196FriendlyRoute:254-288`（`:256` 要求起点属己方，`:264` 并列按 ID 字典序） | 天数与并列口径参照；因起点刚易主，须实现专用算法（FR-2、U1），MUST NOT 直接复用该函数。 |
| 人物字段 | `Liubiao196Person:34-46`（`factionId: string | null` 在 `:35`、`captive` 在 `:36`，以及 `office`、`cityId`、`loyalty` 等） | 撤离写入目标；只写 `cityId` / 无城时写 `factionId`+`office`（及 FR-5 引用清理），其余字段保持。 |
| 太守推导 | `office==='administrator' && cityId===城ID`（`:13`、`:431/:444/:1337`） | 「城无太守」断言口径（FR-6、U6）。 |
| v23 加载校验 | `:3112-3160`（factionId/captive/office、君主/继承人/在途/出征引用闭包）、22→23 迁移 `:2940-2946` | 浪人结果必须通过该校验；MUST NOT 改结构或 version（FR-5）。 |
| 战死收尾与副将驻地 | `:1045-1046`（`won ? target.id : fromCityId`）、`:1058-1074`（§5.1 战死） | 副将「出发城易主」分支的位置与衔接点；MUST NOT 改主将战死判定与战报结构（FR-7）。 |
| 通知与天下动态 | `:1042` `pause`、`:1047-1048` 通知与 `log`；`src/Liubiao196.tsx:212` `worldNotifications`、`:1461-1462` 面板 | 只追加 `log`；天下动态经既有派生呈现；MUST NOT 新增通知或改 pause（FR-11）。 |
| UI 战报/日志呈现 | `src/Liubiao196.tsx:1492-1495`（战报栏）、`:1576-1616`（战报 modal）、天下动态面板 `:1461-1462` | 既有呈现即可，无新 UI（§6）。 |
| 测试入口 | `tests/liubiao196.test.ts`（模拟，`structuredClone`+`deepEqual` 先例）、`tests/liubiao196-ui.test.tsx`、`e2e/mvp.spec.ts` | 覆盖 §9 用例；真实调用链 `applyLiubiao196Command` / `advance-day` / UI dispatch / E2E。 |
| 验证脚本 | `package.json:6-18`：`test` / `typecheck` / `build` / `test:e2e`（`pre*` 钩子生成开发参数）；无 `lint`、无 `spec-check` | 见 §10。 |

---

## 4. 功能需求（可测试，FR-*）

### FR-1 触发与撤离对象（§5.2:121、§7 用例 11）

- 撤离 MUST 只在 `resolveCampaigns` 处理到达日出征且攻方胜（`won === true`，目标城归属由原势力改为攻方）时发生；事件导致的归属变化不触发（U3）。
- 触发额外条件：按 §4 结算后守方固定守军与可调守军合计 > 0（`defenderFixedGarrison + defenderMovableGarrison > 0`）；合计 = 0 时 FR-9 隔离生效。
- 撤离对象 MUST 精确为结算前满足 `cityId === 目标城.id && factionId === 原归属势力.id && status === 'alive'` 的人物集合；新归属势力人物、其他城人物、已故人物均 MUST NOT 被撤离。
- 原归属势力 MUST 取自归属写入前的目标城 `ownerFactionId`（等于该场 `battleReport.defenderFactionId`），MUST NOT 取写入后的攻方势力。
- 已处于被俘状态（`captive !== null`）的人物是否属于撤离对象见 U10；裁定前 Developer MUST NOT 把被俘状态随撤离带入其它城市，也 MUST NOT 自行清除 `captive`。

### FR-2 目的地专用算法（§5.2:122、`02_map.md` §4/:56）

- 候选集 MUST 为撤离结算时 `ownerFactionId === 原归属势力.id` 的全部城市。
- 以刚易主城为起点，用 `liubiao196Roads` 的道路天数计算到各候选城的总天数；并列时 MUST 取城市 ID 字典序最小者；结果 MUST NOT 依赖遍历顺序、界面状态或随机数。
- 该算法 MUST **只借用道路拓扑与天数/并列口径选择目的地**：不得写入任何路线、剩余天数或粮草，不得实际行军、不得改 `date`；中间节点口径（仅经原势力城市、不穿敌城/无主城）见 U1。
- 候选集为空时转浪人（FR-4）；候选非空但没有可达路径时的口径见 U7，裁定前 Developer MUST NOT 自行编造目的地或写入悬挂 `cityId`。

### FR-3 撤离写入与不变量（§5.2:124、§7 用例 14）

- 有目的地时，每名撤离人物 MUST 置 `cityId = 目的地.id`，并 MUST 保持原 `factionId`、`office`、`status`、`deathDate`、`health`、五维属性、`loyalty`、`captive`（`null`）与人物关系不变。
- 用例 14 MUST 成立：撤离人物 MUST NOT 出现被俘状态，`factionId` 保持原势力，官职保持撤离前官职；不得因撤离解除官职（浪人分支除外）。
- MUST NOT 改其他人物（含新归属势力人物）的任何字段；MUST NOT 新任命太守或改城市归属/守军。

### FR-4 无城浪人（§5.2:123、§7 用例 12）

- 原势力已无控制城市（候选集为空）时，每名撤离人物 MUST 置 `factionId = null`、`office = 'none'`，`cityId` 保持原城（刚易主城），`loyalty` 与好感/人物关系不变，`captive` 保持 `null`。
- 结果 MUST 通过 v23 整档校验（FR-5）；MUST NOT 为浪人新增组合身份字段或改 `version`。
- 候选非空但无可达路径时是否同样转浪人见 U7，裁定前不得静默选此分支。

### FR-5 v23 引用闭包（03_data_contract §6.4、`:3112-3160`）

- 转为 `factionId=null` 的人物 MUST NOT 同时作为任何势力的 `rulerPersonId` 或 `designatedHeirPersonId`、任何 `personTransfers[].personId`、任何 `campaigns[].commanderId` / `deputyId` 存在。
- 若撤离对象命中上述引用，Developer MUST 在同一步原子清理或更新引用（如清空对应君主/继承人字段、移除对应在途记录或按 §5.1 处理对应出征），使结果满足 `:3112-3160`；具体清理口径待 U8 裁定，裁定前 MUST NOT 留下悬挂引用、MUST NOT 静默改 `version` 或放宽校验。
- 撤离 MUST NOT 写 `Person.captive`；`captive` 必须保持显式 `null`（v23 必填字段语义）。

### FR-6 太守清理（§5.2:126、用例 11）

- 撤离完成后，原城 MUST NOT 存在满足 `factionId === 原势力.id && cityId === 原城.id && office === 'administrator' && status === 'alive'` 的人物；该条件即「原城无太守」的可测表达。
- 原太守本人有目的地时 `office` 按 FR-3 保持 `'administrator'`（随 `cityId` 迁往目的地城）；无城浪人时按 FR-4 置 `'none'`。目的地城已有太守时的并列歧义见 U6。
- 本切片 MUST NOT 为原城或新归属势力新任命太守，MUST NOT 改 `appoint` 命令或 NPC 任命逻辑。

### FR-7 副将出发城易主（§5.1:113、§7 用例 9、U4）

- 攻方全军覆没（`!won && liubiao196TroopsTotal(attackerSurvivors) === 0`）时，副将 MUST NOT 战死；若结算时刻 `city(campaign.fromCityId).ownerFactionId !== campaign.factionId`，该副将 MUST 按 §5.2/FR-1–FR-6 撤离，起点为 `fromCityId`、原势力为 `campaign.factionId`。
- 若出发城仍属本方，沿用战死切片既有写法 `cityId = fromCityId`、不携带兵力（`spec/battle-death-21-05.md` TC-2/B6 断言不变）。
- 该判定 MUST 使用同批结算累积后的 `next` 状态（前序出征可能已攻占出发城，`:982-985`）；MUST NOT 改主将战死判定、出征终止、`battleReport` 结构或 `pause`。
- `deputyId === null` 时本 FR 不适用，MUST NOT 创建人物。

### FR-8 原子与不变量（§5.2:124-125、§7 用例 13）

- 撤离 MUST NOT 改 `date`、`rngState`、任何城市 `fixedGarrison`/`movableGarrison`/`population`/`land`/`fort`/`mobilizedPopulationPercent`/`resources`（金/粮）/ `ownerFactionId`（后者由既有战斗结算写入，撤离不叠加）。
- MUST NOT 改人物属性、健康、`status`/`deathDate`（战死切片负责）、`loyalty`、好感、人物关系；MUST NOT 消耗 RNG；相同初始状态 + 命令序列 + RNG 状态 MUST 产生深度相等状态。
- 读取战报、渲染 UI、浏览地图 MUST NOT 触发撤离；撤离只在 `resolveCampaigns` 战斗结算同一步发生。

### FR-9 被俘边界隔离（§5.3、§7 用例 15、U2）

- 守军结算合计 = 0 时，本切片 MUST NOT 撤离任何人物、MUST NOT 转浪人、MUST NOT 写 `captive` 或任何人物字段；该场景整体留给 `21.06`。
- MUST NOT 为隔离而写入「空被俘」标记或新增字段；MUST NOT 制造半撤离/悬挂状态。

### FR-10 新归属势力人物不动（§5.2:126）

- 归属写入后属于新归属势力的人物 MUST NOT 被撤离、转浪人或改任何字段；过滤条件 MUST 使用归属写入前的原势力 ID（FR-1）。
- 同批多城易主时，各城撤离 MUST 独立判定，互不影响；确定性不变量保持。

### FR-11 日志与天下动态、无新通知（§5.2:127、U5）

- 撤离 MUST 在同一步追加日志（如「原势力人物 X 撤离至 Y」；无城时记录转浪人），不新增 `notifications`，不改既有 `battle-complete` 通知与 `pause` 计算。
- 天下动态经既有 `worldNotifications` 派生呈现（NPC 战斗的既有通知自然进入），MUST NOT 新增通知、MUST NOT 扩 `Liubiao196BattleReport` 或改其反序列化校验。
- 玩家势力参与战斗的暂停判定沿用 `01_time.md` §7.1 既有实现；撤离 MUST NOT 产生新的暂停通知。

---

## 5. 数据 / 状态行为

- **零 schema 变更、零 version 变更、零迁移变更。** 本切片只消费 v23 既有字段：`Person.captive`（保持 `null`）、`Person.factionId`（有城保持原值、无城写 `null`）、`Person.office`（有城保持、浪人写 `'none'`）、`Person.cityId`（写目的地或留原城）。MUST NOT 新增/删除/重命名字段，MUST NOT 改 `version`（23）、22→23 迁移（`:2940-2946`）或加载校验结构（`:3112-3160`）；若实现中发现确需字段变更，MUST 停止并报告 Orchestrator。
- **对 `persons` 的影响**：仅 FR-1 命中集合及 FR-7 副将按 FR-3/FR-4/FR-5/FR-6 写入；其余人物逐字段深度不变。`captive` 始终为显式 `null`，不得省略或写被俘对象。
- **对 `cities` 的影响**：除既有战斗结算的归属/守军写入外，撤离 MUST NOT 写任何城市字段；`administrator` 通过人物 `office`/`cityId` 推导（FR-6），不写城市对象。
- **对 `log` / `notifications` / 战报 / 暂停的影响**：按 FR-11；`notifications` 长度与内容除既有战斗通知外不变；无 `pause:true` 新增；战报结构不变。
- **对 `rngState` / `date` 的影响**：全程不变（FR-8）。
- **失败/边界原子性**：本切片是战斗结算内部逻辑，不引入新的玩家命令；`applyLiubiao196Command` 既有拒绝/提交语义不变。若中途发现无法满足 v23 引用闭包或无可裁定目的地，MUST 停止并报告，不得产出不通过校验的状态。

---

## 6. UI 行为

- **无新 UI（Not applicable for new UI）**：撤离是战斗结算的既有结果，不是新的玩家命令；不新增 UI 组件、菜单/动作品类、数值展示或交互入口（追踪 ID 仍为既有 `UI-MIL-001`/`A-MIL-001`/`F-MIL-001`）。
- **既有呈现的验收含义**：玩家可在既有战报栏（`src/Liubiao196.tsx:1492-1495`）、战报 modal（`:1576-1616`）与日志中看到撤离记录；天下动态面板（`:1461-1462`）按既有 `worldNotifications` 派生呈现 NPC 战斗结果，人数/目的地文案 MUST 来自模拟结算结果，UI MUST NOT 重复计算目的地或天数（`copilot-instructions.md`「UI 不手写玩法数值副本」）。
- **暂停表现不变**：玩家势力战斗照旧暂停、NPC 战斗照旧不暂停；撤离 MUST NOT 产生新的暂停通知。
- **新增 UI 测试**：若需断言撤离结果可见，只在 `tests/liubiao196-ui.test.tsx` 用既有 dispatch/`advance-day` 路径断言既有日志/战报文案；**MUST NOT 用 `exact`**（沿用基线问题登记）。
- **Not applicable 说明**：身份动态权限 UI（`21.13`）、被俘处置 UI（`21.06`）、事件归属变化 UI（U3）均不属本任务。

---

## 7. 边界用例

| 编号 | 边界 | MUST / MUST NOT 判定 |
|---|---|---|
| B1 | 守军合计 > 0（用例 11） | 撤离触发；守方人物不战死、不写被俘、迁往原势力道路天数最少城、官职保持。 |
| B2 | 守军合计 = 0（用例 15） | FR-9 整体隔离；本切片不改任何人物、不写 `captive`、留待 `21.06`；MUST NOT 制造悬挂状态。 |
| B3 | 原势力无城（用例 12） | `factionId=null`、`office='none'`、留原城、忠诚/好感不变；满足 v23 引用闭包（FR-5）。 |
| B4 | 并列天数 | 到两个候选城天数相同时取城市 ID 字典序最小者；重复计算结果一致、不依赖遍历顺序。 |
| B5 | 多人物撤离 | 同城全部符合条件的原势力人物逐一撤离；顺序不影响结果，`cityId`/`factionId`/`office` 逐项正确。 |
| B6 | 原太守撤离 | 原城不再有该势力的存活太守（`office='administrator' && cityId===原城`）；有目的地时太守本人官职保持，无城时置 `none`；不新任命。 |
| B7 | 新归属势力人物 | 新归属势力驻城人物字段逐项不变；MUST NOT 误撤离。 |
| B8 | 副将出发城已易主（§5.1:113） | 攻方全军覆没且出发城已不属本方时副将按 §5.2 撤离；主将战死/出征终止/战报/暂停断言不变。 |
| B9 | 副将出发城未易主 | 沿用 `cityId=fromCityId`、不带兵（战死切片 TC-2/B6 不变）。 |
| B10 | 事件归属变化 | 本切片不触发撤离（U3）；事件路径行为不变。 |
| B11 | 资源与不变量 | 不耗天/粮/兵/RNG；守军、金粮、人口、城防、动员、归属（除既有战斗写入）、人物属性/健康/忠诚/好感/关系不变（用例 13）。 |
| B12 | 只读与确定性 | 渲染/读档/浏览地图不触发撤离；相同状态 + 命令序列 + RNG 结果深度相等；不消耗 RNG。 |
| B13 | 只读/存档往返 | 撤离后保存/加载仍通过 v23 校验；`factionId=null` 无悬挂引用；无 version/字段/迁移变化。 |
| B14 | 日志与天下动态 | 只追加 `log`、不新增通知、不改 pause、不扩战报；NPC 战斗既有通知照旧进入天下动态。 |

---

## 8. 文档联动（Developer 实现阶段义务，Designer 本轮不改）

按 `docs/README.md` §6 同步下列文件；每份改后 MUST 按该文档 §4 通读自检一次：

| 文档 | 须同步内容 |
|---|---|
| `docs/implementation/02_rule_map.md` | `R-MIL-004`（`:40`、`:86`）备注补记「§5.2 战斗占领且守军合计 > 0 的撤离与出发城易主副将已实现（零字段/版本变更）」；**MUST NOT** 因本切片把 §5.2 事件分支、用例 15、整条 `R-MIL-004` 或 `21.05` 标为完成。 |
| `docs/tasks/21_remaining_gaps.md` | `21.05`（`:33`）完成条件补记「§5.2 战斗占领 > 0 切片已实现，含出发城易主副将；事件分支（U3）与用例 15（21.06）仍待」；其它子任务一律保持。 |
| `docs/implementation/03_data_contract.md` | **无需改字段/版本/迁移/加载校验结构**；在 §2.10 `S-PER-IDENTITY`（`:206`）/ `S-PER-CAPTIVE`（`:205`）/ `S-PER-OFFICE`（`:207`）与 §6.4（`:297-302`）登记「v23 字段被撤离切片消费（浪人写 `factionId=null`/`office='none'`，`captive` 保持 `null`），零 schema 变化」；不改 §1/§5 结构。 |
| `docs/implementation/01_architecture.md` | 在战斗结算/人物状态流转清单登记本节撤离行为（触发点、`resolveCampaigns` 同一步、只追加 log）；不改架构、版本、字段表结构。 |
| `docs/design/02_ui.md` / `04_actions.md` / `05_flows.md` | 仅按既有 ID 行（`UI-MIL-001` / `A-MIL-001` / `F-MIL-001`）登记一致性；**无新 UI、MUST NOT 创设新玩法或新数值**。 |
| `docs/tasks/18_document_numeric_sources.md` | **本切片无数值变化**（天数取 `02_map.md` §4 / `content/01_world.md` §3.6，并列取 ID 字典序，均非新数值），故可不改；若 Developer 确需新增手写数值常量，MUST 先交 Designer/Orchestrator 裁定，不得静默登记为已消除差异。 |
| `docs/rules/**` | **不改正文**（唯一权威）。任何落地歧义按 §11 由 Orchestrator 裁定，MUST NOT 由 Developer 自行改写规则。 |

---

## 9. 验收标准与具体测试用例

> 各用例 MUST 调用真实运行链：`tests/liubiao196.test.ts` 用 `applyLiubiao196Command`（含 `advance-day` 触发 `resolveCampaigns`），UI 用 `tests/liubiao196-ui.test.tsx` 既有 dispatch 路径，E2E 用 `e2e/mvp.spec.ts`。状态/数值预期唯一依据为 §5.2 / §5.1 / §7 用例 11–14 / `02_map.md` §4，不构成新规则来源。

### 9.1 验收标准（AC-*，逐条可判定）

| AC | 验收项 |
|---|---|
| AC-1 | 只在战斗占领且守军合计 > 0 时触发，对象精确为原势力驻城存活人物；新势力人物与其它城人物不动（FR-1/FR-10）。 |
| AC-2 | 目的地为原势力城市中道路天数最少者，并列取 ID 字典序最小；不实际行军、不写路线/日期（FR-2、U1）。 |
| AC-3 | 有目的地时 `cityId` 变更，`factionId`/`office`/属性/健康/忠诚/好感/关系/`captive` 全不变；用例 14 成立（FR-3）。 |
| AC-4 | 无城时 `factionId=null`、`office='none'`、留原城、忠诚/好感不变；用例 12 成立（FR-4）。 |
| AC-5 | 浪人满足 v23 引用闭包（非君主/继承人/在途/出征引用），结果通过整档校验；零 schema/version 变更（FR-5、§5）。 |
| AC-6 | 原城不再有该势力存活太守；有目的地时太守官职保持，无城时置 none；不新任命（FR-6、U6）。 |
| AC-7 | 副将出发城已易主时按 §5.2 撤离，未易主时保持 `cityId=fromCityId`；战死切片既有断言与战报/暂停结构不变（FR-7）。 |
| AC-8 | 同一步、原子、不耗天/粮/兵/RNG；守军/资源/属性等不变量保持；只读不改状态（FR-8、B11/B12）。 |
| AC-9 | 守军合计 = 0 整体隔离，不写任何人物/`captive`，交 21.06；事件分支不触发（FR-9、B2/B10）。 |
| AC-10 | 只追加 log、不新增通知/暂停/战报字段；天下动态按既有派生呈现（FR-11）。 |
| AC-11 | 模拟/UI/E2E 覆盖用例 11–14 与 §7 全部边界；多人物/并列/浪人/太守/副将/隔离/确定性均断言；UI 用例不用 `exact`（§6、§9.2）。 |
| AC-12 | 文档联动完成；`R-MIL-004` 与 `21.05` 不得误标整条完成；无 lint/spec-check；不修复基线失败（§8、§10）。 |

### 9.2 具体测试用例（TC-*，Given / When / Then）

| 用例 | 覆盖 | Given / When / Then（含精确状态断言） |
|---|---|---|
| **TC-1** 用例 11 撤离与主目的地 | AC-1/2/3 | **Given** 攻方胜、目标城原势力 `P` 守方结算合计 > 0，城内有 `P` 的存活人物 `A`（官职 `general`），`P` 另控两城且从目标城到其中一城道路天数严格最少；**When** `advance-day` 触发 `resolveCampaigns`；**Then** `A.cityId === 最少天数城.id`，`A.factionId === P`、`A.office==='general'`、`A.captive===null`、忠诚/属性/关系与战前逐项相等，`A.status==='alive'`（不战死），目标城归属/守军仅按既有 §5 变化。 |
| **TC-2** 并列字典序 | AC-2/B4 | **Given** `P` 有两城到目标城总天数相同，城市 ID 分别为 `city-a`、`city-b`；**When** 结算撤离；**Then** 目的地取 `city-a`；重复相同状态两次结果深度相等，且不依赖人物/城市遍历顺序。 |
| **TC-3** 用例 14 不被俘、官职保持 | AC-3/AC-9 | **Given** 同 TC-1 且 `P` 仍有城；**When** 撤离；**Then** `A.captive===null`（显式字段存在且为 null）、`A.factionId===P`、`A.office` 保持撤离前值；MUST NOT 出现被俘状态或新字段。 |
| **TC-4** 用例 12 无城浪人 | AC-4/AC-5/B3 | **Given** 目标城是 `P` 唯一城市，城内有 `P` 人物 `A`（`office='administrator'`、`loyalty=L`）；**When** 攻方胜且守军合计 > 0 结算；**Then** `A.factionId===null`、`A.office==='none'`、`A.cityId===原城.id`、`A.loyalty===L`、好感/关系不变、`A.captive===null`；序列化后反序列化通过 v23 校验。 |
| **TC-5** 用例 13 不带资源 | AC-8/B11 | **Given** 记录目标城 `fixedGarrison`/`movableGarrison`、双方势力 `resources`、人口/城防/动员与完整状态快照；**When** 撤离；**Then** 除既有战斗结算（归属、守军置 0/攻方存活、战报、日志，后者另含撤离记录）与撤离者 `cityId`（及无城时 `factionId`/`office`）外，上述字段逐项深度相等；`date`/`rngState` 不变。 |
| **TC-6** 太守清理 | AC-6/B6 | **Given** 原城有 `P` 太守 `G`（`office='administrator'`），`P` 另有城；**When** 撤离；**Then** 不存在 `factionId===P && cityId===原城.id && office==='administrator' && status==='alive'` 的人物；`G.cityId===目的地.id` 且 `G.office==='administrator'`（用例 14 官职保持）；无新任命。另 Given `P` 无城；**Then** `G.office==='none'`。 |
| **TC-7** 新势力人物不动 | AC-1/B7 | **Given** 目标城内另有攻方势力人物 `N` 驻留；**When** 攻方胜撤离；**Then** `N` 的所有字段与战前深度相等；MUST NOT 因易主撤离 `N`。 |
| **TC-8** 多人物批量 | AC-1/AC-11/B5 | **Given** 目标城内有 `P` 的 3 名存活人物（含太守）；**When** 撤离；**Then** 三人均按同一目的地规则迁出、逐人字段正确，结果与处理顺序无关；确定性重放深度相等。 |
| **TC-9** 副将出发城易主 | AC-7/B8 | **Given** 同批结算：出征甲先攻占出征乙的出发城 `F`（`F` 原属 `P`），乙攻方全军覆没、`campaign.factionId===P`、副将 `D` 存活；**When** 同一次 `advance-day`；**Then** `D` 不战死，`D.cityId` 等于按 §5.2 为 `P` 算出的目的地（或 `P` 无城时 `factionId=null`/`office='none'`/留 `F`）；主将仍按战死切片处理、出征终止、战报结构不变。 |
| **TC-10** 副将出发城未易主 | AC-7/B9 | **Given** 攻方全军覆没但出发城仍属 `P`；**When** 结算；**Then** 副将 `cityId=fromCityId`、`status='alive'`、不带兵（出发城守军增量 0），与战死切片 TC-2/B6 断言一致。 |
| **TC-11** 被俘边界隔离 | AC-9/B2 | **Given** 攻方胜但守方结算合计 = 0（用例 15 场景），城内有 1 太守 + 2 武将；**When** 结算；**Then** 本切片对三人的 `cityId`/`factionId`/`office`/`captive` 均不写入（相对基线不变），不制造悬挂被俘状态；完整处置留 21.06。 |
| **TC-12** 事件分支与只读隔离 | AC-9/B10/B12 | **Given** 仅通过事件改变城市归属的状态，及仅在 UI 中反复渲染/读档的状态；**When** 推进/渲染；**Then** 事件路径不触发本切片撤离（U3），渲染/读档不触发撤离、不改状态/RNG。 |
| **TC-13** 引用闭包与存档往返 | AC-5/B13 | **Given** 撤离对象命中 `rulerPersonId`/`designatedHeirPersonId`/在途/出征引用之一（U8 裁定后按裁定构造）；**When** 撤离并序列化/反序列化；**Then** 无人物 `factionId===null` 同时被上述字段引用，整档校验通过、当前状态不变；无 version/字段变化。 |
| **TC-14** UI / E2E | AC-10/AC-11 | **Given** 玩家势力一场攻方胜且守军合计 > 0 的战斗；**When** 经既有 dispatch/`advance-day` 渲染战报与日志、经 E2E 复用既有暂停+存档夹具；**Then** 日志/战报可见撤离记录，天下动态按既有派生呈现，暂停照旧，存档中人物 `cityId`/`factionId`/`office`/`captive` 符合 TC-1~TC-4；**新增 UI 用例 MUST NOT 用 `exact`**。 |

**验收总标准**：TC-1–TC-14 覆盖 §5.2 全部八条 MUST、§5.1:113、§7 用例 11–15（用例 15 为隔离）、`02_map.md` §4 目的地口径与 §7 全部边界；本任务完成 MUST NOT 被报告为整条 `R-MIL-004`、整条 `21.05`、`21.06`/`21.13` 或其它子任务完成。

---

## 10. 验证命令

仅使用 `package.json`（`:6-18`）中真实存在的脚本；`pretest`/`pretypecheck`/`prebuild`/`pretest:e2e` 会调用 `generate:domestic-development-params`，按既有约定执行：

- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run test:e2e`

四项均为实现完成门禁；涉及战斗结算、存档往返与 UI 呈现，不得以仅通过类型检查替代。**项目无 `lint` 脚本，`docs/tasks/19_automatic_spec_checks.md` 的 `spec-check` 尚未实现，MUST NOT 假定、新增或声称这两类工具通过。** 当前基线为 `typecheck`/`build` Exit 0、`npm test` 249✓/0✗、E2E 35 passed；新增用例 MUST 通过且 MUST NOT 借机修复或放宽既有基线。

---

## 11. 未决问题与 Orchestrator 裁定记录（U1–U10 已裁定）

> 以下 U1–U10 由 Designer 在 `Draft` 阶段登记，Orchestrator 于 2026-11-21 逐条裁定；裁定均为既有规则的可测落地解释，不创设玩法、不改 `docs/rules/**`。Developer 必须按裁定实现。

- **U1 裁定（目的地算法）→ 采纳 (a)。** 实现专用算法：以刚易主城为起点（唯一例外），中间节点限原势力当前控制城市，按 `02_map.md` §4 的道路天数/并列字典序选目的地；**只选目的地、不实际行军**，不写路线、剩余天数、粮草或 `date`。MUST NOT 调用要求起点属己方的 `getLiubiao196FriendlyRoute`，MUST NOT 用易主前归属快照行军。
- **U2 裁定（用例 15）→ 排除。** 守军结算合计 = 0 的场景整体隔离给 `21.06`；本切片不写 `captive`、不制造半撤离/悬挂状态（FR-9/B2/TC-11）。
- **U3 裁定（事件触发面）→ 排除。** 仅 `resolveCampaigns` 战斗占领触发；`content/02_events.md` 归属变化分支登记为后续切片，事件路径行为不变（B10/TC-12）。
- **U4 裁定（出发城易主副将）→ 纳入。** 按 `spec/battle-death-21-05.md` U2 的明确移交，在 `next` 状态判定出发城归属并追加 §5.2 撤离；战死切片既有 TC-2/B6（出发城未易主时 `cityId=fromCityId`）断言不变，不改主将战死/出征终止/战报结构。
- **U5 裁定（日志/天下动态）→ 不扩 schema。** 只追加 `log`，沿用既有 `battle-complete` 通知与 `worldNotifications` 天下动态派生；不改 `pause`、不新增 `notifications`、不扩 `Liubiao196BattleReport`，与战死/召回切片的 log-only 口径同型。
- **U6 裁定（太守）→ 确认 Designer 理解。** 通过迁出 `cityId` 使原城无太守；太守本人 `office` 保持 `'administrator'`（用例 14），仅无城浪人时置 `'none'`。目的地城若已有同势力太守，规则未禁止同城两名 `administrator`，本切片**不新增**免职/任命/去重规则；测试按推导口径断言「原城无满足 `office==='administrator' && cityId===原城ID` 的存活人物」，不臆造额外约束。
- **U7 裁定（有城但不可达）→ 按「无可用目的地」转浪人。** 这是对 §5.2:123 的落地解释：在 §4「不穿敌城/无主城」约束下无可达原势力城市时，等价于无可用撤离目的地；后果同 FR-4（留原城、`factionId=null`、`office='none'`、忠诚/好感不变），日志注明「无可达目的地」。MUST NOT 编造目的地、MUST NOT 写悬挂 `cityId`。登记为 `[状态: 推断]` 知悉项，不改规则正文。
- **U8 裁定（v23 引用闭包）→ 最小化清理。** 同一步原子清空指向该浪人的 `rulerPersonId`/`designatedHeirPersonId`，移除其 `personTransfers` 记录；`playerPersonId` 保持指向玩家人物（校验不禁止，且改它会破坏玩家身份）；MUST NOT 实现继承/接替新规则、MUST NOT 放宽 v23 校验。在合法命令流中出征主副将随军出征、不应同时作为易主城驻城人物被撤离；若构造出此类状态，MUST NOT 静默删改出征，按 §5「停止并报告」处理并在测试中如实标注。玩家势力君主本人撤离时只做上述引用清空，不额外改 `playerPersonId`/状态身份。
- **U9 裁定（同批多城）→ 保持既有结算顺序，只要求同输入确定性。** 沿用 `resolveCampaigns` 现有 `for...of` 累积顺序，不为撤离重排战斗结算；「确定性」口径为**相同初始状态 + 相同命令序列**产出深度相等状态，MUST NOT 宣称对人为置换 `campaigns` 数组顺序的结果不变。跨城先后语义未由规则定义，本切片不自创。
- **U10 裁定（已俘人物）→ 排除。** `captive !== null` 人物不属于本切片撤离对象；MUST NOT 把被俘状态迁往其它城市、MUST NOT 自行清除 `captive`；其处置由 `21.06` 的 §5.3 口径承接。当前运行态不存在此类人物，规格仅对未来兼容性作过滤约束。

---

### 原始登记（Designer Draft，供追溯）

- **U1 撤离起点已易主时的路径天数口径（需裁定）。** `getLiubiao196FriendlyRoute:256` 要求起点属己方，而撤离起点刚易主。候选：**(a)（推荐）** 实现专用算法，仅用道路拓扑与 `02_map.md` §4 天数/并列字典序口径选目的地，中间节点限原势力当前控制城市（起点作为例外）、不实际行军、不写路线/日期/粮草；**(b)** 以易主前的城市归属快照调用既有寻路。裁定前 FR-2 按 (a) 的「只选目的地、不行军」硬约束执行，Developer MUST NOT 写路线或耗天。
- **U2 守军合计 0 的用例 15 是否纳入（需裁定）。** 推荐**排除**：21.06 被俘玩法未实现，整体隔离（FR-9/B2/TC-11），只保证不写 `captive`、不制造悬挂状态；若纳入须先完成 21.06，超出本切片。
- **U3 事件归属变化触发面是否纳入（需裁定）。** 推荐**排除**，限定 `resolveCampaigns` 战斗占领；`content/02_events.md` 分支登记为后续切片，本切片不改动事件路径（B10/TC-12）。
- **U4 副将出发城易主（战死切片 U2）是否纳入（需裁定）。** 推荐**纳入**：v23 `factionId=null` 已就绪，且战死切片已明确交后续；FR-7 只在「出发城已易主」边界追加撤离，战死 TC-2/B6（出发城未易主时 `cityId=fromCityId`）断言不变。请 Orchestrator 确认该衔接可接受。
- **U5 日志/天下动态文案与战报结构是否扩展（需裁定）。** 推荐**不扩 schema**：只追加 `log`，沿用既有 `battle-complete` 通知与 `worldNotifications` 天下动态派生，不改 `pause`、不扩 `Liubiao196BattleReport`（与 `spec/battle-death-21-05.md` U1、`spec/recall-campaign-21-04.md` U1 同型口径一致）。
- **U6 原太守撤离后官职与并列太守（需裁定）。** §7 用例 14 要求「官职保持」，§5.2:126 要求「原城无太守」。Designer 的**待确认理解**：通过迁出 `cityId` 使原城无太守，太守本人 `office` 保持 `'administrator'`（用例 14），仅无城浪人时置 `'none'`；目的地城若已有太守，可能出现同城两名 `administrator`，规则未裁定，本切片不自行新增免职/任命规则。请 Orchestrator 确认该理解与 B6/TC-6 断言口径。
- **U7 原势力有城但无道路可达时（Designer 新发现歧义，需裁定）。** §5.2:123 只规定「已无控制城市」转浪人；若原势力有城但与易主城不连通，总天数无穷大。推荐按「无可用目的地」处理为留原城浪人（同 FR-4 后果），但这扩展了 `:123` 的字面条件；裁定前 Developer MUST NOT 自行选目的地或写悬挂 `cityId`。
- **U8 浪人与 v23 引用闭包的清理方式（需裁定）。** `:3144-3160` 禁止 `factionId=null` 人物兼君主/继承人/在途/出征引用。推荐：同一步原子清空指向该人物的 `rulerPersonId`/`designatedHeirPersonId`、移除其 `personTransfers` 记录，并按 §5.1 处理其出征主副将引用；MUST NOT 触发未在本切片范围的继承/接替新规则，MUST NOT 放宽校验。请 Orchestrator 确认清理边界（尤其玩家人物/势力君主本人撤离时的处理）。
- **U9 同批多城易主与处理顺序（Designer 新发现歧义，需知悉）。** `resolveCampaigns` 以 `for...of` 顺序累积 `next`；若同批两城先后易主，后一城撤离时的「原势力城市集合」已受前一城影响。推荐要求结果 MUST NOT 依赖遍历顺序（确定性不变量），但两城撤离的先后口径需 Orchestrator 知悉；TC-8/TC-9 按确定性断言，不自行裁定跨城顺序语义。
- **U10 已处于被俘状态的人物恰在易主城时（Designer 新发现歧义，需裁定）。** §7 用例 14 要求撤离者 MUST NOT 出现被俘状态，但 `21.06` 未实现、当前运行态实际不存在 `captive !== null` 的人物。推荐**排除**：已俘人物不属于本切片撤离对象，其释放/处置由 `21.06` 的 §5.3 口径承接；MUST NOT 把被俘状态随撤离迁往其它城市、MUST NOT 自行清除 `captive`。请 Orchestrator 确认该过滤口径对未来 `21.06` 的兼容性。

---

## 12. Designer 通读自检与交付摘要

- **自检结论**：逐条核对 `04_military.md` §5.2 八条 MUST、§5.1:113、§5:96-102、§7 用例 11–15、`02_map.md` §4/§6 用例 4、`01_time.md` §7.1、`21_remaining_gaps.md:33`、`02_rule_map.md:40/:86`、`03_data_contract.md:21/:93-94/:171/:202-212/:297-302`、`battle-death-21-05.md` 与真实代码/UI 落点后，规则正文之间未发现直接矛盾；规格全部要求均为对既有规则的可测转写，未创设数值、未改写规则、未扩大范围。已按 `spec/README.md` Required contents 覆盖 Title / 状态 / 来源需求 / 范围（含 Out-of-Scope）/ FR / 受影响模块（真实行号）/ 数据状态行为 / UI 行为 / 边界用例 / AC + Given-When-Then / 验证命令 / 未决问题；§2.4 与 §5 已给出避免悬挂引用与半结算状态的口径（不可达目的地/引用清理的具体裁定见 U7/U8）。
- **状态**：`Approved`（Orchestrator 于 2026-11-21 显式批准，§11 裁定记录为权威；本行由 Designer 提交时历史状态更新）。
- **覆盖摘要**：
  - 功能需求 **11** 条（FR-1 ~ FR-11：触发与对象、目的地算法、撤离写入、无城浪人、v23 引用闭包、太守清理、副将出发城易主、原子与不变量、被俘隔离、新势力人物不动、日志与天下动态）；
  - 验收标准 **12** 条（AC-1 ~ AC-12）；
  - 具体测试用例 **14** 条（TC-1 ~ TC-14，含用例 11–14、并列字典序、多人物、无城浪人、太守清理、副将易主、被俘隔离、引用闭包/存档往返、UI/E2E）；
  - 边界用例 **14** 条（B1 ~ B14）。
- **未决问题**：U1（目的地路径口径，推荐仅拓扑选目的地）、U2（用例 15，推荐排除隔离）、U3（事件分支，推荐排除）、U4（副将出发城易主，推荐纳入）、U5（日志/战报不扩 schema）、U6（太守官职与并列歧义）、U7（有城但不可达，新发现）、U8（浪人引用闭包清理，新发现）、U9（同批多城顺序，新发现）、U10（已俘人物在易主城，新发现，推荐排除）；裁定前保持 `Draft`。
- **文档联动义务**：已在 §8 列出 Developer 实现阶段须同步的 7 类文档；明确 `docs/rules/**` 不改正文、`R-MIL-004` 与 `21.05` 不得误标整条完成、`21.06` 被俘玩法仍待。
- **交付物**：仅本文件 `spec/city-fall-evacuation-21-05.md`；未修改其它任何文件。
