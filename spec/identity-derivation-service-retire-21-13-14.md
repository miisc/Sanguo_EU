# 身份即时推导 + 仕官 / 下野（批次 B 第一最小可验证切片）· Gap 21.13 / 21.14 任务实现规格

- **状态：`Approved`**。依据用户 2026-11-24「全部连续推进所有缺口」授权，由本次自主开发循环 Orchestrator 显式授权 Designer 直接产出 Approved 规格（与 `spec/execute-captive-21-06.md` 等的批准口径一致）。本批准仅表示规格可作为 Developer 实现与 Simulator/Reviewer 验收依据，**不表示代码已实现、已运行或已验收通过**；亦**不代表 21.13 / 21.14 整条闭合**（见 §9）。
- **来源需求：**本次 Designer 切片，交付批次 B「身份与个人动作链」的第一个最小可验证切片：把 `21.13`（`docs/tasks/21_remaining_gaps.md:41`）的**身份即时推导** helper 与 `21.14`（`:42`）的**仕官 / 下野**两条个人动作合并为一个可独立验证玩法的切片。历史裁定「纯 helper 无可见消费者，需与 21.14 一并做」由本切片满足：仕官 / 下野的资格检查 MUST 调用身份推导 helper。
- **任务性质：**把已确定的游戏规则转写为可测的任务规格。本规格**不创设、不改写游戏规则**；游戏行为唯一权威是 `docs/rules/10_identity.md` §1 / §3 / §4 / §5 / §5.3 / §5.4 与 §7 用例 6、9，以及 `docs/rules/08_character.md` §4、`docs/rules/06_npc.md` §9。`10_identity.md` 全篇 `[状态: 推断]`，本切片所有玩法数值均为「规则明文但属推断落地」的知悉项，登记于 U14；不得标为「来源核验通过」或「用户明确确认」。
- **追踪 ID：**`R-IDN-001`（`docs/implementation/02_rule_map.md`：`10_identity.md` §1–§3）、`R-IDN-002`（同文件：§4–§5，`21.14`）；复用 `A-PER-004`（仕官）、`A-PER-005`（下野）与 `UI-PER-002`。**不新增品类 ID**；命令名按 U1 / U13 登记为 `serve-faction` / `retire-from-faction`。
- **Designer 工具边界：**本轮只创建/编辑本文件 `spec/identity-derivation-service-retire-21-13-14.md`；**不修改** `docs/`、`src/`、`tests/`、`e2e/`、`package.json`、其它 `spec/` 或任何状态文件；不委派、不实现代码或测试、不运行 npm 命令。
- **基线前提（用户已确认背景，本轮未重复调研）：**当前 `npm test` 381✓/0✗、`npm run typecheck` 与 `npm run build` Exit 0；批次 A（俘虏链，21.05 / 21.06）已闭合，处斩 / NPC 俘玩家 / 事件撤离已实现，被俘或撤离会把人物转为无所属（`factionId === null`），因此「浪人仕官」是直接衔接的现实玩法闭环。当前存档版本为 **v24**（`Liubiao196State.version: 24`）；本切片**零 schema、零 version、零迁移、零加载校验结构变更**。

---

## 1. 规则锚点与关键代码事实

### 1.1 逐条规则锚点（仅引用，不改写）

| 规则锚点 | 本切片对应要求 |
|---|---|
| `docs/rules/10_identity.md` §1:8–15 | 身份由状态即时推导、MUST NOT 单独存储；君主 = 某势力当前君主，武将 = 有所属但非君主的存活人物，浪人 = 无所属存活人物；玩家势力 = 玩家人物所属势力，浪人时无玩家势力；「与玩家势力相关」在无玩家势力时回退为「玩家人物本人参与」（FR-1、FR-2、U2/U3）。 |
| §3:25–51 | 身份权限表：仕官仅浪人、下野仅武将；权限不足 MUST 失败且 MUST NOT 改变任何状态；身份改变时权限 MUST 在同一步随之改变；身份行动清单含仕官/下野（FR-4/FR-8、FR-13）。 |
| §4:53–70 | 名望 0–1000 整数、所有变化后钳制；开局 `魅力×2 + 君主城数×20`；下野 −20。本切片只消费开局已有 `reputation`、仕官阈值 200、下野 −20，其余名望来源属 Out-of-Scope（FR-9、U8、§2.3）。 |
| §5:72–74 | 个人行动执行者 MUST 存活、未在途、未重病；除赠礼外不消耗势力金钱或粮草（FR-2、FR-6、FR-9）。 |
| §5.3:89–93 | 仕官：执行者 MUST 为浪人；所在城市所属势力 MUST 有存活君主；该君主对执行者好感 ≥50 **或** 执行者名望 ≥200 成功，否则失败且状态不变；成功后所属 = 该势力、忠诚 = 70、官职 = 无（FR-4–FR-6、U4/U5/U6）。 |
| §5.4:95–98 | 下野：执行者 MUST 为武将且 MUST NOT 是在途出征主将/副将；所属置空、官职解除、原君主好感 −30、名望按 §4、驻地不变（FR-8–FR-10、U8/U9）。 |
| §7 用例 6（`:150`） | 名望 150、君主好感 40 仕官失败；好感 50 成功且忠诚 70（TC-4/TC-5/TC-6）。 |
| §7 用例 9（`:153`） | 玩家下野后当日第 12 步野望判定按 `rules/09_ambition.md` §3 处理失效——**该时点处理属 21.16 / 21.18，Out-of-Scope**；本切片只写身份/所属变化与引用闭包（§2.3、U9）。 |
| `docs/rules/08_character.md` §3.3 / §4 | 重病人物 MUST NOT 执行 §5 个人行动；有效属性口径不变（FR-2）。 |
| `docs/rules/06_npc.md` §9:127–135、§9.1 | `eventType` 合法联合、source/importance、序号/裁剪 100 条、记忆只记录已结算结果不重复施加数值；仕官复用 `recruitment`（importance 1），下野无合适类型故只 log（FR-11、U11）。 |
| `docs/implementation/03_data_contract.md` §2.10 | `S-PER-IDENTITY` 明确「身份由 `factionId`、势力君主映射与存活状态推导，不新增 identity 字段」；`S-PER-OFFICE` / `S-FACTION-RULE` / `S-CAMPAIGN-LIFE` 为字段与在途判定入口；§3 全局不变量（引用闭包、决定性等）（FR-1、FR-10、FR-13）。 |
| `docs/design/04_actions.md` §13 `A-PER-004` / §14 `A-PER-005`，`docs/design/02_ui.md` `UI-PER-002` §9.1，`docs/design/05_flows.md` §权限检查 | 浪人见仕官、武将见下野，不可用项以禁用态标注阻碍；既有最小 UI 形态不新开顶层菜单（FR-12、U12/U13）。 |
| `docs/tasks/21_remaining_gaps.md:41–42`、`docs/implementation/02_rule_map.md` `R-IDN-001`/`R-IDN-002` | 本切片的登记落点；实现后只记局部进展，MUST NOT 误标整条完成（§7、§9）。 |

