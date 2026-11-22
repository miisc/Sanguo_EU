# 被俘判定、释放与 30 日届满自动释放 · 最小切片（Gap 21.06 / §5.3）任务实现规格

- **状态：`Approved`**（Orchestrator 于 2026-11-21 显式批准；§11 已登记 U1–U9 裁定记录，裁定为既有规则的落地解释，不改规则正文）。
- **来源需求：**本轮自主循环 iteration 8/10 的 Designer 切片。具体缺口为 `docs/tasks/21_remaining_gaps.md:34` 子任务 `21.06`（被俘判定、处置、释放、登用、处斩与赎金，状态「待执行」）的**剩余最小切片**「§5.3 被俘判定 + 释放 + 30 日届满自动释放」。同 gap 的 §5.1 战死与 §5.2 撤离已分别由批准规格 `spec/battle-death-21-05.md`、`spec/city-fall-evacuation-21-05.md` 实现；后者已把「守军合计 0 的用例 15」整体隔离给本切片（`spec/city-fall-evacuation-21-05.md` FR-9/B2/TC-11、代码 `src/simulation/liubiao196.ts:1158-1167`）。
- **任务性质：**把已确定的游戏规则转写为可测的任务规格。本规格**不创设、不改写游戏规则**；游戏行为唯一权威是 `docs/rules/04_military.md` §5.3（`:129-148`，**整段标 `[状态: 推断]`，但阈值精确**）、§5.2（`:119-127`）、§5（`:94-103`）、§7 用例 15（`:171`）与用例 17（`:173`）、用例 19（`:175`）；死亡清理由 `docs/rules/08_character.md` §5:89 约束；被俘期间限制与「被俘仍可个人行动、处境恶化非终局」的边界见 `docs/design/01_vision.md:59`、`:117`。暂停判定遵循 `docs/rules/01_time.md` §7.1。
- **追踪 ID：**`R-MIL-006`（`docs/implementation/02_rule_map.md:95`，锚点 `docs/rules/04_military.md` §5.3；状态「待执行」）；关联 `R-MIL-004`（`02_rule_map.md:40`，锚点 §5.1–§5.2，本切片只承接其移交的用例 15）；交互 `UI-MIL-001`、动作 `A-MIL-001`、流程 `F-MIL-001`（既有 ID，不新增品类）。
- **Designer 工具边界：**本轮 Designer 只创建/编辑本文件 `spec/captive-detention-21-06.md`；**不修改** `docs/`、`src/`、`tests/`、`e2e/`、`package.json`、其它 `spec/` 或任何状态文件；不委派；不实现代码或测试。
- **依赖前提（G8/G9 已就绪）：**`Person.captive: { byFactionId; cityId; sinceDate } | null` 显式字段与 22→23 迁移、v23 整档校验已完成（`src/simulation/liubiao196.ts:31-36`、`:3046-3051`、`:3215-3249` 尤其 `:3221-3227`）；G9 §5.2 撤离 helper 已实现（`:985` `evacuationDestination`、`:1041` `evacuatePersons`）。本切片**零新字段、零 version 变更、零迁移变更、零加载校验结构变更**，只消费上述既有字段与 helper；若实现中发现确需字段变更，MUST 停止并报告 Orchestrator。

---

## 1. 权威来源与当前边界

### 1.1 逐条规则锚点（仅引用，不改写）

| 规则锚点 | 本切片对应要求 |
|---|---|
| `docs/rules/04_military.md` §5.3:131 | 整段 `[状态: 推断]`；本切片属「规则明文但属推断落地」，不因此改规则正文，按 §8 在 `docs/tasks/18_document_numeric_sources.md` 登记 `[状态: 推断]` 知悉项（Developer 义务）。 |
| §5.3:133 | 判定条件：攻方获胜、城市归属转攻方、守方固定守军与可调守军按 §4 结算后合计为 0 时，该城 MUST 有且只有 1 名守方人物被俘（FR-1）。 |
| §5.3:134 | 被俘者顺序：该城太守优先；无太守时取城内守方人物中人物 ID 字典序最小者（FR-1）。 |
| §5.3:135 | 其余守方人物 MUST 按 §5.2 撤离；被俘者 MUST NOT 同时撤离（FR-2）。 |
| §5.3:136 | 字段写入：记录俘获势力与俘获城；`factionId` 保持原势力；`office` 解除；驻地变为俘获城（FR-3）。 |
| §5.3:137 | 被俘期间限制：不执行命令、不被任命、不提供建议、不成为继承/接替候选、野望不推进。本切片只做最小 guard（FR-4，U3），全面消费者改造登记 Out-of-Scope。 |
| §5.3:138-142 | 四种处置。**本切片只覆盖「释放」（:139）**；登用（:140）、处斩（:141）、索赎（:142）Out-of-Scope（§2.3）。 |
| §5.3:143 | 处置 MUST 在被俘日起 30 日内完成；届满日 = 被俘日 + 30 日；一般届满未处置 MUST 自动按「释放」结算；俘获方为 NPC 且被俘者为玩家人物时一般释放 MUST NOT 生效（FR-6/FR-7）。 |
| §5.3:144-145 | NPC 俘玩家专门分支（暂停/赎金/届满按 NPC 处置）整体 Out-of-Scope（§2.3、U6）；一般释放 MUST NOT 误用于该分支（FR-7）。 |
| §5.3:146 | 俘获方为玩家势力时，被俘当日 MUST 产生暂停通知，玩家未选择前 MUST NOT 推进时间（FR-8，U4；不扩 schema、不制造死锁）。 |
| §5.3:147 | 处置同一步原子完成；MUST NOT 改变俘获城固定守军、可调守军、人口、土地、城防或动员比例（FR-9）。 |
| §5.3:148 | 君主被俘 MUST NOT 触发继承（U7；v23 引用闭包兼容口径见 §2.4）。 |
| §1:29 | 俘虏 MUST 只在 §5.3 判定，MUST NOT 由 §2–§4 战力/伤亡/胜负产生（FR-1）。 |
| §5.1:109-110 | 战死与被俘互斥；被俘只由 §5.3 判定（FR-1/FR-9）。 |
| §5.2:121-127 | 撤离对象、目的地算法（天数最少、并列 ID 字典序）、无城转浪人、不改属性/资源/守军、log-only。其余撤离者 MUST 复用 G9 既有实现（FR-2、FR-5）。 |
| §7 用例 15（`:171`） | 攻方占领守军合计 0 的城市，城内 1 太守 + 2 武将：太守 MUST 被俘，另 2 人 MUST 撤离；被俘者官职解除、所属不变（TC-1）。 |
| §7 用例 17（`:173`） | 一般 30 日届满未处置 MUST 自动按释放结算；NPC 俘玩家 MUST 改按专门届满分支；处斩使人物死亡并使原势力其余存活人物好感各减 10（本切片只覆盖前两项中的「一般释放」与「专门分支隔离」）。 |
| §7 用例 19（`:175`） | 处置 MUST NOT 改变该城守军、人口、土地、城防与动员比例（FR-9）。 |
| `08_character.md` §5:89 | 死亡时若处于被俘状态 MUST 同时清除该状态（FR-13，U8）。 |
| `08_character.md` §5:79 | 死亡来源含 §5.3 处斩；处斩 Out-of-Scope，本切片不新增死亡来源（§2.3）。 |
| `08_character.md` §6:93-104、§7:106-115 | 继承与玩家接替；被俘期间限制与之的全面联动 Out-of-Scope（U3/U7）。 |
| `08_character.md` §9:139、§10:154 | 婚姻/纳妾/生育资格含「未被俘」；本切片不改这些消费者（§2.3、U3）。 |
| `design/01_vision.md:59`、`:117` | 被俘仍可个人行动（如缴纳赎金脱身），是被俘而非终局——指导「最小 guard」而非禁绝一切个人行动，并说明 Out-of-Scope 缺口不阻塞最小切片。 |
| `01_time.md` §7.1、§2 | 玩家关联通知暂停、无关 NPC 不暂停；公历日历（跨月/跨年）用于 `sinceDate + 30 日` 计算（FR-6/FR-8）。 |
| `03_data_contract.md` §2.8 / §6.4 | v23 `captive` 字段、迁移与整档校验已就绪；本切片消费字段、零 schema/version 变化（FR-3/FR-10）。 |

### 1.2 通读冲突检查与关键代码事实

