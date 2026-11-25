# 起兵（浪人）与自立（武将）· Gap 21.15 任务实现规格

- **状态：`Approved`**。依据用户 2026-11-24「全部连续推进所有缺口」授权，由本次自主开发循环 Orchestrator 显式授权 Designer 直接产出 Approved 规格（与 `spec/identity-derivation-service-retire-21-13-14.md`、`spec/execute-captive-21-06.md` 的批准口径一致）。本批准仅表示本规格可作为 Developer 实现与 Simulator/Reviewer 验收依据，**不表示代码已实现、已运行或已验收通过**；亦**不代表 21.15 整条闭合或 `R-IDN-003` 整条完成**（见 §9）。
- **来源需求：**本次 Designer 切片，交付 `21.15`（`docs/tasks/21_remaining_gaps.md:43`）：把 `docs/rules/10_identity.md` §6.1/§6.2 + §7 用例 7/8 的「起兵」与「自立」两条身份转换转写为可测任务规格。批次 A（撤离/俘虏链）与批次 B（身份推导 + 仕官/下野）已就绪，本切片是其直接后续：浪人起兵与武将自立是身份推导 helper 的第二个可见消费者，并复用 21.05 已建立的 §5.2 撤离基础设施。
- **任务性质：**本规格**不创设、不改写游戏规则**；游戏行为唯一权威是 `docs/rules/10_identity.md` §1/§3/§4/§5/§6（§6.1/§6.2）与 §7 用例 7/8，以及 `docs/rules/04_military.md` §5.2、`docs/rules/03_economy.md` §3、`docs/rules/08_character.md` §4、`docs/rules/06_npc.md` §9。`10_identity.md` 全篇 `[状态: 推断]`；本切片所有玩法数值均为「规则明文但属推断落地」的知悉项，不标为「来源核验通过」或「用户明确确认」。
- **追踪 ID：**`R-IDN-003`（`docs/implementation/02_rule_map.md`：`10_identity.md` §6，`UI-PER-002`，`A-PER-006`/`A-PER-007`，`F-IDN-001`）；复用 `A-PER-006`（起兵）、`A-PER-007`（自立）与 `UI-PER-002`。不新增品类 ID。命令名按 U1 登记为 `rise-in-arms` / `declare-independence`。
- **Designer 工具边界：**本轮只创建/编辑本文件 `spec/rise-in-arms-21-15.md`；**不修改** `docs/`、`src/`、`tests/`、`e2e/`、`package.json`、其它 `spec/` 或任何状态文件；不委派、不实现代码或测试、不运行 npm 命令。
- **基线前提（用户已确认背景，本轮未重复调研）：**当前 `npm test` 404✓/0✗、`npm run typecheck` 与 `npm run build` Exit 0。批次 A 已完成撤离/俘虏链（G9 `evacuatePersons` 三件套禁改）；批次 B 已完成身份推导与仕官/下野（`getLiubiao196PersonIdentity` 等 helper 已就绪）。当前存档版本为 **v24**（`Liubiao196State.version: 24`）；本切片**零 schema、零 version、零迁移、零加载校验结构变化**。

---

## 1. 规则锚点与关键代码事实

### 1.1 逐条规则锚点（仅引用，不改写）

| 规则锚点 | 本切片对应要求 |
|---|---|
| `docs/rules/10_identity.md` §1:8–15、§3:25–51 | 身份由状态即时推导、MUST NOT 单独存储；君主/武将/浪人三身份；身份改变时权限 MUST 在同一步随之改变；身份行动清单含起兵/自立（FR-2、FR-9、U12）。 |
| `docs/rules/10_identity.md` §5:72–74 | 个人行动执行者 MUST 存活、未在途、未重病、未被俘；除赠礼外不消耗势力金钱或粮草（FR-2、FR-14）。 |
| `docs/rules/10_identity.md` §6.1:123–131 | 起兵（浪人）：名望 ≥300、所在城治安 ≤50（`03_economy.md` §3 口径）、所在城非任何在途出征目标；同一步原子新建 `rebel-{personId}`（显示名=执行者姓名、方针=wodao/我道、执行者君主）、城归新势力、固定守军与可调守军清零后可调守军=名望×2、新势力金=名望/粮=名望×2、城内原势力人物按 §5.2 撤离、原势力君主好感 −50（FR-4/FR-5/FR-8/FR-10）。 |
| `docs/rules/10_identity.md` §6.2:133–141 | 自立（武将）：执行者太守、名望 ≥250、原势力自立前 ≥2 城、太守城非在途目标；同一步新建势力（方针沿用原势力、执行者君主、官职解除）、太守城归新势力且守军保留、新势力金 500/粮 1000、城内其他原势力人物按 §5.2 撤离、原君主好感 −50、新旧势力无条约（FR-6/FR-7/FR-8/FR-10）。 |
| `docs/rules/10_identity.md` §7 用例 7（`:151`） | 名望 300 浪人在治安 50 城起兵 → 城归新势力、可调守军 600、新势力金 300/粮 600（TC-1）。 |
| `docs/rules/10_identity.md` §7 用例 8（`:152`） | 原势力仅 1 城时太守自立 MUST 失败（TC-10）。 |
| `docs/rules/03_economy.md` §3:36–46 | 治安为 `round(100 + 民生修正 − 2×动员比例 − 局势扣减)` 钳制 0–100 的整数；荆州局势恶化期襄阳/新野/宛城 −10；治安 ≤50 边界在用例 7 恰好成立（FR-4、U5）。 |
| `docs/rules/04_military.md` §5.2:119–133 | 城中人物撤离：目的地算法取道路天数最少、并列城市 ID 字典序最小；无城/不可达转浪人；不实际行军、不耗天/粮/RNG；只追加 log（FR-8、U8）。 |
| `docs/rules/06_npc.md` §9:127–135 | `eventType` 合法联合与 importance/source/序号/裁剪；记忆只记录已结算结果、不重复施加数值；新势力建立最接近 `occupation`（importance 2），不新增 `eventType`（FR-10、U13）。 |
| `docs/design/04_actions.md` §15 `A-PER-006` / §16 `A-PER-007`、`docs/design/02_ui.md` §9.1、`docs/design/05_flows.md` §13 权限检查 | 浪人见起兵、武将见自立，不可用项以禁用态标注阻碍；起兵入口显示名望/治安/阻碍，自立入口显示名望/城池数/阻碍；均不属于 `01_time.md` §7.1 暂停情形（FR-3、FR-13、U1/U14）。 |
| `docs/implementation/03_data_contract.md` §2.10 | `S-PER-IDENTITY`/`S-PER-OFFICE`/`S-FACTION-RULE`/`S-CITY-CONTROL`/`S-CAMPAIGN-LIFE` 为字段与派生入口；§3 全局不变量（引用闭包、资源非负、决定性）（FR-5/FR-7/FR-11）。 |
| `docs/tasks/21_remaining_gaps.md:43`、`docs/implementation/02_rule_map.md` `R-IDN-003` | 本切片登记落点；实现后只记局部进展，MUST NOT 误标整条完成（§7、§9）。 |

### 1.2 关键代码事实（只读核对；Developer 以源码为准）

