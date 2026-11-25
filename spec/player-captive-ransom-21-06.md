# NPC 俘玩家专门分支（缴纳赎金 + 届满专门分叉）· Gap 21.06 / §5.3:144-145 任务实现规格

- **状态：`Approved`**（用户 2026-11-24「全部连续推进」授权下，本次以 Designer 切片显式指示产出 Approved 规格；按 `spec/execute-captive-21-06.md:3` 同一授权先例登记。§11 已逐项给出 U1–U11 推荐裁定与理由，裁定均为对既有规则的落地解释，不改 `docs/rules/**` 正文）。
- **来源需求：**本次自主开发循环的 Designer 切片，承接 `21.06` 最后一块难关：`docs/tasks/21_remaining_gaps.md:34` 子任务 `21.06` 中「俘获方为 NPC 且被俘者为玩家人物」的专门分支。G10 被俘判定/释放/30 日届满一般释放（Approved `spec/captive-detention-21-06.md`）、G11 索赎 `charisma × 10`（Approved `spec/ransom-captive-21-06.md`）、G12 登用忠诚 60/好感 −40（Approved `spec/draft-captive-21-06.md`）、G17 处斩死亡 + 好感各 −10（Approved `spec/execute-captive-21-06.md`）四个先前规格均把本切片整体列为 Out-of-Scope 并写明「下一个独立增量」；本规格承接该增量。
- **任务性质：**把已确定的游戏规则转写为可测的任务规格。本规格**不创设、不改写游戏规则**；游戏行为唯一权威是 `docs/rules/04_military.md` §5.3:143-145、§7 用例 18（`:174`）、`docs/rules/01_time.md` §7.1（`:106`）/§7.3（`:127`）、`docs/rules/08_character.md` §5（`:77-91`）/§6（`:93-104`）/§7（`:106-115`）、`docs/rules/06_npc.md` §9。动作/交互/流程既有形态见 `docs/design/04_actions.md` §6 `A-MIL-005` `pay-ransom`（`:148-159`）、§5 `A-MIL-004`（`:132-146`）、`docs/design/02_ui.md` §5.7（`:272-284`）/`UI-MIL-004`（`:301`）、`docs/design/01_vision.md:59`（被俘仍可个人行动）。
- **追踪 ID：**`R-MIL-006`（`docs/implementation/02_rule_map.md:95`）；复用既有动作 `A-MIL-005`（缴纳赎金）、交互 `UI-MIL-004`（俘虏处置与赎金）、流程 `F-PRI-001`/`F-MIL-001`。新命令按 U1 登记为 `pay-ransom`；不新增品类 ID 之外的字段/kind/eventType。
- **Designer 工具边界：**本轮 Designer 只创建/编辑本文件 `spec/player-captive-ransom-21-06.md`；**不修改** `docs/`、`src/`、`tests/`、`e2e/`、`package.json`、其它 `spec/` 或任何状态文件；不委派；不实现代码或测试；不 npm install、不 git checkout/reset/clean。
- **版本措辞（强制）：**项目现行存档版本为 **`version = 24`**（`src/simulation/liubiao196.ts:138/:886/:3468/:3470/:4129`）；四个先前规格中的「v23」属措辞滞后，本规格一律写「现行版本（version = 24）」，禁止写「v23 整档校验」。本切片**零 schema/version/迁移/加载校验结构变更**。
- **依赖前提（G10/G11/G12/G17 已就绪）：**`Liubiao196Captive:33`、`Person.captive:36`、`Liubiao196Command:192-220`、`fail:374`、`adjustPersonRelation:383`、`getLiubiaoPersonRelation:378`、`clearFactionlessReferences:1038`、`releaseCaptiveCore:1089`、`releaseExpiredCaptives:1115-1137`（U6 保持态在 `:1126`）、`liubiao196RansomAmount:1143`（`charisma × 10`）、`getLiubiao196RansomPreview:1150`、`ransomCaptive:1180`、`getLiubiao196DraftPreview:1240`、`EXECUTE_FAVOR_DELTA = -10:1336`、`executeAffectedPersons:1344`、`getLiubiao196ExecutePreview:1350`、`executeCaptive:1397`、`recordPersonMemories:1679` / `recordPersonMemory:1707`、`resolvePersonDeaths:2034`、`applyLiubiao196CommandCore:2705`（分派 `:3191-3194`）、`applyLiubiao196Command:3220`（统一包装）、`isLiubiao196PlayerNotification:176`、`Liubiao196Notification.kind:104`。本切片只消费并复用上述既有结构与 helper；若实现中发现确需字段/version/校验变更，MUST 停止并报告 Orchestrator。

---

## 1. 权威来源与当前边界

### 1.1 逐条规则锚点（仅引用，不改写）

| 规则锚点 | 本切片对应要求 |
|---|---|
| `docs/rules/04_military.md` §5.3:131 | 整段 `[状态: 推断]`；按 G10–G12/G17 先例落地，登记「规则明文但属推断落地」知悉项（U11、§8），不改规则正文。 |
| §5.3:143 | 30 日届满；一般届满自动按「释放」结算；**俘获方为 NPC 且被俘者为玩家人物时该一般释放 MUST NOT 生效**，届满处置按专门规则结算（FR-7）。 |
| §5.3:144 | NPC 俘玩家专门分支：被俘当日 MUST 暂停（`01_time.md` §7.1）；玩家可选择「缴纳赎金」立即按「释放」结算，赎金 `被俘者魅力 × 20`，由原势力库存支付，库存不足时选项 MUST 不可用；未缴纳时届满日原势力金钱 `≥ 被俘者魅力 × 10` MUST 按「索赎」结算，否则 MUST 按「处斩」结算（FR-1/FR-4/FR-5/FR-6/FR-7）。 |
| §5.3:138/139/140/142 | 处置四种之一；「释放」= 所属不变、按 §5.2 撤离口径迁回原势力城市，无城则转浪人留俘获城；「索赎」= 俘获方获得 `charisma × 10`、按释放口径放人。本切片复用释放/索赎既有核心，不重做规则（FR-4/FR-5）。 |
| §5.3:141 | 「处斩」= 死亡（来源俘虏处斩，`01_time.md` §1）+ 原势力其余存活人物对俘获方君主好感各 −10。届满处斩分支复用 G17 核心（FR-6）。 |
| §5.3:145 / §5.3:147 | 处置同一步原子、不改俘获城守军/人口/土地/城防/动员；君主被俘不触发继承，**君主被处斩 MUST 按 `08_character.md` §6 立即定新君主**（FR-6/FR-7、U5）。 |
| §7 用例 17（`:173`） | 处斩致死亡 + 原势力其余存活人物好感各 −10；NPC 俘玩家届满处斩分支必须满足此后果（FR-6）。 |
| §7 用例 18（`:174`） | 魅力 70 → 赎金 **1,400**；原势力金钱 **1,399** 时赎金选项 MUST 不可用；届满金钱 **< 700** 时 MUST 按处斩结算。本切片核心数值验收（TC-1/TC-2/TC-10/TC-11）。 |
| `01_time.md` §7.1:106 | 「玩家人物被俘，需要缴纳赎金或等待处置」MUST 暂停；用既有 pause 通知表达、不新增字段（FR-3、U4）。 |
| `01_time.md` §7.3:127 | 玩家处理完全部暂停通知后，若此前无手动暂停，时间自动恢复；缴纳赎金成功后解除该条被俘暂停通知（FR-3、U4）。 |
| `08_character.md` §5:77-91 | 死亡原子收尾：状态已故、记死亡日期、解除官职、取消在途调动、清 captive、家庭收尾；复用 `resolvePersonDeaths`，不复制第二套（FR-6）。 |
| `08_character.md` §6:93-104 | 君主死亡继承顺序与忠诚 −10；由 `resolvePersonDeaths` 承担（FR-6、U5）。 |
| `08_character.md` §7:106-115 | 玩家人物死亡当天结算完成后暂停、选接替者前不推进；选定后 `playerPersonId` 变为接替者；**本切片不直接改写 `playerPersonId`**，复用既有 `succession-choice` 通知 + `choose-successor` 命令（U3）。 |
| `06_npc.md` §9:123-135 | `'release'`/`'execution'` 为合法 `eventType`；`execution` importance = 2；`source`/序号/裁剪由 `recordPersonMemories` 派生；不新增 eventType（FR-9、U8）。 |
| `design/04_actions.md` §6 `A-MIL-005`（`:148-159`） | 执行者 = 被俘的玩家人物（由玩家代为决定）；**输入参数：无**；前置 = 玩家被 NPC 俘获且原势力库存足够；成本 = 从原势力库存扣赎金；成功 = 按释放口径回原势力城市、官职与所属不变；拒绝 = 未被 NPC 俘获/库存不足；被俘当日已暂停、缴纳后解除该条暂停（FR-1/FR-2/FR-3、U1/U4）。 |
| `design/02_ui.md` §5.7（`:281`）、`UI-MIL-004`（`:301`） | 玩家人物被俘时显示赎金通知：赎金数额、库存是否足够、届满日期；`UI-MIL-004` 注明缴纳赎金与完整四选一处置面板不由此入口承载（FR-10、U11）。 |
| `03_data_contract.md` §2.8 / §6.4 | 现行 `captive`/死亡字段与整档校验已就绪；本切片消费字段、零 schema 变化（FR-11）。 |

### 1.2 通读冲突检查与关键代码事实

