# 索赎命令（单一处置）· Gap 21.06 / §5.3:142 任务实现规格

- **状态：`Approved`**（Orchestrator 于 2026-11-22 显式批准；§11 已登记 U1–U9 裁定记录，裁定为既有规则的落地解释，不改规则正文）。
- **来源需求：**本轮自主循环 iteration 9/10 的 Designer 切片。缺口为 `docs/tasks/21_remaining_gaps.md:34` 子任务 `21.06`（被俘判定、处置、释放、登用、处斩与赎金）剩余处置中的**单一「索赎」命令**。前提：G8 v23 提供 `Person.captive`；G10 已实现 §5.3 被俘判定 + 释放 + 30 日届满自动释放（Approved `spec/captive-detention-21-06.md`）并把登用/处斩/索赎/NPC 俘玩家专门分支明确划为后续。本切片**零新字段、零 version、零迁移、零加载校验结构变更**。
- **任务性质：**把已确定的游戏规则转写为可测的任务规格。本规格**不创设、不改写游戏规则**；游戏行为唯一权威是 `docs/rules/04_military.md` §5.3（`:129-147`，整段 `[状态: 推断]`）、§5.2（`:119-127`）、§7 用例 15/17/18/19（`:171/:173/:174/:175`）；动作/交互/流程的既有形态见 `docs/design/04_actions.md` §5（`:131-144`）、`docs/design/02_ui.md` `UI-MIL-004`（`:301`）、`docs/design/05_flows.md`（`:199-201`）。
- **追踪 ID：**`R-MIL-006`（`docs/implementation/02_rule_map.md:95`）；复用既有动作 `A-MIL-004`（处置俘虏 `dispose-captive`）、交互 `UI-MIL-004`（俘虏处置与赎金）、流程 `F-MIL-001`。本切片**不新增品类 ID**；新命令本身按 U1 登记（命令名 `ransom-captive`）。
- **Designer 工具边界：**本轮 Designer 只创建/编辑本文件 `spec/ransom-captive-21-06.md`；**不修改** `docs/`、`src/`、`tests/`、`e2e/`、`package.json`、其它 `spec/` 或任何状态文件；不委派；不实现代码或测试。
- **依赖前提（G8/G10 已就绪）：**`Person.captive: { byFactionId; cityId; sinceDate } | null`（`src/simulation/liubiao196.ts:33`、`:36`）、v23 迁移与整档校验已就绪；G10 释放口径（`:1068-1102` `releaseExpiredCaptives`）与 §5.2 目的地 helper（`:985-1014` `evacuationDestination`、`:1020-1037` `clearFactionlessReferences`、`:1041-1062` `evacuatePersons`）已实现并可复用。本切片只消费上述既有字段与 helper；若实现中发现确需字段变更，MUST 停止并报告 Orchestrator。

---

## 1. 权威来源与当前边界

### 1.1 逐条规则锚点（仅引用，不改写）

| 规则锚点 | 本切片对应要求 |
|---|---|
| `docs/rules/04_military.md` §5.3:131 | 整段 `[状态: 推断]`；按 G10 先例落地并登记「规则明文但属推断落地」知悉项（U7、§8），不改规则正文。 |
| §5.3:138 | 处置 MUST 由**俘获方君主**在执行处置时选择且只选一次，四种之一；本切片只实现其中第四种「索赎」（FR-1/FR-2）。 |
| §5.3:142 | **索赎**：俘获方 MUST 获得 `被俘者魅力 × 10` 金钱，人物按「释放」口径回到原势力（FR-4/FR-5）。规则**未明说支付方**，U2 登记并推荐口径。 |
| §5.3:143 | 处置 MUST 在被俘日起 30 日内完成；届满日 = 被俘日 + 30 日；一般届满未处置自动按「释放」结算；NPC 俘玩家专门分支的一般释放 MUST NOT 生效（FR-6、U4）。 |
| §5.3:144-145 | **NPC 俘玩家专门分支**：「缴纳赎金」为 `被俘者魅力 × 20`、由原势力库存支付、库存不足时不可用；届满按 NPC 处置（金钱 ≥ `魅力 × 10` 索赎，否则处斩）。**整体 Out-of-Scope**（§2.3）；MUST NOT 用本切片 `charisma × 10` 索赎顶替（§2.4、B15）。 |
| §5.3:145 | 俘获方为玩家时被俘当日暂停通知；G10 已复用既有 `battle-complete` 实现，本切片不新增通知、不碰既有暂停（FR-8）。 |
| §5.3:146 | 处置 MUST 在命令提交的同一步原子完成；MUST NOT 改变俘获城固定守军、可调守军、人口、土地、城防或动员比例（FR-7）。 |
| §5.3:147 | 君主被俘不触发继承、君主被处斩继承与本切片无关（索赎不是处斩，FR-7；继承联动 Out-of-Scope）。 |
| §5.2:121-127 | 释放 MUST 按 §5.2 撤离目的地口径（天数最少、并列 ID 字典序、无城/不可达转浪人、log-only、不改属性/资源/守军）；复用 G10/G9 helper（FR-5）。 |
| §7 用例 15（`:171`） | 被俘判定的基准用例；本切片不重做判定，只消费其产出的 `captive`（B1）。 |
| §7 用例 17（`:173`） | 30 日届满一般释放与 NPC 俘玩家专门届满分支；本切片只处理「届满后命令 MUST 拒绝」（FR-6）。 |
| §7 用例 18（`:174`） | **Out-of-Scope 且 MUST 区分**：魅力 70 玩家人物被俘赎金 1,400、原势力 1,399 时「缴纳赎金」不可用——这是 §5.3:144 的 NPC 俘玩家专门分支（`charisma × 20`），不可与本切片 `charisma × 10` 索赎混淆（B15、U2）。 |
| §7 用例 19（`:175`） | 处置 MUST NOT 改变该城守军、人口、土地、城防与动员比例（FR-7）。 |
| `design/04_actions.md` §5（`:131-144`） | 动作 `A-MIL-004`：执行者为俘获方势力君主；处置方式取释放/登用/处斩/索赎之一；「索赎」为收益项、数额按 §5.3 口径；成功后入账并放人；拒绝原因为无权限/非本方俘获/已处置/期限已满。本切片承接其「索赎」分支（FR-1/FR-2/FR-4/FR-6）。 |
| `design/04_actions.md` §6（`:146-159`） | 动作 `A-MIL-005` `pay-ransom`（NPC 俘玩家缴纳赎金，`charisma × 20`、原势力库存支付）**Out-of-Scope**；MUST NOT 与本切片混用（§2.3、B15）。 |
| `design/02_ui.md` `:298`、`:301` | `UI-MIL-001` 注明被俘处置通知/赎金 UI 属 `UI-MIL-004` 未实现；`UI-MIL-004`「俘虏处置与赎金 → 处置方式 / 缴纳赎金」为本切片 UI 落点（U6、FR-9）。 |
| `design/05_flows.md` `:199-201` | 「索赎 → 俘获方入账金钱，被俘者按释放口径回原势力」；反向分支（玩家人物被俘缴纳赎金）与届满例外属专门分支、Out-of-Scope（§2.3）。 |
| `01_time.md` §7.1、§2 | 玩家关联通知暂停；公历日历（`addDays`/日期序数）用于 `sinceDate + 30 日` 届满判定（FR-6）。 |
| `03_data_contract.md` §2.8 / §6.4 | v23 `captive` 字段、迁移与整档校验已就绪；本切片消费字段、零 schema 变化（FR-10）。 |

### 1.2 通读冲突检查与关键代码事实

