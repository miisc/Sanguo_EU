# 处斩被俘者（单一处置）· Gap 21.06 / §5.3:141 任务实现规格

- **状态：`Approved`**（Orchestrator 于 2026-11-24 以「全部连续推进」新指令显式授权本切片并指示产出 Approved 规格；§11 已登记 U1–U11 裁定记录，裁定为既有规则的落地解释，不改规则正文）。
- **来源需求：**本次自主开发循环的 Designer 切片。缺口为 `docs/tasks/21_remaining_gaps.md:34` 子任务 `21.06`（被俘判定、处置、释放、登用、处斩与赎金）中**唯一剩余的单一「处斩」玩家处置命令**。前提：G8 v23 提供 `Person.captive` 与引用校验；G9 `clearFactionlessReferences` 与 §5.2 撤离 helper 已落地；G10 §5.3 被俘判定/释放/30 日届满一般释放（Approved `spec/captive-detention-21-06.md`）；G11 索赎单一命令（Approved `spec/ransom-captive-21-06.md`，`charisma × 10`）；G12 登用单一命令（Approved `spec/draft-captive-21-06.md`，忠诚 60、原君主好感 −40）均已落地。G10/G11/G12 已明确把处斩划为 Out-of-Scope 并给出补齐落点，本规格承接它们。本切片**零新字段、零 version、零迁移、零加载校验结构变更**。
- **任务性质：**把已确定的游戏规则转写为可测的任务规格。本规格**不创设、不改写游戏规则**；游戏行为唯一权威是 `docs/rules/04_military.md` §5.3（`:129-147`，整段 `[状态: 推断]`）、§7 用例 17（`:173`）/ 用例 18（`:174`）、`docs/rules/01_time.md` §1（`:22`）、`docs/rules/08_character.md` §5（`:77-91`）/ §6（`:93-104`）、`docs/rules/06_npc.md` §9（`:123-135`）。动作/交互/流程既有形态见 `docs/design/04_actions.md` §5（`A-MIL-004`）、`docs/design/02_ui.md` `UI-MIL-004`（`:301`）、`docs/design/05_flows.md`。
- **追踪 ID：**`R-MIL-006`（`docs/implementation/02_rule_map.md:95`）；复用既有动作 `A-MIL-004`（处置俘虏 `dispose-captive`）、交互 `UI-MIL-004`（俘虏处置与赎金）、流程 `F-MIL-001`。本切片**不新增品类 ID**；新命令按 U1 登记为 `execute-captive`。
- **Designer 工具边界：**本轮 Designer 只创建/编辑本文件 `spec/execute-captive-21-06.md`；**不修改** `docs/`、`src/`、`tests/`、`e2e/`、`package.json`、其它 `spec/` 或任何状态文件；不委派；不实现代码或测试。
- **依赖前提（G8–G12 已就绪）：**`Liubiao196Captive:33` / `Liubiao196Person.captive:36`、v23 整档校验（`:3080` 起 `applyLiubiao196Command` 包装；反序列化校验段见 `:3746`）、`adjustPersonRelation:381-390`（`favor/trust` clamp 0–100）、`getLiubiaoPersonRelation:376-380`（`from===to` 返回 `{favor:100,trust:100}`）、`clearFactionlessReferences:1036-1053`（含 `:1037-1041` 在途出征「§5 停止并报告」throw 口径）、`recordPersonMemory:1584-1586` / `recordPersonMemories:1540-1582`（`eventType` 含 `'execution'`，importance 2，source/序号/裁剪口径已实现）、`resolvePersonDeaths:1895-1977`（§5 死亡原子收尾与 §6 君主继承）、G10 `releaseCaptiveCore`（约 `:1073-1101`）、G11 `getLiubiao196RansomPreview:1148` / `ransomCaptive`、G12 `getLiubiao196DraftPreview:1238` / `draftCaptive`（`:1224` `DRAFT_FAVOR_DELTA=-40`）均已实现。本切片只消费上述既有结构与 helper；若实现中发现确需字段/version/校验变更，MUST 停止并报告 Orchestrator。

---

## 1. 权威来源与当前边界

### 1.1 逐条规则锚点（仅引用，不改写）

| 规则锚点 | 本切片对应要求 |
|---|---|
| `docs/rules/04_military.md` §5.3:131 | 整段 `[状态: 推断]`；按 G10/G11/G12 先例落地，登记「规则明文但属推断落地」知悉项（U11、§8），不改规则正文。 |
| §5.3:138 | 处置 MUST 由**俘获方君主**在执行处置时选择且只选一次，四种之一；本切片只实现其中第三种「处斩」（FR-1/FR-2/FR-7）。 |
| §5.3:141 | **处斩**：人物 MUST 死亡、死亡来源记为俘虏处斩（`rules/01_time.md` §1）；原势力其余存活人物对俘获方君主好感 MUST 各减 10（FR-4/FR-5、U3/U5）。 |
| §5.3:143 | 处置 MUST 在被俘日起 30 日内完成；届满日 = 被俘日 + 30 日；一般届满未处置自动按「释放」结算（G10 已实现）；届满当日或之后处斩命令 MUST 拒绝（FR-7）。 |
| §5.3:144-145 | NPC 俘玩家专门分支（缴纳赎金 `charisma × 20`、届满 NPC 索赎/处斩、专门暂停）整体 Out-of-Scope（§2.3）；MUST NOT 用本切片处斩命令顶替该分支，MUST NOT 用用例 18 断言本命令。 |
| §5.3:146 | 处置 MUST 在命令提交的同一步原子完成；MUST NOT 改变俘获城固定守军、可调守军、人口、土地、城防或动员比例（FR-8）。 |
| §5.3:147 | 君主被俘不触发继承；**君主被处斩时 MUST 按 `rules/08_character.md` §6 立即确定新君主**（FR-4/FR-7、U7）；本切片不改 `playerPersonId`，玩家人物被处斩属 NPC 俘玩家专门分支 Out-of-Scope（U11）。 |
| `01_time.md` §1:22 | 死亡 MUST 只来自四种来源，含 `04_military.md` §5.3 俘虏处斩；本切片通过处斩命令 + 处斩 log + `execution` 记忆表达该来源（现有 state 无独立死亡来源字段，U3）。 |
| `08_character.md` §5:79-91 | 死亡来源合法；死亡 MUST 在同一步原子完成状态=已故、记录死亡日期、解除官职、取消在途调动；在途出征主/副将按 §5 item 4/5 处理；若为君主按 §6 立即确定新君主；死亡时被俘 MUST 同时清 captive；家庭收尾、关系保留（FR-4/FR-6/FR-7）。 |
| `08_character.md` §6:93-104 | 君主死亡的继承顺序与忠诚 −10（非指定继承人即位时）；新君主继承势力属性、指定继承人置空、无存活人物成无君主势力（FR-7、U7；由既有 `resolvePersonDeaths` 承担）。 |
| `06_npc.md` §9:127-135 | `execution` 是合法 `eventType`；`importance` MUST 为 2（处斩属死亡/处斩类）；`source` 取 `witnessed`/`visible`/`public`；序号从观察者 `nextMemorySequence` 分配、裁剪保留 100 条、不消耗 RNG；关系数值先按原规则结算，记忆只记录结果（FR-9、U8）。 |
| §7 用例 17（`:173`） | 处斩使人物死亡并使原势力其余存活人物对俘获方君主好感各减 10（FR-4/FR-5）；一般届满释放与专门分支隔离由 G10 负责，本切片只做届满命令拒绝（FR-7）。 |
| §7 用例 18（`:174`） | 魅力 70 玩家人物被俘赎金 1,400、原势力 1,399 不可用、届满金钱 < 700 处斩——整条属 NPC 俘玩家专门分支 Out-of-Scope（§2.3、TC-17），MUST NOT 用于本命令。 |
| `design/04_actions.md` §5 | `A-MIL-004`：执行者为俘获方势力君主，处置含「处斩」（死亡），拒绝为无权限/非本方俘获/已处置/期限已满（FR-1/FR-2/FR-7）。 |
| `design/02_ui.md` `:301`、`src/Liubiao196.tsx:1305-1326` | `UI-MIL-004` 俘虏处置最小入口已在被俘条目内实现索赎（`:1305-1314`）与登用（`:1317-1326`）；本切片在其旁加「处斩」按钮与效果预览（FR-10、U9）。 |
| `01_time.md` §7.1、§2 | 玩家关联通知暂停与公历日历（跨月跨年）用于 30 日届满判定（FR-7）。 |
| `03_data_contract.md` §2.8 / §6.4 | v23 `captive`/死亡字段与整档校验已就绪；本切片消费字段、零 schema 变化（FR-11）。 |

### 1.2 通读冲突检查与关键代码事实