- 版本与字段：`src/simulation/liubiao196.ts:138` 为 `version: 24`。`Liubiao196Faction`（`:26–30`）含 `id/name/doctrine('wangdao'|'badao'|'wodao'|'local')/rulerPersonId/designatedHeirPersonId/resources{gold,food}`；`Liubiao196City`（`:20–25`）守军字段为 `fixedGarrison: number` 与 `movableGarrison: {infantry,cavalry,navy}`；`Liubiao196Person`（`:34–46`）含 `factionId/cityId/office/reputation/status/health/captive`；顶层含 `playerPersonId`、`rulerPersonId`（`:138`）。
- 命令联合 `Liubiao196Command:192–229`；分派 `applyLiubiao196CommandCore`（`:3636–3637` 已有 `serve-faction`/`retire-from-faction` 分支）；统一包装 `applyLiubiao196Command`；拒绝统一用 `fail:376`。新增两条无参命令属**类型层登记**，不是 state schema 变化。
- 身份/资格 helper：`getLiubiao196PersonIdentity:1873`（ronin/ruler/officer/null）、`getLiubiao196PlayerFactionId:1881`、`getLiubiao196CommonPersonalEligibility:1892`（存活/未在途/非重病/未被俘）、原因码联合 `Liubiao196PersonalActionReason:1861–1864`；本切片须扩展该联合（**类型层**，非持久化字段）并新增起兵/自立资格 helper。
- 治安：`getLiubiao196CityPublicOrder(city, frontierTension)`（`:842–848`），`frontierTension` 由 `isJingzhouTensionActive(state)`（`:2589`）派生；城市无独立 publicOrder 字段，MUST 经 helper 派生。
- 在途：`isPersonInTransit:1853`（`personTransfers` + `campaigns` 主副将）；在途出征目标字段为 `campaigns[].targetCityId`（`:75–79`）；`transfers[].targetCityId`（调兵）与静态 `armies[].cityId`（`:71–74`）不表示在途出征目标。
- 撤离基础设施（禁改）：`evacuationDestination:1008–1037`（道路天数最少、并列 ID 字典序、无城/不可达返回 null）、`clearFactionlessReferences:1043–1060`（清君主/继承人/顶层继承人、personTransfers、rulerAmbitions；在途出征引用则 throw「停止并报告」）、`evacuatePersons:1064–1085`（`status==='alive' && captive===null && cityId===fromCityId && factionId===originalFactionId` 过滤；有城只写 cityId，无城写 `factionId:null,office:'none'` 并清引用；逐人追加 log）。
- 关系与记忆：`getLiubiaoPersonRelation:380`（无记录 {50,50}）、`adjustPersonRelation:388`（favor/trust 各 clamp 0–100）；`recordPersonMemories:2103–2145`（`occupation` importance 2、按参与者/同城/视野推 source、序号、裁剪 100 条），`recordPersonMemory:2147` 单事件包装；`Liubiao196PersonMemory.eventType:50` 联合已含 `occupation`，**MUST NOT 扩展**。
- 存档校验：`factions[].id` 唯一（`:4145–4153`）、城市 `ownerFactionId` 必须指向既有势力（`:4158`）、`rulerAmbitions` 持有者须为存活人物且为某势力君主（`:4575–4576`）、`ambition.holderPersonId === playerPersonId`（`:4203–4218`，legacy `earn-merit` 分支要求 `playerPersonId !== rulerPersonId`）。因此本命令同一步写顶层 `rulerPersonId = actor.id` 时，成功夹具 MUST 使用 `holderPersonId === playerPersonId` 的 `ambition`（见 U12）。
- 先例：`serveFaction:2041–2063`（阈值不足为合法执行失败、状态深度不变、复用 `recruitment` 记忆）、`retireFromFaction:2068–2089`（资格拒绝原子不变、好感 −30 clamp、log-only 不写记忆）；仕官/下野预览 `getLiubiao196ServePreview:2001` / `getLiubiao196RetirePreview:2019` 为权威派生范式。
- UI：`src/Liubiao196.tsx:1306–1386` 的「驻守人物」列表与相邻人物详情区块，已按 `person.id === state.playerPersonId` 显示仕官/下野按钮与权威预览；新增 UI 用例 MUST NOT 使用 `exact`。
- 角色切换：`select-player-character` 当前固定拒绝，`liubiao196PlayableCharacterIds` 仅 `liu-biao`；「玩家本人可操作」= `state.playerPersonId`，不新增可选对象。

### 1.3 通读冲突检查

Designer 逐条核对 §1.1 全部锚点、`21_remaining_gaps.md:43`、`02_rule_map.md`、`03_data_contract.md` §2.10、既有规格与真实代码后，**规则正文之间未发现阻断冲突**。需在任务级裁定但不构成规则冲突的事项：设计卡 §15 动作名 `raise-troops` 与用户示例命令名 `rise-in-arms` 的差异（U1，沿用批次 B「代码名按用户规格、设计卡名保留为开放项」先例）；`ambition` 口径下的顶层君主镜像写入边界（U12）。若实现中发现与 `docs/rules/**` 正文冲突，MUST 停止并报告 Orchestrator，由 Designer 重订规格。

---

## 2. 范围

### 2.1 In-Scope（本切片 MUST 完成）

1. **两条无参命令**（FR-1）：`rise-in-arms`（浪人起兵）、`declare-independence`（武将自立）；执行者固定 `state.playerPersonId`，与仕官/下野一致。
2. **资格与条件检查**（FR-2/FR-4/FR-6）：资格 MUST 调用身份推导 helper；逐条验证名望、治安、在途目标、太守、城数；资格拒绝与合法条件不满足分为两类原因码，均原子状态不变。
3. **原子转换**（FR-5/FR-7/FR-8）：新建势力、城归属与守军、新势力资源、§5.2 撤离（复用 G9 禁改 helper）、好感 −50 clamp、自立方针沿用与官职解除、起兵守军清零后设名望×2、自立守军保留、无条约。
4. **身份即时变化**（FR-9）：成功后玩家由浪人/武将变为君主，身份 helper 与既有君主守卫同一步生效；`playerPersonId` 不变。
5. **log + 记忆**（FR-10）：主 log 一条 + G9 撤离 log；复用 `occupation` 记忆；不新增通知 kind/`eventType`、不暂停、不耗天/RNG。
6. **最小 UI**（FR-13）：仅玩家本人按身份显示「起兵」「自立」按钮 + 权威派生预览 + 禁用原因；不新建顶层菜单。
7. **零 schema/version/migration/校验结构**（FR-12）、原子与确定性、v24 存档往返（FR-11）、测试覆盖与文档联动义务（FR-14）。

### 2.2 同步义务（Developer 实现阶段，Designer 本轮不改）

按 `docs/README.md` §6 联动：`docs/implementation/02_rule_map.md`（`R-IDN-003` 局部状态与测试入口）、`docs/implementation/01_architecture.md` 与 `03_data_contract.md` §2.10（命令登记、身份/势力/城市维度的局部消费者，字段/version 不变）、`docs/tasks/21_remaining_gaps.md`（`21.15` 只记本切片进展）；详见 §7。

### 2.3 Out-of-Scope / 硬边界（MUST NOT 越界，留后续切片）

