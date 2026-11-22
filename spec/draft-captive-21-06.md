# 登用被俘者（单一处置）· Gap 21.06 / §5.3:140 任务实现规格

- **状态：`Approved`**（Orchestrator 于 2026-11-22 显式批准；§11 已登记 U1–U8 裁定记录，裁定为既有规则的落地解释，不改规则正文）。
- **来源需求：**本轮自主循环 iteration 10/10 的 Designer 切片。缺口为 `docs/tasks/21_remaining_gaps.md:34` 子任务 `21.06`（被俘判定、处置、释放、登用、处斩与赎金）剩余处置中的**单一「登用」命令**。前提：G8 v23 提供 `Person.captive` 与引用校验；G9 `clearFactionlessReferences` 与 §5.2 撤离 helper 已落地；G10 §5.3 被俘判定/释放/30 日届满自动释放（Approved `spec/captive-detention-21-06.md`）；G11 索赎单一处置（Approved `spec/ransom-captive-21-06.md`）均已落地。G10/G11 已明确把登用、处斩、NPC 俘玩家专门分支划为后续。本切片**零新字段、零 version、零迁移、零加载校验结构变更**。
- **任务性质：**把已确定的游戏规则转写为可测的任务规格。本规格**不创设、不改写游戏规则**；游戏行为唯一权威是 `docs/rules/04_military.md` §5.3（`:129-148`，整段 `[状态: 推断]`）、§5.2（`:119-127`）、§7 用例 15/17/19（`:171/:173/:175`）；动作/交互/流程既有形态见 `docs/design/04_actions.md` §5（`A-MIL-004`，`:131-145`）、`docs/design/02_ui.md` `UI-MIL-004`（`:301`）、`docs/design/05_flows.md`（`:199-201`）。
- **追踪 ID：**`R-MIL-006`（`docs/implementation/02_rule_map.md:95`）；复用既有动作 `A-MIL-004`（处置俘虏 `dispose-captive`）、交互 `UI-MIL-004`（俘虏处置与赎金）、流程 `F-MIL-001`。本切片**不新增品类 ID**；新命令本身按 U1 登记（推荐 `draft-captive`）。
- **Designer 工具边界：**本轮 Designer 只创建/编辑本文件 `spec/draft-captive-21-06.md`；**不修改** `docs/`、`src/`、`tests/`、`e2e/`、`package.json`、其它 `spec/` 或任何状态文件；不委派；不实现代码或测试。
- **依赖前提（G8/G9/G10/G11 已就绪）：**`Liubiao196Captive:33` / `Liubiao196Person.captive:36`、v23 整档校验（`:3069` 起，君主引用 `:3458`、继承人引用 `:3463`）、`adjustPersonRelation`（`:367-375`，`favor/trust` clamp 0–100）、`clearFactionlessReferences`（`:1022-1039`，含 `:1023-1027` 出征「停止并报告」throw 口径）、G10 `releaseCaptiveCore`（`:1073-1101`）、G11 命令/预览/处理器模板（`:1125-1205`）均已实现。本切片只消费上述既有结构与 helper；若实现中发现确需字段/version/校验变更，MUST 停止并报告 Orchestrator。

---

## 1. 权威来源与当前边界

### 1.1 逐条规则锚点（仅引用，不改写）

| 规则锚点 | 本切片对应要求 |
|---|---|
| `docs/rules/04_military.md` §5.3:131 | 整段 `[状态: 推断]`；按 G10/G11 先例落地并登记「规则明文但属推断落地」知悉项（U8、§8），不改规则正文。 |
| §5.3:138 | 处置 MUST 由**俘获方君主**在执行处置时选择且只选一次，四种之一；本切片只实现其中第二种「登用」（FR-1/FR-2/FR-7）。 |
| §5.3:140 | **登用**：所属势力 MUST 改为俘获方、忠诚 MUST 设为 60、官职为无、驻地保持俘获城；原君主对俘获方君主的好感 MUST 减 40（FR-4/FR-5）。「原君主」定义与边界情形登记 U2/U3/U4。 |
| §5.3:143 | 处置 MUST 在被俘日起 30 日内完成；届满日 = 被俘日 + 30 日；一般届满未处置自动按「释放」结算（G10 已实现）；届满当日或之后命令 MUST 拒绝（FR-7）。 |
| §5.3:144-145 | NPC 俘玩家专门分支（缴纳赎金 `charisma × 20`、届满按 NPC 索赎/处斩、专门暂停）整体 Out-of-Scope（§2.3）；MUST NOT 用本切片登用命令顶替该分支。 |
| §5.3:147（文档行 `:146`） | 处置 MUST 在命令提交的同一步原子完成；MUST NOT 改变俘获城固定守军、可调守军、人口、土地、城防或动员比例（FR-8）。 |
| §5.3:148（文档行 `:147`） | 君主被俘 MUST NOT 触发 `rules/08_character.md` §6 继承；登用清理原势力引用时 MUST NOT 触发继承、MUST NOT 改 `playerPersonId`（FR-6、U5）。 |
| §5.2:121-127 | 释放按撤离目的地口径；登用与释放/索赎**不同**——不迁往原势力城市、驻地保持俘获城（FR-4、§2.4）。 |
| §7 用例 15（`:171`） | 被俘判定的基准用例；本切片不重做判定，只消费其产出的 `captive`（B1）。 |
| §7 用例 17（`:173`） | 30 日届满一般释放与 NPC 俘玩家专门届满分支；本切片只处理「届满后命令 MUST 拒绝」（FR-7）。 |
| §7 用例 19（`:175`） | 处置 MUST NOT 改变该城守军、人口、土地、城防与动员比例（FR-8）。 |
| `design/04_actions.md` §5（`:131-145`） | `A-MIL-004`：执行者为俘获方势力君主；处置方式含「登用」（改变所属与忠诚）；前置为「本方俘获且未处置、在期限内」；拒绝为无权限/非本方俘获/已处置/期限已满；`:145` 已登记索赎一致性，本切片登用按同卡登记一致性说明（FR-2/FR-7）。 |
| `design/02_ui.md` `:298`、`:301` | `UI-MIL-001` 注明处置 UI 属 `UI-MIL-004`；`UI-MIL-004`「俘虏处置与赎金 → 处置方式」为本切片 UI 落点；索赎最小入口已在驻守人物列表被俘条目内（源码 `src/Liubiao196.tsx:1292-1304`），本切片在其旁加「登用」按钮与效果预览（FR-10、U7）。 |
| `design/05_flows.md` `:199-201` | 「处置 → 登用改变所属与忠诚」属既有处置流程；无新顶层流程（§6）。 |
| `01_time.md` §7.1、§2 | 玩家关联通知暂停；公历日历（`addDays`/日期序数）用于 `sinceDate + 30 日` 届满判定（FR-7）。 |
| `03_data_contract.md` §2.8 / §6.4 | v23 `captive` 字段、迁移与整档校验已就绪；本切片消费字段、零 schema 变化（FR-11）。 |

### 1.2 通读冲突检查与关键代码事实