- Designer 逐条核对 §5.3 全段、§7 用例 17/18、`01_time.md` §1、`08_character.md` §5/§6、`06_npc.md` §9、`design/04_actions.md` §5、`design/02_ui.md` `UI-MIL-004`、`21_remaining_gaps.md:34`、`02_rule_map.md:95`，以及 G10/G11/G12 Approved 规格与真实代码落点后，**规则正文之间未发现直接矛盾**；本规格全部要求均为对既有规则的可测转写，未创设数值、未改写规则、未扩大范围。
- 需在 `Approved` 阶段随规格登记 11 项落地/边界裁定（U1–U11，见 §11）；裁定均为既有规则的可测落地解释。若后续实现发现与 `docs/rules/**` 正文冲突，MUST 报告 Orchestrator 并由 Designer 重订规格。
- 关键代码事实（只读核对，Developer 实现时以源码为准）：
  - 命令联合 `Liubiao196Command` 位于 `src/simulation/liubiao196.ts:192-220`，索赎在 `:213`、登用在 `:215`；新增 `execute-captive` 属**类型层命令登记**，非 state schema/version/迁移变化。`applyLiubiao196CommandCore` 在 `:2566`（顺序 `if (command.type === ...) return ...` 分派），包装 `applyLiubiao196Command` 在 `:3080` 统一做日志裁剪与情报刷新，新命令 MUST 经该包装。`fail` 在 `:372`、`person` 在 `:375`、`faction` 在 `:373`。
  - 人物类型 `Liubiao196Person:34-46`：`status: 'alive' | 'deceased'`、`deathDate: Liubiao196Date | null`、`deathYear: number | null`、`successorId`、`captive`、`office`、`cityId`、`factionId`、`charisma`、`loyalty`、`nextMemorySequence`。**不存在 `deathReason` 字段**；既有死亡写入仅写 `deathDate`/`status`/`office`/`captive`（见 `:1921`），`deathYear` 保留传记值不写（U3/U4）。
  - 死亡收尾 `resolvePersonDeaths:1895-1977`：以 `status==='alive' && deathDate && dateOrdinal(deathDate) <= dateOrdinal(state.date)` 识别死亡（`:1896`），在同一步写 `status='deceased'`、`deathDate`、`office='none'`、`captive=null`（`:1921`），按 §6 选继承人（`:1902-1916`）并在君主死亡时写 `factions[].rulerPersonId`/`name`/`designatedHeirPersonId`、顶层 `rulerPersonId`/`designatedHeirPersonId`（`:1965-1971`）、非指定继承人即位时其余存活人物忠诚 −10（`:1922-1924`）、玩家死亡时生成 `succession-choice` 暂停通知（`:1955-1957`）、在途出征主/副将按 §5 item 4/5 处理（`:1952-1954`）、`personTransfers` 清理（`:1964`）、写 `death`(+`succession`) 记忆（`:1945-1951`）。处斩 MUST 复用该函数，MUST NOT 复制第二套死亡逻辑（U4/U7）。
  - 在途引用守卫 `clearFactionlessReferences:1036-1053`：若撤离者仍被在途出征主/副将引用则 `throw '§5 停止并报告：…'`（`:1037-1041`），并清理势力君主/继承人、顶层继承人、`personTransfers`、`rulerAmbitions`（`:1042-1052`）。本切片对该守卫的采纳范围按 U6 裁定。
  - 好感写入 `adjustPersonRelation:381-390`（缺省 `{favor:50,trust:50}`、`favor/trust` 分别 clamp 0–100）；`getLiubiaoPersonRelation:376-380`（`from===to` 返回 `{favor:100,trust:100}`）。处斩好感 −10 MUST 用该 helper（FR-5）。
  - 记忆 `Liubiao196PersonMemory.eventType:50` **已含 `'execution'`**；`recordPersonMemories:1540-1582` 对 `execution` 赋 importance 2（`:1545`），按 `actor/target/同城/视野` 推导 `source`（`:1550-1555`），按观察者分配序号、裁剪至 100 条（`:1561-1580`）；`recordPersonMemory:1584-1586` 为单事件包装。G11/G12 用 `cityId:null` 最小化观察者（`:1215`/`:1326`）；处斩按 U8 裁定取俘获城为 `cityId`，不新增 `eventType`/通知 kind。
  - 被俘判定产出（G10）写 `captive = { byFactionId: 俘获方, cityId: 俘获城, sinceDate: 当日 }` 且 `factionId` 保持原势力、`office='none'`；故处斩时 `captive.byFactionId` 为俘获方、`person.factionId` 为原势力。
  - UI 现状：索赎/登用最小入口在 `src/Liubiao196.tsx:1305-1326`（预览由模拟侧 `getLiubiao196RansomPreview:1148` / `getLiubiao196DraftPreview:1238` 派生、按钮 dispatch 对应命令）。处斩按钮 MUST 加在被俘条目旁，预览从权威状态派生、不写死；`tests/liubiao196-ui.test.tsx` 基线存在 `exact` 导致的 `TS2769`，新增用例 MUST NOT 用 `exact`。

---

## 2. 范围

### 2.1 In-Scope（本切片 MUST 完成）

仅 §5.3:141 的「处斩」单一处置命令及其权威后果，共 13 项硬要求：

1. **新增单一命令**（U1）：命令名 `execute-captive`，字段 `{ type, factionId, personId }`，登记入 `Liubiao196Command`，在 `applyLiubiao196CommandCore` 内处理并经 `applyLiubiao196Command` 包装（FR-1）。
2. **权限**：仅俘获方势力的君主且玩家可操作势力可发起——与 G11/G12 严格同构；NPC 俘获方或玩家非俘获方/非君主时原子拒绝（FR-2）。
3. **引用合法性**：被俘者存在、存活、`captive !== null`、`captive.byFactionId` 为俘获方、原势力存在且不等于俘获方、俘虏城/日期合法；目标结构性不可能是 `playerPersonId`（FR-3、U11）。
4. **处斩核心死亡处理**（§5.3:141、`01_time.md` §1、`08_character.md` §5）：被俘者 MUST 死亡，先标记 `deathDate = state.date` 再复用 `resolvePersonDeaths` 在同一步完成 §5 原子收尾（状态已故、死亡日期、解除官职、取消在途调动、清 captive、家庭收尾、在途主副将按 §5 item 4/5）；死亡来源通过处斩命令 + log + `execution` 记忆表达（FR-4、U3/U4）。
5. **好感 −10 逐对象**（§5.3:141、用例 17）：原势力**处斩后仍存活**的人物（含原势力君主，若存活且非被处斩者；含其他仍被俘但存活者；排除被处斩者本人与已故者）对俘获方君主 `favor − 10`、`trust` 不变，经 `adjustPersonRelation`、clamp 0–100（FR-5、U5）。
6. **引用闭包清理**：同一步清理被处斩者作为原势力君主/继承人、顶层继承人、`personTransfers`、`rulerAmbitions` 的指向（部分由 `resolvePersonDeaths` 承担，`rulerAmbitions` 需显式清理）；在途出征主/副将引用按 U6 前置 stop-and-report 守卫处理（FR-6）。
7. **君主被处斩的继承**（§5.3:147、`08_character.md` §6）：复用 `resolvePersonDeaths` 立即确定新君主；非君主被处斩不触发继承；不改 `playerPersonId`（FR-7、U7）。
8. **原子与不变量**：同一步完成；成功只改允许字段，失败深度不变；不改资源/城市数值/date/RNG/pause/通知结构/战报结构；确定性（FR-8）。
9. **日志与记忆**：一条含「处斩/俘虏处斩」来源的 log + 恰一条 `execution` 记忆（importance 2、source 按 `06_npc.md` §9、序号/裁剪复用既有函数），不新增 `eventType`/通知 kind（FR-9、U8）。
10. **最小 UI**：在 G11/G12 既有被俘条目加「处斩」按钮与效果预览（死亡、好感 −10 对象数、君主被处斩时新君主），从权威状态派生、不写死；无新顶层菜单/完整四选一面板（FR-10、U9）。
11. **零 schema/version/migration/校验结构变更**（FR-11）。
12. **测试覆盖**：模拟/UI 覆盖成功、各类拒绝、死亡字段、好感逐对象、引用闭包、君主继承、原子/确定性、存档往返 v23、与 G11 索赎/G12 登用/NPC 分支的区分断言；E2E 仅在路径稳定时加，否则如实标注不适用（FR-12）。
13. **文档联动**（FR-13，Developer 义务）：`R-MIL-006`/`21.06`/`21.05` 不得误标整条完成（§8）。

### 2.2 同步义务（Developer 实现阶段，Designer 本轮不改）

- 按 `docs/README.md` §6 联动登记受影响文档（§8）；`02_rule_map.md` 的 `R-MIL-006` 与 `21_remaining_gaps.md` 的 `21.06` 由 Developer 在实现且有测试覆盖后按各自三态规则更新，MUST NOT 误标整条完成。Designer 本轮不改任何文档。

### 2.3 Out-of-Scope / 硬边界（MUST NOT 越界，留后续切片）