- Designer 逐条核对 §5.3 全段、§5.2、§5、§5.1、§7 用例 15/17/19、`08_character.md` §5/§6/§7/§9/§10、`01_vision.md:59/:117`、`21_remaining_gaps.md:34`、`02_rule_map.md:40/:95`、`03_data_contract.md` §2.8/§6.4 及真实代码落点后，**规则正文之间未发现直接矛盾**；本规格全部要求均为对既有规则的可测转写，未创设数值、未改写规则、未扩大范围。
- 需在 `Draft` 阶段登记的落地/边界问题共 8 项（U1–U8）加新发现的歧义（U9 释放是否恢复官职），见 §11；Designer 不自行裁决，保持 `Draft`。
- 关键代码事实（只读核对，Developer 实现时以源码为准）：
  - `resolveCampaigns` 位于 `src/simulation/liubiao196.ts:1064-1183`；守方结算后守军为 `defenderFixedGarrison` / `defenderMovableGarrison`（`:1090`，由 `allocateBattleLosses` 产出；`:1092` 求和）；`won` 在 `:1084`，归属/守军写入在 `:1103-1108`，战报在 `:1116-1123`，暂停/通知在 `:1128-1140`；§5.1 战死收尾在 `:1145-1157`。
  - G9 撤离触发点在 `:1158-1167`：`if (won && defenderFixedGarrison + defenderMovableGarrison > 0)` 才调用 `evacuatePersons`，注释明确「守军合计 = 0 的用例 15 整体隔离给 21.06」。**本切片补 `=== 0` 分支**：在被俘者写入 `captive` 后，对剩余守方人物调用同一 `evacuatePersons`，其 `:1042` 的 `captive === null` 过滤自然排除被俘者。
  - `evacuationDestination`（`:985-1014`）以刚易主城为起点、中间节点限原势力当前控制城市、按 `liubiao196Roads`（`:241-252`）天数选目的地、并列取 ID 字典序最小；无候选/不可达返回 `null`。`evacuatePersons`（`:1041-1062`）有目的地只写 `cityId`，无目的地经 `clearFactionlessReferences`（`:1020-1037`）转浪人（写 `factionId=null`、`office='none'`、留原城）并只追加 log。**释放 MUST 复用这两个 helper 的目的地口径**（FR-5）。
  - `Liubiao196Captive`（`:33`）= `{ byFactionId: string; cityId: string; sinceDate: Liubiao196Date }`；写入时 `byFactionId` = 攻方势力 ID、`cityId` = 俘获城 ID、`sinceDate` = 结算当日（与 `state.date`/战报 `date` 一致）。v23 校验 `:3221-3227` 要求：`captive` 显式存在（null 或合法对象）、`byFactionId` 引用现存势力、`cityId` 引用现存城市、`sinceDate` 合法且不晚于当前 `state.date`、**`captive.cityId === entry.cityId`**。`factionId` 保持原势力与 `captive.byFactionId` 为攻方势力二者不同，**v23 不要求相同**，故合法（FR-3、U7）。
  - 日期工具：`addDays(date, amount)`（`:467-480`，逐日跨月跨年）、`dateOrdinal(date)`（`:2789-2794`，公历序数）、`isValidDate`（`:2782-2787`）。30 日届满 MUST 用序数比较（跨月/跨年，U5），MUST NOT 用 `day + 30` 的朴素加法。
  - `advanceDay` 位于 `:2189-2256`，开头 `:2190` 在存在玩家通知时直接返回（时间暂停）；`resolveCampaigns` 在 `:2209`。当日新产生的被俘（`sinceDate` = 当日）MUST NOT 在同一日被届满检查误释放；届满检查插入点由 Developer 决定，但 MUST 满足「当天释放、此前不释放」。
  - 通知机制：`Liubiao196Notification.kind` 是固定联合（`:94-100`：'battle-complete' | 'diplomacy' | 'event' | 'ambition-complete' | 'succession-choice' | 'person-event'），**新增 kind 属 schema 变更，Out-of-Scope**；`isLiubiao196PlayerNotification`（`:166-175`）用 `battleReport.attackerFactionId/defenderFactionId === 'liu-biao'` 判定战斗通知是否暂停，`person-event` 用 `personId === playerPersonId`；`acknowledge-notification`（`:2559-2564`）可关闭非 `succession-choice`、无 `eventChoices` 的通知。玩家势力攻方胜本身已生成 `pause:true` 的 `battle-complete` 通知（`:1130`），FR-8 MUST 在此基础上落地且 MUST NOT 制造无法关闭的死锁（U4）。
  - 既有「被俘」UI 文案：`src/Liubiao196.tsx:65`（人物记忆 `capture: '被俘'`）、`:1641`（战报「战后剩余 …（被俘）」）、`:364/:388`（执行者资格提示含「未被俘」）。本切片复用既有呈现，不新增组件。

---

## 2. 范围

### 2.1 In-Scope（本切片 MUST 完成）

仅 §5.3 的「判定 + 释放 + 30 日届满一般自动释放 + 玩家俘获当日暂停通知 + 被俘期间最小 guard + 死亡清除」，共 13 项硬要求：

1. **被俘判定与唯一对象**：在 `resolveCampaigns` 攻方胜、目标城归属转攻方、且守方固定守军 + 可调守军按 §4 结算后合计 = 0 时，恰好 1 名守方人物被俘：该城守方太守优先，否则城内守方人物中人物 ID 字典序最小者（FR-1）。
2. **其余撤离**：其余原势力驻城存活人物按 §5.2 复用 G9 `evacuatePersons` 撤离；被俘者 MUST NOT 同时撤离（FR-2）。
3. **被俘字段写入**：`captive = { byFactionId: 攻方势力, cityId: 俘获城, sinceDate: 当日 }`，`factionId` 保持原势力、`office='none'`、`cityId` 为俘获城，满足 v23 校验（FR-3）。
4. **被俘期间最小 guard**：被俘人物 MUST NOT 被选为太守/顾问/继承人/玩家接替候选等可达路径；全面消费者改造后移（FR-4、U3）。
5. **释放处置**：保持原势力、清除 `captive`、按 §5.2 目的地口径迁回原势力城市；原势力无城/不可达时转浪人并留俘获城，满足 v23 引用闭包（FR-5）。
6. **30 日届满一般自动释放**：`sinceDate + 30 日`（日期序数）当天按「释放」口径自动释放，此前 MUST NOT 释放；不联动城市/资源/守军（FR-6）。
7. **NPC 俘玩家隔离**：一般届满释放 MUST NOT 用于 `captive.byFactionId` 对应势力为 NPC 且被俘者为 `playerPersonId` 的人物；专门分支整体排除，保持被俘态待后续（FR-7、U6）。
8. **玩家俘获当日暂停通知**：俘获方为玩家势力时当日产生暂停通知，玩家未确认前不推进时间；复用既有通知 kind、可关闭、不扩 schema（FR-8、U4）。
9. **原子与不变量**：同一步完成；不改资源/守军/人口/城防/动员/date/RNG；只追加 log 与既有通知/天下动态（FR-9）。
10. **零 schema/version/migration/校验结构变更**（FR-10）。
11. **log-only 呈现**：不扩 `Liubiao196BattleReport`、不新增通知 kind、不改既有 pause 判定（FR-11）。
12. **测试覆盖**：模拟/UI/E2E（E2E 路径稳定才加，否则如实标注不适用）；UI 用例 MUST NOT 用 `exact`（FR-12）。
13. **死亡清除 captive**：既有战斗/月度死亡收尾（`:1594` `resolvePersonDeaths`）已存在，补最小清理——死亡时 `captive=null`（FR-13、U8）。

### 2.2 同步义务（Developer 实现阶段，Designer 本轮不改）

- 按 `docs/README.md` §6 联动登记受影响文档（§8）；其中 `02_rule_map.md` 的 `R-MIL-006` 与 `21_remaining_gaps.md` 的 `21.06` 由 Developer 在实现且有测试覆盖后按各自三态规则更新，MUST NOT 误标整条完成。Designer 本轮不改任何文档。

### 2.3 Out-of-Scope / 硬边界（MUST NOT 越界，留后续切片）