- Designer 逐条核对 §5.3 全段、§5.2、§7 用例 15/17/18/19、`design/04_actions.md` §5–§6、`design/02_ui.md` `UI-MIL-001`/`UI-MIL-004`、`design/05_flows.md`、`21_remaining_gaps.md:34`、`02_rule_map.md:95`、`18_document_numeric_sources.md` §2.4.12，以及 G10 Approved 规格与真实代码落点后，**规则正文之间未发现直接矛盾**；本规格全部要求均为对既有规则的可测转写，未创设数值、未改写规则、未扩大范围。
- §5.3:142 只规定「俘获方 MUST 获得 `charisma × 10` 金钱」，**未明示支付方**；§5.3:144 的 `charisma × 20` 明确「由原势力库存支付」但属另一分支。二者不能互相推导：本切片不把 `charisma × 20` 的支付方条款移植到 `charisma × 10` 索赎，而以 U2 登记推荐口径并保持 Draft。
- 需在 `Draft` 阶段登记的落地/边界问题共 9 项（U1–U9），见 §11；Designer 不自行裁决。
- 关键代码事实（只读核对，Developer 实现时以源码为准）：

  - 命令联合 `Liubiao196Command` 位于 `src/simulation/liubiao196.ts:182-206`（末项 `'resolve-random-event'` 在 `:206`）；新增 `ransom-captive` 成员属**类型层命令登记**，不是 state schema/version/迁移变化。`applyLiubiao196CommandCore` 位于 `:2338`，分派为顺序 `if (command.type === ...) return ...` 形态，新分支 MUST 落入此处并沿用 `fail`（`:356`）拒绝语义。`applyLiubiao196Command`（`:2847-2851`）统一做日志裁剪与 `refreshLiubiao196Intelligence`，新命令 MUST 走同一包装，不改该函数。
  - 字段：`Liubiao196Captive`（`:33`）= `{ byFactionId; cityId; sinceDate }`，`Person.captive`（`:36`）；`Liubiao196Faction.resources`（`:29`）含 `gold`/`food`；`Person.charisma`（`:43`）。`PersonMemory.eventType`（`:50`）已含 `'release'`、`'capture'`、`'execution'`，**无 `'ransom'`**；`recordPersonMemory` 在 `:1356`。`Liubiao196Notification.kind`（`:94-100`）为固定联合，新增 kind 属 schema 变更。
  - 权限/资源既有模式：命令以 `actor = person(state, state.playerPersonId)` 为执行者，`owner = faction(state, actor.factionId)`，并以 `actor.id !== owner.rulerPersonId` 拒绝（如 `:2436-2441`）；资源不足以 `owner.resources.gold < cost` 拒绝（如 `:2837-2843`）。索赎 MUST 沿用同一拒绝/提交语义，不新造权限模型。
  - G10 释放口径：`releaseExpiredCaptives`（`:1068-1102`）以 `dateOrdinal(next.date) >= dateOrdinal(addDays(captive.sinceDate, 30))` 为释放条件（`:1074`），有目的地迁回并写 `office='none'`（`:1091-1098`），无城/不可达转浪人并复用 `clearFactionlessReferences`（`:1081-1089`），日志分别为「30日届满…自动释放，迁往…」「…转为浪人，留于…」。该函数在 `advanceDay`（`:2266`）的 `:2269`（推进日期前补释放）与 `:2289`（`resolveCampaigns` 后）各调用一次；`:2267` 在玩家通知存在时早退。
  - §5.2 helper：`evacuationDestination`（`:985-1014`）以刚易主城为起点、只走原势力当前控制城市、天数最少且并列 ID 字典序最小、无可达返回 `null`；`clearFactionlessReferences`（`:1020-1037`）清理指向浪人的君主/继承人/在途/野望引用，并在在途出征仍引用撤离者时 `throw`（`:1023`）；`evacuatePersons`（`:1041-1062`）过滤 `captive === null`（`:1042`）。索赎成功后的放人 MUST 与 G10 释放产生**同构结果**，MUST NOT 复制出第二份目的地算法或第二套转浪人清理逻辑。
  - 日期工具：`addDays`（`:467-480`，逐日跨月跨年）、`dateOrdinal`（`:2870-2875`，公历序数）、`isValidDate`（`:2863-2868`）。届满/越界判定 MUST 用序数比较，MUST NOT 用 `day + 30` 朴素加法。
  - 被俘判定落点（G10 已实现，本切片只消费其产出）：`:1208-1237`，写入 `captive = { byFactionId: campaign.factionId, cityId: target.id, sinceDate: {...当日} }`（`:1223`）并保持 `factionId` 为原势力、`office='none'`。故索赎时 `captive.byFactionId` 即俘获方、`person.factionId` 即原势力（支付方推荐来源，U2）。
  - UI：`src/Liubiao196.tsx` 常驻指令栏 `:860-880`、城市/人物表单 `:895-989`；`UI-MIL-004` 在 `:301` 登记但当前无实现，既有人物记忆文案 `:65`（`capture: '被俘'`）、战报文案 `:1641`（「（被俘）」）。UI 金额 MUST 从 `charisma × 10` 与权威状态派生，不写死。
  - 测试入口：`tests/liubiao196.test.ts`（`structuredClone` + `deepEqual` 先例）、`tests/liubiao196-ui.test.tsx`（既有 dispatch/`advance-day` 路径；基线存在 7 处 `exact` 导致的 `TS2769`，见 `21_remaining_gaps.md:134/:167`，新增用例 MUST NOT 用 `exact`）、`e2e/mvp.spec.ts`。

---

## 2. 范围

### 2.1 In-Scope（本切片 MUST 完成）

仅 §5.3:142 的「索赎」单一处置命令及其权威后果，共 12 项硬要求：

1. **新增单一命令**（U1）：命令名推荐 `ransom-captive`，字段形状 `{ type, factionId, personId }`，登记入 `Liubiao196Command`，在 `applyLiubiao196CommandCore` 内处理（FR-1）。
2. **权限**（U3）：仅俘获方势力的君主且为玩家可操作势力可发起；NPC 俘获方或玩家非俘获方/非君主时原子拒绝（FR-2）。
3. **引用合法性**：被俘者存在、`captive !== null`、`captive.byFactionId` 为俘获方、原势力存在且不等于俘获方、俘虏城/日期合法；非法引用原子拒绝（FR-3）。
4. **金额与资金流**（U2）：`ransom = 被俘者.charisma × 10`，从权威字段派生；俘获方入账、原势力扣账；原势力资源不足 MUST 拒绝且不产生负资源（FR-4）。
5. **释放复用**：成功后按 G10 释放口径放人——清 `captive`、`factionId` 保持原势力、`cityId` 迁往 §5.2 目的地、无城/不可达转浪人留俘获城并满足 v23 闭包、`office` 保持 `'none'`（FR-5）。
6. **届满竞态**（U4）：届满当日或之后（`dateOrdinal >= dateOrdinal(addDays(sinceDate, 30))`）MUST 拒绝；不二次释放、不二次得金（FR-6）。
7. **原子与不变量**：同一步完成；失败路径深度不变、不耗天/RNG、不追加日志/通知；成功只改双方资源、被俘者字段、log 与既有记忆（FR-7）。
8. **通知/暂停不改动**：复用 G10 既有暂停通知，不新增 kind、不扩战报、不改 pause 判定（FR-8）。
9. **日志与记忆**（U5）：追加一条含索赎金额的 log；复用既有 `'release'` 事件记忆，不新增 `eventType`（FR-8）。
10. **UI**（U6）：最小入口（俘虏列表/人物详情中的「索赎」按钮与金额预览），金额从权威数值派生、不写死；无新顶层菜单；UI 测试不用 `exact`（FR-9）。
11. **零 schema/version/migration**：只扩展命令联合类型，不改 state 字段、version、22→23 迁移或加载校验结构（FR-10）。
12. **测试覆盖**：模拟/UI 覆盖成功与全部拒绝路径、释放同构、届满竞态、原子/确定性、存档往返；E2E 仅在路径稳定时加，否则如实标注不适用（FR-11）。