- Designer 逐条核对 `04_military.md` §5.3 全段、§7 用例 17/18、`01_time.md` §7.1/§7.3、`08_character.md` §5/§6/§7、`06_npc.md` §9、`design/04_actions.md` §5/§6、`design/02_ui.md` §5.7/`UI-MIL-004`、`design/01_vision.md:59`、`21_remaining_gaps.md:34`、`02_rule_map.md:95`，G10/G11/G12/G17 Approved 规格与真实代码落点后，**规则正文之间未发现直接矛盾**；本规格全部要求均为对既有规则的可测转写，未创设数值、未改写规则、未扩大范围。
- **一处背景与权威设计卡的差异已显式裁定**：用户背景假设 `pay-ransom` 参数为 `factionId`（俘获方）+ `personId`（被俘玩家人物），但权威设计卡 `A-MIL-005` §6 明文「输入参数：无」。本规格按设计卡裁定为**无参命令**，并登记为需 Orchestrator 知悉的开放项（U1、§11、§12）；若 Orchestrator 决定改为带参形状，须由 Designer 修订并重新明确批准后 Developer 方可实现。
- 关键代码事实（只读核对，Developer 实现时以源码为准）：
  - 命令联合 `Liubiao196Command:192-220`（索赎 `:213`、登用 `:215`、处斩 `:217`）；新增 `pay-ransom` 属**类型层命令登记**，非 state schema/version/迁移变化。分派在 `applyLiubiao196CommandCore:2705`（顺序 `if`，现有三命令 `:3191-3193`），统一包装 `applyLiubiao196Command:3220` 做日志裁剪与情报刷新；新命令 MUST 经该包装。`fail:374`、`person:377`、`faction:375`。
  - `Liubiao196Notification.kind:104` 仅含 `'battle-complete' | 'diplomacy' | 'event' | 'ambition-complete' | 'succession-choice' | 'person-event'`；`isLiubiao196PlayerNotification:176` 对 `'person-event'`/`'succession-choice'` 按 `personId === state.playerPersonId` 判定。MUST NOT 新增 kind、MUST NOT 改该判定。
  - NPC 俘玩家届满保持态在 `releaseExpiredCaptives:1115-1137` 的 `:1126`：`if (original.id === state.playerPersonId && captive.byFactionId !== playerFactionId) continue;`——本切片 MUST 以专门分叉替代该 `continue`，且 MUST NOT 让该俘虏落入 G10 一般释放 `releaseCaptiveCore`。
  - 金额函数 `liubiao196RansomAmount:1143` 返回 `charisma * 10`（G11 索赎口径）；本切片 MUST NOT 改写它，MUST 新增独立单一来源 `charisma * 20` 函数（例如 `liubiao196PayRansomAmount`）供命令与 UI 预览共用，MUST NOT 在 UI 复制公式。
  - G11 索赎核心 `ransomCaptive:1180`：要求玩家为俘获方君主、目标存活且被俘、未届满、原势力存在且非俘获方、原势力 `gold ≥ charisma × 10`；效果 = `releaseCaptiveCore` 放人 + 原势力 `−gold` + 俘获方 `+gold` + 一条 log + 一条 `cityId:null` 的 `'release'` 记忆。
  - G17 处斩核心 `executeCaptive:1397`：要求玩家为俘获方君主且**显式拒绝 `target.id === state.playerPersonId`**（`:1409` 附近）；先标 `deathDate=state.date` 再 `resolvePersonDeaths:2034`；好感 −10 经 `adjustPersonRelation:383` 与 `EXECUTE_FAVOR_DELTA:1336`、对象由 `executeAffectedPersons:1344` 生成；显式清 `rulerAmbitions`、保留顶层玩家君主引用；恰一条 log + 一条 `cityId=俘获城` 的 `'execution'` 记忆。
  - **核心复用约束（U7）**：`ransomCaptive`/`executeCaptive` 的玩家命令 wrapper 校验（玩家=俘获方君主 + 处斩拒绝玩家目标）**不可直接用于 NPC 俘玩家的届满分叉**。Developer MUST 抽取可共享的核心 helper（如 `ransomCaptiveCore(state, target, capturerFactionId, actorId)` / `executeCaptiveCore(state, target, capturerFactionId, capturerLordId)`），把「玩家命令权限 + 玩家目标拒绝」留在 wrapper，把「系统自动触发、actor = NPC 俘获方君主、目标可为玩家」留给分叉；MUST NOT 复制第二套资金流/死亡/记忆逻辑，MUST NOT 放宽玩家命令的既有守卫。
  - 玩家死亡既有流程：`resolvePersonDeaths:2034` 在 `playerPersonId === deceased.id` 时生成 `kind:'succession-choice'`、`pause:true` 的通知（`:2095`）与候选集（排除被俘者）；`choose-successor` 分派在 `:2711`，写入 `playerPersonId: successor.id` 在 `:2735`。**本切片只需复用该流程，不改写 `playerPersonId`、不新增接替逻辑。**
  - 记忆 `recordPersonMemories:1679` 对 `execution` 赋 importance 2、`release` 赋 0；`actor`/`target`/同城/视野推导 `source`，序号从 `nextMemorySequence` 分配、裁剪至 100 条、不消耗 RNG。G11 用 `cityId:null` 最小化观察者，G17 用 `cityId=俘获城`（U8）。

---

## 2. 范围

### 2.1 In-Scope（本切片 MUST 完成）

1. **新增单一 `pay-ransom` 命令**（U1）：无参命令 `Readonly<{ type: 'pay-ransom' }>`，登记入 `Liubiao196Command`，在 `applyLiubiao196CommandCore` 分派并经 `applyLiubiao196Command` 包装；执行者为被俘玩家本人（FR-1/FR-2）。
2. **赎金金额与支付**（FR-4）：金额 = `被俘者魅力 × 20`（用例 18 的 70 → 1,400）由独立单一来源函数派生、UI 共用；由**原势力**（`target.factionId`）库存支付；库存不足（`1,399 < 1,400`）MUST 整笔原子拒绝；NPC 俘获方不实际入账（U6）。
3. **按释放口径放人**（FR-4）：成功 MUST 复用 `releaseCaptiveCore`，所属势力与官职保持、回原势力城市，无城则转浪人留俘获城；MUST NOT 改俘获城守军/人口/土地/城防/动员。
4. **专门暂停与恢复**（FR-3）：被俘当日暂停用既有 `pause` 通知表达、不新增 kind/字段；缴纳成功后 MUST 移除该条被俘暂停通知，使时间按既有 §7.3 恢复（若有其它暂停来源则保持）。
5. **届满专门分叉**（FR-5/FR-6）：替代 `releaseExpiredCaptives:1126` 的「保持态」——届满日检查原势力 `gold ≥ charisma × 10`（用例 18 的 **700**）：`≥` → 复用 G11 索赎核心（原势力付 `charisma × 10`、俘获方入账、放人、`release` 记忆）；`<` → 复用 G17 处斩核心（死亡 + 原势力其余存活人物好感各 −10 + `execution` 记忆）。两者 MUST 原子、复用既有 helper、log-only（不新增通知 kind/eventType/字段）。
6. **君主与玩家死亡后果**（U3/U5）：届满处斩时若被俘玩家为其原势力君主，MUST 复用 `resolvePersonDeaths` 按 §6 立即定新君主，并按 §7 生成既有 `succession-choice` 暂停通知；本切片 MUST NOT 直接改 `playerPersonId`、MUST NOT 新增接替逻辑。
7. **边界与原子**（FR-8）：库存不足/非玩家被俘/非 NPC 俘获方/届满/非法引用/非被俘玩家执行者一律原子拒绝、状态深度不变；成功只改允许字段、确定性、不耗天/RNG。
8. **记忆恰一事件**（FR-9/U8）：pay-ransom 恰一条 `'release'`；届满索赎恰一条 `'release'`；届满处斩恰一条 `'execution'`（`resolvePersonDeaths` 自带 `death`/`succession` 记忆属既有处理，不算重复）；不新增 eventType/kind。
9. **最小 UI**（FR-10/U11）：被俘暂停通知/条目内提供「缴纳赎金」按钮与金额/库存/届满日期预览，从权威状态派生、库存不足禁用并说明原因；无新顶层菜单、无完整四选一处置面板。
10. **零 schema/version/migration/校验结构变更**（FR-11）：现行 `version = 24`，禁止 v23 措辞；结果必须通过现行整档校验。
11. **测试覆盖**（FR-12）：模拟/UI 覆盖用例 18 全部数值、两类届满、暂停/恢复、支付/入账、原子/确定性/存档往返、与 G10–G12/G17 区分。
12. **文档联动**（FR-13，Developer 义务）：`R-MIL-006`/`21.06`/`21.05` 不得误标整条完成。

### 2.2 同步义务（Developer 实现阶段，Designer 本轮不改）

- 按 `docs/README.md` §6 联动登记受影响文档（§8）；`02_rule_map.md` 的 `R-MIL-006` 与 `21_remaining_gaps.md` 的 `21.06` 由 Developer 在实现且有测试覆盖后按各自三态规则更新，MUST NOT 误标整条完成。Designer 本轮不改任何文档。

### 2.3 Out-of-Scope / 硬边界（MUST NOT 越界，留后续切片）