### 1.2 关键代码事实（只读核对；Developer 以源码为准）

- 版本与人物字段：`src/simulation/liubiao196.ts:138` 为 `version: 24`；读档接受 4–24（`:3672`），旧档字段重写只在 `saveVersion < 17` 分支（`:3842–3882`，含 `reputation` 重置），**v24 存档往返不会重写 `reputation`**。人物 `factionId/cityId/office` 在 `:35`、`captive` 在 `:36`、`status/health` 在 `:37/:44`、`reputation/loyalty` 在 `:38/:43`、`nextMemorySequence` 在 `:42`。
- 命令联合 `Liubiao196Command:192–226`；分派 `applyLiubiao196CommandCore:2908`；统一包装 `applyLiubiao196Command:3424`（日志裁剪 + 情报刷新）；拒绝统一用 `fail:376`。新增两个命令属**类型层登记**，不是 state schema 变化。
- 关系 helper：`getLiubiaoPersonRelation:380–384`（无记录默认 `{favor:50, trust:50}`，`from === to` 返回 100）；`adjustPersonRelation:385–394`（favor/trust 分别 clamp 0–100）；数值钳制 `clamp:485`（`clamp(value, 0, 1000)` 满足 §4）。
- 在途判定 `isPersonInTransit:1850–1853`（`personTransfers` 或 `campaigns` 主/副将）；`getLiubiao196CityActionPersons:1855–1859` 为既有驻城资格口径。
- 引用闭包 `clearFactionlessReferences:1040–1057`：清理君主/继承人（含顶层）、`personTransfers`、`rulerAmbitions`，并对在途出征主副将引用 throw「§5 停止并报告」；本切片下野前置资格已拒绝在途，故复用时不会再触发该 throw。
- 记忆：`Liubiao196PersonMemory.eventType:50` 的联合**不含**「下野/离任」类；`recordPersonMemories:1866–1908` 按 `eventType` 推 importance（`recruitment` 为 1）、按参与者/同城/视野推 source、分配序号并裁剪至 100 条；`recordPersonMemory:1910–1912` 为单事件包装。
- 加载校验：`factionlessForbiddenRefs:4040–4054`（无所属人物不得作为势力君主/继承人、在途人物调动、出征主副将引用）；`rulerAmbitions` 持有者为玩家人物时要求顶层 `rulerPersonId === holder`（`:4431–4434`）——因此**下野 MUST 清理指向下野者的 `rulerAmbitions`**，否则 v24 往返失败（FR-10）。当前 `ambition`（非 `rulerAmbitions`）只校验 `holderPersonId === playerPersonId`（`:3963–3978`），本切片不改该字段（U9）。
- UI：人物列表为选中城市的「驻守人物」列表 `src/Liubiao196.tsx:1303–1360`，已含同城浪人（`selectedCityOfficers:509`）；被俘处置按钮与权威预览同构范式在 `:1307–1358`，预览入口 `getLiubiao196DraftPreview:1287` 等；个人动作执行者一律 `state.playerPersonId`（如 `marry-person` 分派 `:2947–2956`），无显式 actor 参数。
- 角色切换：`select-player-character` 当前固定拒绝（`applyLiubiao196CommandCore:2910–2913`），`liubiao196PlayableCharacterIds` 仅 `liu-biao`；因此「玩家本人可操作」= `state.playerPersonId`，不新增可选对象（U12）。

### 1.3 通读冲突检查

Designer 逐条核对 §1.1 全部锚点、`21_remaining_gaps.md:41–42`、`02_rule_map.md`、`03_data_contract.md` §2.10、既有规格与真实代码后，**规则正文之间未发现阻断冲突**。两处需要任务级裁定但不构成规则冲突：（a）设计卡 §14 标题命令名为 `leave-faction`，用户指定 `retire-from-faction`（U13）；（b）设计卡 §13 允许 `factionId` 参数且默认为所在地势力，而规则只有唯一合法目标，本切片只采用默认口径（U1）。若实现中发现与 `docs/rules/**` 正文冲突，MUST 停止并报告 Orchestrator，由 Designer 重订规格。

---

## 2. 范围

### 2.1 In-Scope（本切片 MUST 完成）

1. **身份推导 helper**（FR-1）：从状态即时推导任一存活人物 `ruler`/`officer`/`ronin`；玩家势力 helper（浪人时 `null`）；「与玩家势力相关」判定（无玩家势力时回退到玩家本人）。纯函数、无状态变更、确定性。
2. **通用个人行动资格 helper**（FR-2）：存活/未在途/非重病/未被俘 + 身份专用条件，玩家与 NPC 共用同一判定；拒绝原因可区分。
3. **`serve-faction`**（FR-3–FR-6）：浪人仕官，目标势力 = 所在城当前归属势力；好感 ≥50 **或** 名望 ≥200 成功；忠诚 70、官职无、驻地不变；阈值不足为「合法执行失败」，其余为「资格拒绝」。
4. **`retire-from-faction`**（FR-7–FR-10）：武将下野；非在途出征主副将；所属置空、官职无、原君主好感 −30、名望 −20、驻地不变；引用闭包清理且不触发继承。
5. **权限检查 MUST 调用身份推导 helper**（FR-4/FR-8）：这是 21.13 helper 的可见消费者，证明其玩法价值；玩家/NPC 共用。
6. **最小 UI**（FR-12）：在既有「驻守人物」列表 / 人物详情按身份显示「仕官」「下野」按钮与禁用原因，展示阈值、好感变化、名望变化派生预览；不新建顶层菜单。
7. **log + 记忆**（FR-11）：仕官一条 log + 一条复用 `recruitment` 记忆；下野一条 log、不写记忆、不新增 `eventType`/通知 kind。
8. **零 schema / version / migration**（FR-14）、原子与确定性、v24 存档往返（FR-13）、测试覆盖与文档联动义务（FR-15）。