- **NPC 俘玩家专门分支（§5.3:144-145、§7 用例 18、`A-MIL-005`/`pay-ransom`）整体排除**：缴纳赎金 `charisma × 20`、届满按 NPC 索赎/处斩（含用例 18「魅力 70 → 赎金 1,400、原势力 1,399 不可用、届满金钱 < 700 按处斩」）、专门暂停分支均 MUST NOT 实现。这是**下一个独立增量**，本切片 MUST NOT 用 `execute-captive` 顶替；用例 18 中的「处斩」是 NPC 分支结局，不是本命令。补齐落点：`21.06` 后续切片与 `21.20`。
- **全面资格联动**（21.13/21.17/21.18）：被俘期间限制、身份权限、家庭/野望/继承的全面消费者改造不属本切片；本切片只消费既有 `captive` 状态。
- **21.20 其余记忆写入**：本切片只写一条 `execution` 记忆，俘虏事件记忆专项仍待。
- **完整四选一处置面板**（释放/登用/处斩/索赎统一面板）：本切片只做单一命令与最小按钮，不承诺统一面板。
- **另外三种处置**：释放（§5.3:139，G10 届满口径）、索赎（:142，G11）、登用（:140，G12）的命令/UI 不重做；MUST NOT 写索赎资金流、登用忠诚 60/favor −40、放人迁城。
- **被俘判定/释放/届满主体的重做**：G10 已实现，本切片只作为已有 `captive` 状态的消费者；MUST NOT 改判定条件、自动释放逻辑、`advanceDay` 插入点。
- **不碰**：资源/城市数值（守军/人口/土地/城防/动员/归属）、date、RNG、pause 判定、通知结构、战报字段；MUST NOT 改 `playerPersonId`。
- **不改规则正文、生成器、schema、version、迁移、加载校验**；MUST NOT 新增玩法数值或死亡来源字段；不引入框架/状态机/EventBus。
- **不修复基线失败**：既有 UI `TS2769`/失败、E2E 历史失败一律保持；新增 UI 用例 MUST NOT 用 `exact`。

### 2.4 重要边界说明

- **死亡来源落地**：`01_time.md` §1 只限定四种合法来源，现有 state 无 `deathReason` 字段。处斩来源 MUST 通过「命令为 `execute-captive` + log 文案含『处斩/俘虏处斩』+ 一条 `eventType:'execution'` 记忆」表达；MUST NOT 新增字段（否则触发 schema/version/迁移/校验变更，Out-of-Scope）。登记 `[状态: 推断]` 知悉项（U3/U11）。
- **好感对象边界**：「原势力其余存活人物」= 处斩后 `factionId === originalFactionId && status === 'alive' && id !== target.id`。含其他仍被俘但存活者（规则只要求存活）、含原势力君主（若存活）；不含已故者、不含被处斩者本人、不含俘获方人物。MUST NOT 把 `08_character.md` §6 继承造成的**忠诚 −10**误算为处斩的**好感 −10**（二者可并存，互不替代，U5）。
- **玩家人物结构性排除**：权限要求执行者为俘获方君主（`actor.factionId === command.factionId`）且 FR-3 要求目标原势力 `originalFactionId !== command.factionId`，故 `command.personId` 不可能是 `state.playerPersonId`。玩家人物被处斩并进入 §7 接替属 NPC 俘玩家专门分支 Out-of-Scope（U11）。
- **届满优先**：`advanceDay` 已由 G10 在届满日自动释放；届满当日或之后提交处斩时目标 `captive === null`，MUST 原子拒绝；同一次 `advance-day` 内顺序由既有调用顺序保证，MUST NOT 调整 G10 插入点。
- **单次处置**：成功后被俘者已故且 `captive === null`，再次提交 MUST 因「无此俘虏/非存活」拒绝（FR-3/FR-7）；MUST NOT 二次处斩、二次改好感。

---

## 3. 受影响模块与依赖

> 以下落点为 Designer 起草阶段只读核对所得，用于定位，**不构成对 Developer 的额外授权**；实现以源码为准。

| 模块 / 依赖 | 位置（代码事实） | 本任务中的用途 |
|---|---|---|
| 命令联合登记 | `src/simulation/liubiao196.ts:192-220`（索赎 `:213`、登用 `:215`） | 新增 `execute-captive` 成员；类型层变更，非 state schema。 |
| 命令分派与包装 | `applyLiubiao196CommandCore:2566`；`applyLiubiao196Command:3080`；`fail:372` | 新增处斩分支；沿用 `fail` 与统一包装（日志裁剪 + 情报刷新）。 |
| 权限既有模式 | `person:375`、`faction:373`；G11/G12 君主判定（约 `:1165-1169` / `:1265` 附近） | 复用「玩家人物 = 俘获方君主」判定与拒绝语义（FR-2）。 |
| 字段类型 | `Liubiao196Captive:33`、`Person.captive:36`、`Person.status/deathDate/deathYear:37/:44`、`Person.factionId/cityId/office:35`、`Person.charisma/loyalty:43` | 写 `deathDate`、消费 `captive`/原势力；零新字段（FR-4/FR-11）。 |
| 死亡收尾 | `resolvePersonDeaths:1895-1977`（识别 `:1896`、写入 `:1921`、继承 `:1902-1971`、在途 `:1952-1954`、记忆 `:1945-1951`） | 复用完成 §5 原子死亡与 §6 君主继承；不复制第二套死亡逻辑（FR-4/FR-7）。 |
| 关系写入 | `adjustPersonRelation:381-390`、`getLiubiaoPersonRelation:376-380`、`clamp` | 原势力其余存活人物 → 俘获方君主 `favor −10`、`trust` 不变（FR-5）。 |
| 引用清理 helper | `clearFactionlessReferences:1036-1053`（在途 throw `:1037-1041`） | 在途主副将引用的 stop-and-report 守卫来源；闭包站点（FR-6、U6）。 |
| 记忆写入 | `Liubiao196PersonMemory.eventType:50`（含 `'execution'`）、`recordPersonMemory:1584-1586`、`recordPersonMemories:1540-1582` | 一条 `execution` 记忆；importance 2、source/序号/裁剪复用既有函数（FR-9、U8）。 |
| v23 整档校验 | `:3746`（eventType 联合）、反序列化校验段（约 `:3676` 起）与 `captive` 段 | 处斩结果 MUST 通过整档校验；零校验结构变化（FR-11）。 |
| G11/G12 模板 | `getLiubiao196RansomPreview:1148`、`getLiubiao196DraftPreview:1238`、`DRAFT_FAVOR_DELTA:1224` | 命令/预览/处理器同构模板（处斩预览为死亡与好感 −10 对象数）。 |
| G10 释放核心（仅用于区分） | `releaseCaptiveCore`（约 `:1073-1101`） | 处斩 MUST NOT 复用放人/迁城逻辑。 |
| 日期工具 | `addDays`、`dateOrdinal`、`isValidDate`（既有） | 30 日届满序数判定（FR-7）。 |
| UI 入口 | `src/Liubiao196.tsx:1305-1326`；`UI-MIL-004` `design/02_ui.md:301` | 在被俘条目加「处斩」按钮与效果预览（FR-10）。 |
| 测试入口 | `tests/liubiao196.test.ts`（`structuredClone`+`deepEqual` 先例）、`tests/liubiao196-ui.test.tsx`、`e2e/mvp.spec.ts` | 模拟/UI/E2E 覆盖 §9；真实链 `applyLiubiao196Command`/UI dispatch。 |
| 验证脚本 | `package.json:6-18`：`test`/`typecheck`/`build`/`test:e2e`（`pre*` 钩子生成开发参数）；无 `lint`、无 `spec-check` | 见 §10。 |

---

## 4. 功能需求（可测试，FR-*）

### FR-1 新增单一命令（U1）

- MUST 在 `Liubiao196Command`（`:192-220`）新增且仅新增一个成员：`Readonly<{ type: 'execute-captive'; factionId: string; personId: string }>`。`factionId` 表示俘获方势力，`personId` 表示被俘者。
- 新命令 MUST 在 `applyLiubiao196CommandCore`（`:2566`）内被分派处理，并经 `applyLiubiao196Command`（`:3080`）统一包装；MUST NOT 绕过日志裁剪或情报刷新。
- 命令字段缺失、类型错误或引用不存在实体时 MUST 以 `fail`（`:372`）拒绝，且 MUST NOT 改变任何状态。
- MUST NOT 新增第二个处斩类命令；MUST NOT 复用/改写 `pay-ransom`（Out-of-Scope）或 `ransom-captive`/`draft-captive`（G11/G12 已批准切片）。

### FR-2 权限口径（与 G11/G12 严格同构，U2）