- **21.15 之外的身份动作**：自身移动、拜访、登用他人、人物赠礼及 30 日冷却（21.14）；完整身份权限表守卫改造（21.13）；起兵/自立之外的势力创建来源（事件、劝降并入等）。
- **野望与暂停分支**：`ambition`/`rulerAmbitions` 的转型、失效与第 12 步判定（21.16/21.18）；通知分类与无势力事件抽取（21.16）。
- **多剧本与其他内容**：`21.12`、`21.11`、`21.21`/`21.22` 核验与 `21.23` 菜单核验；名望完整 §4 变化表（除消费已有 `reputation`）。
- **不碰**：RNG、date、pause 判定、通知结构、战报结构、既有在途出征/调兵实体、既有势力库存（新势力资源凭空创建、不从原势力扣）、条约集合（不新增/删除）、`playerPersonId`、撤离 helper 三件套。
- **不新增**：持久化 state 字段/枚举、存档迁移、加载校验规则、`eventType`、通知 kind、顶层菜单、框架/状态机/EventBus、玩法数值副本；`version` 保持 **v24**。
- **不修复基线失败**：既有 UI `TS2769` / UI 失败一律保持；新增 UI 用例 MUST NOT 用 `exact`。
- **误标完成**：MUST NOT 因本切片把 `R-IDN-003` 或 `21.15` 标为整条完成（§9）。

### 2.4 重要边界说明

- 起兵的「所在城」来自浪人执行者 `actor.cityId`；该城归属即「原势力」，起兵**不要求**原势力有存活君主（规则 §6.1 未要求），无君时跳过 −50 并 log 注明（U9）。
- 自立的「原势力」为 `actor.factionId`（属 `officer` 身份，必非任一势力君主），太守城 MUST 属于原势力；原势力在归属写入前 MUST 有 ≥2 城（含太守城），用例 8 单城失败。
- 起兵/自立成功后新势力君主是执行者本人，身份 helper 立即返回 `'ruler'`；这不是「玩家换人」，顶层 `playerPersonId` 不变（U12）。

---

## 3. 受影响模块与依赖

> 下列落点为 Designer 起草阶段只读核对所得，用于定位，**不构成对 Developer 的额外授权**；实现以源码为准。

| 模块 / 依赖 | 位置 | 本任务中的用途 |
|---|---|---|
| 命令联合与分派 | `Liubiao196Command:192–229`；`applyLiubiao196CommandCore:3636–3637`；统一包装与 `fail:376` | FR-1；两条新命令经统一包装。 |
| 身份/资格 helper（扩展） | `getLiubiao196PersonIdentity:1873`；`getLiubiao196CommonPersonalEligibility:1892`；`Liubiao196PersonalActionReason:1861–1864` | FR-2/FR-9；身份 helper 为可见消费者，原因码联合按 FR-2 扩展（类型层）。 |
| 预览 helper（新增） | 紧邻 `getLiubiao196ServePreview:2001` / `getLiubiao196RetirePreview:2019` | FR-3；权威派生，UI 不复制公式。 |
| 治安与在途 | `getLiubiao196CityPublicOrder:842`；`isJingzhouTensionActive:2589`；`campaigns[].targetCityId:75–79`；`isPersonInTransit:1853` | FR-2/FR-4/FR-6；条件检查口径。 |
| 撤离三件套（禁改） | `evacuationDestination:1008`；`clearFactionlessReferences:1043`；`evacuatePersons:1064` | FR-8；§5.2 撤离与引用闭包，MUST 复用而非另写。 |
| 势力/城市/人物字段 | `Liubiao196Faction:26–30`；`Liubiao196City:20–25`（`fixedGarrison`/`movableGarrison`）；`Liubiao196Person:34–46` | FR-5/FR-7；零新字段。 |
| 关系与记忆 | `getLiubiaoPersonRelation:380`；`adjustPersonRelation:388`；`recordPersonMemory:2147`；`occupation` in `eventType:50` | FR-10；好感 −50 clamp、`occupation` 记忆。 |
| 预览与 UI | `src/Liubiao196.tsx:1306–1386`（驻守人物列表/人物详情）；`UI-PER-002` | FR-13；按钮与禁用原因。 |
| 测试入口 | `tests/liubiao196.test.ts`（`structuredClone`+`deepEqual`、serialize/deserialize 先例）；`tests/liubiao196-ui.test.tsx`；`e2e/mvp.spec.ts` | FR-14/TC。 |
| 验证脚本 | `package.json`：`test` / `typecheck` / `build` / `test:e2e`（`pre*` 钩子生成参数）；无 lint | §10。 |

---

## 4. 功能需求（可测试，FR-*）

### FR-1 两条无参命令登记（U1/U2）

- MUST 在 `Liubiao196Command` 新增且仅新增 `Readonly<{ type: 'rise-in-arms' }>` 与 `Readonly<{ type: 'declare-independence' }>`：**无 `personId`/`factionId`/`cityId` 参数**；执行者固定 `state.playerPersonId`。
- MUST 在 `applyLiubiao196CommandCore` 分派并经 `applyLiubiao196Command` 统一包装；字段类型错误/多余参数导致的无效命令 MUST 由 `fail` 原子拒绝。
- MUST NOT 复用/改写 `serve-faction`、`retire-from-faction`、`launch-campaign`、`recruit` 等既有命令；MUST NOT 新增可选执行者（`select-player-character` 仍固定拒绝）。

### FR-2 通用资格 helper、原因码分层与身份消费者（U3/U4）

- MUST 在模拟层新增并导出两个只读资格 helper（如 `getLiubiao196RiseEligibility(state, personId)` / `getLiubiao196IndependenceEligibility(state, personId)`），其通用部分 MUST 复用 `getLiubiao196CommonPersonalEligibility` 的同一口径（人物存在、`status==='alive'`、`!isPersonInTransit`、`health !== 'severe'`、`captive === null`），并 MUST 调用 `getLiubiao196PersonIdentity`（21.13 helper 的可见消费者）。
- 资格 helper MUST 返回稳定原因码 + 派生数据（身份、执行者、所在城、原势力、原君主、名望、治安、城池数、好感与钳制结果、目标是否在途、守军/资源预览值），供命令拒绝文案与 UI 禁用文案共用；玩家与未来 NPC 共用同一判定。
- **原因码分层（MUST 可区分）：**
  - 资格拒绝类：`person-missing` / `not-alive` / `in-transit` / `severe-health` / `captive` / `no-home-city` / `not-ronin`（起兵）/ `not-officer`（自立）/ `rebel-id-exists`。
  - 合法条件不满足类：`reputation-below-threshold` / `public-order-too-high` / `city-targeted-by-campaign` / `not-governor` / `fewer-than-two-cities` / `city-not-owned-by-faction`。
- 两类失败 MUST 均原子状态不变、不写 log/记忆/通知；预览 MUST 用 `disabledReason`（原因码）+ `disabledMessage`（中文说明）区分二者，MUST NOT 把合法条件不满足误报为「身份不符」或反之。

### FR-3 只读权威预览（U14）

- MUST 新增并导出 `getLiubiao196RiseInArmsPreview(state)` 与 `getLiubiao196DeclareIndependencePreview(state)`，字段至少含：`available`、`disabledReason`、`disabledMessage`、`identity`、`personId`、`factionName`（新势力=`rebel-{playerPersonId}`）、`doctrine`、`homeCityName`、`reputation`/`reputationThreshold`、`publicOrder`（起兵）/`publicOrderThreshold=50`、`cityCount`（自立）/`cityCountThreshold=2`、`campaignTargeting`（在途目标 bool）、`governor`（自立）、`garrisonBefore`/`garrisonAfter`（起兵含 `fixedGarrison→0`、`movableGarrison` 三兵种与总兵力）、`resourcesBefore`/`resourcesAfter`（新势力金/粮）、`currentFavor`/`favorDelta=-50`/`resultFavor`（钳制后）/ `skipFavorChange`、`playerPersonIdUnchanged=true`。
- 所有数值 MUST 从权威字段/规则常量派生（与 FR-4–FR-7 同口径）；UI MUST 直接消费预览，MUST NOT 复制公式或数值；查询 MUST 只读、不改状态/RNG/date。