### 2.2 同步义务（Developer 实现阶段，Designer 本轮不改）

按 `docs/README.md` §6 联动：`docs/implementation/02_rule_map.md`（`R-IDN-001`/`R-IDN-002` 的局部状态与测试入口）、`docs/implementation/01_architecture.md` 与 `03_data_contract.md` §2.10（新命令登记、身份维度的局部消费者，字段/version 不变）、`docs/tasks/21_remaining_gaps.md`（`21.13`/`21.14` 只记本切片进展）；详见 §7。

### 2.3 Out-of-Scope / 硬边界（MUST NOT 越界，留后续切片）

- **21.14 其余个人动作**：自身移动、拜访、登用他人、人物赠礼、仕官以外的身份转换，以及 `personActionCooldowns` 的 30 日冷却（本切片两条命令均不写冷却；规则未给仕官/下野冷却）。
- **21.13 完整身份权限表**：不改造既有出征/调兵/征募/内政/外交等命令的守卫；本切片只在仕官/下野上验证身份推导的应用（§3 权限表剩余项仍待）。
- **名望完整 §4 变化表**：战斗、月初、登用、劝降、断交、野望奖励等来源不实现；只消费开局已有 `reputation` + 下野 −20 + 仕官阈值 200。
- **21.15 起兵/自立**（含 §6）、**21.16 暂停与事件无势力分支**（含 §7 用例 9 的当日野望失效处理）、**21.12 多剧本**、**21.20 记忆补全**、**误标完成**。
- **不碰**：资源/城市数值（守军、人口、土地、城防、动员、归属）、date、RNG、pause 判定、通知结构、战报结构；不改 `playerPersonId`、不改顶层 `rulerPersonId`、不触发 §6 继承/`choose-successor`。
- **不新增**：state 字段/枚举、存档迁移、加载校验结构、`eventType`、通知 kind、顶层菜单、框架/状态机/EventBus、玩法数值副本。
- **不修复基线失败**：既有 UI `TS2769` / UI 失败一律保持；新增 UI 用例 MUST NOT 用 `exact`（沿 `spec/execute-captive-21-06.md` 的既有约定）。

### 2.4 重要边界说明

- 「浪人所在城」取 `actor.cityId`，城市归属即 `city.ownerFactionId`。21.05/21.06 释放后无可达目的地时会让原俘虏留城转浪人，此时目标势力是**当前城主**（可能是俘获方），不是其旧势力（U7）。
- 玩家开局为君主（身份 `ruler`），**不能直接下野**；现实闭环是「君主死亡 → `choose-successor` 选择武将身份玩家人物 → 下野成浪人 → 在城仕官」。本切片只提供后两步，前两步属既有 `choose-successor` 与 Out-of-Scope 的身份/野望切片。

---

## 3. 受影响模块与依赖

> 下列落点为 Designer 起草阶段只读核对所得，用于定位，**不构成对 Developer 的额外授权**；实现以源码为准。

| 模块 / 依赖 | 位置 | 本任务中的用途 |
|---|---|---|
| 身份/玩家势力 helper（新增） | `src/simulation/liubiao196.ts`，紧邻 `factionForPerson:548` 或 `isPersonInTransit:1850` | FR-1/FR-2；纯函数、导出、无副作用。 |
| 命令联合与分派 | `Liubiao196Command:192–226`；`applyLiubiao196CommandCore:2908`；`applyLiubiao196Command:3424`；`fail:376` | FR-3/FR-7；两个新命令经统一包装。 |
| 人物/关系字段 | `Liubiao196Person:34–46`（`factionId/cityId/office/reputation/loyalty/status/health/captive`）；`getLiubiaoPersonRelation:380`；`adjustPersonRelation:385`；`clamp:485` | FR-4–FR-6、FR-8–FR-9；零新字段。 |
| 在途与引用闭包 | `isPersonInTransit:1850`；`clearFactionlessReferences:1040` | FR-2/FR-8/FR-10；身份资格 + 引用清理。 |
| 记忆 | `recordPersonMemory:1910`；`eventType:50`（含 `recruitment`） | FR-11；仕官复用、下野不写。 |
| 预览与 UI | `src/Liubiao196.tsx:1303–1360`（驻守人物列表）、`:1361+`（人物详情）；`getLiubiao196DraftPreview:1287` 模板 | FR-12；权威派生预览与按钮。 |
| 测试入口 | `tests/liubiao196.test.ts`（`structuredClone`+`deepEqual`、`serialize`/`deserialize` 先例）；`tests/liubiao196-ui.test.tsx`（被俘按钮范式、不用 `exact`）；`e2e/mvp.spec.ts` | FR-15/TC。 |
| 验证脚本 | `package.json`：`test` / `typecheck` / `build` / `test:e2e`（`pre*` 钩子生成参数）；无 lint | §10。 |

---

## 4. 功能需求（可测试，FR-*）

### FR-1 身份即时推导 helper（21.13 可见消费者，U2）

- MUST 在模拟层新增并导出纯函数 `getLiubiao196PersonIdentity(state: Liubiao196State, personId: string): 'ruler' | 'officer' | 'ronin' | null`：
  - 人物不存在或 `status !== 'alive'` MUST 返回 `null`；
  - `factionId === null` MUST 返回 `'ronin'`；
  - `factionId !== null` 且存在任一 `state.factions[].rulerPersonId === personId` MUST 返回 `'ruler'`；
  - 其余存活且有所属 MUST 返回 `'officer'`。
- MUST 不新增持久化 `identity` 字段；同状态同输入 MUST 返回同值；MUST NOT 读 RNG、MUST NOT 改状态。
- `factionId` 指向不存在势力等非法状态不产生第四种身份；仍按 `factionId !== null` 归为 `'officer'`，合法性由命令侧的势力存在性校验负责。

### FR-2 玩家势力 / 关联回退 / 通用个人行动资格（U3/U4）