### 2.2 同步义务（Developer 实现阶段，Designer 本轮不改）

- 按 `docs/README.md` §6 联动登记受影响文档（§8）；`02_rule_map.md` 的 `R-MIL-006` 与 `21_remaining_gaps.md` 的 `21.06` 由 Developer 在实现且有测试覆盖后按各自三态规则更新，MUST NOT 误标整条完成。Designer 本轮不改任何文档。

### 2.3 Out-of-Scope / 硬边界（MUST NOT 越界，留后续切片）

- **另外三种处置**：「释放」（§5.3:139，G10 已作为届满口径实现，本切片只复用其结果）、「登用」（:140）、「处斩」（:141）的玩家命令与 UI 一并排除；补齐落点 `21.06` 后续处置切片。本切片 MUST NOT 实现登用/处斩，MUST NOT 写处斩死亡来源或好感减项。
- **NPC 俘玩家专门分支（§5.3:144-145、§7 用例 18、`A-MIL-005`/`pay-ransom`）整体排除**：缴纳赎金（`charisma × 20`、原势力库存支付、库存不足不可用）、届满按 NPC 索赎/处斩、专门暂停分支均不实现；补齐落点 `21.06` 后续切片与 `21.20`。MUST NOT 用本命令顶替该分支（B15）。
- **被俘判定/释放/届满主体的重做**：G10 已实现，本切片只作为**已有 `captive` 状态**的消费者；MUST NOT 改判定条件、届满自动释放逻辑、`advanceDay` 插入点。
- **被俘期间限制、身份权限、家庭/野望联动**：属 `21.13`/`21.17`/`21.18`/`docs/tasks/17`，本切片不改造这些消费者。
- **事件归属变化触发面**：本切片不处理 `content/02_events.md` 归属变化引发被俘。
- **连坐联动**：索赎 MUST NOT 改变俘获城/目的地的守军、人口、土地、城防、动员、归属、date、RNG；MUST NOT 触发继承/接替/新野望/好感忠诚联动（释放按 §5.2 的既有后果除外）。
- **不改规则正文、生成器、schema、version、迁移、加载校验**；MUST NOT 新增玩法数值；MUST NOT 新增通知 kind 或 `eventType`；不引入框架/状态机/EventBus。
- **不修复基线失败**：既有 `TS2769`、既存 UI 失败、E2E 历史失败一律保持（`21_remaining_gaps.md:82/:134/:166`）；新增 UI 用例 MUST NOT 用 `exact`。

### 2.4 重要边界说明（不制造与规则冲突的半实现状态）

- **两条赎金口径严格区分**：本切片索赎 = `charisma × 10`，俘获方入账；NPC 俘玩家缴纳赎金 = `charisma × 20`，原势力库存支付（`§5.3:144`、§7 用例 18）。二者**分支、倍率、支付方均不同**。MUST NOT 把 `:144` 的「由原势力库存支付」直接当作 `:142` 的支付方依据，也 MUST NOT 用 `× 20` 或「原势力 1399 < 1400 不可用」的用例 18 断言本命令（U2、B15）。
- **单次处置**：处置由俘获方君主选择且只选一次（§5.3:138）；索赎成功后 `captive = null`，再次提交 MUST 因「无此俘虏」拒绝（B19）。MUST NOT 二次得金或二次放人。
- **届满优先**：`advanceDay` 在 `:2269`/`:2289` 已按 G10 释放届满俘虏；命令在届满当日或之后提交时目标已 `captive === null`，MUST 原子拒绝（FR-6、U4）。同一次 `advance-day` 内「先自动释放、后命令拒绝」的顺序 MUST 由该既有调用顺序保证，MUST NOT 调整 G10 释放插入点。
- **支付方存在性**：推荐口径下支付方为被俘者 `factionId` 指向的原势力；若该势力已不存在（如被消灭），MUST 原子拒绝（U8、B8），MUST NOT 凭空造钱或从俘获方/玩家自有库存垫付。
- **释放同构**：索赎放人结果 MUST 与 G10 `releaseExpiredCaptives` 对同一人物的结果逐字段一致（目的地、`office='none'`、无城浪人、v23 闭包、log 口径）；差异只在 log 注明「索赎」与双方资源变动。Developer 可抽取单一人物释放 helper 供两处复用，但 MUST NOT 改变 `releaseExpiredCaptives` 既有行为（FR-5）。
- **推断态**：§5.3 整段 `[状态: 推断]`、§5.3:142 未明示支付方、索赎后是否写人物记忆、UI 具体承载均为落地解释；按 G10 先例登记 `[状态: 推断]` 知悉项，不改规则正文（U7、§8）。

---

## 3. 受影响模块与依赖

> 以下落点为 Designer 起草阶段只读核对所得，用于定位，**不构成对 Developer 的额外授权**；实现以源码为准。

| 模块 / 依赖 | 位置（代码事实） | 本任务中的用途 |
|---|---|---|
| 命令联合登记 | `src/simulation/liubiao196.ts:182-206` | 新增 `ransom-captive` 成员；类型层变更，非 state schema。 |
| 命令分派 | `applyLiubiao196CommandCore:2338`；包装 `applyLiubiao196Command:2847-2851` | 新增索赎分支；沿用 `fail:356` 与既有包装（日志裁剪 + 情报刷新）。 |
| 权限/资源既有模式 | `person:359`、`faction:357`、君主判定 `:2436-2441`、资源判定 `:2837-2843` | 复用「玩家人物 = 俘获方君主 + 资源充足」判定与拒绝语义。 |
| 被俘字段与资源字段 | `Liubiao196Captive:33`、`Person.captive:36`、`Faction.resources:29`、`Person.charisma:43` | 读取 `byFactionId`/`sinceDate`/`charisma`；写双方 `resources.gold` 与放人字段。零新字段。 |
| 记忆/通知联合 | `Liubiao196PersonMemory.eventType:50`、`recordPersonMemory:1356`、`Liubiao196Notification.kind:94-100` | 复用 `'release'` 事件；不新增 `eventType`/通知 kind（U5）。 |
| G10 释放口径 | `releaseExpiredCaptives:1068-1102`；`advanceDay:2266` 调用 `:2269`/`:2289` | 放人结果同构来源；届满竞态与自动释放顺序基准。 |
| §5.2 helper | `evacuationDestination:985-1014`、`clearFactionlessReferences:1020-1037`、`evacuatePersons:1041-1062` | 目的地算法、无城/不可达转浪人与 v23 引用闭包；MUST 复用而非复制。 |
| 日期工具 | `addDays:467-480`、`dateOrdinal:2870-2875`、`isValidDate:2863-2868` | `sinceDate + 30 日` 届满判定（序数、跨月跨年）。 |
| 被俘判定产出 | `:1208-1237`（`captive` 写入 `:1223`） | 本切片消费其 `captive`；不重做判定。 |
| v23 加载校验 | `:3215-3249`（captive 段 `:3221-3227`） | 索赎结果 MUST 通过整档校验；零校验结构变化。 |
| UI 入口 | `src/Liubiao196.tsx:860-880`、`:895-989`；`UI-MIL-004` `design/02_ui.md:301` | 最小「索赎」按钮与金额预览；复用既有 dispatch 路径（U6）。 |
| 测试入口 | `tests/liubiao196.test.ts`、`tests/liubiao196-ui.test.tsx`、`e2e/mvp.spec.ts` | 模拟/UI/E2E 覆盖 §9；真实链 `applyLiubiao196Command`/UI dispatch。 |
| 验证脚本 | `package.json:6-18`：`test`/`typecheck`/`build`/`test:e2e`（`pre*` 钩子生成开发参数）；无 `lint`、无 `spec-check` | 见 §10。 |

---

## 4. 功能需求（可测试，FR-*）

### FR-1 新增单一命令（U1）