- 执行者 MUST 为 `state.playerPersonId` 对应人物；该人物 MUST 为 `command.factionId` 对应势力的君主：`actor.factionId === command.factionId && command.factionId === owner.rulerPersonId && actor.id === owner.rulerPersonId`（`owner = faction(state, command.factionId)`）。
- 俘获方 MUST 为玩家可操作势力：`command.factionId === captive.byFactionId` 且该势力为当前玩家势力。若 `captive.byFactionId` 对应势力为 NPC（玩家不在该势力或该势力非玩家可操作），命令 MUST 原子拒绝。
- 玩家非俘获方、玩家非该势力君主、俘获方为 NPC 三类情形 MUST 原子拒绝、深度不变。
- MUST NOT 以「玩家人物恰好在某城」「相邻」等其它资格替代君主权限；MUST NOT 新造权限模型或放宽既有 `rulerPersonId` 判定。

### FR-3 俘虏与引用合法性

- `person(state, command.personId)` MUST 存在、`status === 'alive'`、`captive !== null`；被俘者 `captive.byFactionId` MUST 引用现存势力且等于 `command.factionId`（FR-2）。
- 原势力 `originalFactionId = 被俘者.factionId` MUST 非 `null`、引用现存势力，且 MUST NOT 等于 `command.factionId`；否则拒绝（目标结构性不可能是 `playerPersonId`，U11）。
- `captive.cityId` MUST 引用现存城市、`captive.sinceDate` MUST 合法（`isValidDate`）且不晚于 `state.date`；违反时 MUST 拒绝。
- 届满当日或之后（`dateOrdinal(state.date) >= dateOrdinal(addDays(captive.sinceDate, 30))`）MUST 原子拒绝；跨月/跨年/闰年 MUST 用 `addDays`/`dateOrdinal` 序数比较，MUST NOT 用 `day + 30` 朴素加法。
- 已释放、已索赎、已登用、已故、`captive === null` 者 MUST 原子拒绝；MUST NOT 二次处斩。

### FR-4 死亡处理与死亡字段（§5.3:141、`01_time.md` §1、`08_character.md` §5，U3/U4）

- 成功后 MUST 在同一命令步内：先把被处斩者 `deathDate` 标记为 `state.date`（保持 `status === 'alive'` 作为触发标记，与战死先例 `:1411-1422` 同构），再调用 `resolvePersonDeaths`（`:1895-1977`），由其原子完成：
  - `status = 'deceased'`、`deathDate` 落定、`office = 'none'`、`captive = null`；
  - 取消在途人物调动/自身移动，在途出征主/副将按 `08_character.md` §5 item 4/5 处理（主将死→副将升任，无副将→以主将有效统率 0 结算；副将死→置空）；
  - 家庭收尾（结束当前配偶/妾室关系，家庭履历记录死亡日期），人物关系记录保留；
  - 被俘状态清除。
- 死亡来源 MUST 记为「俘虏处斩」：`01_time.md` §1 只限定合法来源、现有 state 无 `deathReason` 字段，故来源通过 `execute-captive` 命令机制 + 一条含「处斩/俘虏处斩」的 log + 一条 `eventType:'execution'` 记忆表达（FR-9）；MUST NOT 新增 `deathReason`/其它死亡来源字段，MUST NOT 写 `deathYear`（既有死亡处理不写，保留传记值）。
- MUST NOT 复制第二套死亡写入逻辑、MUST NOT 绕过 `resolvePersonDeaths`；若该函数既有不变量无法满足，MUST 停止并报告 Orchestrator。

### FR-5 好感 −10 逐对象（§5.3:141、用例 17，U5）

- 成功后 MUST 对「原势力其余存活人物」逐对象写入「该人物 → 俘获方君主（`owner.rulerPersonId`）」关系：`favor − 10`、`trust` 不变；用 `adjustPersonRelation(state.personRelations, fromId, capturingLordId, -10, 0)`（`:381-390`），`favor`/`trust` 经 clamp 0–100；缺省关系按 `{favor:50,trust:50}` 起点（即 50 → 40）。
- 对象集合 MUST 为处斩后的 `persons.filter(p => p.factionId === originalFactionId && p.status === 'alive' && p.id !== target.id)`；含原势力君主（若存活）、含其他仍被俘但存活者；不含已故者、不含被处斩者本人、不含俘获方人物。
- MUST NOT 施加 `trust` 变化、MUST NOT 新增好感数值来源、MUST NOT 改 clamp 边界；MUST NOT 把 `08_character.md` §6 继承的忠诚 −10 混入本好感变更（FR-7）。
- 若 `fromId === capturingLordId`（理论不可能，俘获方君主不属原势力），按 `getLiubiaoPersonRelation` 自关系语义跳过该对象，MUST NOT 写自关系。

### FR-6 引用闭包清理（U6）

- 成功后 MUST 在同一步使结果通过 v23 整档校验，清理被处斩者作为以下角色的指向：
  - 原势力 `factions[].rulerPersonId`（被处斩者为君主时由 `resolvePersonDeaths:1965-1971` 写继任者或 `null`）；
  - 原势力 `factions[].designatedHeirPersonId` 与顶层 `designatedHeirPersonId`（由 `resolvePersonDeaths:1968/:1971` 清理）；
  - `personTransfers` 中 `personId === target.id` 的记录（由 `resolvePersonDeaths:1964` 移除）；
  - `rulerAmbitions` 中 `holderPersonId === target.id` 的记录——`resolvePersonDeaths` 未处理，本命令 MUST 显式移除（参照 `clearFactionlessReferences:1051`）。
- 若 `campaigns` 中存在 `commanderId === target.id` 或 `deputyId === target.id` 的在途出征，MUST 按 U6 前置守卫「§5 停止并报告」整笔原子拒绝（throw，状态深度不变），MUST NOT 静默删改出征、MUST NOT 在拒绝路径进入死亡收尾。
- MUST NOT 改其它势力、其它人物的引用；MUST NOT 改 `playerPersonId` 或顶层 `rulerPersonId`（除被处斩者为君主且为 `state.rulerPersonId` 时由既有 §6 逻辑按规则写入）；MUST NOT 放宽/绕过 v23 校验。

### FR-7 君主被处斩的继承（§5.3:147、`08_character.md` §6，U7）

- 若被处斩者为其原势力君主（`originalFaction.rulerPersonId === target.id`），MUST 由 `resolvePersonDeaths` 按 §6 **立即确定新君主**（继承顺序与忠诚 −10 按既有实现 `:1902-1924`），并写 `factions[].rulerPersonId`/显示名/`designatedHeirPersonId`、顶层引用；MUST NOT 留下无君主引用或悬挂指向。
- 被处斩者非君主时 MUST NOT 触发 §6 继承、MUST NOT 改任何势力君主引用。
- MUST NOT 改 `playerPersonId`：本命令结构性不能以玩家人物为目标（FR-3/U11）；若实现发现异常夹具使目标恰为 `playerPersonId`，MUST 原子拒绝并报告，MUST NOT 触发 §7 玩家接替（该情形属 NPC 俘玩家专门分支 Out-of-Scope）。

### FR-8 原子与不变量（§5.3:146、用例 19）

- 命令 MUST 在提交的同一步原子完成；失败路径 MUST 深度不变（含 `log`、`personMemories`、`personRelations`、`notifications`、`rngState`、`date`、`campaigns`）。
- 成功时状态差异 MUST 且仅 MUST 包含：被处斩者死亡相关字段（`status`/`deathDate`/`office`/`captive`）、FR-5 指定的好感 `favor`、FR-6 必要引用清理、FR-7 必要继承写入（含规则规定的忠诚 −10 与继任通知，若适用）、一条处斩 log、一条 `execution` 人物记忆。其余一切字段逐项深度相等。
- MUST NOT 改 `date`、`rngState`、任何城市字段（守军/人口/土地/城防/动员/归属）、任何势力 `resources`、其它人物字段（除好感/继承规则规定者）、`notifications` 结构（除 §7 继任通知）、pause 判定、战报结构、`version`、迁移或加载校验结构。
- 相同初始状态 + 相同命令 MUST 产生深度相等状态；读取战报/渲染 UI/浏览地图 MUST NOT 触发处斩。

### FR-9 日志与记忆（U8）

- 成功 MUST 追加且仅追加一条 `log`，内容包含：被处斩者名、原势力名、俘获方名、「处斩/俘虏处斩」来源事实、好感 −10 的对象范围；君主被处斩时按 `resolvePersonDeaths` 既有 title 记录继位事实。文案取自模拟结算结果，UI MUST NOT 重复计算。
- MUST 复用 `recordPersonMemory`（`:1584-1586`）与既有 `eventType: 'execution'`（`:50`）写**恰一条**处斩记忆；`importance = 2`（`:1545`）；`source` 按 `06_npc.md` §9 由 `recordPersonMemories` 派生（行动参与者 `witnessed`、视野发现 `visible`、公开通知 `public`）；序号从观察者 `nextMemorySequence` 分配、裁剪复用既有 100 条口径；MUST NOT 新增 `eventType`、MUST NOT 手工改序号或裁剪结果。
- `cityId` 取俘获城（`captive.cityId`，处斩发生地）；MUST NOT 显式 `source:'public'`（避免扩大观察者至 §9 允许范围之外）。
- `resolvePersonDeaths` 自带的 `death`（及君主继位时 `succession`）记忆属既有死亡处理，MUST NOT 因此再写第二条 `execution` 记忆；二者语义不同，不算重复。
- MUST NOT 新增 `Liubiao196Notification.kind`、MUST NOT 新增暂停通知、MUST NOT 改 `isLiubiao196PlayerNotification` 或 pause 判定（§7 继任通知除外，由既有函数生成）、MUST NOT 扩 `Liubiao196BattleReport`。