- **登用（§5.3:140）、处斩（:141）、索赎（:142）**：玩家处置命令与 UI 一并排除。补齐落点：`21.06` 后续切片（处置命令 + UI），本切片 MUST NOT 实现四种处置中的后三种、MUST NOT 写处斩死亡来源或好感减项。
- **NPC 俘玩家专门分支（§5.3:144-145）**：暂停/赎金/届满按 NPC 处置整体排除；补齐落点：`21.06` 后续切片与 `21.20`（俘虏事件记忆）。本切片 MUST NOT 实现缴纳赎金、NPC 届满索赎/处斩，且 MUST 保证一般释放不误用（FR-7）。
- **被俘期间限制（:137）的全面消费者改造**：命令/任命/建议/继承/接替/野望推进的全部消费者排除；补齐落点：`21.13`（身份权限）、`21.17`（家庭/继承/接替）、`21.18`（野望）、`docs/tasks/17_designated_heir_candidates.md`（指定继承人）。本切片只做 FR-4 最小 guard。
- **婚姻/纳妾/生育资格（08_character.md:139/:147/:154）**：本切片不改这些消费者；补齐落点 `21.17`。
- **事件归属变化触发面**：本切片不处理 `content/02_events.md` 的归属变化引发被俘；只在 `resolveCampaigns` 战斗占领路径判定。
- **连坐联动**：被俘 MUST NOT 联动城市归属、守军、人口、城防、动员、资源、日期、RNG；MUST NOT 触发继承（:148）/接替/新野望。
- **不改规则正文/生成器/UI 结构/version/schema/迁移/加载校验**；MUST NOT 新增玩法数值；MUST NOT 新增通知 kind 或扩战报字段。
- **不修复基线失败**：既有 `TS2769`、既存 UI 失败、E2E 历史失败一律保持（见 `docs/tasks/21_remaining_gaps.md:82/:134/:166`）；新增 UI 用例 MUST NOT 用 `exact`。
- **不新建 `docs/` 文档层文件**、不引入框架/状态机/EventBus。

### 2.4 重要边界说明（不制造与规则冲突的半实现状态）

- **被俘者字段合法**：写入后 `captive.cityId === entry.cityId`（俘获城）、`byFactionId` 为现存攻方势力、`sinceDate` 不晚于当日；`factionId` 保持原势力且仍指向现存势力，`office='none'`，故 v23 校验（`:3215-3249`）全通过，无悬挂引用。
- **用例 15 的 = 0 分支与 G9 的 > 0 分支互斥**：同一次战斗只会命中其一；`> 0` 时 G9 已断言不写 `captive`（其 TC-11），`= 0` 时本切片先写被俘者再撤离其余人，二者不叠加、不重复写同一人物。
- **NPC 俘玩家保持态**：专门分支与一般释放均不作用时，被俘玩家人物保持被俘（`captive` 不变、不释放、不处斩、不索赎）。这是显式排除后的**保持态**，不是与规则冲突的半实现；MUST NOT 误用一般释放，MUST NOT 据此宣称整条 21.06 完成（U6）。
- **玩家俘获暂停不死锁**：玩家势力攻方胜本身已生成可 `acknowledge-notification` 关闭的 `battle-complete` 暂停通知；本切片不引入无法关闭的新通知（U4）。
- **君主被俘不触发继承（U7）**：被俘者 `factionId` 仍指向原势力且 `status='alive'`，v23 引用闭包允许君主 `rulerPersonId` 继续指向被俘者（校验只禁止指向 `factionId=null` 的人物，`:3218-3229`）；本切片 MUST NOT 因被俘清空君主引用或触发 `08_character.md` §6 继承。
- **释放与撤离的官职差异**：被俘时 `office='none'`（:136）；「释放」条款（:139）只要求所属势力不变与迁回，**未要求恢复官职**，故释放后 `office` 保持 `'none'`（与 G9 用例 14「撤离者官职保持」不同——那是未被俘者）。该解释登记 U9。

---

## 3. 受影响模块与依赖

> 以下落点为 Designer 起草阶段只读核对所得，用于定位，**不构成对 Developer 的额外授权**；实现以源码为准。

| 模块 / 依赖 | 位置（代码事实） | 本任务中的用途 |
|---|---|---|
| 战斗结算 `resolveCampaigns` | `src/simulation/liubiao196.ts:1064-1183` | 主落点；G9 的 `> 0` 撤离在 `:1158-1167`，本切片补 `=== 0` 被俘分支，同一次调用内完成。 |
| 守军结算合计判定 | `defenderFixedGarrison` / `defenderMovableGarrison`（`:1090`，结算后值；见 `spec/city-fall-evacuation-21-05.md:99`） | 触发条件「守军合计 = 0」= `won && defenderFixedGarrison + defenderMovableGarrison === 0`（用例 15 分界）。MUST NOT 改结算公式。 |
| 太守/守方人物推导 | `office==='administrator' && cityId===目标城.id && factionId===原势力.id`（`:13`、`:431/:444/:1337`） | 被俘者「太守优先」的可测表达；无太守时取 ID 字典序最小者（FR-1）。 |
| 被俘字段类型 | `Liubiao196Captive:33`、`Liubiao196Person.captive:36` | 写入对象结构；零新字段。 |
| v23 加载校验 | `:3215-3249`，captive 段 `:3221-3227` | 被俘/释放结果 MUST 通过整档校验；`cityId===entry.cityId`、`sinceDate<=state.date`、引用现存势力/城市。 |
| 撤离 helper（G9） | `evacuationDestination:985-1014`、`evacuatePersons:1041-1062`、`clearFactionlessReferences:1020-1037` | 其余守方人物撤离与释放迁回共用；目的地天数最少、并列 ID、无城/不可达转浪人、log-only。 |
| 每日推进与届满检查 | `advanceDay:2189-2256`（`resolveCampaigns:2209`）、`:2190` 玩家通知早退 | 30 日届满检查插入点；当日新俘不误放；跨月跨年用序数。 |
| 日期工具 | `addDays:467-480`、`dateOrdinal:2789-2794`、`isValidDate:2782-2787` | `sinceDate + 30 日` 与「当天释放/此前不释放」判定（U5）。 |
| 死亡收尾 | `resolvePersonDeaths:1594-1672`（死亡写入 `:1617`） | 补 `captive=null` 最小清理（FR-13、U8）；MUST NOT 改继承/接替逻辑。 |
| 通知与暂停 | `Liubiao196Notification:94-100`、`isLiubiao196PlayerNotification:166-175`、`acknowledge-notification:2559-2564`、`battle-complete` 追加 `:1130` | 玩家俘获当日暂停通知（FR-8、U4）；不新增 kind、不制造死锁。 |
| UI 被俘呈现 | `src/Liubiao196.tsx:65`（记忆「被俘」）、`:1641`（战报「（被俘）」）、`:364/:388`（资格提示「未被俘」）、战报栏 `:1492-1495` | 既有呈现即可，无新 UI（§6）。 |
| 测试入口 | `tests/liubiao196.test.ts`（模拟，`structuredClone`+`deepEqual` 先例）、`tests/liubiao196-ui.test.tsx`、`e2e/mvp.spec.ts` | 覆盖 §9 用例；真实调用链 `applyLiubiao196Command` / `advance-day` / UI dispatch / E2E。 |
| 验证脚本 | `package.json:6-18`：`test` / `typecheck` / `build` / `test:e2e`（`pre*` 钩子生成开发参数）；无 `lint`、无 `spec-check` | 见 §10。 |

---

## 4. 功能需求（可测试，FR-*）

### FR-1 被俘判定与唯一对象（§5.3:133-134、§7 用例 15）

- 被俘 MUST 只在 `resolveCampaigns` 处理到达日出征且攻方胜（`won === true`，目标城归属由原势力改为攻方）时发生；事件导致的归属变化不触发。
- 触发额外条件：按 §4 结算后守方固定守军 + 可调守军合计 **= 0**（`defenderFixedGarrison + defenderMovableGarrison === 0`）；`> 0` 时 G9 撤离分支生效，本分支 MUST NOT 触发。
- 对象 MUST 恰好 1 名：优先取结算前满足 `cityId === 目标城.id && factionId === 原势力.id && status === 'alive' && office === 'administrator'` 的人物（该城太守；多名时取 ID 字典序最小者）；无太守时取上述集合中人物 ID 字典序最小者。
- 原归属势力 MUST 取归属写入前的目标城 `ownerFactionId`（即该场 `battleReport.defenderFactionId`），MUST NOT 取攻方势力。
- MUST NOT 由战力/伤亡/胜负/随机数/§5.1 产生被俘；同一人物 MUST NOT 既战死又被俘（§5.1:109-110）。