- MUST 新增并导出 `getLiubiao196PlayerFactionId(state): string | null`：取 `playerPersonId` 对应人物的 `factionId`；人物不存在或已故时也返回 `null`。
- MUST 新增并导出 `getLiubiao196IsRelatedToPlayerFaction(state, candidateFactionId: string | null, candidatePersonId: string): boolean`：玩家势力非 `null` 时比较 `candidateFactionId === playerFactionId`；玩家势力为 `null` 时回退为 `candidatePersonId === state.playerPersonId`。
- MUST 新增一个供玩家命令与未来 NPC 共用的资格判定（如 `getLiubiao196ServeEligibility` / `getLiubiao196RetireEligibility`），其通用部分 MUST 检查：人物存在、`status === 'alive'`、`!isPersonInTransit(state, personId)`、`health !== 'severe'`、`captive === null`；并 MUST 返回稳定原因码与派生数据，供命令拒绝文案与 UI 禁用文案共用。
- 稳定原因码集合：通用 `person-missing` / `not-alive` / `in-transit` / `severe-health` / `captive`；仕官专用 `not-ronin` / `no-home-city` / `no-owner-faction` / `no-living-ruler` / `threshold-not-met`；下野专用 `not-officer` / `campaign-reference`。合法执行失败 MUST 只用 `threshold-not-met`，与资格拒绝原因码分开。
- MUST NOT 为 21.16 的「与玩家势力相关」通知判定改写既有 `isLiubiao196PlayerNotification`；本切片只提供 helper。

### FR-3 `serve-faction` 命令登记与预览（U1）

- MUST 在 `Liubiao196Command` 新增且仅新增 `Readonly<{ type: 'serve-faction' }>`：无 `factionId`/`personId` 参数；执行者固定为 `state.playerPersonId`，目标势力由 FR-4 从所在城派生（设计卡 §13 的「默认为所在地所属势力」是唯一合法口径，参数冗余故不登记）。
- MUST 在 `applyLiubiao196CommandCore` 分派并经 `applyLiubiao196Command` 包装；字段类型错误/多余参数导致的无效命令 MUST 以 `fail` 拒绝且不改状态。
- MUST 新增并导出只读预览 `getLiubiao196ServePreview(state)`：含 `available`、`disabledReason`（原因码或中文说明）、身份、目标势力名、君主名、当前好感、名望、两个阈值、是否达到任一阈值、`loyalty`。UI MUST 直接消费该预览，不得复制公式或数值。

### FR-4 仕官资格（规则 §5.3 前两句、§5 前段）

执行者对 `serve-faction` 的资格检查 MUST 调用 FR-1/FR-2 helper，并全部满足，否则按原因码原子拒绝：

- `getLiubiao196PersonIdentity(state, actor.id) === 'ronin'`（否则 `not-ronin`）；
- 通用个人资格全部通过（FR-2）；
- `city(state, actor.cityId)` 存在（否则 `no-home-city`）；其 `ownerFactionId` 能在 `state.factions` 中找到（否则 `no-owner-faction`）；
- 该势力 `rulerPersonId !== null` 且对应人物 `status === 'alive'`（否则 `no-living-ruler`）。
- MUST 将 `getLiubiao196IsRelatedToPlayerFaction(state, actor.factionId, actor.id)` 纳入同一次判定，使浪人玩家（无玩家势力）仍因「玩家本人参与」而被视为相关；MUST NOT 把「无玩家势力」当作仕官拒绝理由。

### FR-5 仕官成功判定与合法执行失败（§5.3、§7 用例 6，U5）

- 好感取 `getLiubiaoPersonRelation(state, lordId, actor.id).favor`（**方向：君主 → 执行者**；无关系记录时 helper 给 50）；名望取 `actor.reputation`。
- `favor >= 50 || reputation >= 200` MUST 成功；两者都不满足 MUST 为**合法执行失败**：原因码 `threshold-not-met`，整份状态深度不变、**不写 log、不写记忆、不新增通知**，但预览/原因码须与资格拒绝可区分。相等即满足（50 / 200 取 `>=`）。
- MUST NOT 把名望与好感相加、取平均或串行扣减；MUST NOT 因失败改变好感或名望（与 §5.5 登用失败 −10 严格区分）。

### FR-6 仕官成功状态与不变量（§5.3、§3）

- 成功后 MUST 在同一步仅对执行者写：`factionId = 目标势力 id`、`loyalty = 70`、`office = 'none'`；`cityId` 保持不变；`reputation`、`health`、`status`、`captive`、`spouseId` 等其余人物字段不变。
- MUST NOT 写势力资源、城市数值、date、RNG、通知、战报、在途集合；MUST NOT 清理引用（执行者由无所属变为有所属，合法状态下不存在需清理的指向）；身份与权限在同一步由 helper 即时变化，MUST NOT 落库身份字段。
- 成功后执行者身份经 FR-1 推导 MUST 立即由 `'ronin'` 变为 `'officer'`（因目标势力有存活君主，执行者不是该君主）。

### FR-7 `retire-from-faction` 命令登记与预览（U1/U13）

- MUST 在 `Liubiao196Command` 新增且仅新增 `Readonly<{ type: 'retire-from-faction' }>`：无参数，执行者固定为 `state.playerPersonId`（与 `pay-ransom` 等无参个人命令同构）。
- MUST 在 `applyLiubiao196CommandCore` 分派并经统一包装；MUST NOT 复用/改写 `draft-captive`、`execute-captive` 等既有命令。
- MUST 新增并导出只读预览 `getLiubiao196RetirePreview(state)`：含 `available`、`disabledReason`、身份、原势力名、原君主名、当前好感与 `favorDelta = -30` 及钳制后结果、当前名望与 `reputationDelta = -20` 及钳制后结果、`loyaltyUnchanged`、引用清理提示（是否清理继承人/野望持有者）。数值 MUST 从权威字段派生。

### FR-8 下野资格（§5.4、§5 前段）

执行者对 `retire-from-faction` 的资格检查 MUST 调用 FR-1/FR-2 helper，并全部满足，否则原子拒绝：

- `getLiubiao196PersonIdentity(state, actor.id) === 'officer'`（君主/浪人/已故一律拒绝，原因码 `not-officer`；已故优先用 `not-alive`）；
- 通用个人资格全部通过（FR-2）；
- `state.campaigns` 中 MUST NOT 存在 `commanderId === actor.id` 或 `deputyId === actor.id`（否则 `campaign-reference`）。`isPersonInTransit` 已覆盖该情形；此原因码单独列出，用于与阈值类失败区分。
- 原势力 MUST 存在（`factionId !== null` 且可在 `state.factions` 中找到）；否则 `no-owner-faction`。

### FR-9 下野成功状态与 clamp（§5.4、§4，U8）