- **全面资格联动**（21.13/21.17/21.18）：被俘期间限制、身份权限、家庭/野望/继承的全面消费者改造不属本切片；本切片只消费既有 `captive` 状态与最小 guard 例外。
- **21.20 其余记忆**：本切片只写规则要求的 `'release'`/`'execution'` 既有类型记忆，俘虏事件记忆专项仍待。
- **完整四选一处置面板、新顶层菜单、死亡动画**：不实现；UI 最小入口按 U11。
- **非玩家人物被 NPC 俘获**：仍走 G10 一般释放，本切片 MUST NOT 改变其路径（FR-5/TC-20）。
- **G11/G12/G17 已批准命令的重做或改写**：`ransom-captive`（`charisma × 10`）、`draft-captive`（忠诚 60/好感 −40）、`execute-captive`（玩家俘 NPC 处斩）行为保持不变；本切片只抽取共享核心，MUST NOT 放宽其既有守卫、MUST NOT 改其对外语义。
- **不碰**：`playerPersonId` 直接改写、既有 `choose-successor` 逻辑、资源/城市其它数值、date、RNG、pause 判定、通知结构、战报字段、`Liubiao196Notification.kind`、`Liubiao196PersonMemory.eventType`。
- **不改规则正文、生成器、schema、version、迁移、加载校验**；MUST NOT 新增玩法数值、死亡来源字段或新通知 kind；不引入框架/状态机/EventBus。
- **不修复基线失败**：既有 UI `TS2769`/失败、E2E 历史失败一律保持；新增 UI 用例 MUST NOT 用 `exact`。
- **不误标完成**：MUST NOT 宣称整条 `21.06`、`R-MIL-006`、`21.05` 或其它子任务完成。

### 2.4 重要边界说明

- **参数差异**：权威设计卡 `A-MIL-005` §6「输入参数：无」优先；无参命令从状态派生 `personId = state.playerPersonId`、`capturerFactionId = person.captive.byFactionId`。用户背景中的 `factionId + personId` 假设登记为 U1 开放项。
- **「原势力金钱」口径**：一律取 `target.factionId`（被俘者原势力）对应 `factions[].resources.gold`；MUST NOT 取俘获方库存或玩家自有库存垫付。G11 索赎 `× 10` 与 pay-ransom `× 20` 是两条不同分支，MUST NOT 混用（U6）。
- **入账边界**：规则只在 §5.3:142 对「索赎」明文「俘获方 MUST 获得」；§5.3:144 与 `A-MIL-005` 只明文「由原势力库存支付/扣除」，未明文俘获方入账。故 pay-ransom MUST 只扣原势力 `charisma × 20`、俘获方 NPC 库存不变（log-only 记缴纳事实）；届满索赎 MUST 按 G11 原势力付 `charisma × 10`、俘获方入账 `charisma × 10`。MUST NOT 自创 pay-ransom 的入账数值（U6）。
- **「log-only」含义**：指不新增通知 kind/eventType/字段；不排除规则明文的资源流（索赎入账、赎金扣款）与 `resolvePersonDeaths` 既有 `succession-choice` 通知（§7）。U6/U9 对此显式约定，避免误读为「完全无状态变化」。
- **好感对象边界**（届满处斩）：「原势力其余存活人物」= 处斩后 `factionId === originalFactionId && status === 'alive' && id !== target.id`；**被俘玩家本人即 target，必须排除**；含原势力君主（若存活且非 target）、含其他仍被俘但存活者；不含已故者、不含俘获方人物。MUST NOT 把 §6 继承的忠诚 −10 混入（U2）。
- **被俘不继承 / 处斩继承**：§5.3:147 前半「君主被俘不触发继承」在 G10 已由 `resolvePersonDeaths` 的 `captive === null` 候选过滤保证；届满处斩使玩家死亡并清 captive 后，`resolvePersonDeaths` 才按 §6 定新君主（U5）。
- **单次处置**：pay-ransom 成功后 `captive === null`，再次提交 MUST 原子拒绝；届满分叉执行后同样不再进入一般释放或第二次分叉（FR-8）。
- **届满优先**：届满当日或之后 pay-ransom MUST 原子拒绝；`advance-day` 内分叉顺序由既有调用顺序保证，MUST NOT 调整 G10 其它插入点。

---

## 3. 受影响模块与依赖

> 以下落点为 Designer 起草阶段只读核对所得，用于定位，**不构成对 Developer 的额外授权**；实现以源码为准。

| 模块 / 依赖 | 位置（代码事实） | 本任务中的用途 |
|---|---|---|
| 命令联合登记 | `Liubiao196Command:192-220` | 新增无参 `pay-ransom` 成员；类型层变更，非 state schema。 |
| 命令分派与包装 | `applyLiubiao196CommandCore:2705`、分派 `:3191-3194`、`applyLiubiao196Command:3220`、`fail:374` | 新增 pay-ransom 分支；沿用统一包装（日志裁剪 + 情报刷新）。 |
| 通知与暂停 | `Liubiao196Notification.kind:104`、`isLiubiao196PlayerNotification:176` | 复用既有 `pause` 通知表达被俘暂停与缴纳后解除；不新增 kind、不改判定。 |
| 金额单一来源 | 新增 `liubiao196PayRansomAmount`（`charisma × 20`）；既有 `liubiao196RansomAmount:1143`（`charisma × 10` 不改） | 命令与 UI 预览共用；两条倍率严格分离。 |
| 释放核心 | `releaseCaptiveCore:1089`、`releaseExpiredCaptives:1115-1137`（保持态 `:1126`） | pay-ransom 与届满索赎放人复用；专门分叉替代保持态。 |
| G11 索赎核心 | `ransomCaptive:1180`、`getLiubiao196RansomPreview:1150` | 抽取共享核心供届满索赎系统触发（原势力付 `× 10`、俘获方入账、`release` 记忆）。 |
| G17 处斩核心 | `executeCaptive:1397`、`EXECUTE_FAVOR_DELTA:1336`、`executeAffectedPersons:1344`、`getLiubiao196ExecutePreview:1350` | 抽取共享核心供届满处斩系统触发（死亡 + 好感 −10 + `execution` 记忆）；放宽「玩家目标」守卫仅限分叉路径。 |
| 死亡与继承收尾 | `resolvePersonDeaths:2034`（玩家死亡通知 `:2095`） | §5 原子死亡、§6 君主继承、§7 既有 `succession-choice` 通知；不复制第二套。 |
| 玩家接替（仅区分） | `choose-successor` 分派 `:2711`、`playerPersonId` 写入 `:2735` | 本切片不直接改写 `playerPersonId`，接替由既有命令完成（U3）。 |
| 关系写入 | `adjustPersonRelation:383`、`getLiubiaoPersonRelation:378`、`clamp` | 届满处斩好感 −10 逐对象、`trust` 不变（U2）。 |
| 记忆写入 | `recordPersonMemories:1679`、`recordPersonMemory:1707` | 恰一 `'release'`/`'execution'` 记忆；importance/source/序号/裁剪复用。 |
| 现行版本整档校验 | `:3468`（接受 4..24）、`:3470`（归一 24）、captive 校验段 `:3805` | 结果 MUST 通过现行版本整档校验；零 version/字段/迁移变化。 |
| UI 入口 | `src/Liubiao196.tsx` 被俘条目（索赎/登用/处斩入口 `≈:1305-1326`）；`design/02_ui.md:281/:301` | 加缴纳赎金按钮与金额/库存/届满日期预览；不新开顶层菜单。 |
| 测试入口 | `tests/liubiao196.test.ts`、`tests/liubiao196-ui.test.tsx`、`e2e/mvp.spec.ts` | 模拟/UI/E2E 覆盖 §9；真实链 `applyLiubiao196Command`/`advance-day`/UI dispatch。 |
| 验证脚本 | `package.json:6-18`：`test`/`typecheck`/`build`/`test:e2e`（`pre*` 钩子生成开发参数）；无 `lint`、无 `spec-check` | 见 §10。 |

---

## 4. 功能需求（可测试，FR-*）

### FR-1 新增无参 `pay-ransom` 命令（U1）

- MUST 在 `Liubiao196Command`（`:192-220`）新增且仅新增一个成员：`Readonly<{ type: 'pay-ransom' }>`（**输入参数：无**，依 `A-MIL-005` §6）；MUST NOT 新增 `factionId`/`personId` 字段或别名。
- 新命令 MUST 在 `applyLiubiao196CommandCore`（`:2705`）分派处理，并经 `applyLiubiao196Command`（`:3220`）统一包装；MUST NOT 绕过日志裁剪或情报刷新。
- 执行者从状态派生：`personId = state.playerPersonId`、`capturerFactionId = person(state.playerPersonId).captive.byFactionId`；MUST NOT 接受外部传入的身份参数。
- MUST NOT 新增第二个赎金类命令；MUST NOT 改写 `ransom-captive`/`draft-captive`/`execute-captive` 的对外命令形状。

### FR-2 执行者与权限（U1）

- 执行者 MUST 为被俘的玩家人物本人（`actor.id === state.playerPersonId`），依 `A-MIL-005` §6「被俘的玩家人物（由玩家代为决定）」与 `design/01_vision.md:59`「被俘仍可个人行动」。
- MUST NOT 要求执行者为原势力君主、俘获方君主或任何在城/官职资格；MUST NOT 经过将 `captive !== null` 过滤掉的既有资格助手（如 `getLiubiao196CityActionPersons:1668`、继承候选过滤）。这是本切片**唯一**的被俘者命令资格例外，MUST NOT 推广到其它命令。
- 原势力君主、俘获方君主或其它人物代为提交（若未来带参）均 MUST 原子拒绝；本切片无参形状下此类越权表达为「调用者非被俘玩家」的夹具 MUST 拒绝。
- 玩家未被俘、`captive === null`、被俘但俘获方非 NPC、目标已故、届满，均 MUST 原子拒绝（FR-8）。