### FR-2 其余守方人物按 §5.2 撤离（§5.3:135）

- 除被俘者外，结算前满足 `cityId === 目标城.id && factionId === 原势力.id && status === 'alive'` 的全部人物 MUST 在同一步按 §5.2 复用 `evacuatePersons` 撤离，起点为目标城、原势力为 `battleReport.defenderFactionId`。
- 实现顺序 MUST 保证被俘者先写入 `captive`，再对剩余集合调用 `evacuatePersons`（其 `:1042` 的 `captive === null` 过滤自然排除被俘者）；MUST NOT 把被俘者写入撤离目的地、MUST NOT 为被俘者改 `cityId`。
- 被俘者 MUST NOT 同时撤离；新归属势力人物、其它城人物、已故人物 MUST NOT 被撤离。

### FR-3 被俘字段写入与 v23 校验（§5.3:136）

- 被俘者 MUST 写入 `captive = { byFactionId: campaign.factionId, cityId: 目标城.id, sinceDate: {...结算当日} }`，`sinceDate` 与 `state.date`、战报 `date` 一致。
- `factionId` MUST 保持原势力（不改为攻方）；`office` MUST 置 `'none'`；`cityId` MUST 保持/置为俘获城（= `captive.cityId`）。
- 结果 MUST 通过 v23 校验（`:3221-3227`）：`byFactionId` 引用现存势力、`cityId` 引用现存城市、`sinceDate` 合法且不晚于当日、`captive.cityId === entry.cityId`；MUST NOT 省略 `captive` 字段或写半对象。
- MUST NOT 改被俘者其它字段（属性、健康、`loyalty`、好感、人物关系、`status`、`deathDate`、`spouseId` 等），MUST NOT 改任何城市字段。

### FR-4 被俘期间限制最小 guard（§5.3:137、U3）

- 被俘人物（`captive !== null`）MUST NOT 在既有可达路径中被选为：城太守（`office='administrator'` 候选/任命）、君主指定继承人、玩家接替候选；其野望 MUST NOT 因本切片被推进。
- 「最小 guard」口径：只在上述**选择/过滤点**追加 `captive !== null` 排除条件，使被俘者不被选入；MUST NOT 改造全部消费者（命令执行、建议、野望系统的全量实现等），全面联动登记 Out-of-Scope（§2.3、U3）。
- MUST NOT 因被俘清除其 `factionId`（否则破坏 v23 引用闭包）或改其个人身份；`design/01_vision.md:59/:117` 的「被俘仍可个人行动、非终局」允许保留非上述路径的个人行动能力。

### FR-5 释放处置（§5.3:139）

- 释放 MUST 由后续处置命令触发（本切片不新增玩家处置命令/UI；释放作为**届满自动释放的结算口径**与未来处置共用同一逻辑）。
- 释放写入：清除 `captive = null`；`factionId` 保持原势力；按 §5.2 目的地口径（复用 `evacuationDestination`）迁往原势力当前控制城市中天数最少者，并列取 ID 字典序最小者；`cityId` 变更为目的地。
- 原势力无控制城市/无可达目的地时：`factionId=null`、`office='none'`、`cityId` 留俘获城，经 `clearFactionlessReferences` 满足 v23 引用闭包，日志注明「无可达目的地」（复用 G9 FR-4/U7 口径）。
- 释放 MUST NOT 改变俘获城或目的地的固定守军、可调守军、人口、土地、城防、动员比例与任何势力资源（§5.3:147、用例 19）；MUST NOT 恢复官职（U9）。
- 释放后结果 MUST 通过 v23 整档校验；MUST NOT 写悬挂 `captive` 或遗漏字段。

### FR-6 30 日届满一般自动释放（§5.3:143、§7 用例 17）

- 届满日 MUST 为 `addDays(captive.sinceDate, 30)`；判定 MUST 用 `dateOrdinal` 比较以支持跨月/跨年与闰年（U5），MUST NOT 用 `day + 30` 朴素加法。
- 在 `advanceDay` 每日步检查：当 `dateOrdinal(state.date) === dateOrdinal(addDays(sinceDate, 30))` 时，该被俘人物 MUST 按「释放」（FR-5）自动结算；此前（`dateOrdinal < 届满序数`）MUST NOT 释放。
- 当日新产生的被俘（`sinceDate` = 当日）MUST NOT 在同一次 `advanceDay` 被届满检查误释放。
- 届满释放 MUST 遵守 FR-5 的全部不变量（城市/资源/守军不联动、原子、log-only、v23 校验）。
- 加载已越过届满日的存档时的补释放口径见 U5；裁定前 MUST NOT 永久滞留被俘者，也 MUST NOT 在届满前提前释放。

### FR-7 NPC 俘玩家专门分支隔离（§5.3:143-145、U6）

- 一般届满释放 MUST NOT 作用于同时满足以下**双重条件**的人物：`captive.byFactionId` 对应势力为 NPC（非玩家势力 `liu-biao` 或按当前玩家势力判定）**且** 被俘者 `id === state.playerPersonId`。
- 该分支被排除后，被俘玩家人物保持被俘态（`captive` 不变、不释放、不处斩、不索赎），待 `21.06` 后续切片实现 `§5.3:144-145` 专门规则；MUST NOT 用一般释放「顶替」专门分支。
- 非上述双重条件的被俘（玩家俘 NPC、NPC 俘 NPC）适用一般届满释放（FR-6）。
- MUST NOT 为此新增字段或标记；隔离逻辑 MUST 只读取 `captive.byFactionId`、`playerPersonId` 与势力信息。

### FR-8 玩家俘获当日暂停通知（§5.3:146、U4）

- 俘获方为玩家势力（被俘者的 `captive.byFactionId` 对应玩家势力）时，被俘当日 MUST 产生暂停通知，玩家未确认前 MUST NOT 推进时间（沿用 `advanceDay:2190` 的玩家通知早退机制）。
- MUST 复用既有 `Liubiao196Notification.kind`（不新增 kind）；玩家势力攻方胜本身已生成 `pause:true` 的 `battle-complete` 通知（`:1130`），本切片 MUST 在此基础上追加被俘记录，MUST NOT 新增无法经 `acknowledge-notification` 关闭的通知，MUST NOT 制造玩家无法推进的死锁。
- MUST NOT 改 `isLiubiao196PlayerNotification`（`:166-175`）与既有 pause 判定；通知文案/logs 取自模拟结算结果，UI MUST NOT 重复计算（U4 具体承载口径待裁定）。

### FR-9 原子与不变量（§5.3:147、§7 用例 19）

- 判定、字段写入、其余撤离、届满释放 MUST 在各自触发的**同一步**内原子完成；MUST NOT 分日或延迟到月度步骤。
- MUST NOT 改 `date`、`rngState`、任何城市 `fixedGarrison`/`movableGarrison`/`population`/`land`/`fort`/`mobilizedPopulationPercent`/`ownerFactionId`、任何势力 `resources`（金/粮）。
- MUST NOT 改非目标人物字段；被俘/释放 MUST NOT 触发继承、接替、新野望或好感/忠诚联动（除 FR-5 释放按 §5.2 的既有后果）。
- 战死与被俘互斥；相同初始状态 + 命令序列 + RNG 状态 MUST 产生深度相等状态；读取战报/渲染 UI/浏览地图 MUST NOT 触发被俘或释放。

### FR-10 零 schema/version/migration/校验结构变更

- 只消费 v23 既有字段：`Person.captive`（写对象或清 null）、`Person.factionId`（保持或释放时按 §5.2）、`Person.office`（写 `'none'`）、`Person.cityId`（俘获城或释放目的地）。
- MUST NOT 新增/删除/重命名字段，MUST NOT 改 `version`（23）、22→23 迁移（`:3046-3051`）或加载校验结构（`:3215-3249`）；若确需变更 MUST 停止并报告 Orchestrator。

### FR-11 log-only 呈现与无新通知 kind（§5.3:147、U4 关联）

- 被俘、届满释放 MUST 在同一步追加日志（如「X 被 Y 俘获于 Z」「30 日届满，X 自动释放/转浪人」）；天下动态经既有 `worldNotifications` 派生呈现。
- MUST NOT 扩 `Liubiao196BattleReport`、MUST NOT 改其反序列化校验、MUST NOT 新增通知 kind；玩家 pause 沿用既有战斗通知（FR-8）。

### FR-12 测试覆盖（§9）