- Designer 逐条核对 §5.3 全段、§5.2、§7 用例 15/17/19、`design/04_actions.md` §5、`design/02_ui.md` `UI-MIL-001`/`UI-MIL-004`、`design/05_flows.md`、`21_remaining_gaps.md:34`、`02_rule_map.md:95`、`18_document_numeric_sources.md` §2.4.13，以及 G10/G11 Approved 规格与真实代码落点后，**规则正文之间未发现直接矛盾**；本规格全部要求均为对既有规则的可测转写，未创设数值、未改写规则、未扩大范围。
- §5.3:140 的「原君主」未定义精确取法，且被俘者本人即原君主、原势力无君主等边界规则未明示；这些不是规则冲突，而是落地歧义，按 U2/U3/U4 登记推荐并交 Orchestrator 裁定，保持 `Draft`。
- 需在 `Draft` 阶段登记的落地/边界问题共 8 项（U1–U8，含 Designer 新发现），见 §11；Designer 不自行裁决。
- 关键代码事实（只读核对，Developer 实现时以源码为准）：
  - 命令联合 `Liubiao196Command` 位于 `src/simulation/liubiao196.ts:182-208`，索赎成员在 `:203`；新增 `draft-captive` 成员属**类型层命令登记**，不是 state schema/version/迁移变化。`applyLiubiao196CommandCore` 位于 `:2441`（索赎分派 `:2927`），包装 `applyLiubiao196Command` 在 `:2952`，统一做日志裁剪与情报刷新，新命令 MUST 走同一包装。`fail` 在 `:356`。
  - 字段：`Liubiao196Captive:33` = `{ byFactionId; cityId; sinceDate }`，`Liubiao196Person.captive:36`、`loyalty`、`charisma`（`:43`）、`office`、`cityId`、`factionId`（`:35`）、`status`（`:44`）；`Liubiao196Faction.rulerPersonId` / `designatedHeirPersonId` / `resources`（`:26-30`）。`Liubiao196PersonRelation`（`:47`）= `{ fromPersonId; toPersonId; favor; trust }`。`Liubiao196PersonMemory.eventType`（`:50`）为固定联合，**已含 `'recruitment'`、`'appointment'`、`'release'`，无登用专属类型**。
  - 关系写入：`adjustPersonRelation`（`:367-375`）按 `from/to` 查既有关系，缺省 `{favor:50,trust:50}`，`favor`/`trust` 分别经 `clamp(...,0,100)`（`:467`）；`getLiubiaoPersonRelation`（`:362-366`）在 `from===to` 时返回 `{favor:100,trust:100}`（自关系，U3 据此认为自关系好感变更无意义）。登用好感 −40 MUST 用该既有 helper、`favorDelta=-40, trustDelta=0`。
  - 权限既有模式：`person:361`、`faction:360`、君主判定（索赎 `:1165-1169`）；`actor = person(state, state.playerPersonId)`，`owner = faction(state, command.factionId)`，`actor.factionId !== command.factionId || owner.rulerPersonId !== actor.id` 时拒绝。登用 MUST 沿用同一拒绝/提交语义。
  - G11 模板：`liubiao196RansomAmount:1127`（金额唯一来源）、`liubiao196RansomExpired:1129-1131`（序数届满判定）、`getLiubiao196RansomPreview:1134-1160`（UI 预览从权威派生）、`ransomCaptive:1164-1205`（前置校验→拒绝/成功写入→一条 log→一条 `'release'` 记忆）。登用命令/预览/处理器 MUST 与此模板同构（预览改为效果预览，无资金流）。
  - v23 整档校验（`:3069` 起）：`:3453` 顶层 ruler 必须存活；`:3458` 各势力 `rulerPersonId` 指向的人物必须 `factionId === 该势力.id && status==='alive'`；`:3463` 各势力 `designatedHeirPersonId` 指向的人物同样必须同势力且存活、年龄 ≥16；`:3438-3452` 构造 `factionlessForbiddenRefs`（仅针对 `factionId===null` 的人物，覆盖势力君主/继承人、`personTransfers.personId`、出征主副将），`:3452` 拒绝「factionless 人物仍被引用」。**登用后被登用者 `factionId` 非空（俘获方），故 `clearFactionlessReferences` 的「转浪人闭包」语义不能直接复用；但 `:3458`/`:3463` 要求旧势力的君主/继承人引用必须在同一步清理，否则整档校验失败。**
  - 引用清理 helper：`clearFactionlessReferences`（`:1022-1039`）清理 `evacueeIds` 指向的君主/继承人（`:1032-1035`）、`personTransfers`（`:1036`）、`rulerAmbitions`（`:1037`），并对出征主副将引用 `throw`（`:1023-1027`，§5「停止并报告」口径）。登用 MUST NOT 简单复用它（被登用者非 factionless），但 MUST 按旧势力显式清理上述引用并沿用出征 stop-and-report 口径（FR-6、U5）。
  - 日期工具：`addDays:469`（逐日跨月跨年）、`dateOrdinal:2975`、`isValidDate:2968`。届满判定 MUST 用序数，MUST NOT 用 `day + 30` 朴素加法。
  - 被俘判定产出（G10，本切片只消费）：`:1207-1237`，写入 `captive = { byFactionId: campaign.factionId, cityId: target.id, sinceDate: 当日 }`，`factionId` 保持原势力、`office='none'`。故登用时 `captive.byFactionId` 为俘获方、`person.factionId` 为原势力（「原君主」推导起点，U2）。
  - UI 现状：`src/Liubiao196.tsx` 常驻指令栏 `:860-880`、城市/人物表单 `:895-989`；索赎最小入口在驻守人物列表 `:1292-1304`（预览由 `getLiubiao196RansomPreview` 派生、按钮 `dispatch({type:'ransom-captive'})`）。登用按钮 MUST 加在该被俘条目旁，效果预览从权威状态派生、不写死；`tests/liubiao196-ui.test.tsx` 基线存在 7 处 `exact` 导致的 `TS2769`（`21_remaining_gaps.md:134/:167`），新增用例 MUST NOT 用 `exact`。

---

## 2. 范围

### 2.1 In-Scope（本切片 MUST 完成）

仅 §5.3:140 的「登用」单一处置命令及其权威后果，共 13 项硬要求：

1. **新增单一命令**（U1）：命令名推荐 `draft-captive`，字段形状 `{ type, factionId, personId }`，登记入 `Liubiao196Command`，在 `applyLiubiao196CommandCore` 内处理并经 `applyLiubiao196Command` 包装（FR-1）。
2. **权限**（U2 之外沿用 G11 U3 口径）：仅俘获方势力的君主且为玩家可操作势力可发起；NPC 俘获方或玩家非俘获方/非君主时原子拒绝（FR-2）。
3. **引用合法性**：被俘者存在、存活、`captive !== null`、`captive.byFactionId` 为俘获方、原势力存在且不等于俘获方、俘虏城/日期合法；非法引用原子拒绝（FR-3）。
4. **登用写入**（§5.3:140）：`factionId` 改为俘获方、`loyalty = 60`、`office = 'none'`、`cityId` 保持俘获城、`captive = null`、`status` 不变；**不迁往原势力城市**（FR-4）。
5. **好感变更**（§5.3:140）：原君主 → 俘获方君主 `favor − 40`、`trust` 不变，用 `adjustPersonRelation`、clamp 0–100；「原君主」定义与边界登记 U2/U3/U4（FR-5）。
6. **引用闭包**（§5.3:148）：同一步清理旧势力中指向被登用者的君主/继承人/在途/野望引用；出征引用按 §5 停止并报告；MUST NOT 触发 §6 继承、MUST NOT 改 `playerPersonId`、MUST NOT 放宽校验；结果通过 v23（FR-6）。
7. **届满与单次**（§5.3:138/143）：届满当日或之后原子拒绝（G10 先自动释放）；已释放/已处置者拒绝；不二次处置（FR-7）。
8. **原子与不变量**（§5.3:147、用例 19）：同一步完成；成功只改被俘者字段、原君主→俘获方君主关系、必要引用清理、log/记忆；不改城数值、双方资源（无资金流）、date、RNG、notifications、pause、战报结构；确定性（FR-8）。
9. **日志与记忆**（U6）：追加一条含登用结果与好感变化的 log；复用既有 `'recruitment'`（或 `'appointment'`）eventType，不新增 eventType（FR-9）。
10. **UI**（U7）：在既有被俘条目加「登用」按钮与效果预览（所属变更、忠诚 60、好感 −40），从权威状态派生、不写死；无新顶层菜单；UI 测试不用 `exact`（FR-10）。
11. **零 schema/version/migration/校验结构变更**（FR-11）。
12. **测试覆盖**：模拟/UI 覆盖成功与全部拒绝路径、字段写入、好感与引用闭包、届满竞态、原子/确定性、存档往返；E2E 仅在路径稳定时加，否则如实标注不适用（FR-12）。
13. **文档联动**（FR-13，Developer 义务，Designer 本轮不改）：`R-MIL-006`/`21.06` 不得误标整条完成；推断知悉项登记于 `18_document_numeric_sources.md`。

### 2.2 同步义务（Developer 实现阶段，Designer 本轮不改）

- 按 `docs/README.md` §6 联动登记受影响文档（§8）；其中 `02_rule_map.md` 的 `R-MIL-006` 与 `21_remaining_gaps.md` 的 `21.06` 由 Developer 在实现且有测试覆盖后按各自三态规则更新，MUST NOT 误标整条完成。Designer 本轮不改任何文档。

### 2.3 Out-of-Scope / 硬边界（MUST NOT 越界，留后续切片）