### FR-10 UI 行为（U9）

- MUST 在既有被俘条目（`src/Liubiao196.tsx:1305-1326`，索赎 `:1305-1314`、登用 `:1317-1326` 旁）提供最小「处斩」入口：一个按钮 + 效果预览；无新顶层菜单、无新组件品类、无完整四选一处置面板。
- 效果预览 MUST 从权威状态派生（推荐新增模拟侧 `getLiubiao196ExecutePreview(state, factionId, personId)`，与 G11/G12 预览同构），显示：目标将死亡、原势力其余存活人物对俘获方君主好感各 −10（对象数/当前→结果）、若目标为原势力君主则显示继位提示；MUST NOT 写死数值、MUST NOT 在 UI 复制公式或关系计算。
- 无权限（非俘获方君主/NPC 俘获方）、无俘虏、已届满/已释放/已处置、在途出征引用目标等情形 MUST 禁用入口或提交后按 FR-8 原子拒绝；UI MUST NOT 绕过模拟权限检查。
- UI 测试 MUST 用 `tests/liubiao196-ui.test.tsx` 既有 dispatch 路径，**新增用例 MUST NOT 用 `exact`**（基线 `TS2769` 保持不修）。

### FR-11 零 schema/version/migration/校验结构变更

- 只扩展 `Liubiao196Command` 联合类型（类型层命令登记）；MUST NOT 新增/删除/重命名 state 字段，MUST NOT 改 `version`、22→23 迁移或加载校验结构。
- `captive`/`status`/`deathDate`/`office`/关系 `favor`/引用字段均为既有字段的写值或既有函数写入；若确需字段变更 MUST 停止并报告 Orchestrator。

### FR-12 测试覆盖（§9）

- `tests/liubiao196.test.ts` MUST 覆盖：成功处斩（死亡字段、好感 −10 逐对象、log/记忆）、三类权限拒绝、无俘虏/非法引用/届满拒绝、单次处置、君主被处斩的 §6 继承、引用闭包（君主/继承人/顶层/`personTransfers`/`rulerAmbitions`）、在途出征 stop-and-report、原子/确定性、存档往返 v23、与 G11 索赎/G12 登用/NPC 俘玩家分支的区分断言（TC-15/TC-16/TC-17）。
- `tests/liubiao196-ui.test.tsx` MUST 用既有 dispatch/`advance-day` 路径断言按钮与效果预览（**不用 `exact`**）。
- E2E：仅当既有路径可稳定构造「玩家俘 NPC 且未届满」场景时加浏览器用例，否则如实标注「不适用」并说明理由；MUST NOT 伪造 E2E 证据。

### FR-13 文档联动（§8，Developer 实现阶段义务）

- Designer 本轮不改文档；Developer MUST 按 §8 表同步受影响文档，且 `docs/rules/**` 不改正文、`R-MIL-006`/`21.06` 不得误标整条完成、`18_document_numeric_sources.md` 登记 `[状态: 推断]` 知悉项。

---

## 5. 数据 / 状态行为

- **零 state schema 变更、零 version 变更、零迁移变更、零加载校验结构变更。** 唯一类型层变化为命令联合新增成员（FR-1）。
- **对 `persons` 的影响**：被处斩者由 `resolvePersonDeaths` 写 `status='deceased'`、`deathDate`、`office='none'`、`captive=null` 及家庭收尾；原势力其余存活人物按 FR-5 各写一条 →俘获方君主的 `favor −10`（`trust` 不变）；其余人物字段逐项深度不变（继承规则规定的忠诚 −10 除外）。
- **对 `personRelations` 的影响**：FR-5 逐对象写入；无既有关系时按缺省 `{favor:50,trust:50}` 起点新增一条关系。
- **对 `factions` / 全局引用的影响**：仅 FR-6 列举的必要清理、FR-7 君主继位写入；出征引用按 U6 前置守卫；MUST NOT 改任何势力 `resources`、`playerPersonId`（除既有 §6 规则写入顶层引用）。
- **对 `cities` 的影响**：无。俘获城守军/人口/土地/城防/动员/归属均不变（§5.3:146、用例 19）。
- **对 `log`/`personMemories`/`notifications` 的影响**：一条处斩 log；一条 `execution` 记忆（importance 2）；`resolvePersonDeaths` 自带死亡/继位记忆与继位通知仍按既有规则；其余 `notifications`/pause/战报结构不变。
- **对 `rngState`/`date` 的影响**：全程不变；命令不耗天、不消耗 RNG。
- **失败/边界原子性**：任一前置条件不满足（含 U6 在途引用守卫）均以 `fail`/throw 拒绝，状态深度不变；不追加 log/记忆/关系变更/通知，不耗天/RNG。
- **存档往返**：处斩后 `serialize`/`deserialize` 必须通过 v23 整档校验；零 version/字段/迁移变化。

---

## 6. UI 行为

- **最小入口（U9）**：在既有人物详情/驻守人物列表的被俘者条目（索赎/登用入口 `src/Liubiao196.tsx:1305-1326` 旁）提供「处斩」按钮与效果预览；复用既有 dispatch，无新顶层菜单、无新组件品类。若当前无稳定俘虏列表路径，Developer MUST 在最小人物详情/驻守人物列表落点实现并在 U9 记录理由；不得扩张为完整四选一处置面板。
- **效果预览**：显示目标将死亡、原势力其余存活人物对俘获方君主好感各 −10（对象数/当前→结果）、目标为原势力君主时显示继位提示；全部从权威状态派生（推荐 `getLiubiao196ExecutePreview`，与 G11/G12 预览同构），不写死、不复制公式或关系计算。
- **权限可见性**：非俘获方君主、NPC 俘获方、无俘虏、已届满/已释放/已处置、在途出征引用目标时按钮禁用或提交后原子拒绝；UI MUST NOT 绕过模拟侧权限检查。
- **测试**：`tests/liubiao196-ui.test.tsx` 既有 dispatch 路径；**新增用例 MUST NOT 用 `exact`**。
- **Not applicable 说明**：完整四选一处置面板、NPC 俘玩家「缴纳赎金」界面、新顶层菜单、死亡动画/专页均不属本任务；E2E 按 FR-12 如实标注适用/不适用。

---

## 7. 边界用例