### FR-4 起兵资格与条件（§6.1、§7 用例 7，U4/U5）

执行者对 `rise-in-arms` 的判定 MUST 全部满足，否则按 FR-2 原因码原子拒绝：

- `getLiubiao196PersonIdentity(state, actor.id) === 'ronin'`（否则 `not-ronin`）；通用个人资格全部通过（FR-2）。
- `actor.cityId` 对应城市存在（否则 `no-home-city`）；该城 `ownerFactionId` 指向既有势力（否则 `no-owner-faction`，归入资格拒绝类），记为该次起兵的「原势力」。
- `actor.reputation >= 300`（相等即满足；否则 `reputation-below-threshold`）。
- `getLiubiao196CityPublicOrder(homeCity, isJingzhouTensionActive(state)) <= 50`（相等即满足，用例 7 治安 50 成功；否则 `public-order-too-high`）。
- `state.campaigns` 中 MUST NOT 存在 `targetCityId === homeCity.id` 的条目（否则 `city-targeted-by-campaign`）；`transfers[].targetCityId` 与 `armies[].cityId` MUST NOT 计入该判定（U4）。
- `state.factions` 中 MUST NOT 已存在 `id === 'rebel-' + actor.id`（否则 `rebel-id-exists`，避免违反 v24 id 唯一校验）。
- MUST NOT 要求原势力有存活君主；MUST NOT 把「无玩家势力」当作起兵拒绝理由（§1 回退到玩家本人）。

### FR-5 起兵原子转换（§6.1）

成功后 MUST 在同一步完成（顺序确定：先建势力/写城与人物/好感，再复用 FR-8 撤离，最后追加主 log）：

1. **新势力**：追加到 `state.factions` **末尾**（U7），`{ id: 'rebel-' + actor.id, name: actor.name, doctrine: 'wodao', rulerPersonId: actor.id, designatedHeirPersonId: null, resources: { gold: actor.reputation, food: actor.reputation * 2 } }`；资源凭空创建，MUST NOT 从原势力库存扣除（U11）。
2. **城归属与守军**：`homeCity.ownerFactionId = 新势力 id`；`homeCity.fixedGarrison = 0`；`homeCity.movableGarrison = { infantry: actor.reputation * 2, cavalry: 0, navy: 0 }`（总兵力经既有求和入口 = 名望×2，用例 7 为 600，U6）。其余城市字段（人口、动员、土地、农业、城防、训练、冷却等）MUST NOT 改变。
3. **执行者**：`factionId = 新势力 id`；`cityId` 不变；身份 helper 立即为 `'ruler'`；顶层 `rulerPersonId = actor.id`（U12）。MUST NOT 改 `reputation`、`loyalty`、`health`、`status`、`office`（浪人起兵前 `office='none'`）等其余人物字段。
4. **好感**：原势力存活君主（且 `lordId !== actor.id`）对执行者经 `adjustPersonRelation(state.personRelations, lordId, actor.id, -50, 0)` 写入，`favor` clamp 0–100、`trust` 不变；无存活原君主时跳过并在 log 注明（U9）。
5. **撤离**：按 FR-8 对「城内原势力人物」执行 §5.2 撤离；执行者本人为浪人（`factionId !== 原势力`）MUST 自然排除，留城成为新君主。
6. **条约**：MUST NOT 新增或删除任何 treaty（新势力 id 此前不存在，不可能有既有条约；§6.2 明确的「无条约」约束由此满足）。

### FR-6 自立资格与条件（§6.2、§7 用例 8，U4/U10）

执行者对 `declare-independence` 的判定 MUST 全部满足，否则按 FR-2 原因码原子拒绝：

- `getLiubiao196PersonIdentity(state, actor.id) === 'officer'`（否则 `not-officer`）；通用个人资格全部通过（FR-2）。
- `actor.factionId` 指向既有势力（否则 `no-owner-faction`），记为「原势力」；`actor.cityId` 对应城市存在且 `homeCity.ownerFactionId === actor.factionId`（否则 `no-home-city` / `city-not-owned-by-faction`）。
- `actor.office === 'administrator'`（太守，否则 `not-governor`）。
- `actor.reputation >= 250`（相等即满足；否则 `reputation-below-threshold`）。
- 归属写入前，`state.cities.filter(city => city.ownerFactionId === actor.factionId).length >= 2`（**含太守城本身**，用例 8 单城失败；否则 `fewer-than-two-cities`）。
- `state.campaigns` 中 MUST NOT 存在 `targetCityId === homeCity.id`（否则 `city-targeted-by-campaign`；口径同 FR-4）。
- `state.factions` 中 MUST NOT 已存在 `id === 'rebel-' + actor.id`（否则 `rebel-id-exists`）。
- MUST NOT 要求原势力君主在场；MUST NOT 因原势力仅剩 1 城而改走起兵路径。

### FR-7 自立原子转换（§6.2）

成功后 MUST 在同一步完成（顺序同 FR-5）：

1. **新势力**：追加到 `state.factions` **末尾**（U7），`{ id: 'rebel-' + actor.id, name: actor.name, doctrine: 原势力.doctrine（沿用，不写死 wodao）, rulerPersonId: actor.id, designatedHeirPersonId: null, resources: { gold: 500, food: 1000 } }`；资源凭空创建，不从原势力扣除（U11）。
2. **城归属与守军**：`homeCity.ownerFactionId = 新势力 id`；`fixedGarrison` 与 `movableGarrison`（三兵种）**原样保留**，MUST NOT 清零或重算；其余城市字段 MUST NOT 改变。
3. **执行者**：`factionId = 新势力 id`、`office = 'none'`（官职解除）；`cityId`/`reputation`/`loyalty` 等其余字段不变；身份 helper 立即为 `'ruler'`；顶层 `rulerPersonId = actor.id`（U12）。
4. **好感**：同 FR-5 第 4 项（原君主对执行者 −50、clamp、trust 不变、无君跳过并 log）。
5. **撤离**：按 FR-8 对「城内其他原势力人物」执行 §5.2 撤离；**执行者本人 MUST 排除**——实现须在调用撤离 helper 前先把执行者 `factionId` 改为新势力 id，使其不再匹配 `originalFactionId`（U8）；MUST NOT 撤离新势力人物或其它势力人物。
6. **条约**：MUST NOT 新增/删除 treaty，新旧势力之间 MUST NOT 存在条约（同 FR-5 第 6 项）。

### FR-8 §5.2 撤离复用（G9 禁改，U8）

- MUST 在**城归属写入前后均可用**的同批状态下，以 `evacuatePersons(state, evacuees, fromCityId, originalFactionId)` 完成撤离；`evacuees` 为 `state.persons.filter(p => p.status === 'alive' && p.captive === null && p.cityId === homeCity.id && p.factionId === originalFactionId)`，**起兵时 `originalFactionId = homeCity 原 ownerFactionId`，自立时 `= actor 原 factionId`**。
- 起兵执行者为浪人（`factionId === null`）、自立执行者已在 FR-7 第 3/5 项改为新势力 id，二者均 MUST NOT 进入 `evacuees`；若合成夹具意外让执行者仍匹配原势力，MUST 显式过滤其 id，MUST NOT 撤离新君主。
- MUST NOT 修改 `evacuationDestination` / `clearFactionlessReferences` / `evacuatePersons` 三件套：目的地取道路天数最少且并列城市 ID 字典序最小者、不实际行军；无城/不可达转浪人（`factionId:null`、`office:'none'`）并做引用闭包；逐人追加撤离 log；被俘者由 helper 的 `captive===null` 谓词自然排除。
- 若 helper 因撤离者仍被在途出征引用而 throw「§5 停止并报告」，命令 MUST 整笔不落库并上报；MUST NOT 静默删改出征实体。