- **另外三种处置**：「释放」（§5.3:139，G10 已作为届满口径实现）、「处斩」（:141）、「索赎」（:142，G11 已实现）的玩家命令与 UI 一并排除；本切片 MUST NOT 实现处斩，MUST NOT 写处斩死亡来源、死亡后的好感联动（原势力其余存活人物好感各减 10）或索赎资金流。
- **NPC 俘玩家专门分支（§5.3:144-145、§7 用例 18、`A-MIL-005`/`pay-ransom`）整体排除**：缴纳赎金、届满按 NPC 索赎/处斩、专门暂停分支均不实现；补齐落点 `21.06` 后续切片与 `21.20`。MUST NOT 用本命令顶替该分支。
- **被俘判定/释放/届满主体的重做**：G10 已实现，本切片只作为**已有 `captive` 状态**的消费者；MUST NOT 改判定条件、届满自动释放逻辑、`advanceDay` 插入点。
- **被俘期间限制、身份权限、家庭/野望/资格联动**：属 `21.13`/`21.17`/`21.18`/`21.20`/`docs/tasks/17`，本切片不改造这些消费者（登用后的人物即成为俘获方存活人物，其后续资格由这些切片负责）。
- **事件归属变化触发面**：本切片不处理 `content/02_events.md` 归属变化引发被俘。
- **连坐联动**：登用 MUST NOT 改变俘获城的守军、人口、土地、城防、动员、归属、date、RNG；MUST NOT 触发继承/接替/新野望或除 FR-5 以外的好感忠诚联动（登用只写被登用者忠诚 60 与 FR-5 指定的好感 −40）。
- **不改规则正文、生成器、schema、version、迁移、加载校验**；MUST NOT 新增玩法数值（`60`/`−40` 均为规则明文，非新创）；MUST NOT 新增通知 kind 或 `eventType`；不引入框架/状态机/EventBus。
- **不修复基线失败**：既有 `TS2769`、既存 UI 失败、E2E 历史失败一律保持（`21_remaining_gaps.md:82/:134/:166`）；新增 UI 用例 MUST NOT 用 `exact`。

### 2.4 重要边界说明（不制造与规则冲突的半实现状态）

- **登用与释放/索赎的目的地差异**：释放/索赎（§5.3:139/:142）按 §5.2 迁回原势力城市；登用（§5.3:140）**驻地保持俘获城、所属改为俘获方**，MUST NOT 复用 `releaseCaptiveCore`（`:1073-1101`）或 §5.2 目的地算法，MUST NOT 把被登用者迁往原势力城市（FR-4、B4）。
- **`office` 显式写 `'none'`**：被俘时已 `office='none'`（§5.3:136），登用条款「官职为无」MUST 显式写 `office='none'`（不依赖旧值、不恢复任何官职）。
- **`captive` 必须清 null**：登用是被俘状态的终局处置之一，成功后 `captive = null`；再次提交 MUST 因「无此俘虏」拒绝（FR-3/FR-7、B6）。
- **好感边界（U2/U3/U4）**：§5.3:140「原君主对俘获方君主好感减 40」中「原君主」未定义；推荐取登用前被登用者所属势力的 `rulerPersonId`（若存在且非被登用者本人）；被登用者本人即原君主、原势力无君主时推荐跳过 −40（U3/U4）。裁定前 Developer MUST NOT 自行扩大「原君主」范围、MUST NOT 跳过规则明文的好感 −40（除 U3/U4 裁定允许）。
- **引用闭包与不触发继承**：登用后 `factionId` 非空且为俘获方，v23 `:3458`/`:3463` 要求旧势力 `rulerPersonId`/`designatedHeirPersonId` 不得再指向被登用者，故 MUST 在同一步清理；清理是**直接置 null/移除**，MUST NOT 调用 `08_character.md` §6 继承、MUST NOT 改 `playerPersonId`/顶层 `rulerPersonId`（G10 U7 先例，FR-6、U5）。
- **出征引用 stop-and-report**：若被登用者仍被在途出征主/副将引用，MUST 按 §5 停止并报告（参照 `clearFactionlessReferences:1023-1027` 的 throw 口径），MUST NOT 静默删改出征（FR-6、U5）。
- **推断态**：§5.3 整段 `[状态: 推断]`；「原君主」定义、边界跳过、记忆 eventType、UI 承载均为落地解释；按 G10/G11 先例登记 `[状态: 推断]` 知悉项（§8、U8），不改规则正文。

---

## 3. 受影响模块与依赖

> 以下落点为 Designer 起草阶段只读核对所得，用于定位，**不构成对 Developer 的额外授权**；实现以源码为准。

| 模块 / 依赖 | 位置（代码事实） | 本任务中的用途 |
|---|---|---|
| 命令联合登记 | `src/simulation/liubiao196.ts:182-208`（索赎 `:203`） | 新增 `draft-captive` 成员；类型层变更，非 state schema。 |
| 命令分派与包装 | `applyLiubiao196CommandCore:2441`（索赎分派 `:2927`）、`applyLiubiao196Command:2952`、`fail:356` | 新增登用分支；沿用 `fail` 拒绝语义与统一包装（日志裁剪 + 情报刷新）。 |
| 权限既有模式 | `person:361`、`faction:360`、索赎权限 `:1165-1169` | 复用「玩家人物 = 俘获方君主」判定与拒绝语义（FR-2）。 |
| 字段类型 | `Liubiao196Captive:33`、`Person.captive:36`、`Person.loyalty/charisma:43`、`Person.factionId/cityId/office:35`、`Person.status:44` | 写 `factionId`/`loyalty`/`office`/`cityId`/`captive`/`status`；零新字段。 |
| 关系写入 | `Liubiao196PersonRelation:47`、`adjustPersonRelation:367-375`、`getLiubiaoPersonRelation:362-366`、`clamp:467` | 原君主→俘获方君主 `favor −40`、`trust` 不变、clamp 0–100；自关系判定（FR-5、U3）。 |
| v23 加载校验 | `:3069` 起，`:3458`（君主同势力存活）、`:3463`（继承人同势力存活）、`:3438-3452`（factionless 引用闭包） | 登用结果 MUST 通过整档校验；旧势力君主/继承人引用 MUST 清理（FR-6）。 |
| 引用清理 helper | `clearFactionlessReferences:1022-1039`（出征 throw `:1023-1027`） | 登用后非 factionless，MUST NOT 简单复用；按其引用站点与 stop-and-report 口径显式清理旧势力引用（FR-6、U5）。 |
| G11 命令/预览模板 | `liubiao196RansomAmount:1127`、`liubiao196RansomExpired:1129-1131`、`getLiubiao196RansomPreview:1134-1160`、`ransomCaptive:1164-1205` | 登用命令/效果预览/处理器同构模板（预览改为效果预览、无资金流）。 |
| G10 释放核心（仅用于区分） | `releaseCaptiveCore:1073-1101`、`releaseExpiredCaptives:1103` | 登用 MUST NOT 复用其放人/迁城逻辑（§2.4、B4）。 |
| 日期工具 | `addDays:469`、`dateOrdinal:2975`、`isValidDate:2968` | `sinceDate + 30 日` 届满判定（序数、跨月跨年，FR-7）。 |
| 记忆联合与写入 | `Liubiao196PersonMemory.eventType:50`、`recordPersonMemory:1459` | 复用既有 `'recruitment'`/`'appointment'`，不新增 `eventType`（FR-9、U6）。 |
| UI 入口 | `src/Liubiao196.tsx:860-880`、`:895-989`、索赎条目 `:1292-1304`；`UI-MIL-004` `design/02_ui.md:301` | 在既有被俘条目加「登用」按钮与效果预览（FR-10、U7）。 |
| 测试入口 | `tests/liubiao196.test.ts`（`structuredClone`+`deepEqual` 先例）、`tests/liubiao196-ui.test.tsx`、`e2e/mvp.spec.ts` | 模拟/UI/E2E 覆盖 §9；真实链 `applyLiubiao196Command`/UI dispatch。 |
| 验证脚本 | `package.json:6-18`：`test`/`typecheck`/`build`/`test:e2e`（`pre*` 钩子生成开发参数）；无 `lint`、无 `spec-check` | 见 §10。 |

---

## 4. 功能需求（可测试，FR-*）

### FR-1 新增单一命令（U1）

- MUST 在 `Liubiao196Command`（`:182-208`）新增且仅新增一个成员：`Readonly<{ type: 'draft-captive'; factionId: string; personId: string }>`。`factionId` 表示俘获方势力，`personId` 表示被俘者。
- 新命令 MUST 在 `applyLiubiao196CommandCore`（`:2441`）内被分派处理，并经 `applyLiubiao196Command`（`:2952`）统一包装；MUST NOT 绕过日志裁剪或情报刷新。
- 命令字段缺失、类型错误或引用不存在实体时 MUST 以 `fail`（`:356`）拒绝，且 MUST NOT 改变任何状态。
- MUST NOT 新增第二个登用类命令，MUST NOT 复用/改写 `pay-ransom`（Out-of-Scope）或 `ransom-captive`（G11 已批准切片）。

### FR-2 权限口径（沿用 G11 U3）