- MUST 在 `Liubiao196Command`（`:182-206`）新增且仅新增一个成员：`Readonly<{ type: 'ransom-captive'; factionId: string; personId: string }>`。`factionId` 表示俘获方势力，`personId` 表示被俘者。
- 新命令 MUST 在 `applyLiubiao196CommandCore`（`:2338`）内被分派处理，并经 `applyLiubiao196Command`（`:2847-2851`）统一包装；MUST NOT 绕过日志裁剪或情报刷新。
- 命令字段缺失、类型错误或引用不存在实体时 MUST 以 `fail` 拒绝，且 MUST NOT 改变任何状态。
- MUST NOT 新增第二个索赎类命令，MUST NOT 复用/改写 `pay-ransom`（Out-of-Scope）。

### FR-2 权限口径（U3）

- 执行者 MUST 为 `state.playerPersonId` 对应人物；该人物 MUST 为 `command.factionId` 对应势力的君主：`actor.factionId === command.factionId && command.factionId === owner.rulerPersonId && actor.id === owner.rulerPersonId`（`owner = faction(state, command.factionId)`）。
- 俘获方 MUST 为玩家可操作势力：`command.factionId === captive.byFactionId` 且该势力为当前玩家势力。若 `captive.byFactionId` 对应势力为 NPC（即玩家不在该势力或该势力非玩家可操作），命令 MUST 原子拒绝。
- 玩家非俘获方、玩家非该势力君主、俘获方为 NPC 三类情形 MUST 原子拒绝且不改变状态（B4/B5/B6）。
- MUST NOT 以「玩家人物恰好在某城」「玩家势力与目标城相邻」等其它资格替代君主权限；MUST NOT 新造权限模型或放宽既有 `rulerPersonId` 判定。

### FR-3 俘虏与引用合法性

- `person(state, command.personId)` MUST 存在、`status === 'alive'`、`captive !== null`；被俘者 `captive.byFactionId` MUST 引用现存势力且等于 `command.factionId`（FR-2）。
- 原势力 `originalFactionId = 被俘者.factionId` MUST 非 `null`、引用现存势力，且 MUST NOT 等于 `command.factionId`（俘获方与原势力不同）；否则拒绝（B8）。
- `captive.cityId` MUST 引用现存城市、`captive.sinceDate` MUST 合法（`isValidDate`，`:2863-2868`）且不晚于 `state.date`（v23 既有约束）；违反时 MUST 拒绝，MUST NOT 产出不通过 v23 的状态。
- MUST NOT 对 `captive === null` 的人物执行索赎（已释放/未俘/已处置均拒绝，B2/B9/B19）。

### FR-4 金额与资金流（U2，推荐口径，待裁定）

- 索赎金额 MUST 为 `ransom = 被俘者.charisma × 10`，在命令提交时从权威人物字段 `charisma`（`:43`）派生；MUST NOT 用 `× 20`，MUST NOT 写死金额或在 UI 复制公式（B14/B15）。
- 若裁定采用推荐口径：俘获方 `command.factionId` 的 `resources.gold` MUST 增加 `ransom`；原势力 `originalFactionId` 的 `resources.gold` MUST 减少 `ransom`；两者 MUST 恰好等额、净额守恒（除这两项外无其它资源变动）。
- 原势力 `resources.gold < ransom` 时命令 MUST 整笔原子拒绝，状态深度不变，MUST NOT 产生负资源、MUST NOT 部分扣款或部分入账（B7）。
- MUST NOT 从玩家自有库存、俘虏城或任何第三势力扣款；MUST NOT 把 §5.3:144「由原势力库存支付」的 `charisma × 20` 口径移植到本命令（U2、B15）。

### FR-5 释放复用（§5.3:142、§5.2、G10）

- 成功后 MUST 按 G10 `releaseExpiredCaptives` 对同一人物的释放结果放人：清 `captive = null`；`factionId` 保持原势力；`cityId` 改为 `evacuationDestination(state, originalFactionId, captive.cityId)` 的结果；`office` 保持 `'none'`（不恢复官职，沿用 G10 批准规格 §11 的 U9 裁定）。
- 目的地为 `null`（原势力无城/不可达）时：MUST 写 `factionId = null`、`office = 'none'`、`cityId` 留俘获城，并复用 `clearFactionlessReferences` 满足 v23 引用闭包；若该函数因既有不变量抛错（`:1023`），MUST 停止并报告，MUST NOT 静默删改在途实体。
- 放人结果 MUST 通过 v23 整档校验（`:3215-3249`）；MUST NOT 留下悬挂 `captive`、悬挂引用或遗漏字段。
- MUST NOT 改变俘获城或目的地的固定守军、可调守军、人口、土地、城防、动员比例或归属（§5.3:146、用例 19）；MUST NOT 改任何其它人物字段（属性、健康、忠诚、好感、关系、`status`、`deathDate` 等）。
- MUST 复用 G9/G10 既有 helper 的目的地口径，MUST NOT 复制第二份目的地算法或转浪人清理逻辑；仅 log 文案标明「索赎」（FR-8）。

### FR-6 届满竞态（§5.3:143、U4）

- 当 `dateOrdinal(state.date) >= dateOrdinal(addDays(captive.sinceDate, 30))` 时，命令 MUST 原子拒绝（目标已由 `advanceDay` 的 `:2269`/`:2289` 自动释放，`captive === null` 命中 FR-3 拒绝）。
- MUST NOT 二次释放、MUST NOT 二次得金、MUST NOT 补记索赎 log；越界命令 MUST 无任何状态变化（B9）。
- 同一次 `advance-day` 内的顺序 MUST 为「先 `releaseExpiredCaptives`、后用户命令」，由既有调用顺序保证；MUST NOT 调整 G10 释放插入点或 `:2267` 的玩家通知早退。
- 跨月/跨年/闰年 MUST 用 `addDays`/`dateOrdinal` 序数比较，MUST NOT 用 `day + 30` 朴素加法。

### FR-7 原子与不变量（§5.3:146、§7 用例 19）

- 命令 MUST 在提交的同一步原子完成；失败路径 MUST 深度不变（含 `log`、`notifications`、`personMemories`、`rngState`、`date`）。
- 成功时状态差异 MUST 且仅 MUST 包含：俘获方与原势力 `resources.gold`（FR-4）、被俘者 `captive`/`cityId`（及无城时 `factionId`/`office`，FR-5）、一条 `log`、既有 `'release'` 人物记忆（U5）。其余一切字段逐项深度相等。
- MUST NOT 改 `date`、`rngState`、任何城市字段、任何其它势力字段、任何其它人物字段；MUST NOT 改 `notifications`、`pause` 判定、战报结构、`version`、迁移或加载校验结构。
- 相同初始状态 + 相同命令 MUST 产生深度相等状态；读取战报/渲染 UI/浏览地图 MUST NOT 触发索赎或放人（B17）。

### FR-8 日志、记忆与通知（U5）

- 成功 MUST 追加且仅追加一条 `log`，内容包含被俘者名、俘获方、原势力、`ransom` 金额与「索赎/释放」事实；文案取自模拟结算结果，UI MUST NOT 重复计算金额。
- 若 U5 裁定写人物记忆：MUST 复用既有 `recordPersonMemory`（`:1356`）与 `eventType: 'release'`（`:50`），MUST NOT 新增 `eventType`（如 `'ransom'`）；不得重复写入与 G10 届满释放相同的事件语义（避免同一放人两条记忆）。
- MUST NOT 新增 `Liubiao196Notification.kind`、MUST NOT 新增暂停通知、MUST NOT 改 `isLiubiao196PlayerNotification` 或 `pause` 判定、MUST NOT 扩 `Liubiao196BattleReport`。

### FR-9 UI 行为（U6）