### FR-9 身份即时变化与既有守卫同一步生效（U12）

- 成功后 `getLiubiao196PersonIdentity(next, actor.id) === 'ruler'` 且 `getLiubiao196PlayerFactionId(next) === 'rebel-' + actor.id`；`playerPersonId === actor.id` MUST 不变。
- 顶层 `rulerPersonId` MUST 同一步写为 `actor.id`，使既有「仅君主可执行」守卫（外交提议/回应、任命、立嗣、全境征募等）在成功后的下一步命令中立即可用；MUST NOT 新增身份字段或改写既有守卫代码。
- `ambition` / `rulerAmbitions` / `ambitionHistory` 内容 MUST NOT 因本命令改写（野望转型/失效属 21.16/21.18）；若当前 `ambition` 为 legacy `earn-merit`（无 `holderPersonId`）而顶层君主改为玩家本人会导致 v24 校验失败，MUST 停止并报告 Orchestrator，MUST NOT 私自改写野望或放宽校验（U12）。
- MUST NOT 触发 §6 继承 / `choose-successor`；MUST NOT 把「玩家成为新势力君主」误写为「玩家换人」。

### FR-10 日志与记忆（§9，U13）

- 每条命令成功 MUST 追加**恰一条主 log**（含新势力名、城名、守军/资源关键数值、好感变化或跳过说明）；G9 撤离 helper 按其既有规则逐人追加的撤离 log 与之并存，主 log 追加在撤离 log **之后**，顺序确定。
- MUST 经 `recordPersonMemory` 写**恰一条**复用 `eventType: 'occupation'` 的记忆：`actorPersonId = actor.id`、`targetPersonId = null`、`cityId = homeCity.id`；importance（2）、source、序号、裁剪由既有 helper 推导，MUST NOT 显式传 `source: 'public'`。
- 失败（资格拒绝与合法条件不满足）MUST NOT 写 log、记忆或通知；MUST NOT 新增 `eventType` 或通知 kind；MUST NOT 改 `notifications`、`pause` 或战报结构；MUST NOT 暂停（设计卡 §15/§16 明示不属于 `01_time.md` §7.1 情形）。

### FR-11 原子、确定性与不变量

- 两条命令 MUST 在同一步原子完成；拒绝时输入对象 MUST NOT 被修改且输出与输入完整深度相等（含 log/记忆）；成功时只改 FR-5/FR-7/FR-8/FR-9/FR-10 允许的字段。
- 同状态 + 同命令 + 同 RNG 状态重复执行 MUST 得到深度相等的输出（含 log/记忆顺序与序号）；MUST NOT 消耗 RNG、MUST NOT 改 date/通知/战报/pause。
- 结果 MUST 满足 `docs/implementation/03_data_contract.md` §3 全局不变量（势力 id 唯一、城市归属存在、引用闭包、资源非负、决定性等）并通过 **v24** 整档校验（`serialize → deserialize` 深度相等）。

### FR-12 零 schema / version / migration / 校验结构

- MUST NOT 新增或修改任何持久化 state 字段、枚举值、版本号、迁移分支、加载校验规则；`version` MUST 保持 **24**；`Liubiao196PersonMemory['eventType']` 与通知 `kind` 联合 MUST NOT 扩展；不新增 `personActionCooldowns.action` 成员。
- 原因码联合 `Liubiao196PersonalActionReason` 属**类型层**扩展，不得落库为状态字段。若实现中发现确需上述变更，MUST 停止并报告 Orchestrator，MUST NOT 自行放宽校验或改规则掩盖冲突。

### FR-13 最小 UI（U14）

- MUST 在 `src/Liubiao196.tsx` 既有「驻守人物」列表项与相邻人物详情区块内，**仅对 `person.id === state.playerPersonId` 的条目**加按钮：
  - 身份 `'ronin'` → 显示「起兵」按钮（disabled = `!risePreview.available`），预览显示目标势力名、所在城名、名望/阈值 300、治安/阈值 50（含荆州局势口径）、是否在途目标、新势力金/粮 `名望 → 名望×2`、城守军 `固定→0` 与 `可调→名望×2`、原君主好感 `当前 → clamp(当前−50)`。
  - 身份 `'officer'` → 显示「自立」按钮（disabled = `!independencePreview.available`），预览显示名望/阈值 250、原势力城数/阈值 2、太守城、方针沿用、新势力金 500/粮 1000、守军保留、好感 `当前 → clamp(当前−50)`。
  - 身份 `'ruler'` 或 `null` → 不显示这两类按钮，MUST NOT 让君主起兵/自立。
- 禁用原因 MUST 取 FR-2/FR-3 的权威预览，UI MUST NOT 复制阈值、治安、城数、好感或守军公式；按钮点击 MUST 只 dispatch 对应无参命令，失败由统一包装拒绝并在战报栏体现。
- MUST NOT 新建顶层菜单、MUST NOT 扩大为完整「身份转换」面板；新增 UI 用例 MUST NOT 使用 `exact`。

### FR-14 测试覆盖与文档联动义务

- 模拟测试 MUST 覆盖 §6 全部 TC；UI 测试覆盖按钮/预览/禁用；验证命令 MUST 使用 `package.json` 已有脚本（§10）。
- Developer MUST 按 §7 完成文档联动且不误标完成；Designer 本轮不改文档、不运行测试。

---

## 5. 关键裁定 U1–U16（推荐 + 理由，均为任务级落地解释，不改规则正文）