### FR-3 被俘暂停与解除（U4）

- 被俘当日 MUST 暂停：MUST 复用既有 `Liubiao196Notification`（`pause:true`；`kind` 取联合 `:104` 既有值，推荐与玩家本人绑定的 `'person-event'`；若战斗结算已产出 `battle-complete` 暂停通知则复用之），MUST NOT 新增 `kind`、MUST NOT 新增 `pause` 字段或改 `isLiubiao196PlayerNotification:176`。
- pay-ransom 成功后 MUST 移除针对该被俘玩家的那条暂停通知（按既有 `acknowledge-notification` 语义），使时间按 `01_time.md` §7.3 自动恢复；若存在其它暂停来源（手动暂停、其它玩家通知、对话框）MUST 保持暂停，MUST NOT 强制恢复。
- 拒绝路径 MUST NOT 增删通知、MUST NOT 改 pause 判定；MUST NOT 在缴纳成功前恢复时间。

### FR-4 赎金金额、支付与释放（U6）

- 金额 MUST 为 `被俘者魅力 × 20`（用例 18：70 → **1,400**），由独立单一来源函数派生（例如 `liubiao196PayRansomAmount`），命令结算与 UI 预览共用；MUST NOT 调用 `liubiao196RansomAmount:1143`（`× 10` 属 G11）。
- 支付方 MUST 为 `target.factionId` 对应原势力：成功后 `factions[].resources.gold -= amount`（用例 18：1,500 → 100）；库存 `gold < amount`（用例 18：**1,399 < 1,400**）MUST 整笔原子拒绝、MUST NOT 造负资源或部分支付。
- NPC 俘获方库存 MUST NOT 入账（规则未明文，U6）；MUST NOT 借本切片改变 G11 的俘获方入账语义。
- 放人 MUST 复用 `releaseCaptiveCore:1089`：所属势力与官职保持，回原势力控制城市；无可达目标时转浪人留俘获城；MUST NOT 改俘获城守军/人口/土地/城防/动员（§5.3:145）。
- 成功 MUST 追加一条含「缴纳赎金/1,400/原势力名/被俘者名」的 log；MUST NOT 新增通知 kind。

### FR-5 届满专门分叉入口（§5.3:143、U7）

- MUST 修改 `releaseExpiredCaptives:1115-1137` 中 `:1126` 的 NPC 俘玩家「保持态」：当 `original.id === state.playerPersonId && captive.byFactionId !== playerFactionId` 且 `dateOrdinal(next.date) >= dateOrdinal(addDays(captive.sinceDate, 30))` 时，MUST 进入专门分叉，MUST NOT 落入 `releaseCaptiveCore` 的一般释放。
- 分叉前置 MUST 校验：被俘者存活且 `captive` 仍非空；俘获方势力存在且不等同 `playerFactionId`（NPC）；原势力 `target.factionId` 存在且非俘获方；俘获城存在、`sinceDate` 合法且不晚于当日；俘获方有存活君主作为记忆/好感 actor。任一不满足 MUST 保持该被俘者原态（等价旧保持态）并写一条说明 log，MUST NOT 部分改资源/死亡/记忆、MUST NOT 使整日结算半途 throw。
- 分叉 MUST 先完成全部前置校验，再一次性产生新 `next`；同一 `advance-day` 步内完成，MUST NOT 调整 G10 其它插入点、MUST NOT 处理第二次。
- 非玩家被俘者仍按 G10 一般释放，MUST NOT 改变其路径。

### FR-6 届满索赎 / 届满处斩两条后果（§5.3:144、用例 18）

- **门槛**：`threshold = liubiao196RansomAmount(target.charisma)`（既有 `× 10`；用例 18 为 **700**）；判定值 = 原势力 `resources.gold`。
- **分支 A（gold ≥ threshold）→ 索赎**：MUST 复用从 G11 抽取的索赎核心，系统自动触发（actor = NPC 俘获方君主、无玩家命令权限校验），效果 MUST 与 G11 同构：原势力 `−threshold`、俘获方 `+threshold`、`releaseCaptiveCore` 放人、一条索赎 log、恰一条 `cityId:null` 的 `'release'` 记忆（U8）。用例 18 中 `gold = 700` 恰好走此分支。
- **分支 B（gold < threshold）→ 处斩**：MUST 复用从 G17 抽取的处斩核心，系统自动触发（actor = NPC 俘获方君主；**放开 `target.id === state.playerPersonId` 的命令层拒绝**，该拒绝只保留在玩家命令 wrapper），效果 MUST 与 G17 同构：先标 `deathDate = state.date` 再 `resolvePersonDeaths:2034` 完成 §5 原子死亡收尾与 §6 君主继承、原势力其余存活人物对俘获方君主好感各 −10（`adjustPersonRelation`、`trust` 不变、clamp 0–100）、显式清 `rulerAmbitions`、恰一条处斩 log、恰一条 `cityId=俘获城` 的 `'execution'` 记忆（U2/U8）。用例 18 中 `gold = 699` 走此分支。
- 两分支 MUST NOT 互相串用：索赎分支 MUST NOT 产生死亡/`execution` 记忆；处斩分支 MUST NOT 产生资金流/`release` 记忆。
- 两分支 MUST NOT 新增通知 kind/eventType/字段；处斩分支由 `resolvePersonDeaths` 产生的 `succession-choice` 通知属既有 §7 流程（U3）。

### FR-7 玩家死亡与君主继承（U3/U5）

- 届满处斩使被俘玩家死亡时，MUST 由 `resolvePersonDeaths:2034` 一次性完成：清 captive、状态已故、§6 君主继承（若玩家为其原势力君主）、§7 `succession-choice` 暂停通知（既有 kind）。
- 本切片 MUST NOT 直接改写 `playerPersonId`；MUST NOT 新增接替候选/通知/命令；接替由既有 `choose-successor:2711/:2735` 完成，登记为 21.13/21.14 全面联动的剩余缺口（U3）。
- 被俘期间（未届满处斩前）MUST NOT 触发继承：`resolvePersonDeaths` 的 `captive === null` 候选过滤与 §5.3:147 前半保持生效。
- 玩家非原势力君主时 MUST NOT 触发 §6 继承，但玩家死亡仍 MUST 产生 §7 接替通知。

### FR-8 原子与不变量（§5.3:145）

- 命令/分叉 MUST 同一步原子完成；失败路径 MUST 深度不变（含 `log`、`personMemories`、`personRelations`、`notifications`、`rngState`、`date`、`resources`、`campaigns`）。
- 成功时状态差异 MUST 且仅 MUST 包含：FR-3 通知增减、FR-4 原势力资金与放人字段/一条 log/一条 `'release'` 记忆、或 FR-6 对应分支允许字段（资金流 + 放人，或死亡/好感/引用清理 + 一条 log + `'execution'` 记忆 + 既有 §7 通知）。其余字段逐项深度相等。
- MUST NOT 改 `date`、`rngState`、城市任何字段、其它势力资源、其它人物字段（除规则规定者）、战报结构、`version`、迁移或加载校验结构。
- 相同初始状态 + 相同命令/相同日期 MUST 产生深度相等状态；读档/渲染/浏览地图 MUST NOT 触发分支。

### FR-9 日志与记忆（U8）

- pay-ransom 成功 MUST 追加恰一条 log，并复用 `recordPersonMemory:1707` 写**恰一条** `'release'` 记忆；`cityId` 取 `null`（与 G11 同口径，最小化观察者），不显式 `source:'public'`；`importance` 由既有函数派生。
- 届满索赎 MUST 追加恰一条索赎 log + 恰一条 `'release'` 记忆（`cityId:null`）；届满处斩 MUST 追加恰一条处斩 log + 恰一条 `'execution'` 记忆（`importance = 2`、`cityId = 俘获城`）。
- MUST NOT 新增 `eventType`/通知 kind；序号分配与 100 条裁剪 MUST 复用 `recordPersonMemories:1679`；`resolvePersonDeaths` 自带 `death`(+`succession`) 记忆属既有死亡处理，MUST NOT 因此再写第二条 `'execution'`。

### FR-10 UI 行为（U11）

- MUST 在既有被俘暂停通知/被俘条目（索赎/登用/处斩入口 `src/Liubiao196.tsx ≈:1305-1326` 旁）提供最小「缴纳赎金」入口：一个按钮 + 效果预览；无新顶层菜单、无新组件品类、无完整四选一处置面板。
- 预览 MUST 从权威状态派生（推荐 `getLiubiao196PayRansomPreview(state)`，与 G11/G12/G17 预览同构），显示：金额 `charisma × 20`、原势力名与当前金钱、是否足够（不足禁用并说明「需 1,400 金，现有 1,399」）、释放目标与届满日期；MUST NOT 写死数值、MUST NOT 在 UI 复制公式。
- 非 NPC 俘获、已届满、无俘虏、已缴纳、非法引用 MUST 禁用入口或提交后按 FR-8 原子拒绝；UI MUST NOT 绕过模拟侧权限检查。
- UI 测试 MUST 用 `tests/liubiao196-ui.test.tsx` 既有 dispatch 路径，**新增用例 MUST NOT 用 `exact`**（基线 `TS2769` 保持不修）。

### FR-11 零 schema/version/migration/校验结构变更

- 只扩展 `Liubiao196Command` 联合类型（类型层命令登记）；MUST NOT 新增/删除/重命名 state 字段，MUST NOT 改 `version = 24`、迁移或加载校验结构。
- 所有写值均为既有字段（`resources.gold`、`captive`、`cityId`、`office`、`personRelations`、通知、`log`、记忆）或既有函数写入；若确需字段变更 MUST 停止并报告 Orchestrator。