- 执行者 MUST 为 `state.playerPersonId` 对应人物；该人物 MUST 为 `command.factionId` 对应势力的君主：`actor.factionId === command.factionId && command.factionId === owner.rulerPersonId && actor.id === owner.rulerPersonId`（`owner = faction(state, command.factionId)`）。
- 俘获方 MUST 为玩家可操作势力：`command.factionId === captive.byFactionId` 且该势力为当前玩家势力。若 `captive.byFactionId` 对应势力为 NPC（玩家不在该势力或该势力非玩家可操作），命令 MUST 原子拒绝。
- 玩家非俘获方、玩家非该势力君主、俘获方为 NPC 三类情形 MUST 原子拒绝且不改变状态（B2/B3/B4）。
- MUST NOT 以「玩家人物恰好在某城」「相邻」等其它资格替代君主权限；MUST NOT 新造权限模型或放宽既有 `rulerPersonId` 判定。

### FR-3 俘虏与引用合法性

- `person(state, command.personId)` MUST 存在、`status === 'alive'`、`captive !== null`；被俘者 `captive.byFactionId` MUST 引用现存势力且等于 `command.factionId`（FR-2）。
- 原势力 `originalFactionId = 被俘者.factionId` MUST 非 `null`、引用现存势力，且 MUST NOT 等于 `command.factionId`（俘获方与原势力不同）；否则拒绝（B7）。
- `captive.cityId` MUST 引用现存城市、`captive.sinceDate` MUST 合法（`isValidDate`，`:2968`）且不晚于 `state.date`（v23 既有约束）；违反时 MUST 拒绝，MUST NOT 产出不通过 v23 的状态。
- MUST NOT 对 `captive === null` 的人物执行登用（已释放/未俘/已索赎/已登用均拒绝，B5/B6）。

### FR-4 登用写入（§5.3:140）

- 成功后被登用者 MUST 逐字段写入：`factionId = command.factionId`（俘获方）；`loyalty = 60`（规则明文，从规则派生、MUST NOT 写死为新的玩法数值副本）；`office = 'none'`（显式写，不恢复官职）；`cityId` 保持俘获城（= `captive.cityId`，即登用前 `person.cityId`）；`captive = null`；`status` 保持 `'alive'` 不变。
- **MUST NOT 迁往原势力城市**：MUST NOT 调用 `releaseCaptiveCore`（`:1073-1101`）、`evacuationDestination`（`:987`）或任何 §5.2 目的地算法；驻地不因登用改变（B4）。
- MUST NOT 改被登用者其它字段（属性、健康、`charisma`、`reputation`、家庭、`deathDate`、`successorId`、`politicalBlocId`、`educationFocus`、`nextMemorySequence` 等），MUST NOT 改任何城市字段。

### FR-5 好感变更（§5.3:140、U2/U3/U4）

- 「原君主 → 俘获方君主」关系 MUST `favor − 40`、`trust` 不变：以 `adjustPersonRelation(state.personRelations, originalLordId, capturingLordId, -40, 0)`（`:367-375`）写入，`favor`/`trust` 经 `clamp(...,0,100)`（`:467`）；缺省关系按既有 `{favor:50,trust:50}` 起点（即 50 → 10）。
- `capturingLordId` MUST 为 `owner.rulerPersonId`（= 执行玩家人物）。`originalLordId` 推荐为登用前 `originalFactionId` 对应势力的 `rulerPersonId`，且 MUST NOT 为被登用者本人（U2/U3）；具体裁定见 §11。
- U2 裁定前 Developer MUST NOT 把「原君主」解释为被登用者自己以外的任意人物（如原势力太守、原君主之外的重臣）；MUST NOT 对 `trust` 施加任何变化；MUST NOT 新增好感数值来源或改 `clamp` 边界。
- 若 U3/U4 裁定跳过 −40（被登用者本人即原君主 / 原势力无君主），则本 FR 的好感写入不发生，但 FR-4 的字段写入与 FR-6 的引用清理仍 MUST 完成；跳过原因 MUST 写入 log（FR-9）。

### FR-6 引用闭包清理（§5.3:148、U5）

- 成功后 MUST 在同一步按**旧势力**显式清理指向被登用者的引用，使结果通过 v23 整档校验（`:3069` 起）：
  - 原势力 `factions[].rulerPersonId === target.id` → 置 `null`（U3；对应 `:3458` 约束）；
  - 原势力 `factions[].designatedHeirPersonId === target.id` → 置 `null`（对应 `:3463` 约束）；
  - 顶层 `designatedHeirPersonId === target.id` → 置 `null`（防御性闭包，参照 `clearFactionlessReferences:1035`）；
  - `personTransfers` 中 `personId === target.id` 的记录 → 移除（参照 `:1036`）；
  - `rulerAmbitions` 中 `holderPersonId === target.id` 的记录 → 移除（参照 `:1037`）。
- 若 `campaigns` 中存在 `commanderId === target.id` 或 `deputyId === target.id` 的在途出征，MUST 按 §5 停止并报告（参照 `clearFactionlessReferences:1023-1027` 的 throw 口径），MUST NOT 静默删改出征；该情形下命令整体拒绝且状态深度不变。
- MUST NOT 简单复用 `clearFactionlessReferences`：登用后被登用者 `factionId` 非空（俘获方），该函数为转浪人 factionless 闭包而设（FR-4、§2.4）。
- MUST NOT 改 `playerPersonId` 或顶层 `rulerPersonId`；MUST NOT 调用 `08_character.md` §6 继承逻辑；MUST NOT 放宽/绕过 v23 任何校验；MUST NOT 改其它势力或其它人物的引用（仅清理指向被登用者且属于旧势力/全局引用中的项）。

### FR-7 届满与单次（§5.3:138/143、U4）

- 当 `dateOrdinal(state.date) >= dateOrdinal(addDays(captive.sinceDate, 30))` 时，命令 MUST 原子拒绝（目标已由 `advanceDay` 的 G10 插入点自动释放，`captive === null` 命中 FR-3 拒绝）。
- 已释放、已索赎、已登用或被俘者死亡的，`captive === null` 或 `status !== 'alive'` MUST 原子拒绝（FR-3、B5/B6）；MUST NOT 二次处置、MUST NOT 二次改好感或忠诚。
- 同一次 `advance-day` 内顺序 MUST 为「先 G10 自动释放、后用户命令」，由既有调用顺序保证；MUST NOT 调整 G10 释放插入点或玩家通知早退。
- 跨月/跨年/闰年 MUST 用 `addDays`/`dateOrdinal` 序数比较，MUST NOT 用 `day + 30` 朴素加法。

### FR-8 原子与不变量（§5.3:147、§7 用例 19）

- 命令 MUST 在提交的同一步原子完成；失败路径 MUST 深度不变（含 `log`、`personMemories`、`personRelations`、`notifications`、`rngState`、`date`）。
- 成功时状态差异 MUST 且仅 MUST 包含：被登用者 `factionId`/`loyalty`/`office`/`captive`（`cityId`/`status` 保持）与 FR-5 指定的关系 `favor`（及 FR-6 必要引用清理）、一条 `log`、一条既有 `eventType` 人物记忆（U6）。其余一切字段逐项深度相等。
- MUST NOT 改 `date`、`rngState`、任何城市字段（守军/人口/土地/城防/动员/归属）、任何势力 `resources`（无资金流）、其它人物字段、其它关系、`notifications`、`pause` 判定、战报结构、`version`、迁移或加载校验结构。
- 相同初始状态 + 相同命令 MUST 产生深度相等状态；读取战报/渲染 UI/浏览地图 MUST NOT 触发登用（B14）。

### FR-9 日志与记忆（U6）

- 成功 MUST 追加且仅追加一条 `log`，内容包含：被登用者名、原势力名、俘获方名、忠诚设为 60、原君主对俘获方君主好感 −40（或 U3/U4 跳过原因）。文案取自模拟结算结果，UI MUST NOT 重复计算。
- MUST 复用既有 `recordPersonMemory`（`:1459`）与 `eventType: 'recruitment'`（推荐，登用属招募性质；或 `'appointment'`，由 U6 裁定），**MUST NOT 新增 `eventType`**（如 `'draft'`/`'recruit-captive'`）；不得重复写入与 G11 索赎同型的放人记忆（登用非放人）。观察者口径可参照 G11 最小化（君主与被登用者）。
- MUST NOT 新增 `Liubiao196Notification.kind`、MUST NOT 新增暂停通知、MUST NOT 改 `isLiubiao196PlayerNotification` 或 `pause` 判定、MUST NOT 扩 `Liubiao196BattleReport`。