- **U1 — 命令命名。**推荐：代码命令名 `rise-in-arms`（起兵）/ `declare-independence`（自立）。理由：与用户示例一致，直译「起兵」且避免与既有 `recruit`/`recruit-muster`（征兵）混淆；沿用批次 B「代码名按用户规格、设计卡名保留为 Orchestrator 开放项」先例（该批次设计卡 §14 为 `leave-faction`、代码用 `retire-from-faction`）。设计卡 §15 动作名 `raise-troops`（A-PER-006）与 §16 `declare-independence`（A-PER-007）不修改，是否后续统一命名为开放项。
- **U2 — 命令参数与执行者。**推荐：两条命令均无参，执行者固定 `state.playerPersonId`。理由：规则只有唯一合法对象，无参杜绝参数与状态不一致；与仕官/下野（批次 B）及 `pay-ransom` 等无参个人命令同构；玩家/NPC 共用资格 helper 而非共用命令。
- **U3 — 资格拒绝 vs 合法条件不满足。**推荐：身份/在途/健康/被俘/无城/无势力/`rebel-id-exists` 为资格拒绝类；名望阈值/治安/在途目标/太守/城数/城归属不一致为合法条件不满足类；两类均原子无痕但原因码可区分。理由：用户明确要求分开；与批次 B `threshold-not-met` 为合法执行失败的先例一致，便于 UI 显示精确阻碍原因。
- **U4 — 在途目标精确口径。**推荐：`state.campaigns.some(c => c.targetCityId === homeCity.id)`，不限发起势力、不依赖 `remainingDays`（合法稳定态中 `remainingDays <= 0` 的出征已在日结算第 3 步原子移除）；`transfers[].targetCityId`（调兵）与静态 `armies[].cityId` 不计入。理由：规则 §6.1/§6.2 明文「在途**出征**的目标」，措辞只对应 `campaigns`；执行者本人的在途另由通用资格（personTransfers / campaigns 主副将）拒绝，二者不混用。
- **U5 — 治安口径与边界。**推荐：`getLiubiao196CityPublicOrder(homeCity, isJingzhouTensionActive(state)) <= 50`，相等即满足（用例 7 治安 50 成功）。理由：`03_economy.md` §3 是规则指定口径；城市无 publicOrder 字段，MUST 经既有权威 helper 派生而非复制公式；荆州局势扣减由同一 helper 处理。
- **U6 — 起兵守军字段口径。**推荐：`fixedGarrison = 0`；`movableGarrison = { infantry: reputation * 2, cavalry: 0, navy: 0 }`，总兵力 = 名望×2（用例 7 为 600）。理由：规则明文「固定守军与可调守军清零；可调守军设为名望×2」，而可调守军在三兵种结构中必须有确定值；规则未给兵种拆分，全部计入步兵是唯一不引入新规则的确定性落地；与战斗占领的 `fixedGarrison:0` 写入先例一致。
- **U7 — 新势力结构与顺序。**推荐：`{ id:'rebel-'+actor.id, name:actor.name, doctrine: 起兵 'wodao' / 自立 原势力.doctrine, rulerPersonId:actor.id, designatedHeirPersonId:null, resources: 起兵 {gold:rep,food:rep*2} / 自立 {gold:500,food:1000} }`，追加到 `state.factions` 末尾；`rebel-{personId}` 已存在则 `rebel-id-exists` 原子拒绝。理由：§6.1/§6.2 明文；末尾追加保证顺序确定且不改写既有势力；id 唯一是 v24 加载校验要求，重复时拒绝优于生成非法档。
- **U8 — §5.2 撤离对象与执行者排除。**推荐：起兵撤离「城内原势力人物」（`factionId === 城原 ownerFactionId`），执行者为浪人自然排除；自立撤离「城内其他原势力人物」（`factionId === actor 原 factionId`），先把执行者 `factionId` 改为新势力 id 使其不再匹配；两者均复用禁改的 `evacuatePersons` 三件套，含无城/不可达转浪人与引用闭包。理由：§6.1/§6.2 明文「原势力人物/其他原势力人物」；新君主 MUST 留城，否则城无君主且结果与规则矛盾；G9 目的地算法与闭包已由批次 A 验收，禁改。
- **U9 — 好感 −50 对象。**推荐：原势力存活君主 → 执行者（`adjustPersonRelation(..., lordId, actor.id, -50, 0)`，clamp 0–100、trust 不变）；原势力无存活君主或君主即执行者时跳过并 log 注明，不拒绝、不改关系。理由：§6.1/§6.2 均写「原（城市所属）势力君主」；起兵资格不要求君主存在；与批次 B U10「无君跳过好感」先例一致。
- **U10 — 自立「原势力 ≥2 城」。**推荐：在城归属写入**前**统计 `ownerFactionId === actor.factionId` 的城市数，含太守城本身，`>= 2` 才通过。理由：§6.2 明文「自立前拥有至少 2 座城市」；用例 8 单城失败即按此判定；含本城才能与「原势力 ≥2 城、独立后原势力剩 ≥1 城」语义一致。
- **U11 — 新势力资源来源。**推荐：按 §6 明文数值凭空创建，不从原势力库存扣除、不从城市资源转入、不改任何既有势力 `resources`。理由：规则明确给出两个定值/公式且未写「转移」；`03_economy.md` §1「资源归势力共有」约束既有库存，新势力为新建实体，避免自创转移规则。
- **U12 — 身份即时变化与顶层君主镜像。**推荐：成功后同一步写顶层 `rulerPersonId = actor.id` 与 `factions[].rulerPersonId = actor.id`、`playerPersonId` 不变；`ambition`/`rulerAmbitions` 不改；成功夹具 MUST 使用 `holderPersonId === playerPersonId` 的 `ambition`，legacy `earn-merit` 组合遇到时必须停止上报。理由：§3「身份改变时权限同一步改变」+ 既有守卫以顶层 `rulerPersonId` 判定；`:4203–4218` 要求 `ambition.holderPersonId === playerPersonId`，legacy 分支又要求 `playerPersonId !== rulerPersonId`，二者不可静默调和；野望转型属 21.16/21.18，不在本切片授权内。
- **U13 — 记忆 eventType。**推荐：复用 `occupation`（importance 2）写恰一条记忆，不新增 `eventType`；不新增通知 kind、不暂停、不耗天/RNG。理由：新势力建立伴随城池归属转移，与既有「占领」同类且 importance 2 匹配重大政治结果；`06_npc.md` §9 记忆只记已结算结果；设计卡 §15/§16 明示非暂停情形；新增枚举会改 v24 加载校验结构（FR-12）。
- **U14 — UI 操作对象。**推荐：仅 `state.playerPersonId` 本人按身份显示按钮；预览全部来自模拟侧权威 helper；不新建顶层菜单，用例不用 `exact`。理由：现有个人命令均以 `state.playerPersonId` 为执行者且 `select-player-character` 固定拒绝；沿用批次 B UI 范式与既有基线约束。
- **U15 — 日志顺序。**推荐：按「建势力/写城与人物/好感 → G9 撤离（逐人 log）→ 一条主 log」顺序写入。理由：撤离 helper 自身追加 log；固定先后顺序保证确定性与 Reviewer 可推导，主 log 作为命令摘要位于末尾。
- **U16 — v24 措辞与批准边界。**推荐：全文一律写现行版本 **v24**，不把旧档基础设施当作本切片变更；所有数值引用规则明文并标 `[状态: 推断]` 知悉项；`Approved` 只授权实现，不代表 21.15 / `R-IDN-003` 闭合。理由：`copilot-instructions.md` 对推断标记、批准门禁与批次化闭合纪律的要求。

---

## 6. 验收用例（TC-1–TC-25，Given/When/Then）

> 全部模拟用例经真实公开入口 `applyLiubiao196Command` / 新增导出 helper 执行；拒绝用例 MUST 断言输入与输出完整深度相等（可用 `structuredClone` + `assert.deepEqual`）。TC 编号供 Developer 命名测试、Simulator 推导探针、Reviewer 映射证据；实际测试名建议含切片标识与 TC 号。所有合成夹具 MUST 在改动前自身通过 `serialize`/`deserialize` 的 **v24** 整档校验（ ambition 口径见 U12），MUST NOT 用非法夹具证明行为；需要断言「非法状态」的拒绝用例须明确说明该前提。