- 成功后 MUST 在同一步仅写：
  - 执行者 `factionId = null`、`office = 'none'`；`cityId`、`loyalty`、`health`、`status`、`captive`、关系以外的其余字段不变；
  - `reputation = clamp(actor.reputation - 20, 0, 1000)`；
  - 原君主（若存在且存活且 `lordId !== actor.id`）对执行者好感经 `adjustPersonRelation(state.personRelations, lordId, actor.id, -30, 0)` 写入，`favor` clamp 0–100、`trust` 不变；无记录按 50 → 20；
  - 无存活原君主时跳过 −30 并在 log 注明（U10）。
- MUST NOT 改势力资源、城市数值、date、RNG、通知、战报；MUST NOT 改 `playerPersonId`、顶层 `rulerPersonId`；MUST NOT 触发 §6 继承或 `choose-successor`，即使玩家人物本人下野。
- 成功后执行者身份经 FR-1 推导 MUST 立即由 `'officer'` 变为 `'ronin'`，并可用 `serve-faction` 再加入（闭环可验证）。

### FR-10 下野引用闭包（U9）

- 成功后 MUST 复用 `clearFactionlessReferences(state, new Set([actor.id]))`（或逐字段等价实现）在同一步清理：
  - 各势力 `designatedHeirPersonId` 与顶层 `designatedHeirPersonId` 指向执行者者置 `null`；
  - `personTransfers` 中 `personId === actor.id` 的记录移除；
  - `rulerAmbitions` 中 `holderPersonId === actor.id` 的活动条目移除（v24 校验要求：持有者为玩家人物时顶层 `rulerPersonId` 必须等于该持有者，见 §1.2）。
- 身份为 `officer` 已排除「执行者是任一势力君主」，故 `factions[].rulerPersonId` / 顶层 `rulerPersonId` MUST NOT 因本命令改变；若构造夹具出现此类引用，MUST 按资格拒绝（`not-officer`）整笔拒绝，MUST NOT 静默删改。
- MUST NOT 清理其它人物的引用；MUST NOT 放宽或绕过加载校验；成功后 `serialize` → `deserialize` MUST 通过并深度相等（v24）。
- 当前 `ambition` 字段 MUST NOT 因本命令改写（野望失效属 21.16/21.18）。

### FR-11 日志与记忆（§9，U11）

- `serve-faction` 成功 MUST 追加恰一条 log（含「仕官」与目标势力名），并经 `recordPersonMemory` 写**恰一条**复用 `eventType: 'recruitment'` 的记忆：`actorPersonId = targetPersonId = actor.id`、`cityId = actor.cityId`，importance/source/序号/裁剪由既有 helper 推导（本例 importance 1）。MUST NOT 显式传 `source: 'public'`。
- `retire-from-faction` 成功 MUST 追加恰一条 log（含「下野」、好感变化或跳过说明、名望变化），**MUST NOT 写 `personMemories`**：现有 `eventType` 联合无「下野/离任」类，新增枚举会改变加载校验结构（FR-14），故按任务授权裁定为 log-only；完整记忆写入属 `21.20`。
- 两条命令失败（资格拒绝与合法执行失败）MUST NOT 写 log、记忆或通知。不新增通知 kind、不改 pause、不新增 `eventType`。

### FR-12 最小 UI（U12）

- MUST 在 `src/Liubiao196.tsx` 既有「驻守人物」列表项与相邻「人物详情」区块内，仅对 `person.id === state.playerPersonId` 的条目加按钮（NPC 行为由 AI 驱动，不在本命令）：
  - 身份 `'ronin'` → 显示「仕官」按钮（disabled = `!servePreview.available`），预览显示目标势力、君主、当前好感/阈值 50、名望/阈值 200、成功后忠诚 70；
  - 身份 `'officer'` → 显示「下野」按钮（disabled = `!retirePreview.available`），预览显示原君主好感 `当前 → clamp(当前−30)`、名望 `当前 → clamp(当前−20)`、驻地不变；
  - 身份 `'ruler'` 或 `null` → 不显示身份转换按钮（或显示禁用并标注原因），MUST NOT 让君主触发下野、MUST NOT 让武将触发仕官。
- 禁用原因 MUST 取 FR-2/FR-3/FR-7 的权威预览，UI MUST NOT 复制阈值、好感或名望公式；按钮点击 MUST 只 dispatch 对应命令，失败由统一包装拒绝并在战报栏体现。
- MUST NOT 新建顶层菜单、MUST NOT 扩大为完整「身份转换」面板；新增 UI 用例 MUST NOT 使用 `exact`。

### FR-13 原子、确定性与不变量

- 两条命令 MUST 在同一步原子完成；拒绝时输入对象 MUST NOT 被修改且输出与输入完整深度相等（含 log/记忆）；成功时只改 FR-6/FR-9/FR-10/FR-11 允许的字段。
- 同状态 + 同命令 + 同 RNG 状态重复执行 MUST 得到深度相等的输出；MUST NOT 消耗 RNG、MUST NOT 改 date、MUST NOT 改通知/战报/pause 结构。
- 结果 MUST 满足 `docs/implementation/03_data_contract.md` §3 全局不变量（引用闭包、资源非负、决定性等）并通过 v24 整档校验。

### FR-14 零 schema / version / migration / 校验结构

- MUST NOT 新增或修改任何 state 字段、枚举、版本号、迁移分支、加载校验规则；`version` MUST 保持 24；`eventType` 联合与通知 `kind` 联合 MUST NOT 扩展；不新增 `personActionCooldowns.action` 成员。
- 若实现中发现确需上述变更，MUST 停止并报告 Orchestrator，MUST NOT 自行放宽校验或改规则掩盖冲突。

### FR-15 测试覆盖与文档联动义务

- 模拟测试 MUST 覆盖 §6 全部 TC；UI 测试覆盖按钮/预览/禁用；验证命令 MUST 使用 `package.json` 已有脚本（§10）。
- Developer MUST 按 §7 完成文档联动且不误标完成；Designer 本轮不改文档、不运行测试。

---

## 5. 关键裁定 U1–U14（推荐 + 理由，均为任务级落地解释，不改规则正文）