- MUST 在既有俘虏列表/人物详情（或 `UI-MIL-004` 既有意向的俘虏处置通知）提供最小「索赎」入口：一个按钮 + 金额预览；无新顶层菜单、无新游戏品类。
- 金额预览 MUST 从 `被俘者.charisma × 10` 与权威状态派生（与 FR-4 同源），MUST NOT 写死数值、MUST NOT 在 UI 复制公式；预览 MUST 反映当前原势力资源是否足够（推荐口径下不足时禁用并说明原因）。
- 无权限（非俘获方君主/NPC 俘获方）、无俘虏、已届满/已释放、原势力不存在等情形 MUST 禁用入口或提交后按 FR-7 原子拒绝；UI MUST NOT 绕过模拟权限检查。
- UI 测试 MUST 用 `tests/liubiao196-ui.test.tsx` 既有 dispatch 路径，**新增用例 MUST NOT 用 `exact`**（基线 7 处 `TS2769` 保持不修）。

### FR-10 零 schema/version/migration/校验结构变更

- 只扩展 `Liubiao196Command` 联合类型（类型层命令登记）；MUST NOT 新增/删除/重命名 state 字段，MUST NOT 改 `version`（23）、22→23 迁移（`:3046-3051`）或加载校验结构（`:3215-3249`）。
- `captive`/`factionId`/`office`/`cityId`/`resources.gold` 均为既有字段的写值；若确需字段变更 MUST 停止并报告 Orchestrator。

### FR-11 测试覆盖（§9）

- `tests/liubiao196.test.ts` MUST 覆盖：成功索赎（金额、双方资源、放人同构）、权限拒绝、引用拒绝、资源不足拒绝、届满拒绝、无城浪人、不恢复官职、原子/确定性、存档往返 v23、单次处置、与 NPC 俘玩家分支区分。
- `tests/liubiao196-ui.test.tsx` MUST 用既有 dispatch/`advance-day` 路径断言按钮与金额预览（**不用 `exact`**）。
- E2E：仅当既有路径可稳定构造「玩家俘获 NPC 人物且原势力有金」场景时加浏览器用例，否则如实标注「不适用」并说明理由；MUST NOT 伪造 E2E 证据。

### FR-12 文档联动（§8，Developer 实现阶段义务）

- Designer 本轮不改文档；Developer MUST 按 §8 表同步受影响文档，且 `docs/rules/**` 不改正文、`R-MIL-006` 与 `21.06` 不得误标整条完成、`18_document_numeric_sources.md` 登记 `[状态: 推断]` 知悉项。

---

## 5. 数据 / 状态行为

- **零 state schema 变更、零 version 变更、零迁移变更、零加载校验结构变更。** 唯一类型层变化为命令联合新增成员（FR-1）。
- **对 `factions` 的影响**：成功时俘获方 `resources.gold += charisma × 10`，原势力 `resources.gold -= charisma × 10`（U2 推荐口径，待裁定）；其余势力字段、其它势力逐项深度不变；原势力资源不足则整笔拒绝且无负资源。
- **对 `persons` 的影响**：被俘者 `captive=null`、`cityId` 迁往 §5.2 目的地（无城时 `factionId=null`、`office='none'`、留俘获城）、`office` 保持 `'none'`；其余人物字段逐项深度不变。
- **对 `cities` 的影响**：无。俘获城与目的地守军/人口/土地/城防/动员/归属均不变（§5.3:146）。
- **对 `log`/`personMemories`/`notifications` 的影响**：追加一条索赎 log；按 U5 复用 `'release'` 记忆（不新增 `eventType`）；`notifications`、`pause`、战报结构不变。
- **对 `rngState`/`date` 的影响**：全程不变；命令不耗天、不消耗 RNG。
- **失败/边界原子性**：任一前置条件不满足均以 `fail` 拒绝，状态深度不变；不追加 log/记忆/通知，不耗天/RNG。

---

## 6. UI 行为

- **最小入口（U6）**：在既有俘虏列表/人物详情（或 `UI-MIL-004` 俘虏处置通知）提供「索赎」按钮与金额预览；复用既有 dispatch，无新顶层菜单、无新组件品类。若当前无稳定俘虏列表路径，Developer MUST 在最小人物详情/驻守人物列表落点实现，并在未决问题 U6 记录理由；不得为此扩张为完整俘虏处置面板。
- **金额预览**：显示 `charisma × 10`（与 FR-4 同源，从权威状态派生、不写死）；按推荐口径显示原势力库存是否足够，不足时禁用并说明。UI MUST NOT 复制或硬编码公式/数值。
- **权限可见性**：非俘获方君主、NPC 俘获方、无俘虏、已届满/已释放时按钮禁用或提交后原子拒绝；UI MUST NOT 绕过模拟侧权限检查。
- **测试**：`tests/liubiao196-ui.test.tsx` 既有 dispatch 路径；**新增用例 MUST NOT 用 `exact`**。
- **Not applicable 说明**：完整俘虏处置面板（释放/登用/处斩）、NPC 俘玩家「缴纳赎金」界面、新顶层菜单均不属本任务；E2E 按 FR-11 如实标注适用/不适用。

---

## 7. 边界用例

| 编号 | 边界 | MUST / MUST NOT 判定 |
|---|---|---|
| B1 | 成功索赎（玩家俘 NPC） | 玩家为俘获方君主、原势力有金：`gold` 等额转移、被俘者按 §5.2 放人、`captive=null`、`office='none'`、一条 log（FR-1/2/4/5）。 |
| B2 | 无此俘虏 / personId 不存在 | `captive===null` 或人物不存在 → 原子拒绝、深度不变（FR-3）。 |
| B3 | 命令 `factionId` 非俘获方 | `command.factionId !== captive.byFactionId` → 拒绝（FR-2/3）。 |
| B4 | 俘获方为 NPC | 玩家不可对 NPC 俘获方执行 → 原子拒绝（FR-2、U3）。 |
| B5 | 玩家非该势力君主 | `actor.id !== owner.rulerPersonId` → 拒绝（FR-2）。 |
| B6 | 玩家非俘获方势力 | `actor.factionId !== command.factionId` → 拒绝（FR-2）。 |
| B7 | 原势力资源不足 | `gold < charisma × 10` → 整笔拒绝、无负资源、无部分转移（FR-4、U2）。 |
| B8 | 原势力不存在 / 为 `null` / 等于俘获方 | 无合法支付方 → 拒绝（FR-3、U8）。 |
| B9 | 届满当日/之后 | `dateOrdinal >= 届满序数` → 拒绝；不二次释放、不二次得金（FR-6、U4）。 |
| B10 | 释放目的地可达 | 迁往天数最少、并列 ID 字典序最小城；`factionId` 保持、`office='none'`（FR-5）。 |
| B11 | 无城/不可达 | 转浪人：`factionId=null`、`office='none'`、`cityId` 留俘获城、`clearFactionlessReferences` 满足 v23（FR-5）。 |
| B12 | 不恢复官职 | 索赎后 `office` 保持 `'none'`（FR-5，G10 U9）。 |
| B13 | 城市/势力其它字段 | 守军/人口/土地/城防/动员/归属/date/RNG 全不变（FR-7、用例 19）。 |
| B14 | 金额来源 | `charisma × 10` 从权威字段派生；UI 不写死；原势力入不敷出由模拟拒绝（FR-4/FR-9）。 |
| B15 | **与用例 18 区分** | NPC 俘玩家「缴纳赎金 `charisma × 20`、原势力库存支付、1399<1400 不可用」属专门分支 Out-of-Scope；MUST NOT 用本命令或 `× 20`/用例 18 断言索赎（§2.3/2.4、U2）。 |
| B16 | 非法引用/日期 | `captive.sinceDate` 非法或晚于 `state.date`、`cityId` 引用不存在 → 拒绝（FR-3）。 |
| B17 | 只读与确定性 | 渲染/读档/浏览地图不触发；相同状态+命令结果深度相等、不耗 RNG（FR-7）。 |
| B18 | 存档往返 | 索赎后序列化/反序列化通过 v23；零 version/字段/迁移变化（FR-10）。 |
| B19 | 单次处置 | 成功后 `captive=null`，再次提交按 B2 拒绝，不二次得金/放人（FR-3/§2.4）。 |
| B20 | 跨月跨年届满 | `sinceDate=196-12-20` → 197-01-19 届满后拒绝；用序数非 `day+30`（FR-6）。 |
| B21 | 记忆/log | 仅一条 log 与（按 U5）一条复用 `'release'` 记忆；不新增 `eventType`/通知（FR-8）。 |