| TC | Given / When / Then |
|---|---|
| **TC-1 起兵成功（用例 7 数值）** | Given 玩家为浪人、`reputation=300`、驻地城治安经权威 helper 计算为 50、该城非任何 `campaigns[].targetCityId`、城内属原势力的 2 名人物（含太守）可被撤离、`ambition.holderPersonId=playerPersonId`；When `rise-in-arms`；Then 城归 `rebel-{playerPersonId}`、执行者 `factionId` 为该新势力且身份 helper 为 `'ruler'`、`fixedGarrison=0`、`movableGarrison={600,0,0}`（总兵力 600）、新势力 `doctrine='wodao'`、`name=执行者姓名`、`designatedHeirPersonId=null`、`resources={gold:300,food:600}`；顶层 `rulerPersonId=playerPersonId`、`playerPersonId` 不变；原势力库存与其余城市字段不变；恰一条主 log + G9 撤离 log + 恰一条 `occupation` 记忆（importance 2）；date/RNG/notifications/pause/战报不变。 |
| **TC-2 起兵资格拒绝：身份/健康/被俘/在途/id 冲突** | Given 多份独立合成状态：玩家为 `ruler`；玩家为 `officer`；玩家 `health='severe'`；玩家 `captive !== null`；玩家在 `personTransfers` 中是主对象（另测为 `campaigns` 主将/副将）；玩家为浪人但 `rebel-{playerPersonId}` 已存在；When 逐份 `rise-in-arms`；Then 分别以 `not-ronin`（君主/武将）、`severe-health`、`captive`、`in-transit`、`rebel-id-exists` 原子拒绝，输出与输入完整深度相等、无 log/记忆/通知。 |
| **TC-3 起兵条件不满足：名望不足** | Given 浪人、`reputation=299`、治安 50、城非在途目标；When `rise-in-arms`；Then `reputation-below-threshold` 合法条件不满足，状态深度不变、无 log/记忆；预览 `available=false` 且 `disabledReason='reputation-below-threshold'`，与 TC-2 资格拒绝原因码可区分。 |
| **TC-4 起兵条件不满足：治安过高（边界）** | Given 浪人、`reputation=300`、权威治安 helper 得 51（及另测 100）；When `rise-in-arms`；Then `public-order-too-high` 原子拒绝、状态深度不变；另取治安恰好 50 的 TC-1 夹具确认 `<=50` 通过。 |
| **TC-5 起兵条件不满足：在途目标口径** | Given 浪人其余条件满足，但 (a) 某势力 `campaigns[].targetCityId === 所在城`；(b) 仅 `transfers[].targetCityId === 所在城`；(c) 仅 `armies[].cityId === 所在城`；When 分别 `rise-in-arms`；Then (a) `city-targeted-by-campaign` 原子拒绝，(b)(c) 不因该项拒绝（其余条件满足则成功），证明仅 `campaigns` 计入。 |
| **TC-6 起兵撤离闭包（含执行者排除）** | Given 浪人起兵成功前置，城内另有原势力人物 A（太守）、B，原势力另有可达城市；When `rise-in-arms`；Then A/B 按 G9 目的地算法迁往唯一最少天数城市并保留其 `office`，执行者留城成为新君主不被撤离；另取原势力无其他城市夹具：A/B 转浪人（`factionId=null,office='none'`）且引用闭包清理、`playerPersonId` 不变、结果经 v24 往返通过。 |
| **TC-7 好感 −50 clamp 与无君跳过** | Given 起兵/自立成功前置，原君主对执行者好感 30（另测 10、以及原势力 `rulerPersonId=null`）；When 各自命令；Then 好感分别钳制为 0、0（trust 不变），无君时 `personRelations` 深度不变且主 log 注明跳过；其余成功结果同 TC-1/TC-9。 |
| **TC-8 自立成功（§6.2）** | Given 玩家为 `officer` 且 `office='administrator'`、太守城属原势力、`reputation=250`、原势力有 2 城、城非在途目标、原势力 `doctrine='badao'`、令牌夹具 ambition 合法；When `declare-independence`；Then 新势力 `doctrine='badao'`（沿用）、`resources={gold:500,food:1000}`、太守城 `ownerFactionId` 改新势力且 `fixedGarrison`/`movableGarrison` 三兵种逐字段不变、执行者 `office='none'` 且身份为 `'ruler'`、其余原势力人物按 §5.2 撤离、原君主好感 −50、无新条约、恰一条主 log + `occupation` 记忆；其余字段不变。 |
| **TC-9 自立条件不满足：单城（用例 8）** | Given 玩家为太守、`reputation=250`、原势力仅太守城 1 座、城非在途目标；When `declare-independence`；Then `fewer-than-two-cities` 原子拒绝，输出与输入完整深度相等、无 log/记忆。 |
| **TC-10 自立资格拒绝：非武将/非太守/健康/被俘/在途/id 冲突** | Given 多份独立合成状态：玩家为 `ruler`；玩家为 `ronin`；玩家为 `officer` 但 `office !== 'administrator'`；`health='severe'`；`captive !== null`；玩家为 `campaigns` 主将；另加 `rebel-{playerPersonId}` 已存在；When 逐份 `declare-independence`；Then 分别 `not-officer`/`not-officer`/`not-governor`/`severe-health`/`captive`/`in-transit`/`rebel-id-exists` 拒绝，状态深度不变。 |
| **TC-11 自立条件不满足：名望/城归属/在途目标** | Given 三份状态：太守 `reputation=249`；太守城 `ownerFactionId !== actor.factionId`；太守城为 `campaigns[].targetCityId`；When `declare-independence`；Then 分别 `reputation-below-threshold` / `city-not-owned-by-faction` / `city-targeted-by-campaign` 原子拒绝，状态深度不变；预览原因码与资格拒绝类可区分。 |
| **TC-12 自立撤离排除执行者** | Given 自立成功前置，城内另有原势力人物 A，执行者本人原 `office='administrator'`；When `declare-independence`；Then A 按 G9 撤离，执行者留城且 `factionId=新势力`、`office='none'`、`cityId` 不变，身份 helper 为 `'ruler'`；新势力无其它人物被错误撤离。 |
| **TC-13 原子性与输入不变** | Given 任一 TC-1/TC-6/TC-8/TC-12 成功前置与任一 TC-2–TC-5/TC-7–TC-11 拒绝前置；When 执行前后保存 `structuredClone(输入)`；Then 所有输入保持深度相等；拒绝输出与输入深度相等；成功输出只含规定差分。 |
| **TC-14 确定性** | Given 两份独立相同种子与相同合成改动的成功/拒绝状态；When 分别执行同一命令；Then 两份输出完整深度相等（含 log 顺序、`occupation` 记忆序号与观察者集合），`rngState` 相同。 |
| **TC-15 存档往返 v24** | Given TC-1、TC-6、TC-8、TC-12 的成功结果；When `serializeLiubiao196State` → `deserializeLiubiao196State`；Then 无异常、`version === 24`、与成功结果完整深度相等，无迁移路径被触发。 |
| **TC-16 身份即时变化与既守卫** | Given TC-1/TC-8 成功后的状态；When 调身份 helper 并提交一条「仅君主可执行」的既有命令（如 `propose-diplomacy`）；Then 身份 helper 为 `'ruler'`、`getLiubiao196PlayerFactionId` 为新势力 id、`playerPersonId` 不变，既有君主守卫按当前顶层 `rulerPersonId` 判定允许执行（不再因原身份拒绝）；本切片不改写守卫实现。 |
| **TC-17 与仕官/下野/军事命令区分** | Given 起兵/自立成功后的君主玩家状态与成功前的浪人/武将状态；When 分别提交 `serve-faction` / `retire-from-faction` / `launch-campaign` / `recruit`；Then 成功后君主的两条身份命令按既有规则拒绝；成功前命令行为与改动前一致；起兵/自立不触发登用忠诚 50/好感 −10、不触发索赎/处斩/放人迁城、不删改在途实体。 |
| **TC-18 资源与天数不变量** | Given TC-1/TC-8 成功前置；When 成功命令；Then `date`、`rngState`、`notifications`、`pause` 相关字段、`personActionCooldowns`、战报、既有势力 `resources` 均与输入深度相等；起兵只改目标城 `ownerFactionId`/`fixedGarrison`/`movableGarrison`，自立只改 `ownerFactionId` 且守军逐字段守恒。 |
| **TC-19 条约不变量** | Given TC-1/TC-8 成功前置且 `state.treaties` 非空（既有势力之间的条约）；When 成功命令；Then `treaties` 集合与输入完整深度相等，新旧势力之间无条约被创建。 |
| **TC-20 预览权威派生** | Given TC-1 成功前置与 TC-3/TC-4 拒绝前置、TC-8 成功前置与 TC-9/TC-11 拒绝前置；When 调两预览 helper；Then 预览的阈值、治安、城数、守军、资源、好感钳制结果与命令实际判定逐字段一致；失败预览 `available=false` 且 `disabledReason`/`disabledMessage` 对齐 FR-2；两次调用状态深度不变。 |
| **TC-21 UI：起兵按钮与预览** | Given 驻守人物列表含浪人玩家本人与一名 NPC，另备君主/武将玩家状态；When 渲染；Then 仅浪人玩家条目显示「起兵」按钮与权威预览（名望/300、治安/50、新势力资源、守军 600、好感变化），NPC 与君主/武将玩家条目无该按钮；无新顶层菜单。 |
| **TC-22 UI：自立按钮与预览** | Given 武将且太守玩家、原势力 2 城，另备单城状态；When 渲染；Then 显示「自立」按钮与权威预览（名望/250、城数/2、方针沿用、金 500/粮 1000、守军保留、好感变化），单城状态按钮 disabled 且原因来自权威预览；新增用例不使用 `exact`。 |
| **TC-23 UI：禁用原因与点击** | Given 名望 299 浪人、治安 51 浪人、在途目标浪人与 TC-8 成功前置；When 检查预览文本并点击；Then 三种拒绝态按钮 disabled 且展示对应中文阻碍，不 dispatch；可用态点击 dispatch 无参 `rise-in-arms` / `declare-independence` 并在战报栏出现主 log；`exact` 未被使用。 |
| **TC-24 身份 helper 为可见消费者** | Given 对两命令的资格路径做只读检查（或测试桩计数）；When 提交资格正确与身份错误的命令；Then 两条路径均实际调用 `getLiubiao196PersonIdentity`（玩家与未来 NPC 共用的资格 helper 同样调用），证明 21.13 helper 有玩法消费者而非死代码。 |
| **TC-25 记忆与通知边界** | Given TC-1/TC-8 成功前置；When 成功命令；Then `personMemories` 恰新增一条 `eventType='occupation'`、`importance=2`、`cityId=所在城`、`actorPersonId=playerPersonId`、`targetPersonId=null` 的记忆（观察者范围由既有 helper 派生），`eventType` 联合与通知 `kind` 联合不变、`notifications` 与 `pause` 不变；拒绝用例不新增任何记忆。 |