- 在 `tests/liubiao196.test.ts` 覆盖用例 15、被俘字段写入与 v23 校验、释放迁回/无城浪人、届满日期边界（29/30/31 日、跨月跨年）、NPC 俘玩家隔离、原子/不变量、存档往返、死亡清理。
- UI 用 `tests/liubiao196-ui.test.tsx` 既有 dispatch/`advance-day` 路径断言战报/日志/被俘文案；**新增 UI 用例 MUST NOT 用 `exact`**。
- E2E：仅当既有路径可稳定构造被俘场景时加浏览器用例，否则如实标注「不适用」并说明理由；MUST NOT 伪造 E2E 证据。

### FR-13 死亡时清除 captive（08_character.md:89、U8）

- 在既有 `resolvePersonDeaths`（`:1594-1672`，死亡写入 `:1617`）路径中，人物死亡时 MUST 同时写 `captive = null`；MUST NOT 改该函数的继承/接替/家庭收尾逻辑。
- 若 Developer 发现该清理会与 U8 裁定冲突，MUST 停止并报告，不得静默跳过或改写死亡语义。

---

## 5. 数据 / 状态行为

- **零 schema 变更、零 version 变更、零迁移变更、零加载校验结构变更。** 只写既有字段：`captive`（对象或 null）、`factionId`（保持/释放时按 §5.2）、`office`（`'none'`）、`cityId`（俘获城或释放目的地）。
- **对 `persons` 的影响**：被俘者按 FR-3 写 `captive`/`office`/保持 `factionId`/`cityId`；其余守方人物按 FR-2 复用 G9 撤离（只写 `cityId` 或无城浪人写 `factionId`/`office`）；释放/届满按 FR-5 写 `captive=null` 与目的地；死亡按 FR-13 清 `captive`。其余人物字段逐项深度不变。
- **对 `cities` / `factions` 的影响**：除既有战斗结算（归属、守军、战报）外，被俘/释放/届满 MUST NOT 写任何城市或势力字段；归属由既有结算写入，本切片不叠加。
- **对 `log` / `notifications` / 战报 / 暂停的影响**：按 FR-11/FR-8；只追加 log、复用既有通知 kind、`pause` 判定不变、不扩战报；玩家俘获通知可关闭不死锁。
- **对 `rngState` / `date` 的影响**：全程不变（FR-9）；届满只读取日期，不改日期。
- **失败/边界原子性**：本切片是战斗结算与每日步内部逻辑，不引入新的玩家命令（处置命令 Out-of-Scope）；`applyLiubiao196Command` 既有拒绝/提交语义不变。若中途发现无法满足 v23 校验或双重条件隔离，MUST 停止并报告，不得产出不通过校验的状态。

---

## 6. UI 行为

- **无新 UI（Not applicable for new UI）**：被俘/释放/届满是战斗结算与每日步的既有结果，不新增 UI 组件、菜单/动作品类或玩法数值展示（追踪 ID 仍为既有 `UI-MIL-001`/`A-MIL-001`/`F-MIL-001`）。玩家处置命令与 UI 属 Out-of-Scope（U2/U4）。
- **既有呈现的验收含义**：被俘后玩家可在既有战报栏（`src/Liubiao196.tsx:1492-1495`）、战报 modal（`:1576-1616`，含「战后剩余…（被俘）」`:1641`）、人物记忆（`:65`「被俘」）与日志中看到结果；执行者资格提示中的「未被俘」（`:364/:388`）用于最小 guard 的可观测面。UI MUST NOT 重复计算被俘判定、届满日期或释放目的地，文案/数值 MUST 来自模拟结算结果（`copilot-instructions.md`「UI 不手写玩法数值副本」）。
- **暂停表现**：玩家势力俘获时照旧暂停（沿用既有战斗暂停与 FR-8 通知），玩家未确认前不推进；NPC 战斗照旧不暂停、只进天下动态；本切片 MUST NOT 改既有判定。
- **新增 UI 测试**：若需断言被俘/释放结果可见，只用 `tests/liubiao196-ui.test.tsx` 既有 dispatch/`advance-day` 路径断言既有战报/日志/资格提示文案；**MUST NOT 用 `exact`**（沿用基线问题登记）。
- **Not applicable 说明**：被俘处置命令与 UI（`21.06` 后续）、身份动态权限 UI（`21.13`）、野望 UI（`21.18`）均不属本任务。E2E 按 FR-12 如实标注适用/不适用。

---

## 7. 边界用例

| 编号 | 边界 | MUST / MUST NOT 判定 |
|---|---|---|
| B1 | 用例 15：守军合计 0，1 太守 + 2 武将 | 太守被俘（恰好 1 名）、2 武将按 §5.2 撤离；被俘者官职解除、所属不变（FR-1/2/3）。 |
| B2 | 守军合计 > 0（G9 回归） | G9 撤离分支生效，MUST NOT 触发被俘、MUST NOT 写 `captive`（TC-5）。 |
| B3 | 无太守 | 取城内守方人物中人物 ID 字典序最小者（FR-1）。 |
| B4 | 恰好 1 名 | 有多个候选时也只俘 1 名，其余全部撤离（FR-1/2）。 |
| B5 | 被俘字段 v23 校验 | `byFactionId`/`cityId` 引用现存实体、`sinceDate<=当日`、`captive.cityId===entry.cityId`；`factionId` 保持原势力与 `byFactionId` 为攻方可不同。 |
| B6 | 被俘期间最小 guard | 不被选为太守/指定继承人/接替候选；MUST NOT 全量改造消费者（U3）。 |
| B7 | 释放到原势力城市 | `captive=null`、`factionId` 保持、`cityId` 迁往 §5.2 目的地；`office` 保持 `'none'`（U9）。 |
| B8 | 释放时原势力无城/不可达 | 转浪人：`factionId=null`、`office='none'`、留俘获城、经 `clearFactionlessReferences` 满足 v23。 |
| B9 | 届满 29/30/31 日 | 第 29 日不释放、第 30 日释放、第 31 日不再重复释放（「当天释放」）；序数比较。 |
| B10 | 跨月/跨年/闰年 | `sinceDate + 30 日` 用 `addDays`/`dateOrdinal`，如 196-12-20 → 197-01-19、196-02-01 → 196-03-02（闰年 196）。 |
| B11 | 当日新俘不误放 | 被俘当日即使 `sinceDate`=当日，MUST NOT 在同一次 `advanceDay` 被届满检查释放。 |
| B12 | NPC 俘玩家 | 一般届满释放 MUST NOT 生效；保持被俘态，专门分支 Out-of-Scope（U6）。 |
| B13 | 玩家俘获暂停通知 | 当日暂停、可 `acknowledge-notification` 关闭、无死锁；不新增通知 kind。 |
| B14 | 原子/不变量 | 不改资源/守军/人口/城防/动员/date/RNG；不触发继承/接替/野望/资源联动（用例 19）。 |
| B15 | 存档往返 | 被俘与释放后序列化/反序列化通过 v23 整档校验；零 version/字段/迁移变化。 |
| B16 | 死亡清除 captive | 被俘者死亡时 `captive=null`（U8），不改继承/接替逻辑。 |
| B17 | 君主被俘 | `rulerPersonId` 仍指向被俘者（v23 合法：其 `factionId` 非空、`status='alive'`）；MUST NOT 触发继承（U7）。 |
| B18 | 只读/确定性 | 渲染/读档/浏览地图不触发被俘或释放；相同状态 + 命令序列 + RNG 结果深度相等、不消耗 RNG。 |

---

## 8. 文档联动（Developer 实现阶段义务，Designer 本轮不改）

按 `docs/README.md` §6 同步下列文件；每份改后 MUST 按该文档 §4 通读自检一次：