### FR-12 测试覆盖（§9）

- `tests/liubiao196.test.ts` MUST 覆盖：用例 18 的 1,400/1,399/<700、pay-ransom 成功与全部拒绝、暂停/恢复、原势力付与俘获方不入账、两类届满分叉、玩家身份接替既有流程、原子/确定性、现行版本存档往返、与 G10/G11/G12/G17 区分（TC-17~TC-20）。
- `tests/liubiao196-ui.test.tsx` MUST 断言按钮与预览派生、库存不足禁用与原因（**不用 `exact`**）。
- E2E：仅当既有路径可稳定构造「NPC 俘玩家且未届满」时加浏览器用例，否则如实标注「不适用」并说明理由；MUST NOT 伪造 E2E 证据。

### FR-13 文档联动（§8，Developer 实现阶段义务）

- Designer 本轮不改文档；Developer MUST 按 §8 同步受影响文档，且 `docs/rules/**` 不改正文、`R-MIL-006`/`21.06`/`21.05` 不得误标整条完成、`18_document_numeric_sources.md` 登记 `[状态: 推断]` 知悉项。

---

## 5. 数据 / 状态行为

- **零 state schema 变更、零 version 变更、零迁移变更、零加载校验结构变更**（现行 `version = 24`）。唯一类型层变化为命令联合新增成员（FR-1）。
- **对 `persons` 的影响**：pay-ransom/届满索赎由 `releaseCaptiveCore` 写 `captive=null`、`cityId`=目的地、`office='none'`；届满处斩由 `resolvePersonDeaths` 写 `status='deceased'`、`deathDate`、`office='none'`、`captive=null` 及家庭收尾。其余人物字段逐项深度不变（处斩好感/继承忠诚除外）。
- **对 `personRelations` 的影响**：仅届满处斩分支对「原势力其余存活人物 → NPC 俘获方君主」逐对象写 `favor −10`、`trust` 不变，缺省关系从 `{favor:50,trust:50}` 起点；`from===to` 跳过。
- **对 `factions` 的影响**：pay-ransom 原势力 `resources.gold − charisma×20`、俘获方不变；届满索赎原势力 `−charisma×10`、俘获方 `+charisma×10`；届满处斩仅 §6 君主继承写入（若玩家为原势力君主）与 `rulerAmbitions` 清理，不改任何势力资源。
- **对 `notifications` 的影响**：pay-ransom 成功移除该被俘暂停通知；届满处斩由 `resolvePersonDeaths` 新增既有 `succession-choice` 通知（玩家死亡时）；不新增 kind、不改 pause 判定。
- **对 `log`/`personMemories` 的影响**：每分支恰一条对应 log 与恰一条对应类型记忆；序号/裁剪/重要性复用既有函数。
- **对 `rngState`/`date`/`cities` 的影响**：全程不变；命令/分叉不耗天、不消耗 RNG、不改任何城市字段（含俘获城守军/人口/土地/城防/动员/归属）。
- **失败/边界原子性**：任一前置不满足均以 `fail`/保持态拒绝，状态深度不变；不追加 log/记忆/关系变更/通知，不耗天/RNG。
- **存档往返**：成功后 `serialize`/`deserialize` 必须通过现行版本（24）整档校验；零 version/字段/迁移变化。

---

## 6. UI 行为

- **最小入口（U11）**：在既有人物详情/驻守人物列表的被俘条目（索赎/登用/处斩入口 `≈:1305-1326` 旁）提供「缴纳赎金」按钮与预览；无新顶层菜单、无新组件品类。
- **效果预览**：显示金额 `charisma × 20`、原势力当前金钱与是否足够、释放去向、届满日期；全部从权威状态派生（推荐 `getLiubiao196PayRansomPreview`），不写死、不复制公式。库存不足（用例 18 的 1,399 < 1,400）MUST 禁用并说明原因。
- **权限可见性**：非 NPC 俘获、已届满、无俘虏、已缴纳、非法引用时按钮禁用或提交后原子拒绝；UI MUST NOT 绕过模拟侧权限检查。
- **测试**：`tests/liubiao196-ui.test.tsx` 既有 dispatch 路径；**新增用例 MUST NOT 用 `exact`**。
- **Not applicable 说明**：完整四选一处置面板、新顶层菜单、死亡动画/专页、21.13/21.17/21.18 全面资格界面均不属本任务；E2E 按 FR-12 如实标注适用/不适用。

---

## 7. 边界用例

| 编号 | 边界 | MUST / MUST NOT 判定 |
|---|---|---|
| B1 | 用例 18 缴纳赎金成功 | 魅力 70 → 1,400；原势力 1,500→100；`releaseCaptiveCore` 放人、所属/官职不变；俘获方不入账；恰一 log + 恰一 `'release'` 记忆（FR-4/FR-9）。 |
| B2 | 库存不足 | 原势力 1,399 < 1,400 → 整笔原子拒绝、深度不变、UI 禁用并说明原因（FR-4/FR-10）。 |
| B3 | 非玩家被俘 / 非 NPC 俘获方 | 玩家俘 NPC 走 G11 `ransom-captive`（`× 10`）；本命令 MUST 拒绝，MUST NOT 串用（FR-2/TC-17）。 |
| B4 | 届满当日/之后缴纳 | `dateOrdinal >= 届满序数` → 原子拒绝；跨月跨年用 `addDays`/`dateOrdinal`（FR-8）。 |
| B5 | 非法引用 | playerPersonId 不存在/被俘者已故/`captive===null`/俘获方势力缺失/原势力缺失或等同俘获方/俘虏城失效/`sinceDate` 非法或晚于当日 → 拒绝（FR-8）。 |
| B6 | 单次处置 | 缴纳成功后 `captive===null`，再次提交按 B5 拒绝；不再二次扣款/放人（FR-8）。 |
| B7 | 暂停表达与恢复 | 被俘当日既有 `pause:true` 通知；缴纳后移除该通知、按 §7.3 恢复；无新 kind/字段、不改判定；其它暂停来源保持（FR-3）。 |
| B8 | 执行者 | 仅被俘玩家本人；原势力君主/俘获方君主/其它人代为提交 MUST 拒绝；MUST NOT 经过 `captive!==null` 资格过滤（FR-2）。 |
| B9 | 届满索赎（gold ≥ 700） | 魅力 70、gold=700 恰好 → 原势力 −700、NPC 俘获方 +700、放人、索赎 log + 恰一 `'release'` 记忆（FR-6、TC-9/TC-10）。 |
| B10 | 届满处斩（gold < 700） | gold=699 → 死亡 + 原势力其余存活人物好感各 −10 + 处斩 log + 恰一 `'execution'` 记忆（FR-6、TC-11）。 |
| B11 | 好感对象边界 | 被俘玩家本人（target）排除；含原势力君主（若存活）、其他仍被俘但存活者；排除已故者与俘获方人物；`trust` 不变、clamp 0–100（U2）。 |
| B12 | 玩家为原势力君主被处斩 | §6 立即定新君主 + §7 既有 `succession-choice` 通知；本切片不直接改 `playerPersonId`；不改既有 `choose-successor`（U3/U5）。 |
| B13 | 玩家非君主被处斩 | 不触发 §6 继承；仍产生 §7 玩家死亡接替通知（U3/U5）。 |
| B14 | 被俘期间不继承 | 被俘君主保持引用、`resolvePersonDeaths` 候选过滤 `captive===null`；不提前继承（FR-7）。 |
| B15 | 原子/确定性 | 成功仅允许差分；失败深度不变；不耗 RNG/date；相同输入深度相等（FR-8）。 |
| B16 | 现行版本存档往返 | 成功后 serialize/deserialize 通过 version=24 整档校验；禁 v23 措辞（FR-11）。 |
| B17 | 与 G11 区分 | `pay-ransom`=无参/`×20`/原势力付/俘获方不入账；`ransom-captive`=带参/`×10`/俘获方入账（U1/U6）。 |
| B18 | 与 G12 区分 | 本分支无忠诚 60/好感 −40/所属改俘获方；MUST NOT 用 `'recruitment'` 记忆断言（§2.3）。 |
| B19 | 与 G17 区分 | 用例 18 的处斩是 NPC 分支届满自动结局，不是玩家命令 `execute-captive`；玩家命令 MUST NOT 对其执行（§2.3）。 |
| B20 | 与 G10 区分 | 非玩家被俘仍走一般届满释放；NPC 俘玩家不再保持态、不再一般释放（FR-5）。 |
| B21 | 记忆恰一事件 | pay-ransom 一 `'release'`；届满索赎一 `'release'`；届满处斩一 `'execution'`；`resolvePersonDeaths` 自带 death/succession 不算重复；不新增 eventType/kind（U8）。 |
| B22 | UI 预览派生 | 按钮/金额/库存原因/届满日期来自权威状态、非写死；库存不足禁用；新 UI 用例不用 `exact`（FR-10）。 |

---

## 8. 文档联动（Developer 实现阶段义务，Designer 本轮不改）

按 `docs/README.md` §6 同步下列文件；每份改后 MUST 按该文档 §4 通读自检一次：