| 编号 | 边界 | MUST / MUST NOT 判定 |
|---|---|---|
| B1 | 成功处斩（玩家俘 NPC，非君主） | 玩家为俘获方君主、目标合法：`status='deceased'`、`deathDate`=当日、`office='none'`、`captive=null`；原势力其余存活人物好感各 −10；一条处斩 log + 一条 `execution` 记忆（FR-1/2/4/5/9）。 |
| B2 | 俘获方为 NPC | 玩家不可对 NPC 俘获方执行 → 原子拒绝、深度不变（FR-2）。 |
| B3 | 非君主 / 非俘获方 | `actor.id !== owner.rulerPersonId` 或 `command.factionId !== captive.byFactionId` → 拒绝（FR-2）。 |
| B4 | 无此俘虏 / personId 不存在 | `captive===null`（未俘/已释放/已索赎/已登用）或人物不存在 → 原子拒绝（FR-3）。 |
| B5 | 届满当日/之后 | `dateOrdinal >= 届满序数` → 原子拒绝、不二次处斩；跨月跨年用序数（FR-3）。 |
| B6 | 单次处置 | 成功后目标已故且 `captive=null`，再次提交按 B4 拒绝（FR-3/FR-7）。 |
| B7 | 好感 −10 对象与 clamp | 含原势力君主（若存活）与其他仍存活/仍被俘者，排除已故者与被处斩者；缺省 50→40，`favor=5`→0 clamp，`trust` 不变（FR-5、U5）。 |
| B8 | 被处斩者为原势力君主 | 立即按 §6 确定新君主（复用 `resolvePersonDeaths`），继位忠诚 −10 与处斩好感 −10 并存且互不替代；不改 `playerPersonId`；通过 v23（FR-7、U7）。 |
| B9 | 被处斩者非君主 | 不触发 §6 继承、不改势力君主引用（FR-7）。 |
| B10 | 引用闭包：君主/继承人/顶层 | 原势力君主/继承人与顶层继承人的指向按既有死亡收尾清理，通过 v23（FR-6）。 |
| B11 | 引用闭包：在途/野望 | `personTransfers` 由死亡收尾移除；`rulerAmbitions` 由本命令显式移除（FR-6）。 |
| B12 | 在途出征主/副将引用目标 | 按 §5 停止并报告（throw）、整笔原子拒绝、状态深度不变、出征未删改（FR-6、U6）。 |
| B13 | 玩家人物不可能为目标 | 权限 + FR-3 结构性排除；异常夹具 MUST 拒绝，MUST NOT 触发 §7 玩家接替（FR-7、U11）。 |
| B14 | 城市/势力其它字段 | 守军/人口/土地/城防/动员/归属/双方资源/date/RNG 全不变（FR-8、用例 19）。 |
| B15 | 死亡来源字段 | 无 `deathReason`/不写 `deathYear`；来源由命令 + log + `execution` 记忆表达（FR-4、U3）。 |
| B16 | log/记忆 | 恰一条处斩 log 与恰一条 `execution` 记忆（importance 2、source 按 §9、序号/裁剪复用），不新增 `eventType`/通知 kind（FR-9）。 |
| B17 | 只读与确定性 | 渲染/读档/浏览地图不触发；相同状态+命令结果深度相等、不耗 RNG（FR-8）。 |
| B18 | 存档往返 | 处斩后序列化/反序列化通过 v23；零 version/字段/迁移变化（FR-11）。 |
| B19 | 与 G11 索赎区分 | 处斩无资金流、无放人迁城、无 `'release'` 记忆；MUST NOT 用 `charisma × 10`/用例 18 断言处斩（§2.3）。 |
| B20 | 与 G12 登用区分 | 处斩致死亡而非 `factionId` 改俘获方/忠诚 60/favor −40；MUST NOT 用 `'recruitment'` 记忆或登用字段断言处斩（§2.3）。 |
| B21 | 与 NPC 俘玩家分支区分 | 用例 18 的 1,400/1,399/<700 处斩属 Out-of-Scope；本命令 MUST NOT 执行该场景，MUST NOT 顶替 NPC 分支（§2.3）。 |
| B22 | UI 效果预览派生 | 按钮与预览（死亡/好感 −10 对象数/继位提示）来自权威状态、非写死；权限不足禁用；新 UI 用例不用 `exact`（FR-10）。 |

---

## 8. 文档联动（Developer 实现阶段义务，Designer 本轮不改）

按 `docs/README.md` §6 同步下列文件；每份改后 MUST 按该文档 §4 通读自检一次：

| 文档 | 须同步内容 |
|---|---|
| `docs/implementation/02_rule_map.md` | `R-MIL-006`（`:95`）补记「§5.3:141 处斩单一命令已实现（零字段/版本变更，复用 `resolvePersonDeaths` 与 `execution` 记忆）」；MUST NOT 因本切片把 NPC 俘玩家专门分支、全面资格联动、整条 `R-MIL-006` 或 `21.06` 标完成。 |
| `docs/tasks/21_remaining_gaps.md` | `21.06`（`:34`）完成条件补记「判定/释放/届满（G10）、索赎（G11）、登用（G12）、处斩（本切片）完成；NPC 俘玩家专门分支、全面资格联动（21.13/21.17/21.18）、俘虏事件记忆（21.20）仍待」；MUST NOT 标整条 `21.06`/`R-MIL-006` 完成；`21.05` MUST NOT 因关联死亡处理误标整条完成；其它子任务一律保持。 |
| `docs/implementation/03_data_contract.md` | 无需改字段/版本/迁移/加载校验结构；登记「处斩命令消费 v23 `captive`/`status`/`deathDate`/关系 `favor`，复用既有死亡收尾，零 schema 变化」。 |
| `docs/implementation/01_architecture.md` | 在命令清单登记 `execute-captive` 与「复用 `resolvePersonDeaths` 完成 §5/§6、在途 stop-and-report 守卫、`execution` 记忆」；不改架构、版本、字段表结构。 |
| `docs/design/02_ui.md` / `04_actions.md` / `05_flows.md` | 按既有 `UI-MIL-004`/`A-MIL-004`/`F-MIL-001` 行登记处斩入口与「死亡 + 其余人物好感 −10」一致性；登记 `A-MIL-005`/`pay-ransom` 仍 Out-of-Scope；MUST NOT 创设新玩法或新数值。 |
| `docs/tasks/18_document_numeric_sources.md` | 承 §2.4.13/§2.4.14 先例**新增 §2.4.15**「处斩单一处置切片（21.06 §5.3:141）的推断知悉项」：登记 `[状态: 推断]` ——死亡来源无独立字段而以命令/log/`execution` 记忆表达、在途引用的 stop-and-report 守卫、`execution` 记忆观察者/source 取法、君主处斩继承复用既有死亡收尾；附 `[来源]`/`[依据]`/局限，**不改 `docs/rules/**` 正文**、不宣称来源核验通过。 |
| `docs/rules/**` | **不改正文**（唯一权威）。任何落地歧义按 §11 由 Orchestrator 裁定，MUST NOT 由 Developer 自行改写规则。 |

---

## 9. 验收标准与具体测试用例

> 各用例 MUST 调用真实运行链：`tests/liubiao196.test.ts` 用 `applyLiubiao196Command`（含 `advance-day` 触发 G10 届满释放），UI 用 `tests/liubiao196-ui.test.tsx` 既有 dispatch 路径，E2E 用 `e2e/mvp.spec.ts`。状态预期唯一依据为 §5.3:141/147、§7 用例 17/18、`01_time.md` §1、`08_character.md` §5/§6、`06_npc.md` §9 与 §11 裁定，不构成新规则来源。

### 9.1 验收标准（AC-*，逐条可判定）

| AC | 验收项 |
|---|---|
| AC-1 | 新增单一 `execute-captive` 命令，字段 `{type, factionId, personId}`，经既有分派/包装处理（FR-1、U1）。 |
| AC-2 | 仅俘获方君主且玩家可操作势力可发起；NPC 俘获方/玩家非俘获方/非君主原子拒绝（FR-2、B2/B3）。 |
| AC-3 | 俘虏与引用合法性完整；无俘虏/非法引用/届满/已处置原子拒绝（FR-3、B4/B5/B6）。 |
| AC-4 | 死亡处理精确：标记 `deathDate` 后复用 `resolvePersonDeaths`，状态已故、官职解除、清 captive、家庭/在途收尾完整；来源由命令+log+`execution` 记忆表达、无 `deathReason`/`deathYear` 写值（FR-4、B15）。 |
| AC-5 | 好感 −10 逐对象经 `adjustPersonRelation` 写入、`trust` 不变、clamp 0–100；对象集合与继承忠诚 −10 区分（FR-5、B7/B8）。 |
| AC-6 | 引用闭包完成、结果通过 v23；在途出征主/副将引用按 §5 停止并报告；不改 `playerPersonId`（FR-6、B10-B13）。 |
| AC-7 | 君主被处斩立即按 §6 确定新君主；非君主不触发继承（FR-7、B8/B9）。 |
| AC-8 | 原子/不变量：成功只改允许字段；失败深度不变、不耗天/RNG、确定性（FR-8、B14/B17）。 |
| AC-9 | log 一条、`execution` 记忆恰一条（importance 2、source/序号/裁剪按 §9）、不新增 `eventType`/通知 kind、不改 pause/战报（FR-9、B16）。 |
| AC-10 | UI 最小入口与效果预览从权威派生、不写死；权限不足禁用/拒绝；测试不用 `exact`（FR-10、B22）。 |
| AC-11 | 零 state schema/version/migration/校验结构变化；v23 整档通过（FR-11、B18）。 |
| AC-12 | 模拟/UI/E2E 覆盖成功与全部拒绝路径；E2E 不稳定如实标注不适用、不伪造（FR-12、TC-18）。 |
| AC-13 | 与 G11 索赎/G12 登用/NPC 俘玩家专门分支严格区分；文档联动完成、`R-MIL-006`/`21.06`/`21.05` 不误标整条完成；推断知悉项已登记；无 lint/spec-check、不修基线失败（FR-13、§8、§10）。 |

### 9.2 具体测试用例（TC-*，Given / When / Then）