### FR-10 UI 行为（U7）

- MUST 在既有人物详情/驻守人物列表的被俘者条目（索赎入口 `src/Liubiao196.tsx:1292-1304` 旁）提供最小「登用」入口：一个按钮 + 效果预览；无新顶层菜单、无新完整处置面板。
- 效果预览 MUST 从权威状态派生（推荐新增模拟侧 `getLiubiao196DraftPreview(state, factionId, personId)`，与 G11 `getLiubiao196RansomPreview:1134` 同构），显示：所属由原势力改为俘获方、忠诚设为 60、原君主对俘获方君主好感 −40（及当前/结果好感，按 U2–U4 裁定）；MUST NOT 写死数值、MUST NOT 在 UI 复制公式或关系计算。
- 无权限（非俘获方君主/NPC 俘获方）、无俘虏、已届满/已释放等情形 MUST 禁用入口或提交后按 FR-8 原子拒绝；UI MUST NOT 绕过模拟权限检查。
- UI 测试 MUST 用 `tests/liubiao196-ui.test.tsx` 既有 dispatch 路径，**新增用例 MUST NOT 用 `exact`**（基线 7 处 `TS2769` 保持不修）。

### FR-11 零 schema/version/migration/校验结构变更

- 只扩展 `Liubiao196Command` 联合类型（类型层命令登记）；MUST NOT 新增/删除/重命名 state 字段，MUST NOT 改 `version`（23）、22→23 迁移或加载校验结构（`:3069` 起）。
- `captive`/`factionId`/`office`/`cityId`/`loyalty`/关系 `favor` 均为既有字段的写值；若确需字段变更 MUST 停止并报告 Orchestrator。

### FR-12 测试覆盖（§9）

- `tests/liubiao196.test.ts` MUST 覆盖：成功登用（字段写入、好感 −40、引用清理）、三类权限拒绝、无俘虏/非法引用拒绝、届满拒绝、单次处置、原君主边界（U2–U4）、引用闭包（君主/继承人/在途/出征）、原子/确定性、存档往返 v23、与索赎/处斩/NPC 俘玩家分支区分。
- `tests/liubiao196-ui.test.tsx` MUST 用既有 dispatch/`advance-day` 路径断言按钮与效果预览（**不用 `exact`**）。
- E2E：仅当既有路径可稳定构造「玩家俘获 NPC 人物且未届满」场景时加浏览器用例，否则如实标注「不适用」并说明理由；MUST NOT 伪造 E2E 证据。

### FR-13 文档联动（§8，Developer 实现阶段义务）

- Designer 本轮不改文档；Developer MUST 按 §8 表同步受影响文档，且 `docs/rules/**` 不改正文、`R-MIL-006` 与 `21.06` 不得误标整条完成、`18_document_numeric_sources.md` 承 §2.4.13 登记 `[状态: 推断]` 知悉项。

---

## 5. 数据 / 状态行为

- **零 state schema 变更、零 version 变更、零迁移变更、零加载校验结构变更。** 唯一类型层变化为命令联合新增成员（FR-1）。
- **对 `persons` 的影响**：被登用者 `factionId=俘获方`、`loyalty=60`、`office='none'`、`cityId` 保持俘获城、`captive=null`、`status` 不变；其余人物字段逐项深度不变。
- **对 `personRelations` 的影响**：按 U2–U4 裁定，原君主→俘获方君主关系 `favor −40`（经 `clamp` 0–100）、`trust` 不变；无既有关系时按缺省 `{favor:50,trust:50}` 起点新增一条关系（FR-5）。其余关系逐项深度不变。
- **对 `factions` / 全局引用的影响**：仅 FR-6 列举的旧势力 `rulerPersonId`/`designatedHeirPersonId`、顶层 `designatedHeirPersonId`、`personTransfers`、`rulerAmbitions` 必要清理；出征引用触发 stop-and-report。MUST NOT 改任何势力 `resources`、其它势力字段、`playerPersonId`、顶层 `rulerPersonId`。
- **对 `cities` 的影响**：无。俘获城守军/人口/土地/城防/动员/归属均不变（§5.3:147、用例 19）。
- **对 `log`/`personMemories`/`notifications` 的影响**：追加一条登用 log；按 U6 复用既有 `eventType` 写一条人物记忆；`notifications`、`pause`、战报结构不变。
- **对 `rngState`/`date` 的影响**：全程不变；命令不耗天、不消耗 RNG。
- **失败/边界原子性**：任一前置条件不满足（含 FR-6 出征引用 stop-and-report）均以 `fail` 拒绝，状态深度不变；不追加 log/记忆/关系变更/通知，不耗天/RNG。
- **存档往返**：登用后 `serialize`/`deserialize`（`:2958`/`:3069`）必须通过 v23 整档校验；零 version/字段/迁移变化。

---

## 6. UI 行为

- **最小入口（U7）**：在既有人物详情/驻守人物列表的被俘者条目（索赎入口 `src/Liubiao196.tsx:1292-1304` 旁）提供「登用」按钮与效果预览；复用既有 dispatch，无新顶层菜单、无新组件品类。若当前无稳定俘虏列表路径，Developer MUST 在最小人物详情/驻守人物列表落点实现，并在 U7 记录理由；不得扩张为完整四选一处置面板。
- **效果预览**：显示所属变更（原势力 → 俘获方）、忠诚设为 60、原君主对俘获方君主好感 −40（及当前/结果好感，按 U2–U4 裁定），全部从权威状态派生（推荐 `getLiubiao196DraftPreview`，与 G11 预览同构），不写死、不复制公式或关系计算。
- **权限可见性**：非俘获方君主、NPC 俘获方、无俘虏、已届满/已释放/已处置时按钮禁用或提交后原子拒绝；UI MUST NOT 绕过模拟侧权限检查。
- **测试**：`tests/liubiao196-ui.test.tsx` 既有 dispatch 路径；**新增用例 MUST NOT 用 `exact`**。
- **Not applicable 说明**：完整四选一处置面板（释放/登用/处斩/索赎统一面板）、处斩 UI、NPC 俘玩家「缴纳赎金」界面、新顶层菜单均不属本任务；E2E 按 FR-12 如实标注适用/不适用。

---

## 7. 边界用例

| 编号 | 边界 | MUST / MUST NOT 判定 |
|---|---|---|
| B1 | 成功登用（玩家俘 NPC） | 玩家为俘获方君主、被俘者原势力存在：`factionId=俘获方`、`loyalty=60`、`office='none'`、`cityId` 保持俘获城、`captive=null`、`status` 不变；好感 −40（FR-1/2/4/5）。 |
| B2 | 俘获方为 NPC | 玩家不可对 NPC 俘获方执行 → 原子拒绝、深度不变（FR-2）。 |
| B3 | 非君主 / 非俘获方 | `actor.id !== owner.rulerPersonId` 或 `command.factionId !== captive.byFactionId` → 拒绝（FR-2）。 |
| B4 | 驻地不迁往原势力城市 | 登用后 `cityId===俘获城.id`，MUST NOT 调用释放/索赎迁城逻辑；与 FR-4/§2.4 对照。 |
| B5 | 无此俘虏 / personId 不存在 | `captive===null`（未俘/已释放/已索赎）或人物不存在 → 原子拒绝、深度不变（FR-3）。 |
| B6 | 单次处置 | 登用成功后 `captive=null`，再次提交按 B5 拒绝，不二次改好感/忠诚（FR-7）。 |
| B7 | 原势力不存在 / 为 `null` / 等于俘获方 | 无合法「原君主」来源且不满足登用所属变更语义 → 原子拒绝（FR-3、U4）。 |
| B8 | 好感 −40 精确与 clamp | 缺省关系 50 → 10；既有 `favor=20` → 0（clamp）；`trust` 逐项不变（FR-5）。 |
| B9 | 被登用者本人即原君主 | U3 推荐：原势力 `rulerPersonId=null`、跳过 −40、不触发继承、`playerPersonId` 不变（FR-5/6、U3）。 |
| B10 | 原势力无君主 | U4 推荐：跳过 −40，仍完成所属/忠诚/官职/驻地写入与引用清理（FR-5、U4）。 |
| B11 | 引用闭包：君主/继承人 | 旧势力 `rulerPersonId`/`designatedHeirPersonId` 指向被登用者 → 置 null；结果通过 v23 `:3458`/`:3463`（FR-6）。 |
| B12 | 引用闭包：在途/野望 | `personTransfers`/`rulerAmbitions` 中指向被登用者 → 移除（FR-6）。 |
| B13 | 引用闭包：出征 | 在途出征主/副将引用被登用者 → 停止并报告（throw），MUST NOT 静默删改出征、状态深度不变（FR-6、U5）。 |
| B14 | 不改 playerPersonId / 顶层 ruler / 不触发继承 | 清理后 `state.playerPersonId`、`state.rulerPersonId` 不变；无 §6 继承通知（FR-6）。 |
| B15 | 城市/势力其它字段 | 守军/人口/土地/城防/动员/归属/双方资源/date/RNG 全不变（FR-8、用例 19）。 |
| B16 | 届满当日/之后 | `dateOrdinal >= 届满序数` → 拒绝；不二次处置；跨月跨年用序数（FR-7）。 |
| B17 | 非法引用/日期 | `captive.sinceDate` 非法或晚于当日、`cityId` 引用不存在 → 拒绝（FR-3）。 |
| B18 | 记忆/log | 仅一条登用 log 与（按 U6）一条复用既有 `eventType` 的记忆；不新增 `eventType`/通知 kind（FR-9）。 |
| B19 | 只读与确定性 | 渲染/读档/浏览地图不触发；相同状态+命令结果深度相等、不耗 RNG（FR-8）。 |
| B20 | 存档往返 | 登用后序列化/反序列化通过 v23；零 version/字段/迁移变化（FR-11）。 |
| B21 | 与索赎/处斩区分 | 登用无资金流、不写处斩死亡来源或其余人物好感 −10、不放人迁城；MUST NOT 用索赎金额或处斩后果断言登用（§2.3）。 |
| B22 | UI 效果预览派生 | 按钮与预览（所属/忠诚 60/好感 −40）来自权威状态、非写死；权限不足禁用；新 UI 用例不用 `exact`（FR-10）。 |