---

## 8. 文档联动（Developer 实现阶段义务，Designer 本轮不改）

按 `docs/README.md` §6 同步下列文件；每份改后 MUST 按该文档 §4 通读自检一次：

| 文档 | 须同步内容 |
|---|---|
| `docs/implementation/02_rule_map.md` | `R-MIL-006`（`:95`）补记「§5.3:142 索赎单一命令已实现（零字段/版本变更，复用 G10 释放口径）」；MUST NOT 因本切片把登用/处斩、NPC 俘玩家专门分支、整条 `R-MIL-006` 或 `21.06` 标完成。 |
| `docs/tasks/21_remaining_gaps.md` | `21.06`（`:34`）完成条件补记「仅索赎切片完成；整条 21.06 与其余处置（登用/处斩）、NPC 俘玩家专门分支、全面资格联动、俘虏事件记忆仍待」；其它子任务一律保持。 |
| `docs/implementation/03_data_contract.md` | 无需改字段/版本/迁移/加载校验结构；登记「索赎命令消费 v23 `captive` 与 `resources.gold`，零 schema 变化」。 |
| `docs/implementation/01_architecture.md` | 在命令清单登记 `ransom-captive` 与「复用 G10 释放口径 / §5.2 helper」；不改架构、版本、字段表结构。 |
| `docs/design/02_ui.md` / `04_actions.md` / `05_flows.md` | 按既有 `UI-MIL-004`/`A-MIL-004`/`F-MIL-001` 行登记索赎入口一致性；登记 `A-MIL-005`/`pay-ransom` 仍 Out-of-Scope；MUST NOT 创设新玩法或新数值。 |
| `docs/tasks/18_document_numeric_sources.md` | 承 §2.4.12（G10 先例）新增一小节「索赎单一处置切片（21.06）的推断知悉项」：登记 `[状态: 推断]` 的「规则明文但属推断落地」——§5.3:142 倍率 `× 10` 精确但支付方未明示、是否写人物记忆、UI 承载均为落地解释；`charisma × 20` 缴纳赎金属 `:144` 专门分支且 Out-of-Scope；附 `[来源]`/`[依据]`/局限，**不改 `docs/rules/**` 正文**。 |
| `docs/rules/**` | **不改正文**（唯一权威）。任何落地歧义按 §11 由 Orchestrator 裁定，MUST NOT 由 Developer 自行改写规则。 |

---

## 9. 验收标准与具体测试用例

> 各用例 MUST 调用真实运行链：`tests/liubiao196.test.ts` 用 `applyLiubiao196Command`（含 `advance-day` 触发 `resolveCampaigns` 与届满释放），UI 用 `tests/liubiao196-ui.test.tsx` 既有 dispatch 路径，E2E 用 `e2e/mvp.spec.ts`。状态/金额预期唯一依据为 §5.3:142、§5.2、§7 用例 15/17/19 与 U2 裁定，不构成新规则来源。

### 9.1 验收标准（AC-*，逐条可判定）

| AC | 验收项 |
|---|---|
| AC-1 | 新增单一 `ransom-captive` 命令，字段 `{type, factionId, personId}`，经既有分派/包装处理（FR-1、U1）。 |
| AC-2 | 仅俘获方君主且玩家可操作势力可发起；NPC 俘获方/玩家非俘获方/非君主原子拒绝（FR-2、B3-B6）。 |
| AC-3 | 俘虏与引用合法性校验完整；非法引用/已释放/无俘虏原子拒绝（FR-3、B2/B8/B16/B19）。 |
| AC-4 | 金额 `charisma × 10` 从权威字段派生；按裁定资金流等额转移；原势力不足整笔拒绝且无负资源（FR-4、B7/B14）。 |
| AC-5 | 放人结果与 G10 释放同构：清 `captive`、迁 §5.2 目的地、无城浪人满足 v23、`office='none'` 不恢复（FR-5、B10-B12）。 |
| AC-6 | 届满当日/之后原子拒绝，不二次释放/得金；跨月跨年用序数（FR-6、B9/B20）。 |
| AC-7 | 原子/不变量：成功只改双方资源、被俘者字段、log 与既有记忆；失败深度不变、不耗天/RNG、确定性（FR-7、B13/B17）。 |
| AC-8 | log 一条、复用 `'release'` 记忆、不新增 `eventType`/通知 kind、不改 pause/战报（FR-8、B21）。 |
| AC-9 | UI 最小入口与金额预览从权威派生、不写死；权限不足禁用/拒绝；测试不用 `exact`（FR-9、B14）。 |
| AC-10 | 零 state schema/version/migration/校验结构变化；v23 整档通过（FR-10、B18）。 |
| AC-11 | 模拟/UI/E2E 覆盖成功与全部拒绝路径；E2E 不稳定如实标注不适用、不伪造（FR-11）。 |
| AC-12 | 文档联动完成；`R-MIL-006` 与 `21.06` 不误标整条完成；推断知悉项已登记；无 lint/spec-check；不修基线失败（§8、§10）。 |
| AC-13 | 与 NPC 俘玩家专门分支（`charisma × 20`、§7 用例 18）严格区分，不混用、不顶替（§2.3/2.4、B15）。 |

### 9.2 具体测试用例（TC-*，Given / When / Then）