---

## 7. 文档联动义务（Developer 实现阶段；Designer 本轮不改）

- `docs/implementation/02_rule_map.md`：`R-IDN-003` 行登记「起兵/自立最小切片已实现 + 测试入口」，**MUST NOT** 改为整条「已实现」；撤离与身份权限其余项仍待。
- `docs/implementation/03_data_contract.md` §2.10：`S-PER-IDENTITY`/`S-PER-OFFICE`/`S-FACTION-RULE`/`S-CITY-CONTROL`/`S-CAMPAIGN-LIFE` 行补本切片消费者指针；明确零字段、零 version（保持 **v24**）、零迁移、零校验结构变化。
- `docs/implementation/01_architecture.md`：新增两条命令的清单登记（按 `docs/README.md` §6「新增命令」联动），不新增字段表行。
- `docs/tasks/21_remaining_gaps.md`：`21.15` 行只追加本切片进展，保留「待执行」语义；MUST NOT 把该行标为完成，MUST NOT 宣称 `21.13`/`21.14`/`21.16`/`21.18`/`21.20`/`21.21`/`21.22`/`21.23` 完成。
- `docs/design/04_actions.md` §15/§16：命令命名差异（U1）登记为开放项，本切片不修改设计文档；若后续统一命名 MUST 经 Designer 修订 + Orchestrator 重新批准。
- 规则层 `docs/rules/**` MUST NOT 修改；本规格与规则冲突时停止并上报，不得改规则或放宽规格掩盖冲突。

---

## 8. Agent 流程说明

- 本规格状态为 `Approved`，仅依据用户 2026-11-24「全部连续推进所有缺口」授权下的 Orchestrator 显式指令；Developer MUST 先读原始需求与本完整规格再实现。
- 核心执行链 MUST 为 **Orchestrator → Developer → Simulator → Reviewer → Orchestrator**；Developer 的检查汇报只是上下文，不替代 Simulator 独立证据。Simulator 独立读规格推导 TC-1–TC-25 探针并实际运行正常/拒绝/边界场景；Reviewer 只返回 `PASS`/`FAIL`/`BLOCKED` 之一并给 gap → AC → TC → 证据映射。
- Designer 本轮未实现代码/测试、未运行验证、未委派；本 `Approved` 规格不是实现成功或验收通过的证明。
- 规格若变更 MUST 由 Designer 修订并经 Orchestrator 对确切版本重新明确批准；实现中发现规则冲突或确需 schema/version 变更 MUST 停止上报。

---

## 9. 未闭合声明（MUST NOT 误标）

**本切片完成后，21.15 / `R-IDN-003` 整条仍未闭合**（其完成条件为「资格、兵源、城池归属、人物/官职和新势力状态按规则原子转换」中的全部项；本切片覆盖两条无参命令的最小闭环）：

- 起兵/自立的**可见消费者边界**：本切片只让 `state.playerPersonId` 本人执行；NPC 起兵/自立的 AI 触发、势力消失后的 tombstone 归并（另有既有规格 `spec/extinct-faction-id-tombstones.md`）、其它势力新建来源（事件、劝降并入）不在本切片。
- **野望与身份后续**：`ambition` 转型/失效与第 12 步判定（21.16/21.18）、随身份变化的暂停与无势力事件分支（21.16）、被俘家庭/接替边界（21.17）保持原状态。
- **身份权限表其余项**（21.13）：出征/调兵/征募/内政/外交等命令的身份守卫尚未系统性改造；本切片只验证「成为君主后既有守卫即时可用」，不声称权限表整条完成。
- **其余个人动作与名望表**（21.14）：自身移动、拜访、登用他人、人物赠礼及 30 日冷却、名望完整 §4 变化表仍未实现。
- **记忆补全**（21.20）：本切片只写 `occupation` 一条；其它观察者/来源与缺失事件记忆仍待。
- 因此：MUST NOT 因本切片把 `R-IDN-003` 或 `21.15` 标为完成；MUST NOT 把「两条命令已实现」写成「起兵/自立整条规则或身份系统已完整实现」。

---

## 10. 验证命令（均来自 `package.json`，无 lint）

- `npm run typecheck`（含 `pretypecheck` 参数生成钩子）
- `npm test`（含 `pretest` 钩子；须覆盖 TC-1–TC-25 的模拟部分与新增 UI 用例）
- `npm run build`（涉及 UI 变更，按 §6 联动执行；含 `prebuild` 钩子）
- `npm run test:e2e`（涉及 UI 变更时按需；若不执行 MUST 如实标注 `NOT-RUN`，不得声称通过）

`pre*` 钩子会重写 `src/simulation/generated/domesticDevelopmentParams.ts`；Simulator/Reviewer 须按既有证据协议记录执行前后的 HEAD、脏文件指纹与生成文件哈希，并如实归因，不得把它记为本切片的生产改动。