- **U1 — 命令参数与执行者。**推荐：`serve-faction` / `retire-from-faction` 均无参，执行者固定 `state.playerPersonId`，仕官目标势力由所在城 `ownerFactionId` 派生。理由：规则只有唯一合法目标，设计卡 §13 的 `factionId` 恰是「默认所在地势力」；无参杜绝参数与状态不一致，且与 `pay-ransom` 等无参个人命令同构；玩家/NPC 共用资格 helper 而非共用命令，符合「NPC 行为由 AI 驱动」。
- **U2 — 身份推导口径。**推荐：优先 `factionId === null` → `ronin`，再全表找 `rulerPersonId` → `ruler`，其余 → `officer`；已故/不存在 → `null`。理由：§1 的三身份定义穷尽；不新增字段，符合 `03_data_contract.md` §2.10；非法 `factionId` 不产生第四身份，交给命令侧校验避免把坏状态伪装成合法身份。
- **U3 — 玩家势力与关联回退。**推荐：玩家势力 from `playerPersonId.factionId`，浪人/已故为 `null`；`IsRelatedToPlayerFaction` 在无玩家势力时只认玩家本人。理由：§1 明文；这样「无玩家势力」不会变成仕官/下野的额外门槛，且为 21.16 提供可复用入口。
- **U4 — 通用个人资格与被俘。**推荐：存活/未在途/非重病/未被俘统一走 FR-2，复用 `isPersonInTransit` 与 `health === 'severe'`；理由：§5 前段 + `08_character.md` §4 + 21.06 已建立的被俘最小 guard；稳定原因码使「资格拒绝」与「阈值失败」可测。
- **U5 — 阈值「或」与好感初值。**推荐：`favor >= 50 || reputation >= 200`，相等即满足；好感无记录取 50（`getLiubiaoPersonRelation`）；阈值不足为 `threshold-not-met` 合法执行失败，状态深度不变且不写 log。理由：§5.3 明文「或」；§7 用例 6；失败不写 log 与 §3「权限不足不改变状态」及本切片「失败无痕」一致，且用原因码区别于资格拒绝。
- **U6 — 仕官成功字段。**推荐：仅 `factionId`/`loyalty=70`/`office='none'`，驻地不变，名望不变。理由：§5.3 明文；§4 名望表没有「仕官」来源，MUST NOT 私自加分；成功即成为武将，身份由 helper 即时变化。
- **U7 — 目标势力与俘获城边界。**推荐：目标 = 执行者 `cityId` 的当前 `ownerFactionId`，不针对旧势力或被俘历史；无城/城主势力不存在/无存活君主一律资格拒绝。理由：§5.3 只认「所在城市所属势力」；21.05/21.06 释放后可能留城转浪人，当前城主才是现实可投靠对象。
- **U8 — 下野数值与 clamp。**推荐：`reputation = clamp(rep−20, 0, 1000)`、原君主好感 `clamp(favor−30, 0, 100)` 且 `trust` 不变、`loyalty` 不变、驻地不变。理由：§4 明文 0–1000 全变化钳制 + 下野 −20；§5.4 明文 −30；`adjustPersonRelation:385` 已实现 0–100 clamp；§5.4 未要求改忠诚，MUST NOT 引入。
- **U9 — 君主/继承人/顶层引用。**推荐：武将身份（helper）结构性排除任一势力君主；若夹具中君主引用指向执行者则资格拒绝。对 `designatedHeirPersonId`（势力级 + 顶层）、`personTransfers`、`rulerAmbitions` 指向执行者，复用 `clearFactionlessReferences` 清理；不触发 §6 继承、不改 `playerPersonId`、不改顶层 `rulerPersonId`、不改当前 `ambition`。理由：§3「身份改变时权限同一步改变」+ 引用闭包不变量；`:4431–4434` 要求持有者为玩家的 `rulerAmbitions` 与顶层君主一致，不清理会导致 v24 往返失败；§7 用例 9 的野望失效属 21.16/21.18。
- **U10 — 无存活原君主。**推荐：原势力无君主或君主已故时跳过 −30，log 注明，仍成功。理由：§5.4 资格只要求武将身份，未要求原势力有君；21.06 `draftOriginalLord` 已有「无君主跳过好感」先例；跳过比强行拒绝更符合「下野是个人退出」的语义。
- **U11 — 事件类型与记忆。**推荐：仕官复用 `recruitment`（importance 1 由既有 helper 推导），下野只 log、不写记忆、不新增 `eventType`/通知 kind。理由：`eventType:50` 无「下野」类，新增会改加载校验结构（FR-14）；用户授权「若无合适可只 log」；`21.20` 负责记忆补全；仕官与登用同属「加入势力」，复用 `recruitment` 不引入新类型。
- **U12 — UI 操作对象。**推荐：仅 `state.playerPersonId` 本人可操作，按钮落在既有「驻守人物」列表与人物详情，按身份显示/禁用；NPC 不通过本命令行动。理由：现有个人命令均以 `state.playerPersonId` 为执行者，且 `select-player-character` 当前固定拒绝；不新建顶层菜单符合 `UI-PER-002` 与最小切片原则。
- **U13 — 命令名差异。**推荐：代码命令名按用户指定用 `retire-from-faction`；`design/04_actions.md` §14 标题 `leave-faction` 仅作动作卡名称保留，本切片不改设计文档，登记为 Orchestrator 开放项（是否后续统一命名）。理由：用户规格优先于设计卡命名，且命令名不属 `docs/rules/` 权威；Designer 本轮只允许写本规格文件。
- **U14 — 数值/状态口径与批准边界。**推荐：所有数值引用 `10_identity.md` §4/§5.3/§5.4 明文，标 `[状态: 推断]` 知悉项（规则全文即推断），不标已确认；现行版本一律写 v24，不把旧档基础设施当作本切片变更；`Approved` 只授权实现，不代表 21.13/21.14 闭合。理由：`copilot-instructions.md` 对推断标记与批准门禁的要求，以及批次化闭合纪律。

---

## 6. 验收用例（TC-1–TC-24，Given/When/Then）

> 全部模拟用例经真实公开入口 `applyLiubiao196Command` / 新增导出 helper 执行；拒绝用例 MUST 断言输入与输出完整深度相等（可用 `structuredClone` + `assert.deepEqual`）。TC 编号供 Developer 命名测试、Simulator 推导探针、Reviewer 映射证据；实际测试名建议含切片标识与 TC 号。所有合成夹具 MUST 在改动前自身通过 `serialize`/`deserialize` 的 v24 整档校验（例如为其他势力君主补齐权威野望持有者），MUST NOT 用非法夹具证明行为；需要断言「非法状态」的拒绝用例须明确说明该前提。