| 文档 | 须同步内容 |
|---|---|
| `docs/implementation/02_rule_map.md` | `R-MIL-006`（`:95`）备注补记「§5.3 被俘判定 + 释放 + 30 日届满一般自动释放已实现（零字段/版本变更，用例 15 承接 R-MIL-004）」；MUST NOT 因本切片把登用/处斩/索赎、NPC 俘玩家专门分支、整条 `R-MIL-006` 或 `21.06` 标为完成；`R-MIL-004`（`:40`）仅补记用例 15 已移交承接，整条仍保持待实现。 |
| `docs/tasks/21_remaining_gaps.md` | `21.06`（`:34`）完成条件补记「§5.3 判定/释放/届满一般释放已实现；处置命令（登用/处斩/索赎）、NPC 俘玩家专门分支、全面资格联动仍待」；`21.05`（`:33`）MUST NOT 因承接用例 15 而误标整条完成；其它子任务一律保持。 |
| `docs/implementation/03_data_contract.md` | 无需改字段/版本/迁移/加载校验结构；在 §2.8 / §2.10 / §6.4 登记「v23 `captive` 字段被本切片消费（写对象/清 null），零 schema 变化」；不改 §1/§5 结构。 |
| `docs/implementation/01_architecture.md` | 在战斗结算/每日步/人物状态流转清单登记本节被俘判定、届满释放与死亡清理（触发点、同一步、log-only、复用 G9 helper）；不改架构、版本、字段表结构。 |
| `docs/design/02_ui.md` / `04_actions.md` / `05_flows.md` | 仅按既有 ID 行（`UI-MIL-001` / `A-MIL-001` / `F-MIL-001`）登记一致性；无新 UI/新命令、MUST NOT 创设新玩法或新数值。 |
| `docs/tasks/18_document_numeric_sources.md` | 按 §2.4 既有先例（`:132/:158-175`）新增一小节「§5.3 被俘判定与处置切片（21.06）的推断知悉项」：登记本切片为 `[状态: 推断]` 的「规则明文但属推断落地」——判定阈值精确（§5.3:133/143）、但 §5.3 整段 `[状态: 推断]`，实现属就该推断规则的落地解释（含释放口径、届满日期序数、log-only 承载、双重条件隔离、释放不恢复官职等），**非来源核验通过、非用户明确确认**；附 `[来源]`/`[依据]`/局限，**不改 `docs/rules/**` 正文**。 |
| `docs/rules/**` | **不改正文**（唯一权威）。任何落地歧义按 §11 由 Orchestrator 裁定，MUST NOT 由 Developer 自行改写规则。 |

---

## 9. 验收标准与具体测试用例

> 各用例 MUST 调用真实运行链：`tests/liubiao196.test.ts` 用 `applyLiubiao196Command`（含 `advance-day` 触发 `resolveCampaigns` 与届满检查），UI 用 `tests/liubiao196-ui.test.tsx` 既有 dispatch 路径，E2E 用 `e2e/mvp.spec.ts`。状态/日期预期唯一依据为 §5.3 / §5.2 / §7 用例 15/17/19 / `01_time.md` §2，不构成新规则来源。

### 9.1 验收标准（AC-*，逐条可判定）

| AC | 验收项 |
|---|---|
| AC-1 | 攻方胜 + 守军合计 = 0 时恰好 1 名守方人物被俘，太守优先否则 ID 最小；`> 0` 时不触发（FR-1、B1-B4）。 |
| AC-2 | 其余守方人物按 §5.2 复用 G9 撤离，被俘者不同时撤离、新势力人物不动（FR-2）。 |
| AC-3 | 被俘字段写入精确且通过 v23 校验；`factionId` 保持原势力、`office='none'`、`captive.cityId===entry.cityId`（FR-3）。 |
| AC-4 | 最小 guard：被俘者不被选为太守/继承人/接替候选，不越界改造全部消费者（FR-4、U3）。 |
| AC-5 | 释放保持原势力、清 `captive`、迁回 §5.2 目的地；无城/不可达转浪人且满足 v23 闭包；不恢复官职（FR-5、U9）。 |
| AC-6 | 30 日届满当天按释放口径自动释放，此前不释放，跨月跨年用序数，当日新俘不误放（FR-6、B9-B11）。 |
| AC-7 | NPC 俘玩家双重条件隔离，一般释放不误用，保持被俘态（FR-7、B12）。 |
| AC-8 | 玩家俘获当日暂停通知，复用既有 kind、可关闭、无死锁、不改 pause 判定（FR-8、B13）。 |
| AC-9 | 原子/不变量：同一步、不改资源/守军/人口/城防/动员/date/RNG、不触发继承接替、确定性（FR-9、B14/B18）。 |
| AC-10 | 零 schema/version/migration/校验结构变更；log-only、不扩战报、不新增通知 kind（FR-10/FR-11）。 |
| AC-11 | 死亡时清除 `captive`，不改死亡收尾其它逻辑（FR-13、B16）。 |
| AC-12 | 模拟/UI/E2E 覆盖 §7 全部边界；UI 用例不用 `exact`；E2E 路径不稳定如实标注不适用（FR-12、§6）。 |
| AC-13 | 文档联动完成；`R-MIL-006` 与 `21.06` 不得误标整条完成；推断态知悉项已登记；无 lint/spec-check；不修复基线失败（§8、§10）。 |

### 9.2 具体测试用例（TC-*，Given / When / Then）

| 用例 | 覆盖 | Given / When / Then（含精确状态断言） |
|---|---|---|
| **TC-1** 用例 15 被俘 + 撤离 | AC-1/2/3/B1 | **Given** 攻方胜、目标城原势力 `P` 守方结算合计 = 0，城内有 `P` 太守 `G`（`office='administrator'`）与 2 名武将 `A`/`B`，`P` 另控可达城市；**When** `advance-day` 触发 `resolveCampaigns` 的 `=== 0` 分支；**Then** 恰好 `G` 被俘：`G.captive===({byFactionId:攻方.id, cityId:目标城.id, sinceDate:当日})`、`G.factionId===P`、`G.office==='none'`、`G.cityId===目标城.id`；`A`/`B` 按 §5.2 迁往 `P` 天数最少城、`captive===null`、`factionId===P`、`office` 保持；目标城归属/守军仅按既有 §5 变化。 |
| **TC-2** 无太守时 ID 字典序最小 | AC-1/B3 | **Given** 同 TC-1 但城内无 `P` 太守，有 3 名武将 ID `a`/`b`/`c`；**When** 结算；**Then** 仅 `a` 被俘，`b`/`c` 撤离。 |
| **TC-3** 被俘字段 v23 校验与字段保持 | AC-3/B5 | **Given** TC-1 被俘者 `G` 的 `loyalty`/属性/好感/关系快照；**When** 写入 `captive`；**Then** 序列化/反序列化通过 v23（`:3215-3249`），`captive` 显式存在且对象字段精确，上述快照字段逐项相等，`G.status==='alive'`（未战死）。 |
| **TC-4** 其余撤离不重复写被俘者 | AC-2/B1 | **Given** 同 TC-1；**When** 结算；**Then** `G` 的 `cityId` 仍为俘获城（未被撤离改写）、`G` 不在撤离目的地；`A`/`B` 各自按 G9 目的地算法迁出，结果与处理顺序无关。 |
| **TC-5** 守军合计 > 0 回归隔离 | AC-1/B2 | **Given** 攻方胜但守方结算合计 > 0，城内有 `P` 人物；**When** 结算；**Then** G9 撤离分支生效、所有人物 `captive===null`，本切片被俘分支 MUST NOT 命中（回归 `spec/city-fall-evacuation-21-05.md` TC-1/TC-11）。 |
| **TC-6** 被俘期间最小 guard | AC-4/B6 | **Given** 被俘者 `G` 满足太守/指定继承人/接替候选的常规资格；**When** 经既有任命/立嗣/接替候选查询路径；**Then** `G` 不出现于任一候选集（追加 `captive!==null` 排除），`G.factionId` 保持不变、未被清空；全面消费者未被改造（不阻断其他非被俘路径）。 |
| **TC-7** 释放迁回原势力城市 | AC-5/B7 | **Given** 被俘者 `G` 原势力 `P` 另有可达城市 `D`（天数最少）；**When** 触发释放（后续处置路径或届满）；**Then** `G.captive===null`、`G.factionId===P`、`G.cityId===D.id`、`G.office==='none'`，城市/势力资源与守军逐项不变（用例 19）。 |
| **TC-8** 释放无城/不可达转浪人 | AC-5/B8 | **Given** 被俘者原势力无控制城市或目的地不可达；**When** 释放；**Then** `G.captive===null`、`G.factionId===null`、`G.office==='none'`、`G.cityId===俘获城.id`、忠诚/好感不变，无悬挂引用（非君主/继承人/在途/出征引用），通过 v23 校验。 |
| **TC-9** 届满 30 日边界 | AC-6/B9 | **Given** `sinceDate=196-01-01` 的被俘者；**When** 逐日推进到 196-01-29（第 29 日）、01-30（第 30 日）、01-31；**Then** 01-29 仍被俘、01-30 自动释放（`captive===null`、按 FR-5 迁回/浪人）、01-31 不再重复写入或二次释放。 |
| **TC-10** 跨月跨年/闰年届满 | AC-6/B10 | **Given** `sinceDate=196-12-20` 与 `sinceDate=196-02-01`（196 闰年）两个被俘者；**When** 推进；**Then** 分别在 197-01-19 与 196-03-02 释放（用 `addDays`/`dateOrdinal`），非 196-12-50 之类的朴素加法。 |
| **TC-11** 当日新俘不误放 | AC-6/B11 | **Given** 某日战斗新产生被俘（`sinceDate`=当日）；**When** 同一次 `advance-day` 后续步骤运行届满检查；**Then** 该人物当日不被释放（序数差 0 < 30）。 |
| **TC-12** NPC 俘玩家隔离 | AC-7/B12 | **Given** 被俘者为 `state.playerPersonId`、`captive.byFactionId` 为 NPC 势力；**When** 推进到届满日；**Then** 一般释放 MUST NOT 生效，`captive` 保持原对象、不释放/不处斩/不索赎；另 Given NPC 俘 NPC；**Then** 一般释放正常生效。 |
| **TC-13** 玩家俘获暂停通知 | AC-8/B13 | **Given** 玩家势力攻方胜且守军合计 0（俘获 NPC 人物）；**When** 结算；**Then** 当日存在玩家关联 `pause:true` 通知，推进时间被阻止，经 `acknowledge-notification` 可关闭后恢复推进；无新增通知 kind、无死锁。 |
| **TC-14** 原子/不变量与确定性 | AC-9/B14/B18 | **Given** 记录完整状态快照（含 `rngState`、`date`、城市守军/资源/人口/城防/动员）；**When** 被俘与届满释放各执行一次；**Then** 除既有战斗结算、被俘/释放者 `captive`/`office`/`cityId`（及无城浪人 `factionId`）与 log/既有通知外逐项深度相等；两次相同序列结果深度相等、不消耗 RNG。 |
| **TC-15** 存档往返与死亡清理 | AC-10/AC-11/B15/B16 | **Given** 一个被俘状态与一个其后死亡的被俘人物；**When** 序列化/反序列化并推进死亡；**Then** 被俘存档通过 v23、死亡者 `captive===null`，全程无 version/字段/迁移变化。 |
| **TC-16** 君主被俘不触发继承 | AC-9/B17 | **Given** 被俘者为某势力君主（`rulerPersonId===G.id`，`G.factionId` 非空、`status='alive'`）；**When** 被俘与届满；**Then** 不触发 `08_character.md` §6 继承，`rulerPersonId` 保持指向 `G`（v23 合法），无新君主通知。 |
| **TC-17** UI / E2E | AC-12 | **Given** 玩家势力一场触发被俘与届满释放的真实战斗；**When** 经既有 dispatch/`advance-day` 渲染战报/日志/资格提示，经 E2E（路径稳定时）复用夹具；**Then** 可见被俘与释放文案、暂停照旧、存档符合 TC-1~TC-9；**新增 UI 用例 MUST NOT 用 `exact`**；E2E 路径不稳定则如实标注不适用、不伪造。 |