| 文档 | 须同步内容 |
|---|---|
| `docs/implementation/02_rule_map.md` | `R-MIL-006`（`:95`）补记「§5.3:144-145 NPC 俘玩家专门分支已实现（无参 `pay-ransom` + 届满专门分叉，复用 G11/G17 核心，零字段/版本变更）」；MUST NOT 因此把整条 `R-MIL-006`/`21.06` 标完成。 |
| `docs/tasks/21_remaining_gaps.md` | `21.06`（`:34`）完成条件补记「判定/释放/届满（G10）、索赎（G11）、登用（G12）、处斩（G17）、NPC 俘玩家专门分支（本切片）完成；全面资格联动（21.13/21.17/21.18）、俘虏事件记忆（21.20）仍待」；MUST NOT 标整条 `21.06`/`R-MIL-006` 完成；`21.05` MUST NOT 因关联死亡处理误标整条完成。 |
| `docs/implementation/03_data_contract.md` | 无需改字段/版本/迁移/校验结构；登记「现行版本 24 下 `pay-ransom` 与届满分叉消费既有 `captive`/`resources.gold`/关系 `favor`，复用既有释放/死亡收尾，零 schema 变化」。 |
| `docs/implementation/01_architecture.md` | 在命令清单登记无参 `pay-ransom` 与「届满分叉复用 G11/G17 共享核心、`resolvePersonDeaths` §5/§6/§7、不新增通知 kind」；不改架构、版本、字段表结构。 |
| `docs/design/02_ui.md` / `04_actions.md` / `05_flows.md` | `UI-MIL-004`（`:301`）与 `A-MIL-005`（`:148-159`）由「未实现」改为「缴纳赎金最小入口/命令已实现」；登记 `F-PRI-001` 反分支一致性；MUST NOT 创设新玩法或新数值，MUST NOT 扩为完整四选一处置面板。 |
| `docs/tasks/18_document_numeric_sources.md` | 承 §2.4.15 先例**新增 §2.4.16**「NPC 俘玩家专门分支（21.06 §5.3:144-145）的推断知悉项」：登记 `[状态: 推断]` ——无参命令形状遵循设计卡、pay-ransom 俘获方不入账（规则未明文）、届满分叉的 actor 取 NPC 俘获方君主、玩家死亡复用既有 §7 接替流程、门槛与好感对象口径；附 `[来源]`/`[依据]`/局限，**不改 `docs/rules/**` 正文**、不宣称来源核验通过。 |
| `docs/rules/**` | **不改正文**（唯一权威）。任何落地歧义按 §11 由 Orchestrator 裁定，MUST NOT 由 Developer 自行改写规则。 |

---

## 9. 验收标准与具体测试用例

> 各用例 MUST 调用真实运行链：`tests/liubiao196.test.ts` 用 `applyLiubiao196Command`（含 `advance-day` 触发 G10 届满分叉），UI 用 `tests/liubiao196-ui.test.tsx` 既有 dispatch 路径，E2E 用 `e2e/mvp.spec.ts`。状态预期唯一依据为 §5.3:143-145、§7 用例 17/18、`01_time.md` §7.1/§7.3、`08_character.md` §5/§6/§7、`06_npc.md` §9 与 §11 裁定，不构成新规则来源。

### 9.1 验收标准（AC-*，逐条可判定）

| AC | 验收项 |
|---|---|
| AC-1 | 新增无参 `pay-ransom` 命令并登记入既有分派/包装（FR-1、U1）。 |
| AC-2 | 仅被俘玩家本人可执行；原势力君主/俘获方君主/其它人代为提交拒绝；不经过 `captive!==null` 资格过滤（FR-2、B3/B8）。 |
| AC-3 | 被俘当日既有 pause 通知表达、缴纳后移除并恢复；无新 kind/字段、不改判定（FR-3、B7）。 |
| AC-4 | 金额 `charisma×20`（1,400）单一来源、原势力付、库存不足（1,399）原子拒绝、俘获方不入账、按释放口径放人（FR-4、B1/B2）。 |
| AC-5 | `releaseExpiredCaptives:1126` 保持态由专门分叉替代；非玩家被俘仍走 G10（FR-5、B20）。 |
| AC-6 | 届满 `gold≥700` → 索赎（原势力 −700、俘获方 +700、`release` 记忆）；`gold<700` → 处斩（死亡 + 好感 −10 + `execution` 记忆）；两分支不串用（FR-6、B9/B10）。 |
| AC-7 | 届满处斩复用 `resolvePersonDeaths` 完成 §6/§7；本切片不直接改 `playerPersonId`、不新增接替逻辑；被俘期间不继承（FR-7、B12/B13/B14）。 |
| AC-8 | 原子/不变量：成功仅允许差分、失败深度不变、不耗天/RNG、确定性（FR-8、B15）。 |
| AC-9 | 每分支恰一条 log 与恰一条对应类型记忆、不新增 eventType/kind、序号/裁剪复用（FR-9、B21）。 |
| AC-10 | UI 最小入口与派生预览、库存不足禁用说明、不用 `exact`（FR-10、B22）。 |
| AC-11 | 零 state schema/version/migration/校验结构变化；现行版本 24 整档通过、禁 v23 措辞（FR-11、B16）。 |
| AC-12 | 模拟/UI/E2E 覆盖成功与全部拒绝路径；E2E 不适用如实标注、不伪造（FR-12、TC-22）。 |
| AC-13 | 与 G10/G11/G12/G17 严格区分；文档联动完成、`R-MIL-006`/`21.06`/`21.05` 不误标整条完成；推断知悉项已登记（FR-13、§8）。 |

### 9.2 具体测试用例（TC-*，Given / When / Then）