---

## 8. 文档联动（Developer 实现阶段义务，Designer 本轮不改）

按 `docs/README.md` §6 同步下列文件；每份改后 MUST 按该文档 §4 通读自检一次：

| 文档 | 须同步内容 |
|---|---|
| `docs/implementation/02_rule_map.md` | `R-MIL-006`（`:95`）补记「§5.3:140 登用单一命令已实现（零字段/版本变更，复用既有关系与引用清理口径）」；MUST NOT 因本切片把处斩、NPC 俘玩家专门分支、整条 `R-MIL-006` 或 `21.06` 标完成。 |
| `docs/tasks/21_remaining_gaps.md` | `21.06`（`:34`）完成条件补记「仅判定/释放/届满（G10）、索赎（G11）、登用（本切片）完成；处斩、NPC 俘玩家专门分支、全面资格联动、俘虏事件记忆仍待」；MUST NOT 标整条 `21.06`/`R-MIL-006` 完成；其它子任务一律保持。 |
| `docs/implementation/03_data_contract.md` | 无需改字段/版本/迁移/加载校验结构；登记「登用命令消费 v23 `captive`/`factionId`/`loyalty`/`office`/`cityId`/关系 `favor`，零 schema 变化」。 |
| `docs/implementation/01_architecture.md` | 在命令清单登记 `draft-captive` 与「显式旧势力引用清理 / 不触发继承 / 不复用 `clearFactionlessReferences`」；不改架构、版本、字段表结构。 |
| `docs/design/02_ui.md` / `04_actions.md` / `05_flows.md` | 按既有 `UI-MIL-004`/`A-MIL-004`/`F-MIL-001` 行登记登用入口与「改变所属与忠诚」一致性；`04_actions.md:145` 索赎一致性行旁可补登用一致性说明；登记 `A-MIL-005`/`pay-ransom` 仍 Out-of-Scope；MUST NOT 创设新玩法或新数值。 |
| `docs/tasks/18_document_numeric_sources.md` | 承 §2.4.13（G11 先例）**新增 §2.4.14**「登用单一处置切片（21.06 §5.3:140）的推断知悉项」：登记 `[状态: 推断]` 的「规则明文但属推断落地」——`loyalty=60`/`favor−40` 为规则明文但整段推断；「原君主」定义与被俘者本人即原君主/无君主跳过、引用清理范围、记忆 eventType、UI 承载均为落地解释；附 `[来源]`/`[依据]`/局限，**不改 `docs/rules/**` 正文**、不宣称来源核验通过。 |
| `docs/rules/**` | **不改正文**（唯一权威）。任何落地歧义按 §11 由 Orchestrator 裁定，MUST NOT 由 Developer 自行改写规则。 |

---

## 9. 验收标准与具体测试用例

> 各用例 MUST 调用真实运行链：`tests/liubiao196.test.ts` 用 `applyLiubiao196Command`（含 `advance-day` 触发 G10 届满释放），UI 用 `tests/liubiao196-ui.test.tsx` 既有 dispatch 路径，E2E 用 `e2e/mvp.spec.ts`。状态/关系预期唯一依据为 §5.3:140、§7 用例 15/17/19 与 §11 裁定，不构成新规则来源。

### 9.1 验收标准（AC-*，逐条可判定）

| AC | 验收项 |
|---|---|
| AC-1 | 新增单一 `draft-captive` 命令，字段 `{type, factionId, personId}`，经既有分派/包装处理（FR-1、U1）。 |
| AC-2 | 仅俘获方君主且玩家可操作势力可发起；NPC 俘获方/玩家非俘获方/非君主原子拒绝（FR-2、B2/B3）。 |
| AC-3 | 俘虏与引用合法性校验完整；非法引用/已释放/已处置/无俘虏原子拒绝（FR-3、B5/B7/B17）。 |
| AC-4 | 登用写入精确：`factionId=俘获方`、`loyalty=60`、`office='none'`、`cityId` 保持俘获城、`captive=null`、`status` 不变；不迁往原势力城市、不恢复官职（FR-4、B1/B4）。 |
| AC-5 | 好感 −40 经 `adjustPersonRelation` 写入、`trust` 不变、clamp 0–100；「原君主」按裁定取法（FR-5、B8/B9/B10）。 |
| AC-6 | 引用闭包完成、结果通过 v23；不触发继承、不改 `playerPersonId`、不放宽校验；出征引用停止并报告（FR-6、B11-B14）。 |
| AC-7 | 届满当日/之后原子拒绝、不二次处置；已释放/已处置拒绝；跨月跨年用序数（FR-7、B6/B16）。 |
| AC-8 | 原子/不变量：成功只改允许字段；失败深度不变、不耗天/RNG、确定性（FR-8、B15/B19）。 |
| AC-9 | log 一条、复用既有 `eventType` 记忆一条、不新增 `eventType`/通知 kind、不改 pause/战报（FR-9、B18）。 |
| AC-10 | UI 最小入口与效果预览从权威派生、不写死；权限不足禁用/拒绝；测试不用 `exact`（FR-10、B22）。 |
| AC-11 | 零 state schema/version/migration/校验结构变化；v23 整档通过（FR-11、B20）。 |
| AC-12 | 模拟/UI/E2E 覆盖成功与全部拒绝路径；E2E 不稳定如实标注不适用、不伪造（FR-12）。 |
| AC-13 | 文档联动完成；`R-MIL-006` 与 `21.06` 不误标整条完成；推断知悉项已登记；无 lint/spec-check；不修基线失败（FR-13、§8、§10）。 |

### 9.2 具体测试用例（TC-*，Given / When / Then）