| 用例 | 覆盖 | Given / When / Then（含精确状态断言） |
|---|---|---|
| **TC-1** 成功处斩（非君主，字段与好感） | AC-1/2/4/5/B1 | **Given** 玩家势力 `P` 为俘获方且玩家人物为 `P` 君主，被俘者 `G` 的 `captive.byFactionId=P`、`G.factionId=原势力 Q`（`Q.rulerPersonId=R`，`R` 存活且非 `G`），`Q` 另有存活人物 `H`（`favor(R→P君主)=50,trust=70`、`favor(H→P君主)=5,trust=60`），`G.cityId=俘获城 C`；**When** 提交 `{type:'execute-captive', factionId:P, personId:G}`；**Then** `G.status==='deceased'`、`G.deathDate===当日`、`G.office==='none'`、`G.captive===null`，`R→P君主` 的 `favor===40,trust===70`，`H→P君主` 的 `favor===0,trust===60`（clamp），恰好一条含「处斩/俘虏处斩」的 log、恰一条 `eventType:'execution'` 记忆（importance 2），其余字段深度不变。 |
| **TC-2** 权限拒绝：俘获方为 NPC | AC-2/B2 | **Given** `captive.byFactionId` 为 NPC 势力 `N`，玩家在别的势力；**When** 提交处斩；**Then** `fail` 拒绝，完整序列化状态（含 log/notifications/RNG/date/关系）深度相等。 |
| **TC-3** 权限拒绝：非君主 / 非俘获方 | AC-2/B3 | **Given** 玩家为 `P` 的非君主人物，或 `command.factionId !== captive.byFactionId`；**When** 提交；**Then** 原子拒绝、深度不变。 |
| **TC-4** 无俘虏 / 非法引用 | AC-3/B4 | **Given** 目标 `captive===null`（未俘/已释放/已索赎/已登用）或 `personId` 不存在或 `sinceDate` 非法/晚于当日或 `cityId` 引用不存在；**When** 提交；**Then** 原子拒绝、深度不变。 |
| **TC-5** 届满拒绝与跨月跨年 | AC-3/B5 | **Given** `sinceDate=196-12-20` 的被俘者，推进到 197-01-19（届满日）及之后；**When** 提交处斩；**Then** 原子拒绝、不二次处置；用序数验证非 `day+30`。 |
| **TC-6** 单次处置 | AC-3/B6 | **Given** TC-1 已处斩（已故）的 `G`；**When** 再次提交同一命令；**Then** 按无俘虏/非存活拒绝，字段与关系不再变动。 |
| **TC-7** 好感对象边界与 clamp | AC-5/B7/U5 | **Given** `Q` 中有已故人物 `D`、其他仍被俘但存活人物 `K`、俘获方人物 `M`（`M.factionId=P`）；**When** 处斩成功；**Then** `K→P君主` 好感 −10，`D` 与 `M` 不产生好感写入；`R`/`K` 的 `trust` 逐项不变。 |
| **TC-8** 君主被处斩的 §6 继承 | AC-5/7/B8/U7 | **Given** `G` 为 `Q` 君主（`Q.rulerPersonId===G.id`），`Q` 有合法继承人 `S`；**When** 处斩成功；**Then** `Q.rulerPersonId===S.id`（按 §6 顺序）、`Q.name` 更新、指定继承人置空、其余存活人物忠诚按规则 −10，`G.status==='deceased'`，`state.playerPersonId` 不变，通过 v23；忠实区分「继位忠诚 −10」与「处斩好感 −10」两条独立效果。 |
| **TC-9** 非君主不触发继承 | AC-7/B9 | **Given** `G` 非君主；**When** 处斩成功；**Then** 无任何势力君主引用变化、无继位通知/记忆，`Q.rulerPersonId` 不变。 |
| **TC-10** 引用闭包：君主/继承人/顶层 | AC-6/B10 | **Given** `G` 为 `Q.designatedHeirPersonId` 或顶层 `designatedHeirPersonId`（合法构造夹具），处斩前通过 v23；**When** 处斩成功；**Then** 对应引用按既有死亡收尾清理，序列化/反序列化通过 v23。 |
| **TC-11** 引用闭包：在途/野望 | AC-6/B11 | **Given** `personTransfers` 与 `rulerAmbitions` 中存在指向 `G` 的记录；**When** 处斩成功；**Then** `personTransfers` 记录由死亡收尾移除、`rulerAmbitions` 记录由本命令移除，其它记录逐项不变，通过 v23。 |
| **TC-12** 在途出征 stop-and-report | AC-6/B12/U6 | **Given** 在途 `campaigns` 的主将或副将引用 `G`；**When** 提交处斩；**Then** 按 §5 停止并报告（throw）、状态深度不变、`G` 未被处死、出征未删改。 |
| **TC-13** 玩家人物不可能为目标 | AC-6/B13/U11 | **Given** 异常夹具令 `command.personId === state.playerPersonId`；**When** 提交；**Then** 因 FR-3 原势力≠俘获方校验失败而原子拒绝，无 `succession-choice` 通知、无 §7 接替。 |
| **TC-14** 原子/不变量与确定性 | AC-8/B14/B17 | **Given** 完整状态快照（含 `rngState`/`date`/城市守军/资源/人口/城防/动员）；**When** 执行一次成功与一次失败处斩；**Then** 成功仅按 TC-1 差异（含继承情形 TC-8 的允许差异）、失败深度相等；两次相同序列结果深度相等、不耗 RNG。 |
| **TC-15** log/记忆 | AC-9/B16/U8 | **Given** TC-1 场景；**When** 处斩成功；**Then** 恰好一条含处斩来源的 log、恰好一条 `eventType:'execution'` 的 `personMemory`（`importance===2`、`source` 为 `witnessed`/`visible`、序号连续、超 100 条裁剪一致），无第二条 `execution` 记忆、`eventType` 联合不变、`notifications`/pause/战报结构不变。 |
| **TC-16** 存档往返 | AC-11/B18 | **Given** TC-1 处斩后状态；**When** `serialize`/`deserialize`；**Then** 通过 v23（`:3746` 起与 captive 段），零 version/字段/迁移变化，`G.status==='deceased'`、`G.captive===null` 保持。 |
| **TC-17** 与 G11/G12 区分断言 | AC-13/B19/B20 | **Given** 同一被俘者 `G` 的三个独立分支状态；**When** 分别提交 `ransom-captive`、`draft-captive`、`execute-captive`；**Then** 处斩分支无资金流/无放人迁城/无 `'release'` 记忆、无 `factionId` 改俘获方/忠诚 60/`favor −40`/`'recruitment'` 记忆；三分支结果互不串用（回归 G11/G12 已批准行为）。 |
| **TC-18** 与 NPC 俘玩家专门分支（用例 18）区分 | AC-13/B21 | **Given** 魅力 70 玩家人物被 NPC 俘获、原势力 1,399、届满金钱 < 700（§7 用例 18）；**When** 考察本切片命令；**Then** 该场景属 Out-of-Scope，本命令 MUST NOT 对其执行，MUST NOT 用 `charisma×20`/用例 18 的处斩结局断言本命令；登记为后续独立增量（TC-18 仅作区分断言，不代表 NPC 分支已实现）。 |
| **TC-19** UI 最小入口与预览 | AC-10/B22 | **Given** 玩家为俘获方君主且有被俘者；**When** 经既有 dispatch 路径渲染驻守人物列表的被俘条目；**Then** 可见「处斩」按钮与效果预览（死亡、好感 −10 对象数、君主继位提示，来自权威状态、非写死），权限不足时在途引用目标时禁用/拒绝；**新增用例 MUST NOT 用 `exact`**。 |
| **TC-20** E2E（条件适用） | AC-12 | **Given** 既有 E2E 路径能稳定构造「玩家俘 NPC 且未届满」；**When** 经浏览器入口提交处斩；**Then** 可见目标死亡与好感变化结果；若路径不稳定则标注「不适用」并说明，MUST NOT 伪造。 |

**验收总标准**：TC-1–TC-20 覆盖 §5.3:138/141/143/146/147、§7 用例 17/18（区分断言）、`01_time.md` §1、`08_character.md` §5/§6、`06_npc.md` §9 的 In-Scope 部分与 U1–U11 落地口径。

**本切片完成后整条 `21.06` 仍未闭合**：NPC 俘玩家专门分支（缴纳赎金 `charisma × 20`/专门暂停/届满按 NPC 处置，用例 18）、全面资格联动（21.13/21.17/21.18）、俘虏事件记忆（21.20）仍待。本任务完成 MUST NOT 被报告为整条 `R-MIL-006`、整条 `21.06`、整条 `21.05` 或其它子任务完成。

---

## 10. 验证命令

仅使用 `package.json`（`:6-18`）中真实存在的脚本；`pretest`/`pretypecheck`/`prebuild`/`pretest:e2e` 会调用 `generate:domestic-development-params`，按既有约定执行：

- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run test:e2e`

四项均为实现完成门禁；涉及命令分派、死亡收尾、关系写入、引用闭包、v23 存档往返与 UI 呈现，不得以仅通过类型检查替代。`npm run test:e2e` 按 U9/FR-12：若 E2E 路径不适用，Developer MUST 如实标注「不适用」及理由，不得声称通过或伪造。**项目无 `lint` 脚本，`docs/tasks/19_automatic_spec_checks.md` 的 `spec-check` 尚未实现，MUST NOT 假定、新增或声称这两类工具通过。** Developer MUST 记录实际退出码并 MUST NOT 借本切片修复或放宽既有基线。

---

## 11. 未决问题与 Orchestrator 裁定记录（U1–U11 已裁定）

> 以下 U1–U11 由 Designer 随本规格登记推荐裁定；按用户 2026-11-24「全部连续推进」新指令的明确授权，本规格状态为 `Approved`，Developer 必须按裁定实现。裁定均为既有规则的可测落地解释，不改 `docs/rules/**`。

- **U1 裁定（命令名与字段）→ 采纳。** 新增单一命令 `execute-captive`，字段 `{ type: 'execute-captive'; factionId: string; personId: string }`，`factionId` 为俘获方、`personId` 为被俘者；登记入 `Liubiao196Command` 与既有分派/包装；无别名、不扩四选一处置面板。理由：与 G11 `ransom-captive`/G12 `draft-captive` 形状严格同构，`A-MIL-004` 已登记 `dispose-captive` 概念。
- **U2 裁定（权限）→ 严格俘获方君主。** `command.factionId === captive.byFactionId`，且玩家人物为该势力 `rulerPersonId`、该势力为玩家可操作势力；NPC 俘获方、玩家非俘获方/非君主一律原子拒绝。理由：§5.3:138 + `A-MIL-004` + G11/G12 已批准先例，保持口径一致。
- **U3 裁定（死亡来源记录）→ 无独立字段，以命令 + log + `execution` 记忆表达。** `01_time.md` §1 只限定四种合法来源；现有 `Liubiao196Person:34-46` **无 `deathReason` 字段**，写入它属 schema/version/迁移/校验变更（Out-of-Scope）。来源记法 = `execute-captive` 命令机制 + 一条含「处斩/俘虏处斩」的 log + 一条 `eventType:'execution'` 记忆；MUST NOT 新增死亡来源字段、MUST NOT 写 `deathYear`（既有死亡处理不写）。登记 `[状态: 推断]` 知悉项。理由：以零 schema 方式满足规则来源约束，且与 G10–G12 零字段先例一致。
- **U4 裁定（死亡处理复用）→ 标记 `deathDate` 后复用 `resolvePersonDeaths:1895-1977`。** 先把目标 `deathDate = state.date`（保持 `status === 'alive'` 作触发标记），再调用该函数完成 §5 原子收尾（已故/日期/解除官职/取消调动/清 captive/家庭/在途主副将）与 §6 继承；MUST NOT 复制第二套死亡逻辑。理由：与战死先例 `:1411-1422` 同构，`08_character.md` §5 是死亡权威规则；处斩非战死，故 §5 item 4/5 的在途出征处理适用（但若命中 U6 前置守卫则先整笔拒绝，不进入死亡收尾）。
- **U5 裁定（好感 −10 对象）→ 处斩后原势力仍存活者逐对象。** 对象 = `p.factionId === originalFactionId && p.status === 'alive' && p.id !== target.id`，含原势力君主（若存活）与其他仍被俘但存活者，排除已故者与被处斩者本人；每个对 `owner.rulerPersonId` 用 `adjustPersonRelation(..., -10, 0)`，clamp 0–100、`trust` 不变；`from===to` 时跳过。与 §6 继承的忠诚 −10 严格区分、可并存、互不替代。理由：§5.3:141/用例 17 明文「其余存活人物…各减 10」，规则只要求存活未排除被俘；忠诚 −10 属 §6 独立规则。
- **U6 裁定（在途出征引用）→ 前置 stop-and-report 守卫。** 若目标仍被在途 `campaigns` 主/副将引用，MUST 在死亡收尾前按 `clearFactionlessReferences:1037-1041` 的「§5 停止并报告」口径整笔原子拒绝（throw、状态深度不变、出征未删改），MUST NOT 静默删改出征。理由：承接 G10–G12 既有安全守卫与用户硬边界；拒绝后不发生死亡，故不与 `08_character.md` §5 item 4/5 冲突。若未来要求允许此类处斩，须另立规格裁定其与 §5 item 4/5 的关系。
- **U7 裁定（君主处斩继承）→ 纳入本切片。** 复用 `resolvePersonDeaths` 按 §6 立即确定新君主（非君主被处斩则不触发）；不改 `playerPersonId`。理由：§5.3:147 明文，且复用既有死亡收尾零额外成本；玩家人物被处斩属 NPC 俘玩家专门分支 Out-of-Scope，FR-3 结构性排除（U11）。
- **U8 裁定（记忆与 log）→ 一条处斩 log + 恰一条 `execution` 记忆。** 复用 `recordPersonMemory`/`eventType:'execution'`（`:50`），`importance=2`（`:1545`），`source` 按 `06_npc.md` §9 由 `recordPersonMemories` 派生，`cityId` 取俘获城，序号/裁剪复用既有函数，不显式 `source:'public'`；不新增 `eventType`/通知 kind。`resolvePersonDeaths` 自带 `death`(+`succession`) 记忆属既有死亡处理，不因此再写第二条 `execution`。理由：规则 §9 明文 execution 属 importance 2 且关系数值先按原规则结算、记忆只记录结果。
- **U9 裁定（UI 与 E2E）→ 最小入口。** 在 G11/G12 既有被俘条目（`src/Liubiao196.tsx:1305-1326`）旁加「处斩」按钮与效果预览（死亡、好感 −10 对象数、君主继位提示），全部从权威状态派生、不写死；无新顶层菜单/四选一面板；浏览器路径不稳定时 E2E 如实标 Not applicable，MUST NOT 伪造；新增 UI 用例 MUST NOT 用 `exact`。理由：与 G11/G12 UI 模式一致。
- **U10 裁定（零 schema）→ 严格保持。** 只扩展 `Liubiao196Command` 联合类型（类型层命令登记）；MUST NOT 改字段/version/迁移/加载校验结构、MUST NOT 新增死亡来源字段或 `eventType`/通知 kind。若实现中发现确需变更 MUST 停止并报告 Orchestrator。理由：与 G10–G12 同硬边界。
- **U11 裁定（推断态与剩余缺口登记）→ 采纳。** 按 G10/G11/G12 先例在 `docs/tasks/18_document_numeric_sources.md` 承 §2.4.13/§2.4.14 新增 §2.4.15 知悉项：登记 `[状态: 推断]`（§5.3 整段推断；死亡来源无独立字段而以命令/log/记忆表达；在途 stop-and-report 守卫、`execution` 记忆观察者/source 取法、君主处斩继承复用既有死亡收尾均为落地解释），不改规则正文、不宣称核验通过。明示玩家人物被处斩/`§7` 接替属 NPC 俘玩家专门分支 Out-of-Scope；明示本切片完成后整条 `21.06` 仍未闭合（NPC 俘玩家专门分支、全面资格联动、俘虏事件记忆仍待）。理由：保持推断态透明、避免误标完成。

---

## 12. Designer 通读自检与交付摘要

- **自检结论**：逐条核对 `04_military.md` §5.3 全段与 §7 用例 17/18、`01_time.md` §1、`08_character.md` §5/§6、`06_npc.md` §9、`design/04_actions.md` §5、`design/02_ui.md` `UI-MIL-004`、`21_remaining_gaps.md:34`、`02_rule_map.md:95`，G10/G11/G12 Approved 规格 `spec/captive-detention-21-06.md` / `spec/ransom-captive-21-06.md` / `spec/draft-captive-21-06.md`，以及真实代码/UI 落点后，规则正文之间未发现直接矛盾；规格全部要求均为对既有规则的可测转写，未创设数值、未改写规则、未扩大范围。已按 `spec/README.md` Required contents 覆盖 Title / 状态 `Approved` / 来源需求 / 范围（含 Out-of-Scope）/ FR / 受影响模块（真实行号）/ 数据状态行为 / UI 行为 / 边界用例 / AC + Given-When-Then TC / 验证命令 / 裁定记录。§2.4、§5、§11 已显式给出「无 `deathReason` 字段的来源记法」「好感对象边界与忠诚 −10 区分」「在途 stop-and-report」「玩家人物结构性排除与不触发 §7」「本切片完成后 21.06 仍未闭合」的隔离口径，并避免二次处斩与半实现状态。
- **状态**：`Approved`（按用户 2026-11-24「全部连续推进」新指令的显式授权；§11 裁定记录为权威）。
- **覆盖摘要**：功能需求 **13** 条（FR-1 ~ FR-13）；验收标准 **13** 条（AC-1 ~ AC-13）；具体测试用例 **20** 条（TC-1 ~ TC-20，Given/When/Then）；边界用例 **22** 条（B1 ~ B22）；裁定 **11** 条（U1 ~ U11）。
- **文档联动义务**：已在 §8 列出 Developer 实现阶段须同步的 7 类文档；明确 `docs/rules/**` 不改正文、`R-MIL-006`/`21.06`/`21.05` 不得误标整条完成、`18_document_numeric_sources.md` 新增 §2.4.15 登记 `[状态: 推断]` 知悉项。
- **交付物**：仅本文件 `spec/execute-captive-21-06.md`；未修改其它任何文件。