| 用例 | 覆盖 | Given / When / Then（含精确状态断言） |
|---|---|---|
| **TC-1** 用例 18 缴纳赎金成功 | AC-4/9/B1 | **Given** 魅力 70 玩家人物 `P` 被 NPC 势力 `N` 俘获（`captive.byFactionId=N`），原势力 `O.resources.gold=1,500`，`P` 存活、被俘当日暂停通知存在；**When** 提交 `{type:'pay-ransom'}`；**Then** `O.gold===100`（扣 1,400）、`N.resources.gold` 逐项不变、`P.captive===null`、`P.factionId===O.id`、`P.office` 保持 `'none'`、回原势力城市（无城则浪人留俘获城），恰一条含「缴纳赎金/1,400」的 log、恰一条 `eventType:'release'` 记忆，被俘暂停通知被移除，其余字段深度不变。 |
| **TC-2** 库存不足 | AC-4/B2 | **Given** 同 TC-1 但 `O.gold=1,399`（<1,400）；**When** 提交 `pay-ransom`；**Then** `fail` 原子拒绝、完整序列化状态（含 log/notifications/RNG/date/关系/资源）深度相等、暂停通知仍在、UI 禁用并显示「需 1,400 金，现有 1,399」。 |
| **TC-3** 非玩家被俘 / 非 NPC 俘获方 | AC-2/B3 | **Given** 玩家俘 NPC（俘获方为玩家势力）或玩家人物未被俘；**When** 提交 `pay-ransom`；**Then** 原子拒绝、深度不变；既有 `ransom-captive`（`×10`）路径保持可用且不串用。 |
| **TC-4** 届满拒绝 | AC-4/B4 | **Given** `sinceDate=196-12-20` 的被俘玩家，推进到 197-01-19（届满日）及之后；**When** 提交 `pay-ransom`；**Then** 原子拒绝、深度不变；用 `addDays`/`dateOrdinal` 序数验证跨年非 `day+30`。 |
| **TC-5** 非法引用 | AC-4/B5 | **Given** `state.playerPersonId` 不存在/被俘者已故/`captive===null`/俘获方势力缺失/原势力缺失或等同俘获方/俘虏城失效/`sinceDate` 非法或晚于当日；**When** 提交；**Then** 原子拒绝、深度不变。 |
| **TC-6** 单次处置 | AC-4/B6 | **Given** TC-1 已缴纳成功的 `P`；**When** 再次提交 `pay-ransom`；**Then** 按 `captive===null` 原子拒绝，不再扣款/放人/写记忆。 |
| **TC-7** 暂停与恢复 | AC-3/B7 | **Given** 被俘当日仅一条玩家暂停通知、无手动暂停；**When** 成功缴纳；**Then** 该通知被移除、下一次 `advance-day` 按 §7.3 只前进一天；另有手动暂停或其它玩家通知时提交成功仍保持暂停；全程通知 kind 联合不变。 |
| **TC-8** 执行者权限 | AC-2/B8 | **Given** 夹具令调用者非被俘玩家本人（如原势力君主/俘获方君主身份提交）；**When** 提交；**Then** 原子拒绝、深度不变；MUST NOT 经 `getLiubiao196CityActionPersons:1668` 等过滤放行人。 |
| **TC-9** 届满索赎分叉 | AC-6/B9 | **Given** 魅力 70 玩家被 NPC 俘获，届满日 `O.gold=1,000`（≥700）、 NPC 俘获方 `N.gold` 已知；**When** 执行 `advance-day` 到届满日；**Then** `O.gold===300`、`N.gold===原值+700`、`P.captive===null` 并回原势力、恰一条索赎 log、恰一条 `cityId:null` 的 `'release'` 记忆，`P.status==='alive'`，无 `'execution'` 记忆、无好感变更。 |
| **TC-10** 索赎/处斩门槛边界 | AC-6/B9/B10 | **Given** 魅力 70、届满日 `O.gold=700`（恰好）与独立场景 `O.gold=699`；**When** 分别推进到届满；**Then** 700 走索赎分支（原势力 0、俘获方 +700、玩家存活）；699 走处斩分支（玩家死亡、无资金流）；边界用 `>=` 严格判定。 |
| **TC-11** 届满处斩分叉 | AC-6/9/B10 | **Given** 魅力 70 玩家 `P` 被 NPC 俘获，届满日 `O.gold=699`；`O` 另有存活人物 `R`（君主，若非 P）、`H`，`favor(R→N君主)=50,trust=70`、`favor(H→N君主)=5,trust=60`，`P.factionId=O`；**When** 推进到届满日；**Then** `P.status==='deceased'`、`P.deathDate===当日`、`P.captive===null`、`R→N君主 favor===40/trust===70`、`H→N君主 favor===0/trust===60`（clamp），恰一条含处斩来源的 log、恰一条 `eventType:'execution'` 记忆（`importance===2`、`cityId=俘获城`），`P` 本人不产生好感写入，无资金流。 |
| **TC-12** 玩家为原势力君主被处斩 | AC-7/B12/U3 | **Given** `O.rulerPersonId===P.id`，届满 `O.gold<700`，`O` 有合法继承人 `S`；**When** 推进到届满；**Then** `O.rulerPersonId===S.id`（§6）、`P.status==='deceased'`、生成既有 `kind:'succession-choice'`、`pause:true` 的 `succession-choice` 通知（候选排除被俘/已故），`state.playerPersonId` 本切片内不变、仍指向 `P`，`choose-successor` 行为未被改动，通过现行整档校验。 |
| **TC-13** 玩家非君主被处斩 | AC-7/B13 | **Given** `O.rulerPersonId!==P.id` 且另有存活君主 `R`，届满 `O.gold<700`；**When** 推进到届满；**Then** `O.rulerPersonId===R.id` 不变、无继位 log/记忆，仍生成 §7 玩家死亡接替通知，`P.status==='deceased'`。 |
| **TC-14** 被俘期间不继承 | AC-7/B14 | **Given** 玩家为其原势力君主且已届被俘态（未届满）；**When** 推进若干日但未到届满；**Then** `O.rulerPersonId===P.id` 不变、无 `succession-choice` 通知、无死亡处理；`resolvePersonDeaths` 候选过滤 `captive===null` 生效。 |
| **TC-15** 原子/确定性 | AC-8/B15 | **Given** 完整状态快照（含 `rngState`/`date`/城市守军/资源/人口/城防/动员/通知/记忆）；**When** 执行一次成功缴纳、一次库存不足拒绝、一次届满成功分叉；**Then** 成功差分严格限于 FR-4/FR-6 允许集合，失败深度相等；两组相同初始状态+相同操作结果深度相等、不耗 RNG、日期变化仅来自 `advance-day` 本身。 |
| **TC-16** 现行版本存档往返 | AC-11/B16 | **Given** TC-1/TC-9/TC-11 各自成功后状态；**When** `serialize`/`deserialize`；**Then** 通过 version=24 整档校验（`:3468/:3470` 与 captive 段），零 version/字段/迁移变化，成功后果保持；规格文本与实现注释 MUST NOT 出现「v23 整档校验」。 |
| **TC-17** 与 G11 索赎区分 | AC-13/B17 | **Given** 同一被俘者分别构造「玩家被 NPC 俘」与「玩家俘 NPC」两个独立分支；**When** 分别提交 `pay-ransom` 与 `ransom-captive`；**Then** `pay-ransom` 无参、`×20`、原势力付、俘获方不入账、actor 为被俘玩家；`ransom-captive` 带 `factionId/personId`、`×10`、俘获方入账、actor 为玩家俘获方君主；两分支 log/记忆语义不串用。 |
| **TC-18** 与 G12 登用区分 | AC-13/B18 | **Given** 同被俘者的独立分支；**When** 提交 `draft-captive` 与 `pay-ransom`；**Then** 登用分支仍改所属/忠诚 60/好感 −40 且有 `'recruitment'` 记忆；缴纳分支无这些效果，仅有 `'release'` 记忆。 |
| **TC-19** 与 G17 玩家命令区分 | AC-13/B19 | **Given** 用例 18 场景（魅力 70 玩家被 NPC 俘、原势力 1,399、届满 <700）；**When** 考察玩家命令 `execute-captive` 与 `pay-ransom`；**Then** `execute-captive` MUST 因「俘获方非玩家/目标为玩家」原子拒绝，用例 18 的处斩只能由届满分叉自动产生；MUST NOT 用玩家命令顶替 NPC 分支。 |
| **TC-20** 与 G10 一般释放区分 | AC-5/B20 | **Given** 两个独立被俘者：非玩家人物被 NPC 俘、玩家人物被 NPC 俘，均到届满；**When** 推进到届满；**Then** 前者按 G10 一般释放并写 G10 文案；后者进入专门分叉（索赎或处斩），MUST NOT 一般释放、MUST NOT 保持被俘态。 |
| **TC-21** 恰一记忆与 log | AC-9/B21/U8 | **Given** TC-1/TC-9/TC-11 场景；**When** 各自成功；**Then** 缴纳=恰一 `'release'`、届满索赎=恰一 `'release'`、届满处斩=恰一 `'execution'`（不因 `resolvePersonDeaths` 自带 death/succession 记忆而写第二条 execution）；序号连续、超 100 条裁剪一致、`eventType` 联合不变、通知 kind 联合不变。 |
| **TC-22** UI 最小入口与预览 | AC-10/12/B22 | **Given** 玩家被 NPC 俘且未届满，原势力 1,399；**When** 经既有 dispatch 路径渲染被俘条目/暂停通知；**Then** 可见「缴纳赎金」按钮与派生预览（1,400、原势力 1,399、不足原因、届满日期），按钮禁用；无新顶层菜单/四选一面板；**新增用例 MUST NOT 用 `exact`**；E2E 若路径不稳定则标注「不适用」并说明，不伪造。 |

**验收总标准**：TC-1–TC-22 覆盖 §5.3:138/139/141/142/143/144/145/147、§7 用例 17/18、`01_time.md` §7.1/§7.3、`08_character.md` §5/§6/§7、`06_npc.md` §9 的 In-Scope 部分与 U1–U11 落地口径。

**本切片完成后整条 `21.06` 仍未闭合**：全面资格联动（21.13/21.17/21.18）、21.20 俘虏事件记忆仍待；本任务完成 MUST NOT 被报告为整条 `R-MIL-006`、整条 `21.06`、整条 `21.05` 或其它子任务完成。

---

## 10. 验证命令

仅使用 `package.json`（`:6-18`）中真实存在的脚本；`pretest`/`pretypecheck`/`prebuild`/`pretest:e2e` 会调用 `generate:domestic-development-params`，按既有约定执行：

- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run test:e2e`

四项均为实现完成门禁；涉及命令分派、届满分叉、资金流、释放/死亡收尾、关系写入、记忆、现行版本存档往返与 UI 呈现，不得以仅通过类型检查替代。`npm run test:e2e` 按 U11/FR-12：若 E2E 路径不适用，Developer MUST 如实标注「不适用」及理由，不得声称通过或伪造。**项目无 `lint` 脚本，`docs/tasks/19_automatic_spec_checks.md` 的 `spec-check` 尚未实现，MUST NOT 假定、新增或声称这两类工具通过。** Developer MUST 记录实际退出码并 MUST NOT 借本切片修复或放宽既有基线。

---

## 11. 关键裁定 U1–U11（逐项推荐 + 理由）

> 以下 U1–U11 由 Designer 随本规格登记推荐裁定；按用户 2026-11-24「全部连续推进」授权，本规格状态为 `Approved`，Developer 必须按裁定实现。裁定均为既有规则的可测落地解释，不改 `docs/rules/**`。

- **U1 裁定（命令形状与执行者/权限）→ 采纳「无参命令 + 被俘玩家本人执行」。** 命令 `Readonly<{ type: 'pay-ransom' }>`（**无参数**），执行者 = 被俘的玩家人物本人（`state.playerPersonId`）；从状态派生 `capturerFactionId = captive.byFactionId`，MUST NOT 要求原势力君主或俘获方君主权限，MUST NOT 经 `captive!==null` 资格过滤。理由：权威设计卡 `A-MIL-005` §6 明文「输入参数：无」「执行者：被俘的玩家人物（由玩家代为决定）」，`design/01_vision.md:59` 明文「被俘时仍可进行个人行动，例如…缴纳赎金脱身」；无参形状从状态派生身份，天然避免非法引用。**开放项：用户背景假设的 `factionId + personId` 与设计卡不符**，已显式记录；若 Orchestrator 决定为形状一致性改为带参，须 Designer 修订并重新明确批准（§12）。
- **U2 裁定（被俘玩家是否算好感 −10 对象）→ 不算。** 届满处斩时对象 = `factionId === originalFactionId && status === 'alive' && id !== target.id`；被俘玩家本人即 `target`，必须排除；含原势力君主（若存活且非 target）与其他仍存活/仍被俘者；`trust` 不变、clamp 0–100，与 §6 继承忠诚 −10 严格区分。理由：§5.3:141 明文「其余存活人物」，`execute-captive` 既有用例 TC-7/U5 同口径；规则只要求存活（未排除仍被俘者），玩家不因其身份额外获得或免除该效果。
- **U3 裁定（玩家被处斩后 `playerPersonId` 处理，最关键）→ 本切片不直接改写，复用既有 §7 流程并登记。** 届满处斩复用 `resolvePersonDeaths:2034`，由该函数按既有逻辑生成 `kind:'succession-choice'`、`pause:true` 的接替通知（候选排除被俘/已故）；`playerPersonId` 在**本切片内保持不变**，由既有 `choose-successor:2711/:2735` 在玩家选定后写入；MUST NOT 新增接替候选/通知/命令、MUST NOT 改既有 `choose-successor` 行为。登记为 21.13/21.14「全面资格/身份与接替联动」的剩余缺口。理由：「玩家人物死亡→暂停→选接替者→切换身份」是 `08_character.md` §7 已存在的完整流程，死亡收尾已自动触发；直接在本切片抢写 `playerPersonId` 会绕过 §7 候选/野望/身份规则并使切片膨胀，违反最小原则。§5.3:147 的「君主被处斩按 §6 立即定新君主」属**势力层**继承，由同一 `resolvePersonDeaths` 覆盖，与玩家身份接替并存、互不替代（见 U5）。**需 Orchestrator 知悉：这是本次最关键开放项，推荐答案为「不直接处理，靠既有流程」。**
- **U4 裁定（被俘暂停表达与缴纳后恢复）→ 既有通知/字段，不新增。** 被俘当日暂停用既有 `Liubiao196Notification`（`pause:true`；`kind` 取 `:104` 既有值，推荐与玩家绑定的 `'person-event'`，若战斗结算已有 `battle-complete` 暂停通知则复用），MUST NOT 新增 kind/pause 字段、MUST NOT 改 `isLiubiao196PlayerNotification:176`；缴纳成功后移除该条被俘暂停通知，按 `01_time.md` §7.3 自动恢复，但其它暂停来源（手动暂停/其它通知/对话框）保持。理由：规则只要求「暂停」这一行为，不要求新通知类别；既有暂停门禁与恢复条件已实现，最小复用即可满足用例 18「MUST 暂停」。
- **U5 裁定（届满自动处斩时玩家君主是否触发 §6 继承）→ 触发。** 若被俘玩家为其原势力君主，届满处斩 MUST 由 `resolvePersonDeaths:2034` 按 §6 立即定新君主；非君主不触发；被俘期间（未处斩）MUST NOT 触发继承。理由：`04_military.md` §5.3:147 明文「君主被处斩时 MUST 按该节立即确定新君主」，前半「君主被俘 MUST NOT 触发继承」由 G10 的 `captive===null` 候选过滤保证；复用既有死亡收尾零额外成本。与 U3 玩家身份接替并存、互不替代。
- **U6 裁定（「原势力金钱」与支付/入账边界）→ 原势力取 `target.factionId`；pay-ransom 俘获方不入账；届满索赎俘获方入账。** 判定与支付均取被俘者原势力 `factions[].resources.gold`，MUST NOT 取俘获方或玩家自有库存；pay-ransom 原势力 `−charisma×20`（70→1,400）、俘获方 NPC 库存不变；届满索赎原势力 `−charisma×10`（70→700）、俘获方 NPC `+700`(按 G11 同构)。「log-only」仅指不新增通知 kind/eventType/字段，不排除规则明文资金流与 §7 既有 `succession-choice` 通知。理由：§5.3:142 对索赎明文「俘获方 MUST 获得」，`A-MIL-005`/§5.3:144 只明文「由原势力库存支付」而未提俘获方入账； Designer MUST NOT 自创入账数值，故登记 `[状态: 推断]` 知悉项（§8、U11）。
- **U7 裁定（G11/G17 核心复用方式）→ 抽取共享核心，不放宽玩家命令守卫。** Developer MUST 从 `ransomCaptive:1180`/`executeCaptive:1397` 抽出共享核心（如 `ransomCaptiveCore(state, target, capturerFactionId, actorId)` / `executeCaptiveCore(state, target, capturerFactionId, capturerLordId)`）：玩家命令 wrapper 保留「玩家=俘获方君主」与「处斩拒绝玩家目标」校验；届满分叉以 NPC 俘获方君主为 actor、目标可为玩家、系统自动触发。MUST NOT 复制第二套资金流/死亡/记忆逻辑，MUST NOT 放宽玩家命令既有守卫。理由：`executeCaptive` 结构性拒绝玩家目标且要求玩家为俘获方君主，直接调用无法实现 NPC 俘玩家分叉；抽取共享核心既满足复用又不破坏 G11/G17 已批准语义。
- **U8 裁定（记忆与 log 口径/恰一事件）→ 分支各恰一条既有类型记忆。** pay-ransom = 恰一条 log + 恰一条 `'release'` 记忆（`cityId:null`）；届满索赎 = 恰一条索赎 log + 恰一条 `'release'`（`cityId:null`）；届满处斩 = 恰一条处斩 log + 恰一条 `'execution'`（`importance=2`、`cityId=俘获城`）；`resolvePersonDeaths` 自带 `death`(+`succession`) 记忆属既有处理，不算重复。序号/裁剪/source 由 `recordPersonMemories:1679` 派生，不新增 eventType/kind、不显式 `source:'public'`。理由：`06_npc.md` §9 与 G11/G17 先例一致；「恰一事件」指每分支新增一条对应类型记忆，不重复写第二条。
- **U9 裁定（分叉失败路径与原子性）→ 前置全校验后一次性产生 next，失败保持被俘态。** 分叉在 `releaseExpiredCaptives` 内纯函数式计算；任一前置不满足 MUST 保持该被俘者原态（等价旧保持态）并写一条说明 log，MUST NOT 部分改资源/死亡/记忆、MUST NOT 使整日结算半途 throw；同一 `advance-day` 内只处理一次、不耗 RNG。理由：`advanceDay` 是全日结算链，半途 throw 会留下不一致状态；保持态是既有安全默认（G10 U6），失败回退到它最小且安全。
- **U10 裁定（版本措辞、FR 措辞与整档校验）→ 现行版本 24、MUST/MUST NOT。** 全规格禁止「v23 整档校验」，一律写「现行版本（version = 24）」（`:138/:886/:3468/:3470/:4129`）；FR 用 MUST/MUST NOT，不写「推荐/可以/逐步完善」；零 schema/version/迁移/校验结构变更；结果必须通过现行整档校验。理由：四个先前规格的 v23 属措辞滞后，代码事实为 24；与 `copilot-instructions.md` 规则层书写约定一致。
- **U11 裁定（UI/推断知悉项与剩余缺口登记）→ 最小入口 + 明确不闭合。** UI 只在既有被俘条目/暂停通知加「缴纳赎金」按钮与派生预览，无新顶层菜单/四选一面板；在 `docs/tasks/18_document_numeric_sources.md` 承 §2.4.15 新增 §2.4.16 登记 `[状态: 推断]` 知悉项（无参命令形状、俘获方不入账、届满分叉 actor、玩家死亡复用既有 §7、门槛与好感对象口径），不改规则正文、不宣称核验通过；明示本切片完成后整条 `21.06` 仍未闭合（21.13/21.17/21.18 全面资格联动、21.20 记忆仍待），`R-MIL-006`/`21.06`/`21.05` MUST NOT 误标完成。理由：与 G10–G12/G17 先例一致，保持推断态透明、避免误标完成。

---

## 12. Designer 通读自检与交付摘要

- **自检结论**：逐条核对 `04_military.md` §5.3 全段与 §7 用例 17/18、`01_time.md` §7.1/§7.3、`08_character.md` §5/§6/§7、`06_npc.md` §9、`design/04_actions.md` §5/§6、`design/02_ui.md` §5.7/`UI-MIL-004`、`design/01_vision.md:59`、`21_remaining_gaps.md:34`、`02_rule_map.md:95`，G10/G11/G12/G17 Approved 规格与真实代码落点后，规则正文之间未发现直接矛盾；规格全部要求均为对既有规则的可测转写，未创设数值、未改写规则、未扩大范围。已按 `spec/README.md` Required contents 覆盖 Title / 状态 `Approved` / 来源需求 / 范围（含 Out-of-Scope）/ FR / 受影响模块（真实行号）/ 数据状态行为 / UI 行为 / 边界用例 / AC + Given-When-Then TC / 验证命令 / 裁定记录。§2.4、§5、§11 已显式给出「无参命令与背景差异」「原势力付/俘获方不入账与 log-only 含义」「玩家身份不直接改写而复用既有 §7 流程」「被俘不继承/处斩继承」「本切片完成后 21.06 仍未闭合」的隔离口径，并避免二次缴纳、一般释放误用与半实现状态。
- **状态**：`Approved`（用户 2026-11-24「全部连续推进」授权下本次 Designer 切片的显式指示；§11 裁定记录为权威）。本规格为 Designer 产物，MUST NOT 被当作实现、运行或验收通过的证明。
- **覆盖摘要**：功能需求 **13** 条（FR-1 ~ FR-13）；验收标准 **13** 条（AC-1 ~ AC-13）；具体测试用例 **22** 条（TC-1 ~ TC-22，Given/When/Then）；边界用例 **22** 条（B1 ~ B22）；裁定 **11** 条（U1 ~ U11）。
- **文档联动义务**：已在 §8 列出 Developer 实现阶段须同步的 7 类文档；明确 `docs/rules/**` 不改正文、`R-MIL-006`/`21.06`/`21.05` 不得误标整条完成、`18_document_numeric_sources.md` 新增 §2.4.16 登记 `[状态: 推断]` 知悉项。
- **需 Orchestrator 知悉/决策的开放项**：① U1 命令形状——权威设计卡为「无参」，用户背景假设 `factionId + personId`，本规格按设计卡裁定为无参，若改带参须 Designer 修订并重新批准；② U3 玩家被处斩后 `playerPersonId`——推荐本切片不直接改写、复用既有 `succession-choice` + `choose-successor`，登记 21.13/21.14 剩余缺口（最关键裁定）。
- **交付物**：仅本文件 `spec/player-captive-ransom-21-06.md`；未修改其它任何文件。