| TC | Given / When / Then |
|---|---|
| **TC-1 身份 helper 纯函数** | Given 由 `createLiubiao196State` 构造的状态，另把某存活 NPC 的 `factionId` 改为 `null`、把另一 NPC 设为某势力 `rulerPersonId`、再取一名普通所属武将；When 调 `getLiubiao196PersonIdentity` 三次并传入不存在的 id 与已故人物；Then 依次得 `'ronin'` / `'ruler'` / `'officer'` / `null` / `null`，状态深度不变、RNG 不变。 |
| **TC-2 玩家势力 helper** | Given 开局玩家（君主）状态与「玩家已下野成浪人」的合成状态；When `getLiubiao196PlayerFactionId`；Then 前者为 `'liu-biao'`，后者为 `null`，且不改状态。 |
| **TC-3 关联回退** | Given 玩家为浪人、另一 NPC 仍属 `'liu-biao'`；When `getLiubiao196IsRelatedToPlayerFaction(state, 'liu-biao', npc.id)` 与 `(state, null, state.playerPersonId)`；Then 前者 `false`（无玩家势力时不再按势力比较），后者 `true`（回退到玩家本人）。 |
| **TC-4 仕官成功（好感路径，§7 用例 6）** | Given 玩家人物为浪人、驻地 `xiangyang` 属 `'liu-biao'`、该势力有存活君主、君主对玩家好感 50、玩家 `reputation = 150`；When `serve-faction`；Then 成功：玩家 `factionId='liu-biao'`、`loyalty=70`、`office='none'`、`cityId` 不变、`reputation=150`；身份 helper 立刻为 `'officer'`；资源/城市/date/RNG/通知不变；恰一条含「仕官」log + 恰一条 `recruitment` 记忆（importance 1）。 |
| **TC-5 仕官成功（名望路径）** | Given 同 TC-4 但好感 49、`reputation = 200`；When 同命令；Then 成功且好感仍 49、名望仍 200，其余同 TC-4（覆盖 `>=200` 相等边界与「或」关系）。 |
| **TC-6 阈值不足为合法执行失败** | Given 好感 49 且 `reputation = 199`（§7 用例 6 的 150/40 亦须覆盖）；When 同命令；Then 输出与输入完整深度相等、不抛「资格拒绝」型异常、不写 log/记忆/通知；预览 `available=false` 且 `disabledReason` 含 `threshold-not-met`，与 TC-7 的资格拒绝原因码可区分。 |
| **TC-7 仕官资格拒绝：非浪人** | Given 玩家为 `'officer'`（或开局 `ruler`）；When `serve-faction`；Then 原子拒绝，原因码 `not-ronin`，状态深度不变。 |
| **TC-8 仕官资格拒绝：在途/重病/被俘** | Given 三份独立合成状态：玩家在 `personTransfers` 中；玩家为 `campaigns` 主将（并另测副将）；玩家 `health='severe'`；玩家 `captive !== null`；When 逐份提交 `serve-faction`；Then 分别 `in-transit` / `in-transit` / `severe-health` / `captive` 拒绝，状态深度不变。 |
| **TC-9 仕官资格拒绝：无君主/无势力** | Given 玩家为浪人且所在城 `ownerFactionId` 指向不存在势力（合成）或该势力 `rulerPersonId = null` / 君主已故；When `serve-faction`；Then 分别 `no-owner-faction` / `no-living-ruler` 拒绝，状态深度不变。 |
| **TC-10 浪人所在城为原俘获城** | Given 玩家经 21.06 释放后留城转浪人，驻地当前归属俘获方；When `serve-faction`；Then 目标势力为**当前城主**（非旧势力），成功后 `factionId` 等于该城 `ownerFactionId`。 |
| **TC-11 下野成功（§5.4）** | Given 玩家为 `'officer'`、非在途、原势力有存活君主、当前好感 60、`reputation = 100`、`office='administrator'`、驻地 `xiangyang`；When `retire-from-faction`；Then `factionId=null`、`office='none'`、`reputation=80`、原君主好感 30（`60−30`）、`trust` 与 `loyalty` 不变、`cityId` 不变、身份 helper 为 `'ronin'`；恰一条含「下野」log、无新记忆；资源/城市/date/RNG/通知不变。 |
| **TC-12 下野 clamp 边界** | Given `reputation = 10`、好感 = 10；When `retire-from-faction`；Then `reputation = 0`、好感 = 0，二者均不越界，无其它变化。 |
| **TC-13 下野资格拒绝：君主/浪人/在途** | Given 三份状态：玩家为 `ruler`；玩家为 `ronin`；玩家为 `campaigns` 主将（另测副将）且身份 `officer`；When `retire-from-faction`；Then 分别 `not-officer` / `not-officer` / `campaign-reference` 拒绝，状态深度不变、不写 log。 |
| **TC-14 下野引用闭包** | Given 玩家为 `officer`、顶层 `rulerPersonId === playerPersonId`（使 `rulerAmbitions` 持有者校验成立），且被其所属势力 `designatedHeirPersonId`、顶层 `designatedHeirPersonId`、`rulerAmbitions[].holderPersonId` 指向（其余夹具字段满足 v24 校验）；When `retire-from-faction`；Then 三处引用分别置 `null` / `null` / 条目移除，`playerPersonId`、顶层 `rulerPersonId` 不变，不触发继承/选择接替者，结果能经 `serialize`/`deserialize` v24 往返并深度相等。 |
| **TC-15 下野无存活原君主** | Given 玩家为 `officer`，其势力 `rulerPersonId = null`；When `retire-from-faction`；Then 仍成功：`factionId=null`、`office='none'`、`reputation−20`，`personRelations` 深度不变，log 注明跳过好感变更。 |
| **TC-16 原子性与输入不变** | Given 任一 TC-4/TC-5/TC-11 成功前置状态与任一 TC-7–TC-9/TC-13 拒绝前置状态；When 执行前后保存 `structuredClone(输入)`；Then 所有输入保持深度相等；拒绝输出与输入深度相等；成功输出只含规定差分。 |
| **TC-17 确定性** | Given 两份独立相同种子与相同合成改动的状态；When 分别执行同一命令；Then 两份输出完整深度相等（含 log/记忆顺序与序号），RNG 状态相同。 |
| **TC-18 存档往返 v24** | Given TC-4、TC-11、TC-14 的成功结果；When `serializeLiubiao196State` → `deserializeLiubiao196State`；Then 无异常、`version === 24`、与成功结果完整深度相等（`reputation` 不被旧档逻辑重写），无迁移路径被触发。 |
| **TC-19 与既有命令区分** | Given 成功下野后的浪人玩家状态；When 提交既有 `launch-campaign` / `recruit` / `propose-diplomacy` 等命令；Then 其行为与改动前口径一致（本切片未改既有守卫）；同时 `serve-faction` 不触发登用忠诚 50 / 好感 −10，下野不触发索赎/处斩/放人迁城。 |
| **TC-20 资源与天数不变量** | Given TC-4/TC-11 前置；When 成功命令；Then `gold`/`food`、守军、城市数值、date、`rngState`、`notifications`、`pause` 相关字段、`personActionCooldowns` 均与输入深度相等。 |
| **TC-21 UI：身份显示与禁用** | Given 选中城市驻守人物列表含玩家本人（浪人）与一名 NPC 武将，及玩家为 `officer` / `ruler` 的另两份状态；When 渲染；Then 浪人玩家条目显示可用「仕官」按钮与好感/名望阈值预览，`officer` 玩家显示「下野」按钮与好感/名望变化预览，`ruler` 不显示身份转换按钮，NPC 条目无这两类按钮；无新顶层菜单。 |
| **TC-22 UI：预览权威派生与点击** | Given 玩家浪人、好感 49/`reputation=200` 的成功前置，以及阈值不足前置；When 检查预览文本并点击按钮；Then 预览数值与 `getLiubiao196ServePreview` 一致（不写死）、可用时点击 dispatch `serve-faction` 并在战报栏出现「仕官」log、不可用时按钮 disabled 且不 dispatch；新增查询不使用 `exact`。 |
| **TC-23 UI：下野预览与禁用原因** | Given 玩家 `officer`、好感 60/`reputation=100` 与在途主将两种状态；When 渲染；Then 预览显示 `60 → 30`、`100 → 80`、驻地不变；在途时按钮 disabled 且禁用原因来自权威预览，不显示可点击下野。 |
| **TC-24 身份 helper 为可见消费者** | Given 对 `serve-faction` / `retire-from-faction` 的分派路径做只读检查（或测试桩计数）；When 提交资格正确与身份错误的命令；Then 两条路径均实际调用 `getLiubiao196PersonIdentity`（玩家与 NPC 共用的资格 helper 同样调用），证明 21.13 helper 有玩法消费者而非死代码。 |