| 用例 | 覆盖 | Given / When / Then（含精确状态断言） |
|---|---|---|
| **TC-1** 成功登用（字段与好感） | AC-1/2/4/5/B1 | **Given** 玩家势力 `P` 为俘获方且玩家人物为 `P` 君主，被俘者 `G` 的 `captive.byFactionId=P`、`G.factionId=原势力 Q`，`Q.rulerPersonId=R`（非 `G`），`R→P 君主` 关系 `favor=50,trust=70`，`G.cityId=俘获城 C`；**When** 提交 `{type:'draft-captive', factionId:P, personId:G}`；**Then** `G.factionId===P`、`G.loyalty===60`、`G.office==='none'`、`G.cityId===C.id`（未迁城）、`G.captive===null`、`G.status==='alive'`，关系 `R→P君主` 的 `favor===10`、`trust===70`，恰好一条登用 log、一条既有 `eventType` 记忆（按 U6），其余字段深度不变。 |
| **TC-2** 权限拒绝：俘获方为 NPC | AC-2/B2 | **Given** `captive.byFactionId` 为 NPC 势力 `N`，玩家在别的势力；**When** 提交登用；**Then** `fail` 拒绝，完整序列化状态（含 log/notifications/RNG/date/关系）深度相等。 |
| **TC-3** 权限拒绝：非君主 / 非俘获方 | AC-2/B3 | **Given** 玩家为 `P` 的非君主人物，或 `command.factionId !== captive.byFactionId`；**When** 提交；**Then** 原子拒绝、深度不变。 |
| **TC-4** 无俘虏/非法引用拒绝 | AC-3/B5/B17 | **Given** 目标 `captive===null`（未俘/已释放/已索赎）或 `personId` 不存在或 `sinceDate` 非法/晚于当日或 `cityId` 引用不存在；**When** 提交；**Then** 原子拒绝、深度不变。 |
| **TC-5** 单次处置 | AC-7/B6 | **Given** TC-1 已成功登用的 `G`；**When** 再次提交同一命令；**Then** 按无俘虏拒绝，`G` 字段与关系不再变动。 |
| **TC-6** 届满拒绝与跨月跨年 | AC-7/B16 | **Given** `sinceDate=196-12-20` 的被俘者，推进到 197-01-19（届满日）及之后；**When** 提交登用；**Then** 原子拒绝、不二次处置；用序数验证非 `day+30`。 |
| **TC-7** 不迁城与不恢复官职 | AC-4/B4 | **Given** `G` 原势力 `Q` 另有可达城市 `D`（§5.2 目的地）；**When** 登用成功；**Then** `G.cityId===俘获城 C.id`（**非** `D.id`）、`G.factionId===P`、`G.office==='none'`，MUST NOT 出现任何 §5.2 迁城日志。 |
| **TC-8** 好感 clamp 与 trust 不变 | AC-5/B8 | **Given** `R→P君主` 关系 `favor=20,trust=90`（另一例无既有关系）；**When** 登用；**Then** `favor===0`（clamp）、`trust===90`；无既有关系例 `favor===10,trust===50`（缺省起点）。 |
| **TC-9** 被登用者本人即原君主 | AC-5/6/B9/U3 | **Given** `G` 为 `Q` 君主（`Q.rulerPersonId===G.id`）且 `G` 被 `P` 俘获；**When** 登用（按 U3 推荐裁定）；**Then** `Q.rulerPersonId===null`、不触发 §6 继承、`G.factionId===P`、`G.loyalty===60`，跳过 −40 并在 log 注明原因，`playerPersonId`/顶层 `rulerPersonId` 不变，通过 v23。 |
| **TC-10** 原势力无君主 | AC-5/B10/U4 | **Given** `Q.rulerPersonId===null`；**When** 登用（按 U4 推荐裁定）；**Then** 仍完成字段写入与引用清理、跳过 −40 并在 log 注明，通过 v23。 |
| **TC-11** 引用闭包：君主/继承人清理 | AC-6/B11 | **Given** `Q.rulerPersonId===G.id` 或 `Q.designatedHeirPersonId===G.id`（合法构造夹具），登用前通过 v23；**When** 登用；**Then** 对应引用置 `null`，序列化/反序列化通过 v23 `:3458`/`:3463`，无 §6 继承。 |
| **TC-12** 引用闭包：在途/野望清理 | AC-6/B12 | **Given** `personTransfers` 与 `rulerAmbitions` 中存在指向 `G` 的记录；**When** 登用；**Then** 这些记录被移除，其它 transfer/ambition 逐项不变，通过 v23。 |
| **TC-13** 引用闭包：出征 stop-and-report | AC-6/B13 | **Given** 在途 `campaigns` 的主将或副将引用 `G`；**When** 提交登用；**Then** 命令按 §5 停止并报告（throw）、状态深度不变、出征未被删改（对照 `clearFactionlessReferences:1023-1027`）。 |
| **TC-14** 不改 playerPersonId / 继承 / 校验 | AC-6/B14 | **Given** 记录 `playerPersonId`、顶层 `rulerPersonId`、通知与继承状态快照；**When** 成功登用；**Then** 三者不变、无新君主/继承通知、v23 校验结构未放宽。 |
| **TC-15** 原子/不变量与确定性 | AC-8/B15/B19 | **Given** 完整状态快照（含 `rngState`/`date`/城市守军/资源/人口/城防/动员）；**When** 执行一次成功与一次失败登用；**Then** 成功仅按 TC-1 差异、失败深度相等；两次相同序列结果深度相等、不耗 RNG。 |
| **TC-16** log/记忆/通知 | AC-9/B18 | **Given** TC-1 场景；**When** 登用成功；**Then** 恰好一条含结果与好感变化的 log、恰好一条复用 `'recruitment'`（或 U6 裁定类型）的 `personMemory`，`notifications`/`pause`/战报结构/记忆事件类型联合不变。 |
| **TC-17** 存档往返 | AC-11/B20 | **Given** TC-1 登用后状态；**When** `serialize`/`deserialize`；**Then** 通过 v23（`:3069` 起），零 version/字段/迁移变化，`G.factionId===P`、`G.captive===null` 保持。 |
| **TC-18** UI 最小入口与预览 | AC-10/B22 | **Given** 玩家为俘获方君主且有被俘者；**When** 经既有 dispatch 路径渲染驻守人物列表的被俘条目；**Then** 可见「登用」按钮与效果预览（所属变更、忠诚 60、好感 −40，来自权威状态、非写死），权限不足时禁用；**新增用例 MUST NOT 用 `exact`**。 |
| **TC-19** E2E（条件适用） | AC-12 | **Given** 既有 E2E 路径能稳定构造「玩家俘 NPC 且未届满」；**When** 经浏览器入口提交登用；**Then** 可见所属变更/忠诚 60/好感 −40 的结果；若路径不稳定则标注「不适用」并说明，MUST NOT 伪造。 |

**验收总标准**：TC-1–TC-19 覆盖 §5.3:138/140/143/147/148、§5.2、§7 用例 15/17/19 的 In-Scope 部分与 U1–U8 落地口径；本任务完成 MUST NOT 被报告为整条 `R-MIL-006`、整条 `21.06`（含处斩、NPC 俘玩家专门分支、全面资格联动、俘虏事件记忆）、`21.20` 或其它子任务完成。

---

## 10. 验证命令

仅使用 `package.json`（`:6-18`）中真实存在的脚本；`pretest`/`pretypecheck`/`prebuild`/`pretest:e2e` 会调用 `generate:domestic-development-params`，按既有约定执行：

- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run test:e2e`

四项均为实现完成门禁；涉及命令分派、关系写入、引用闭包、v23 存档往返与 UI 呈现，不得以仅通过类型检查替代。`npm run test:e2e` 按 U7/FR-12：若 E2E 路径不适用，Developer MUST 如实标注「不适用」及理由，不得声称通过或伪造。**项目无 `lint` 脚本，`docs/tasks/19_automatic_spec_checks.md` 的 `spec-check` 尚未实现，MUST NOT 假定、新增或声称这两类工具通过。** 当前基线为 `typecheck`/`build` Exit 0、`npm test` 298✓/0✗、E2E 35 passed；Developer MUST 记录实际退出码并 MUST NOT 借本切片修复或放宽既有基线。

---

## 11. 未决问题与 Orchestrator 裁定记录（U1–U8 已裁定）

> 以下 U1–U8 由 Designer 在 `Draft` 阶段登记，Orchestrator 于 2026-11-22 逐条裁定。裁定均为既有规则的可测落地解释，不改 `docs/rules/**`；Developer 必须按裁定实现。

- **U1 裁定（命令名与字段）→ 采纳。** 新增单一命令 `draft-captive`，字段 `{ type: 'draft-captive'; factionId: string; personId: string }`，`factionId` 为俘获方、`personId` 为被俘者；登记入 `Liubiao196Command` 与既有分派；无别名、不扩四选一处置面板。
- **U2 裁定（「原君主」定义）→ 采纳。** 取登用**前**被登用者所属势力的 `rulerPersonId`，且该人物不得为被登用者本人；好感 `favor −40` 施加于「原君主 → 俘获方君主（执行玩家）」，用 `adjustPersonRelation`，`trust` 不变、clamp 0–100。MUST NOT 扩大到太守/重臣。
- **U3 裁定（本人即原君主）→ 采纳。** 原势力 `rulerPersonId` 置 `null`（v23 合法）、不触发 §6 继承、不改 `playerPersonId`/顶层 `rulerPersonId`；因自关系好感无意义而跳过 −40，log 注明原因；登记为 `[状态: 推断]` 知悉项。
- **U4 裁定（原势力无君主）→ 采纳。** 跳过 −40，仍完成所属/忠诚/官职/驻地/被俘清理与引用清理，log 注明「原势力无君主，跳过好感变更」。
- **U5 裁定（引用清理范围）→ 采纳。** 显式清理原势力 `rulerPersonId`/`designatedHeirPersonId`、顶层 `designatedHeirPersonId`、`personTransfers`、`rulerAmbitions` 中指向被登用者的记录；在途 `campaigns` 主/副将引用被登用者时按 §5 停止并报告（throw，状态深度不变），MUST NOT 静默删改出征；MUST NOT 简单复用面向 factionless 的 `clearFactionlessReferences`；MUST NOT 触发继承或放宽 v23 校验。
- **U6 裁定（记忆 eventType）→ 采用 `'recruitment'`。** 登用属招募性质，复用既有 `eventType:'recruitment'` 写一条记忆、不新增 eventType；追加一条含结果与好感变化的 log（U3/U4 跳过时注明原因）；不写放人记忆。观察者口径参照 G11 最小化（君主与被登用者）。
- **U7 裁定（UI 与 E2E）→ 采纳。** 在索赎入口旁加最小「登用」按钮与效果预览（所属变更、忠诚 60、好感 −40 或跳过原因），全部从权威状态派生、不写死；无新顶层菜单/四选一面板；浏览器路径不稳定时 E2E 如实标 Not applicable，MUST NOT 伪造。
- **U8 裁定（推断态登记）→ 采纳。** 按 G10/G11 先例在 `docs/tasks/18_document_numeric_sources.md` 承 §2.4.13 新增 §2.4.14 知悉项：`60`/`−40` 为规则明文但整段 `[状态: 推断]`，原君主定义/边界跳过/引用清理/记忆/UI 承载为落地解释；不改规则正文、不宣称核验通过。

---

### 原始登记（Designer Draft，供追溯）

- **U1 命令名与字段。**

- **U1 命令名与字段。** 推荐：`draft-captive`，字段 `{ type, factionId, personId }`（`factionId` = 俘获方，`personId` = 被俘者），登记入 `Liubiao196Command`。理由：与 `ransom-captive`/`recall-campaign` 等既有命令形状一致，`A-MIL-004` 已登记 `dispose-captive` 概念，单一命令避免扩张为四选一处置面板。请裁定命令名与字段形状。
- **U2 「原君主」定义。** 推荐：取登用前被登用者所属势力（`originalFactionId`）的 `rulerPersonId`，且该人物非被登用者本人；好感 `favor −40` 施加于「原君主 → 俘获方君主（`owner.rulerPersonId`/执行玩家）」。理由：§5.3:140「原君主」在俘虏语境下最自然指被登用者原本效忠的势力之君；与「被俘者所属势力保持不变直至处置」（G10）一致。请裁定是否采用该取法，或改用其它定义（如原势力太守、原势力任意重臣）。
- **U3 被登用者本人即原君主。** 推荐：其原势力 `rulerPersonId` 置 `null`（v23 合法、不触发 §6 继承），好感 −40 因自关系无意义而跳过（`getLiubiaoPersonRelation:363` 对 `from===to` 返回 `{favor:100,trust:100}`），并登记 `[状态: 推断]` 知悉项。请裁定；若要求仍施加 −40 或触发继承，须重订规格（可能触及规则冲突）。
- **U4 原势力无君主。** 推荐：跳过 −40，仅做所属/忠诚/官职/驻地写入与必要引用清理，log 注明「原势力无君主，跳过好感变更」。请裁定。
- **U5 引用清理范围。** 推荐：清理原势力 `rulerPersonId`/`designatedHeirPersonId`、顶层 `designatedHeirPersonId`、`personTransfers`、`rulerAmbitions` 中指向被登用者者；出征引用若存在按 §5「停止并报告」（throw，参照 `clearFactionlessReferences:1023-1027`），MUST NOT 静默删改出征；MUST NOT 简单复用 `clearFactionlessReferences`（登用后 `factionId` 非空）。请裁定清理清单是否完整、是否含其它引用站点。
- **U6 记忆 eventType。** 推荐：复用 `'recruitment'`（登用为招募性质；`Liubiao196PersonMemory.eventType:50` 已含该值）或 `'appointment'`，**不新增 eventType**；追加一条含登用结果与好感变化的 log。请裁定具体 eventType 与是否只写 log 不写记忆。
- **U7 UI 与 E2E。** 推荐：在索赎入口 `src/Liubiao196.tsx:1292-1304` 旁加最小「登用」按钮与效果预览（所属变更、忠诚 60、好感 −40），从权威状态派生、不写死；无新顶层菜单；E2E 路径不稳定时如实标 Not applicable。请裁定具体入口与是否要求 E2E。
- **U8 推断态登记。** 推荐：按 G10/G11 先例在 `docs/tasks/18_document_numeric_sources.md` 承 §2.4.13 新增 §2.4.14 知悉项，登记 `[状态: 推断]`（§5.3 整段推断；`loyalty=60`/`favor−40` 为明文但属推断落地；「原君主」定义、边界跳过、引用清理、记忆/UI 承载为落地解释），不改规则正文、不宣称来源核验通过。请裁定知悉项措辞范围。
- **其它发现歧义**：Designer 当前未发现 §5.3 与 §5.2/§7 用例之间的直接规则矛盾；若 Orchestrator 裁定引发与规则正文冲突，MUST 停止并报告，由 Designer 重订规格。

---

## 12. Designer 通读自检与交付摘要

- **自检结论**：逐条核对 `04_military.md` §5.3 全段、§5.2、§7 用例 15/17/19，`design/04_actions.md` §5、`design/02_ui.md` `UI-MIL-001`/`UI-MIL-004`、`design/05_flows.md`，`21_remaining_gaps.md:34`、`02_rule_map.md:95`、`18_document_numeric_sources.md` §2.4.13，G10/G11 Approved 规格 `spec/captive-detention-21-06.md` / `spec/ransom-captive-21-06.md`，以及真实代码/UI 落点后，**规则正文之间未发现直接矛盾**；规格全部要求均为对既有规则的可测转写，未创设数值（`60`/`−40` 均为规则明文）、未改写规则、未扩大范围。已按 `spec/README.md` Required contents 覆盖 Title / 状态 `Draft` / 来源需求 / 范围（含 Out-of-Scope）/ FR / 受影响模块（真实行号）/ 数据状态行为 / UI 行为 / 边界用例 / AC + Given-When-Then TC / 验证命令 / 未决问题；§2.4、§5、§11 已显式给出「登用不迁城」「旧势力引用闭包与不触发继承」「出征 stop-and-report」「原君主定义与边界跳过」的隔离口径，并避免二次处置与半实现状态。
- **状态**：`Approved`（Orchestrator 于 2026-11-22 显式批准，§11 裁定记录为权威；本行由 Designer 提交时历史状态更新）。
- **覆盖摘要**：
  - 功能需求 **13** 条（FR-1 ~ FR-13：命令新增、权限、引用合法性、登用写入、好感变更、引用闭包、届满与单次、原子与不变量、日志与记忆、UI、零 schema 变更、测试覆盖、文档联动）；
  - 验收标准 **13** 条（AC-1 ~ AC-13）；
  - 具体测试用例 **19** 条（TC-1 ~ TC-19，Given/When/Then，含成功字段/好感、三类权限拒绝、无俘虏/非法引用、单次处置、届满跨月跨年、不迁城、clamp、原君主即原君主/无君主、引用闭包四类、不改 playerPersonId、原子/确定性、log/记忆、存档往返、UI、条件 E2E）；
  - 边界用例 **22** 条（B1 ~ B22）。
- **未决问题**：U1（命令名/字段，推荐 `draft-captive`/`{type,factionId,personId}`）、U2（原君主定义，推荐原势力 `rulerPersonId` 且非被登用者本人）、U3（本人即原君主，推荐置 null+跳过 −40+不触发继承）、U4（原势力无君主，推荐跳过 −40）、U5（引用清理范围，推荐显式清理+出征 stop-and-report+不复用 `clearFactionlessReferences`）、U6（记忆 eventType，推荐复用 `'recruitment'`/`'appointment'`、不新增）、U7（UI/E2E，推荐最小按钮与预览、E2E 可不适用）、U8（推断态登记，推荐按 G10/G11 先例新增 §2.4.14、不改规则）；裁定前保持 `Draft`。
- **文档联动义务**：已在 §8 列出 Developer 实现阶段须同步的 7 类文档；明确 `docs/rules/**` 不改正文、`R-MIL-006`/`21.06` 不得误标整条完成（处斩、NPC 俘玩家专门分支、全面资格联动、俘虏事件记忆仍待）、`18_document_numeric_sources.md` 承 §2.4.13 登记 `[状态: 推断]` 知悉项。
- **交付物**：仅本文件 `spec/draft-captive-21-06.md`；未修改其它任何文件。