| 用例 | 覆盖 | Given / When / Then（含精确状态断言） |
|---|---|---|
| **TC-1** 成功索赎与资金流 | AC-1/2/4/B1 | **Given** 玩家势力 `P` 为俘获方且玩家人物为 `P` 君主，被俘者 `G` 的 `captive.byFactionId=P`、`G.factionId=原势力 Q`、`Q.resources.gold >= G.charisma×10`，`Q` 另有可达城市 `D`；**When** 提交 `{type:'ransom-captive', factionId:P, personId:G}`；**Then** `P.gold += G.charisma×10`、`Q.gold -= G.charisma×10`，`G.captive===null`、`G.factionId===Q`、`G.cityId===D.id`、`G.office==='none'`，恰好一条索赎 log，其余字段深度不变。 |
| **TC-2** 权限拒绝：俘获方为 NPC | AC-2/B4 | **Given** `captive.byFactionId` 为 NPC 势力 `N`，玩家在别的势力；**When** 提交索赎；**Then** `fail` 拒绝，完整序列化状态（含 log/notifications/RNG/date）深度相等。 |
| **TC-3** 权限拒绝：非君主 / 非俘获方 | AC-2/B5/B6 | **Given** 玩家为 `P` 的非君主人物，或 `command.factionId !== captive.byFactionId`；**When** 提交；**Then** 原子拒绝、深度不变。 |
| **TC-4** 无俘虏/非法引用拒绝 | AC-3/B2/B16/B19 | **Given** 目标 `captive===null`（未俘/已释放/已索赎）或 `personId` 不存在或 `sinceDate` 非法/晚于当日；**When** 提交；**Then** 原子拒绝、深度不变、不二次得金。 |
| **TC-5** 原势力资源不足 | AC-4/B7 | **Given** `Q.resources.gold = G.charisma×10 - 1`；**When** 提交；**Then** 整笔拒绝，`P`/`Q` 资源不变且无负值，`G` 仍被俘，log 不变。 |
| **TC-6** 原势力不存在 | AC-3/B8/U8 | **Given** `G.factionId` 指向已被移除的势力（合法构造的边界夹具）；**When** 提交；**Then** 原子拒绝、无凭空入账。 |
| **TC-7** 放人同构：目的地可达 | AC-5/B10/B12 | **Given** `Q` 有可达城市 `D`（天数最少、并列 ID 最小）；**When** 索赎成功；**Then** `G` 的放人结果与 G10 `releaseExpiredCaptives` 对同一 `G` 的结果逐字段相等（除 log 文案），`office==='none'`。 |
| **TC-8** 放人同构：无城/不可达转浪人 | AC-5/B11 | **Given** `Q` 无控制城市或目的地不可达；**When** 索赎成功；**Then** `G.captive===null`、`G.factionId===null`、`G.office==='none'`、`G.cityId===俘获城.id`，无悬挂引用、通过 v23。 |
| **TC-9** 届满竞态 | AC-6/B9/B20 | **Given** `sinceDate=196-12-20` 的被俘者，推进到 197-01-19（届满日）及之后；**When** 提交索赎；**Then** 原子拒绝、不二次释放/得金；用序数验证非 `day+30`。 |
| **TC-10** 原子/不变量与确定性 | AC-7/B13/B17 | **Given** 完整状态快照（含 `rngState`/`date`/城市守军/资源/人口/城防/动员）；**When** 执行一次成功索赎与一次失败索赎；**Then** 成功仅按 TC-1 差异、失败深度相等；两次相同序列结果深度相等、不耗 RNG。 |
| **TC-11** log/记忆/通知 | AC-8/B21 | **Given** TC-1 场景；**When** 索赎成功；**Then** 恰好一条含金额 log，（按 U5）恰好一条复用 `'release'` 的 `personMemory`，`notifications`/`pause`/战报结构/记忆事件类型联合不变。 |
| **TC-12** 存档往返 | AC-10/B18 | **Given** TC-1 索赎后状态；**When** `serialize`/`deserialize`；**Then** 通过 v23（`:3215-3249`），零 version/字段/迁移变化，`G.captive===null` 保持。 |
| **TC-13** 单次处置 | AC-3/B19 | **Given** TC-1 已成功索赎的 `G`；**When** 再次提交同一命令；**Then** 按无俘虏拒绝、资源不再变动。 |
| **TC-14** 与用例 18 区分 | AC-13/B15 | **Given** 魅力 70 玩家人物被 NPC 俘获、原势力 1,399（§7 用例 18）；**When** 考察本切片索赎命令；**Then** 该场景属 Out-of-Scope，本命令 MUST NOT 对其执行，MUST NOT 用 `charisma×20`/用例 18 断言索赎金额或可用性。 |
| **TC-15** UI 最小入口 | AC-9/B14 | **Given** 玩家为俘获方君主且有被俘者、原势力有金；**When** 经既有 dispatch 路径渲染俘虏入口；**Then** 可见「索赎」按钮与 `charisma×10` 金额预览（来自权威状态、非写死），权限不足时禁用；**新增用例 MUST NOT 用 `exact`**。 |
| **TC-16** E2E（条件适用） | AC-11 | **Given** 既有 E2E 路径能稳定构造「玩家俘 NPC 且原势力有金」；**When** 经浏览器入口提交索赎；**Then** 可见放人结果与资源变动；若路径不稳定则标注「不适用」并说明，MUST NOT 伪造。 |

**验收总标准**：TC-1–TC-16 覆盖 §5.3:138/142/143/146、§5.2、§7 用例 15/17/18/19 的 In-Scope 部分与 U1–U9 落地口径；本任务完成 MUST NOT 被报告为整条 `R-MIL-006`、整条 `21.06`（含登用/处斩、NPC 俘玩家专门分支、全面资格联动、俘虏事件记忆）、`21.20` 或其它子任务完成。

---

## 10. 验证命令

仅使用 `package.json`（`:6-18`）中真实存在的脚本；`pretest`/`pretypecheck`/`prebuild`/`pretest:e2e` 会调用 `generate:domestic-development-params`，按既有约定执行：

- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run test:e2e`

四项均为实现完成门禁；涉及命令分派、资源结算、放人同构、届满竞态、存档往返与 UI 呈现，不得以仅通过类型检查替代。`npm run test:e2e` 按 U6/FR-11：若 E2E 路径不适用，Developer MUST 如实标注「不适用」及理由，不得声称通过或伪造。**项目无 `lint` 脚本，`docs/tasks/19_automatic_spec_checks.md` 的 `spec-check` 尚未实现，MUST NOT 假定、新增或声称这两类工具通过。** 当前基线为 `typecheck`/`build` Exit 0、`npm test` 283✓/0✗、E2E 35 passed；Developer MUST 记录实际退出码并 MUST NOT 借本切片修复或放宽既有基线。

---

## 11. 未决问题与 Orchestrator 裁定记录（U1–U9 已裁定）

> 以下 U1–U9 由 Designer 在 `Draft` 阶段登记，Orchestrator 于 2026-11-22 逐条裁定。裁定均为既有规则的可测落地解释，不改 `docs/rules/**`；Developer 必须按裁定实现。

- **U1 裁定（命令名与字段）→ 采纳。** 新增单一命令 `ransom-captive`，字段 `{ type: 'ransom-captive'; factionId: string; personId: string }`，`factionId` 为俘获方、`personId` 为被俘者；登记入 `Liubiao196Command` 与既有分派，不新增别名、不扩为四选一处置面板。
- **U2 裁定（金钱来源/去向）→ 采纳原势力支付、俘获方入账、不足整笔拒绝。** §5.3:142 明文「俘获方 MUST 获得 `charisma × 10` 金钱」但未写支付方；结合「索赎」语义、§5.2 释放回原势力、以及 §5.3:144 专门分支明确「由原势力库存支付」的同类口径，裁定为从被俘者所属原势力 `resources.gold` 扣除，转入俘获方；原势力不存在或金币不足时原子拒绝、不造负资源、不部分转移。此为 `[状态: 推断]` 落地解释，必须登记知悉项；**MUST NOT** 套用 §7 用例 18 / §5.3:144 的 `charisma × 20`「缴纳赎金」专门分支。
- **U3 裁定（权限）→ 严格俘获方君主。** `command.factionId` MUST 等于 `captive.byFactionId`，且玩家人物为该势力的 `rulerPersonId`；NPC 俘获方、玩家非俘获方或非君主一律原子拒绝。MUST NOT 允许同势力非君主代行。
- **U4 裁定（届满竞态）→ 届满优先、命令随后拒绝。** 沿用 G10 `advanceDay` 既有插入点：届满当日先自动释放，随后索赎因 `captive === null` 拒绝；不调整 G10 释放顺序、不二次释放/得金。
- **U5 裁定（记忆与日志）→ 写一条索赎 log + 复用 `release` 记忆。** 不新增 `eventType`；不重复写入与 G10 届满释放相同的第二条放人记忆；`21.20` 俘虏事件记忆仍待专项。
- **U6 裁定（UI 与 E2E）→ 最小入口。** 在既有人物详情/驻守人物列表（或既有俘虏处置入口，若存在）提供「索赎」按钮与 `charisma × 10` 金额预览，金额从权威状态派生、不写死，原势力金币不足时禁用并说明；无新顶层菜单/完整处置面板。若浏览器路径不稳定，E2E 可如实标 Not applicable，MUST NOT 伪造。
- **U7 裁定（推断态登记）→ 采纳。** 按 G10 先例在 `docs/tasks/18_document_numeric_sources.md` 承 §2.4.12 新增知悉项：`×10` 倍率精确但支付方/记忆/UI 承载为推断落地，`×20` 缴纳赎金属 Out-of-Scope 专门分支；不改规则正文、不宣称来源核验通过。
- **U8 裁定（原势力不存在）→ 原子拒绝。** 支付方势力不存在、`factionId=null` 或等于俘获方时无合法支付方，命令 MUST 拒绝；不得凭空造钱、不得从第三势力或玩家自有库存垫付。
- **U9 裁定（与暂停通知关系）→ 不触碰。** 索赎命令不新增、不自动关闭 `battle-complete` 通知，不改 pause 判定；玩家按既有 `acknowledge-notification` 自行确认。若未来要求索赎联动解除暂停，须另立规格并评估范围。

---

### 原始登记（Designer Draft，供追溯）

- **U1 命令名与字段形状。**

- **U1 命令名与字段形状。** 推荐：`ransom-captive`，字段 `{ type, factionId, personId }`（`factionId` = 俘获方，`personId` = 被俘者），登记入 `Liubiao196Command`。理由：与 `recall-campaign`/`appoint` 等既有命令形状一致、`A-MIL-004` 已登记 `dispose-captive` 概念，单一命令避免扩张为四选一处置面板。请裁定命令名与字段形状。
- **U2 金钱来源/去向。** 规则 §5.3:142 只写「俘获方 MUST 获得 `charisma × 10` 金钱」，**未明示支付方**。推荐：**从被俘者所属原势力 `resources.gold` 扣除，转入俘获方；原势力不足则整笔拒绝、状态不变、不制造负资源**。理由：「索赎」语义为向被俘者所属势力索取赎金；§5.2 释放即回原势力，支付方与回归对象一致；MUST NOT 与 §5.3:144 的 `charisma × 20` / 原势力库存支付 / 用例 18（1399<1400 不可用）混淆。请裁定支付方与不足时的处置。
- **U3 权限口径。** 推荐：俘获方势力君主且为玩家可操作势力可操作；`command.factionId` MUST 等于 `captive.byFactionId` 且玩家人物为该势力 `rulerPersonId`；NPC 俘获方不可由玩家执行、玩家非俘获方/非君主原子拒绝。理由：§5.3:138「由俘获方君主选择」+ `design/04_actions.md:134`「执行者：俘获方势力的君主」。请裁定是否允许非君主的玩家势力人物代行。
- **U4 届满竞态。** 推荐：届满日当天先由 `advanceDay`（`:2269`/`:2289`）自动释放，随后索赎命令因 `captive===null` 原子拒绝；同一 `advance-day` 内顺序以既有调用顺序为准，不调整 G10 插入点。请裁定同日提交命令的优先顺序与日志先后。
- **U5 是否写人物记忆。** 推荐：复用既有 `release` 事件（`recordPersonMemory:1356`、`eventType: 'release'`，`:50`）并追加一条含索赎金额的 log；**不新增 `eventType`**（如 `'ransom'`），避免同一放人产生重复记忆语义。理由：`21.20` 俘虏事件记忆仍待专项，本切片不扩记忆类型。请裁定是否只写 log 不写记忆，或新增专项事件（后者涉及 schema，需重订规格）。
- **U6 UI 范围。** 推荐：最小入口——俘虏列表/人物详情中「索赎」按钮与 `charisma × 10` 金额预览，金额从权威派生、不写死，无新顶层菜单；若无稳定俘虏列表路径，落在既有人物详情/驻守人物列表并记录理由。E2E 路径不稳定时标「不适用」，不得伪造。请裁定具体入口与是否要求 E2E。
- **U7 推断态登记。** 推荐：按 G10 先例在 `docs/tasks/18_document_numeric_sources.md` 承 §2.4.12 新增知悉项，登记 `[状态: 推断]`（§5.3 整段推断、`charisma × 10` 倍率精确但支付方未明示、记忆/UI 承载为落地解释、`charisma × 20` 属 Out-of-Scope 专门分支），**不改规则正文**。请裁定知悉项措辞范围。
- **U8 原势力已不存在的支付方。** Designer 新发现：推荐口径下原势力为支付方，若该势力已被消灭/`factionId=null`/等于俘获方，则无合法支付方。推荐原子拒绝、不凭空造钱、不从第三势力垫付。请裁定是否改为其它资金来源（若改需重订规格，可能涉及字段/规则冲突）。
- **U9 索赎与既有暂停通知的关系。** Designer 新发现：玩家俘获当日已有可 `acknowledge-notification` 关闭的 `battle-complete` 暂停通知（G10 U4）。推荐：索赎命令**不触碰既有通知与 pause 判定**，玩家自行确认；索赎不新增、不自动关闭通知。请裁定索赎是否应联动解除该暂停（若需要，须评估是否扩大范围并重订规格）。

---

## 12. Designer 通读自检与交付摘要

- **自检结论**：逐条核对 `04_military.md` §5.3 全段、§5.2、§7 用例 15/17/18/19，`design/04_actions.md` §5–§6、`design/02_ui.md` `UI-MIL-001`/`UI-MIL-004`、`design/05_flows.md`，`21_remaining_gaps.md:34`、`02_rule_map.md:95`、`18_document_numeric_sources.md` §2.4.12，G10 Approved 规格 `spec/captive-detention-21-06.md`，以及真实代码/UI 落点后，**规则正文之间未发现直接矛盾**；规格全部要求均为对既有规则的可测转写，未创设数值、未改写规则、未扩大范围。已按 `spec/README.md` Required contents 覆盖 Title / 状态 `Draft` / 来源需求 / 范围（含 Out-of-Scope）/ FR / 受影响模块（真实行号）/ 数据状态行为 / UI 行为 / 边界用例 / AC + Given-When-Then TC / 验证命令 / 未决问题。§2.4 与 §11 已显式区分 `charisma × 10` 索赎与 NPC 俘玩家 `charisma × 20` 缴纳赎金、给出支付方推荐与不足拒绝口径，并避免二次释放/二次得金与半实现状态。
- **状态**：`Approved`（Orchestrator 于 2026-11-22 显式批准，§11 裁定记录为权威；本行由 Designer 提交时历史状态更新）。
- **覆盖摘要**：
  - 功能需求 **12** 条（FR-1 ~ FR-12：命令新增、权限、引用合法性、金额与资金流、释放复用、届满竞态、原子与不变量、日志/记忆/通知、UI、零 schema 变更、测试覆盖、文档联动）；
  - 验收标准 **13** 条（AC-1 ~ AC-13）；
  - 具体测试用例 **16** 条（TC-1 ~ TC-16，Given/When/Then，含成功资金流、三类权限拒绝、非法引用、资源不足、原势力不存在、放人同构两种、届满竞态、原子/确定性、log/记忆、存档往返、单次处置、用例 18 区分、UI、条件 E2E）；
  - 边界用例 **21** 条（B1 ~ B21）。
- **未决问题**：U1（命令名/字段，推荐 `ransom-captive`/`{type,factionId,personId}`）、U2（金钱来源，推荐原势力扣款+俘获方入账+不足拒绝）、U3（权限，推荐俘获方君主且玩家可操作势力）、U4（届满竞态，推荐先自动释放后拒绝）、U5（人物记忆，推荐复用 `'release'` + 金额 log、不新增 eventType）、U6（UI 范围，推荐最小按钮/金额预览、E2E 可不适用）、U7（推断态登记，推荐按 G10 先例、不改规则）、U8（原势力不存在，推荐原子拒绝）、U9（与暂停通知关系，推荐不触碰）；裁定前保持 `Draft`。
- **文档联动义务**：已在 §8 列出 Developer 实现阶段须同步的 7 类文档；明确 `docs/rules/**` 不改正文、`R-MIL-006`/`21.06` 不得误标整条完成、`18_document_numeric_sources.md` 登记 `[状态: 推断]` 知悉项、与用例 18 专门分支严格区分。
- **交付物**：仅本文件 `spec/ransom-captive-21-06.md`；未修改其它任何文件。