---

## 7. 文档联动义务（Developer 实现阶段；Designer 本轮不改）

- `docs/implementation/02_rule_map.md`：`R-IDN-001` / `R-IDN-002` 行登记「仕官/下野与身份推导 helper 的局部切片已实现 + 测试入口」，**MUST NOT** 改为「已实现」整条完成；完整权限表、其余个人动作、名望完整表仍待。
- `docs/implementation/03_data_contract.md` §2.10：`S-PER-IDENTITY`、`S-PER-OFFICE`、`S-FACTION-RULE` 行补本切片消费者指针；明确零字段、零 version（保持 24）、零迁移、零校验结构变化。
- `docs/implementation/01_architecture.md`：新增两条命令的清单登记（按 `docs/README.md` §6「新增命令」联动），不新增字段表行。
- `docs/tasks/21_remaining_gaps.md`：`21.13` / `21.14` 行只追加本切片进展，保留「待执行/部分完成」语义；MUST NOT 把两行标为完成，MUST NOT 宣称 `21.12`/`21.15`/`21.16`/`21.18`/`21.20` 完成。
- `docs/design/04_actions.md` §13/§14：命令命名差异按 U13 登记为开放项，本切片不修改设计文档；若后续统一命名 MUST 经 Designer 修订 + Orchestrator 重新批准。
- 规则层 `docs/rules/**` MUST NOT 修改；本规格与规则冲突时停止并上报，不得改规则或放宽规格掩盖冲突。

---

## 8. Agent 流程说明

- 本规格状态为 `Approved`，仅依据用户「全部连续推进」授权下的 Orchestrator 显式指令；Developer MUST 先读原始需求与本完整规格再实现。
- 核心执行链 MUST 为 **Orchestrator → Developer → Simulator → Reviewer → Orchestrator**；Developer 的检查汇报只是上下文，不替代 Simulator 独立证据。Simulator 独立读规格推导 TC-1–TC-24 探针并实际运行正常/拒绝/边界场景；Reviewer 只返回 `PASS`/`FAIL`/`BLOCKED` 之一并给 gap → AC → TC → 证据映射。
- Designer 本轮未实现代码/测试、未运行验证、未委派；本 `Approved` 规格不是实现成功或验收通过的证明。
- 规格若变更 MUST 由 Designer 修订并经 Orchestrator 对确切版本重新明确批准；实现中发现规则冲突或确需 schema/version 变更 MUST 停止上报。

---

## 9. 未闭合声明（MUST NOT 误标）

**本切片完成后，21.13 / 21.14 整条仍未闭合**：

- `21.13` 的权限表（出征/调兵/征募/内政/外交/登用他人等身份守卫）尚未改造，本切片只在仕官/下野上验证身份推导的应用；玩家/NPC 共用资格 helper 只覆盖这两条命令。
- `21.14` 的自身移动、拜访、登用他人、人物赠礼及其 30 日冷却仍未实现；`personActionCooldowns` 本切片不写。
- §4 名望完整变化表（战斗、月初、登用、劝降、断交、野望奖励）仍未实现；本切片只用开局已有 `reputation`、仕官阈值 200、下野 −20。
- 21.15 起兵/自立、21.16 暂停与事件无势力分支（含下野后野望失效）、21.12 多剧本、21.20 记忆补全、21.21/21.22 核验与 21.23 菜单核验均保持原状态。
- 因此：MUST NOT 因本切片把 `R-IDN-001` / `R-IDN-002` 或 `21.13` / `21.14` 标为完成；MUST NOT 把「身份推导 helper 已落地」写成「完整身份权限已实现」。

---

## 10. 验证命令（均来自 `package.json`，无 lint）

- `npm run typecheck`（含 `pretypecheck` 参数生成钩子）
- `npm test`（含 `pretest` 钩子；须覆盖 TC-1–TC-24 的模拟部分与新增 UI 用例）
- `npm run build`（涉及 UI 变更，按 §6 联动执行；含 `prebuild` 钩子）
- `npm run test:e2e`（涉及 UI 变更时按需；若不执行 MUST 如实标注 `NOT-RUN`，不得声称通过）

`pre*` 钩子会重写 `src/simulation/generated/domesticDevelopmentParams.ts`；Simulator/Reviewer 须按既有证据协议记录执行前后的 HEAD、脏文件指纹与生成文件哈希，并如实归因，不得把它记为本切片的生产改动。