**验收总标准**：TC-1–TC-17 覆盖 §5.3 全部条款中 In-Scope 部分（判定、其余撤离、字段写入、最小 guard、释放、30 日届满一般释放、玩家俘获暂停通知、原子/不变量、死亡清理）、§7 用例 15/17/19 与 §7 边界；本任务完成 MUST NOT 被报告为整条 `R-MIL-006`、整条 `21.06`（含登用/处斩/索赎/NPC 俘玩家专门分支）、整条 `R-MIL-004`/`21.05` 或其它子任务（`21.13`/`21.17`/`21.18`/`21.20`）完成。

---

## 10. 验证命令

仅使用 `package.json`（`:6-18`）中真实存在的脚本；`pretest`/`pretypecheck`/`prebuild`/`pretest:e2e` 会调用 `generate:domestic-development-params`，按既有约定执行：

- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run test:e2e`

四项均为实现完成门禁；涉及战斗结算、日期推进、存档往返与 UI 呈现，不得以仅通过类型检查替代。**项目无 `lint` 脚本，`docs/tasks/19_automatic_spec_checks.md` 的 `spec-check` 尚未实现，MUST NOT 假定、新增或声称这两类工具通过。** 当前基线为 `typecheck`/`build` Exit 0、`npm test` 265✓/0✗、E2E 35 passed；新增用例 MUST 通过且 MUST NOT 借机修复或放宽既有基线。

---

## 11. 未决问题与 Orchestrator 裁定记录（U1–U9 已裁定）

> 以下 U1–U9 由 Designer 在 `Draft` 阶段登记，Orchestrator 于 2026-11-21 逐条裁定。裁定均为既有规则的可测落地解释，不改 `docs/rules/**`；Developer 必须按裁定实现。

- **U1 裁定（推断规则）→ 按先例实现并登记。** §5.3 整段 `[状态: 推断]` 但判定与阈值精确；按 21.03/21.04 先例实现，Developer 在 `docs/tasks/18_document_numeric_sources.md` 登记「规则明文但属推断落地」的 `[状态: 推断]` 知悉项，MUST NOT 改规则正文、MUST NOT 宣称来源核验通过。
- **U2 裁定（处置范围）→ 接受排除。** 本切片只做判定 + 释放 + 30 日届满；登用/处斩/索赎与 NPC 俘玩家专门分支 Out-of-Scope；被俘者在本切片只能等届满释放（NPC 俘玩家保持态见 U6）。MUST NOT 把 `21.06`、`R-MIL-006` 或整条规则标完成。
- **U3 裁定（被俘期间限制）→ 最小 guard + 登记缺口。** 仅在可达选择点（太守任命、指定继承人、玩家接替候选、顾问建议候选）追加 `captive !== null` 排除；MUST NOT 全量改造命令执行/野望/婚姻等消费者。缺口与补齐落点（21.13/21.17/21.18）在文档联动中登记；`01_vision.md:59/:117` 支持被俘仍保留个人行动空间。
- **U4 裁定（玩家俘获暂停）→ 纳入但不新增通知。** 复用既有 `battle-complete` 暂停通知与 `acknowledge-notification` 关闭路径（玩家为攻方时已 `pause:true`）；本切片在被俘写入的 log/天下动态中体现结果，MUST NOT 新增通知 kind、MUST NOT 改 `isLiubiao196PlayerNotification` 或 pause 判定、MUST NOT 制造无法关闭的通知。若独立「被俘」通知成为需求，须另立规格并判定 schema，不在本切片。
- **U5 裁定（届满口径与越过存档）→ 序数 + 当天释放 + 下一日步补释放。** 届满日 = `addDays(captive.sinceDate, 30)`，用 `dateOrdinal` 比较（支持跨月/跨年）；第 30 日当天释放、此前不释放。若加载的存档已越过届满日，**在 `advance-day` 下一日步开头**（推进日期前）扫描并补释放，以当前状态日期作为释放日，不改加载校验结构、不回溯改写历史日期；MUST NOT 永久滞留、MUST NOT 提前释放。
- **U6 裁定（NPC 俘玩家隔离）→ 双重条件保持态。** 设 `playerFactionId` 为 `state.playerPersonId` 所属势力；当 `captive.byFactionId !== playerFactionId` 且被俘者 `id === state.playerPersonId` 时，一般届满释放 MUST NOT 生效，保持 `captive` 不变、不释放/不处斩/不索赎，专门分支留 21.06 后续。其余情形适用一般释放。MUST NOT 用一般释放顶替专门分支。
- **U7 裁定（君主被俘）→ 保持引用、不触发继承。** 被俘者 `factionId` 保持原势力且 `status='alive'`，v23 校验不禁止 `rulerPersonId` 指向该人物；本切片 MUST NOT 清空君主引用、MUST NOT 触发 `08_character.md` §6 继承或玩家接替。
- **U8 裁定（死亡清理）→ 纳入最小清理。** 在既有 `resolvePersonDeaths` 死亡写入处补 `captive=null`；不改继承/接替/家庭逻辑，不留「已故仍被俘」的非法状态。
- **U9 裁定（释放官职）→ 保持 `'none'`**。被俘时已解除官职、无字段记录原官职，§5.3:139 未要求恢复；释放后 `office` 保持 `'none'`（与 G9 未被俘撤离者「官职保持」不同）。登记为 `[状态: 推断]` 知悉项，MUST NOT 自行恢复官职或扩 schema。

---

### 原始登记（Designer Draft，供追溯）

- **U1 `[状态: 推断]` 规则是否可直接实现。**

- **U1 `[状态: 推断]` 规则是否可直接实现。** 推荐：**按 21.03/21.04 先例实现并登记知悉项，不改规则**。`docs/rules/04_military.md` §5.3:129-147 整段 `[状态: 推断]`（`:131`），但判定条件（`:133`）、30 日期限（`:143`）与四种处置阈值精确；与 `21.03`（训练参数推断）/`21.04`（log-only 推断）已批准口径同型。Developer 在 `docs/tasks/18_document_numeric_sources.md` 登记 `[状态: 推断]` 知悉项（§8），MUST NOT 改 `docs/rules/**` 正文、MUST NOT 自创数值。
- **U2 登用/处斩/索赎与 NPC 俘玩家专门分支排除后的可接受性。** 推荐：**接受**，明确 Out-of-Scope 且 MUST NOT 误标整条 21.06 完成；被俘者在本切片只能等届满释放（NPC 俘玩家保持被俘态，见 U6）。补齐落点：21.06 后续切片（处置命令 + UI）+ 21.20（俘虏事件记忆）。
- **U3 被俘期间限制（:137）最小 guard vs 全面消费者改造。** 推荐：**最小 guard + 登记缺口，避免越界**——只在太守/指定继承人/玩家接替候选等可达选择点追加 `captive !== null` 排除（FR-4），不改造命令执行、建议、野望的全量消费者；缺口与补齐落点（21.13/21.17/21.18/tasks/17）登记 §2.3。`design/01_vision.md:59/:117`「被俘仍可个人行动、非终局」支持不禁绝个人行动。
- **U4 玩家势力俘获当日暂停通知（:146）是否纳入。** 推荐：**纳入**（规则明文且影响玩家可感知路径），但受「不扩 schema、不制造死锁」硬约束：玩家攻方胜本身已有可关闭的 `battle-complete` 暂停通知，本切片在此基础上追加被俘记录，MUST NOT 新增通知 kind 或无法 `acknowledge-notification` 关闭的通知（FR-8）。若 Orchestrator 要求独立于战斗通知的显式「被俘」通知，则需新增 kind/schema，MUST 交 Designer 重订规格并经显式批准（涉及 version/迁移判定）。
- **U5 届满日精确口径与「当天释放」边界。** 推荐：**`sinceDate + 30 日`、日期序数计算、跨月跨年，30 日当天释放、此前不释放**（FR-6、B9/B10）。新增歧义：加载了已越过届满日的存档时如何处理——推荐在加载后的下一次推进或加载校验后补释放（不永久滞留、不提前释放），但 MUST NOT 改加载校验结构（零 schema）；具体插入点由 Orchestrator 裁定，裁定前 Developer MUST NOT 让被俘者永久滞留、MUST NOT 在届满前提前释放。
- **U6 NPC 俘玩家专门分支排除后如何避免一般释放误用。** 推荐：**按「`captive.byFactionId` 对应势力为 NPC + 被俘者为 `playerPersonId`」双重条件隔离**（FR-7），具体裁定：满足双重条件时一般释放 MUST NOT 生效、保持被俘态，专门分支整体留 21.06 后续；非双重条件适用一般释放。MUST NOT 用一般释放顶替专门分支，MUST NOT 据此误标整条完成。
- **U7 君主被俘（:148）不触发继承与 v23 引用闭包的兼容。** 推荐口径：被俘者 `factionId` 保持原势力、`status='alive'`，v23 校验（`:3218-3229`）不禁止君主引用指向非空 `factionId` 人物，故 `rulerPersonId` 保持指向被俘者合法；本切片 MUST NOT 因被俘清空君主引用或触发 §6 继承（B17/TC-16）。请 Orchestrator 确认该兼容读法；若要求清空引用则与 v23 校验/继承规则冲突，MUST 停止报告。
- **U8 被俘者死亡时清除 captive（08_character.md:89）是否纳入。** 推荐：**纳入最小清理**——既有 `resolvePersonDeaths`（`:1594-1672`）已存在战斗/月度死亡收尾，在其死亡写入处补 `captive=null`（FR-13），不改继承/接替/家庭逻辑；这与 `21.06`「死亡清理」完成条件一致。若 Orchestrator 判定超出最小切片，则登记后续由 21.17 承接，但 MUST NOT 留下「已故人物仍 captive」的非法状态。
- **U9（Designer 新发现）释放是否恢复官职。** `§5.3:136` 被俘时 `office` 解除；「释放」条款（`:139`）只要求所属势力不变与迁回，未写恢复官职。推荐：**释放后 `office` 保持 `'none'`**（与 G9 用例 14「未被俘撤离者官职保持」不同），登记为 `[状态: 推断]` 知悉项（§8）；若 Orchestrator 要求恢复原官职，需明确「原官职」来源（被俘时已解除、无字段记录），可能触及 schema 变更，MUST 重订规格。裁定前 Developer MUST NOT 自行恢复官职、MUST NOT 制造与规则冲突的半实现。

---

## 12. Designer 通读自检与交付摘要

- **自检结论**：逐条核对 `04_military.md` §5.3 全段、§5.2、§5、§5.1、§7 用例 15/17/19，`08_character.md` §5/§6/§7/§9/§10，`01_vision.md:59/:117`，`21_remaining_gaps.md:34`，`02_rule_map.md:40/:95`，`03_data_contract.md` §2.8/§6.4，`18_document_numeric_sources.md` §2.4 先例，`battle-death-21-05.md` / `city-fall-evacuation-21-05.md` / `recall-campaign-21-04.md` 先例规格及真实代码/UI 落点后，**规则正文之间未发现直接矛盾**；规格全部要求均为对既有规则的可测转写，未创设数值、未改写规则、未扩大范围。已按 `spec/README.md` Required contents 覆盖 Title / 状态 Draft / 来源需求 / 范围（含 Out-of-Scope）/ FR / 受影响模块（真实行号）/ 数据状态行为 / UI 行为 / 边界用例 / AC + Given-When-Then TC / 验证命令 / 未决问题；§2.4 与 §5 已给出避免悬挂引用、半实现状态与误放 NPC 俘玩家的隔离口径。
- **状态**：`Approved`（Orchestrator 于 2026-11-21 显式批准；§11 裁定记录为权威，本行由 Designer 提交时历史状态更新）。
- **覆盖摘要**：
  - 功能需求 **13** 条（FR-1 ~ FR-13：判定与唯一对象、其余撤离、字段写入、最小 guard、释放、30 日届满一般释放、NPC 俘玩家隔离、玩家俘获暂停通知、原子与不变量、零 schema 变更、log-only、测试覆盖、死亡清理）；
  - 验收标准 **13** 条（AC-1 ~ AC-13）；
  - 具体测试用例 **17** 条（TC-1 ~ TC-17，含用例 15、字段校验、释放/浪人、届满 29/30/31 与跨月跨年、NPC 俘玩家隔离、暂停通知、原子/确定性、存档往返/死亡清理、君主被俘、UI/E2E）；
  - 边界用例 **18** 条（B1 ~ B18）。
- **未决问题**：U1（推断规则可否实现，推荐按先例实现并登记知悉项）、U2（处置排除可接受性，推荐接受且不得误标完成）、U3（最小 guard vs 全面改造，推荐最小 guard + 登记缺口）、U4（玩家俘获暂停通知，推荐纳入且不扩 schema/不死锁）、U5（届满日期口径与越过存档补释放，推荐序数+当天释放）、U6（NPC 俘玩家隔离，推荐双重条件）、U7（君主被俘与 v23 闭包兼容，推荐保持引用不触发继承）、U8（死亡清理，推荐纳入最小清理）、U9（释放是否恢复官职，新发现，推荐保持 `'none'`）；裁定前保持 `Draft`。
- **文档联动义务**：已在 §8 列出 Developer 实现阶段须同步的 7 类文档；明确 `docs/rules/**` 不改正文、`R-MIL-006` 与 `21.06` 不得误标整条完成、`18_document_numeric_sources.md` 登记 `[状态: 推断]` 知悉项、`21.05`/`21.06` 不得误标整条完成。
- **交付物**：仅本文件 `spec/captive-detention-21-06.md`；未修改其它任何文件。
