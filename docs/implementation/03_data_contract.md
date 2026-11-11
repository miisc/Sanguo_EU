# 数据契约与存档迁移

**层级** `implementation/` ｜ **用途** 统一定义状态字段、类型约束、不变量与存档迁移规则 ｜ **读者** 实现者、验收者、自动化 agent ｜ **上游** `docs/rules/`、`docs/content/`、`docs/implementation/01_architecture.md` ｜ **下游** 实现、测试、存档兼容

> 本文定义“数据必须长什么样”。行为判定仍以 `rules/` 为准。

## 0. 契约边界

- 规范状态是唯一权威数据源；UI 临时状态不得写入存档。
- 城市执行资格从人物驻地、年龄、存活、健康、势力与在途集合派生，不新增存档字段；`move-garrison` 命令要求 `officerId`，在途调兵实体结构不变。旧存档的出征将领即使仍记录原城，也按出征集合排除，结算后更新实际驻地（`rules/03_economy.md` §1.1；实现入口 `src/simulation/liubiao196.ts`）。
- 任何字段变更必须同步：本文件、`implementation/01_architecture.md`、`implementation/02_rule_map.md`、相关测试。
- 违反不变量的数据 MUST 在加载阶段被拒绝或显式迁移，MUST NOT 静默放行。

## 1. 顶层状态契约

字段名与类型以 `Liubiao196State` 为准；集合字段均为只读数组，元素按 `id` 或本契约指定的领域复合键唯一。

| 字段 | 类型 | 必填 | 约束 | 规则来源 |
|---|---|---|---|---|
| `version` | `19` | 是 | 当前格式版本；读档接受 4–19 并迁移为 19 | `rules/01_time.md` §8 |
| `seed` | `number` | 是 | 整数，`0..0xffffffff` | `rules/01_time.md` §8 |
| `rngState` | `number` | 是 | 整数，`0..0xffffffff` | `rules/01_time.md` §8 |
| `date` | `{ year, month, day }` | 是 | 公历合法日期 | `rules/01_time.md` §2 |
| `scenarioId` | `'s196' \| 's200' \| 's208'` | 是 | 当前新局固定为 `s196`；加载校验仅接受 `s196` | `content/03_scenarios.md` |
| `playerPersonId` | `string` | 是 | 必须存在于 `persons` | `content/01_world.md` §0 |
| `rulerPersonId` | `string \| null` | 是 | 非空时必须存在于 `persons` | `content/02_events.md` §1.1 |
| `designatedHeirPersonId` | `string \| null` | 是 | 非空时必须存在于 `persons` | `content/02_events.md` §1.1 |
| `ambition` | `Ambition \| LegacyAmbition` | 是 | 玩家当前野望；见 §2.7 | `rules/09_ambition.md` |
| `rulerAmbitions` | `Ambition[]` | 是 | 每名存活 NPC 君主恰有一条进行中野望；玩家君主不重复出现在此数组 | `rules/09_ambition.md` §1 |
| `ambitionHistory` | `AmbitionRecord[]` | 是 | 完成与失效记录按解决日期顺序保留 | `rules/09_ambition.md` §2–§3 |
| `historicalEvent` | `HistoricalEvent` | 是 | 荆州局势状态 | `rules/07_events.md` §2 |
| `historicalEvents` | `HistoricalEventRecord[]` | 是 | 每条历史事件恰一条记录 | `rules/07_events.md` §2 |
| `randomEventHistory` | `RandomEventRecord[]` | 是 | 至多一条 `pending` | `rules/07_events.md` §3–§4 |
| `successionEvent` | `SuccessionEvent` | 是 | 蔡夫人干政检查记录 | `content/02_events.md` §1.1 |
| `politicalBlocs` | `PoliticalBloc[]` | 是 | 领袖与继承候选必须存在于 `persons` | `content/02_events.md` §1.1 |
| `court` | `{ capital: 'changan'; rank }` | 是 | `rank` 整数 `1..100` | `content/01_world.md` §1.1 |
| `factions` | `Faction[]` | 是 | 至少 1 个势力 | `content/01_world.md` §3.4 |
| `cities` | `City[]` | 是 | 至少 1 座城市 | `content/01_world.md` §3.3 |
| `persons` | `Person[]` | 是 | 至少 1 名人物 | `content/01_world.md` §3.5 |
| `personRelations` | `PersonRelation[]` | 是 | 双方人物必须存在 | 无 |
| `familyHistory` | `FamilyRelationRecord[]` | 是 | 婚姻、妾室、收养的起止日期与双方人物 ID；记录不可覆盖 | `rules/08_character.md` §9 |
| `personMemories` | `PersonMemory[]` | 是 | 每名观察者最多 100 条；观察者、可选人物/城市引用、事件类型、日期、来源、重要度和序号均经加载校验 | `rules/06_npc.md` §9 |
| `armies` | `Army[]` | 是 | 可空 | `rules/04_military.md` |
| `campaigns` | `Campaign[]` | 是 | 在途出征，可空 | `rules/04_military.md` |
| `transfers` | `Transfer[]` | 是 | 在途调兵，可空 | `rules/02_map.md` §4 |
| `personTransfers` | `PersonTransfer[]` | 是 | 在途人物调动，可空 | `rules/02_map.md` §4 |
| `proposals` | `Proposal[]` | 是 | 外交提议，可空 | `rules/05_diplomacy.md` |
| `treaties` | `Treaty[]` | 是 | 条约，可空 | `rules/05_diplomacy.md` |
| `intelligenceReports` | `IntelligenceReport[]` | 是 | 每个观察者/城市组合至多一条最新观测；详细结构见 §2.9 | `rules/02_map.md` §7 |
| `notifications` | `Notification[]` | 是 | `kind` 取 `'battle-complete' \| 'diplomacy' \| 'event' \| 'ambition-complete' \| 'successor-choice' \| 'captivity' \| 'severe-illness'`；通知是否阻断以 `rules/01_time.md` §7 为准 | `rules/01_time.md` §7 |
| `log` | `string[]` | 是 | 最多 500 条，按时间顺序 | `implementation/01_architecture.md` §3.1 |

## 2. 实体契约

### 2.1 City

| 字段 | 类型 | 约束 |
|---|---|---|
| `id` | `string` | 唯一，且在 `content/01_world.md` §3.3 中存在 |
| `name` | `string` | 非空 |
| `region` | 州枚举 | 与 `content/01_world.md` §2.2 一致 |
| `ownerFactionId` | `string` | 必须存在于 `factions` |
| `x` / `y` | `number` | 地图坐标 |
| `population` | `number` | 整数，`>= 1` |
| `land` | `number` | 整数，`>= 0` |
| `fort` | `number` | 整数，`0..100` |
| `fixedGarrison` | `number` | 整数，`>= 0` |
| `movableGarrison` | `number` | 整数，`>= 0`；不分兵种 |
| `mobilizedPopulationPercent` | `number` | `0..20`，允许小数 |

### 2.2 Faction

| 字段 | 类型 | 约束 |
|---|---|---|
| `id` | `string` | 唯一 |
| `name` | `string` | 非空 |
| `doctrine` | `'wangdao' \| 'badao' \| 'wodao' \| 'local'` | 枚举值限定 |
| `resources.gold` | `number` | 整数，`>= 0` |
| `resources.food` | `number` | 整数，`>= 0` |

### 2.3 Person

| 字段 | 类型 | 约束 |
|---|---|---|
| `id` | `string` | 唯一 |
| `name` | `string` | 非空 |
| `sex` | `'male' \| 'female'` | 与 `content/01_world.md` §3.9 一致；运行中不变 |
| `factionId` | `string` | 必须存在于 `factions` |
| `cityId` | `string` | 必须存在于 `cities` |
| `office` | `'none' \| 'administrator' \| 'strategist' \| 'chief-of-staff' \| 'principal-clerk' \| 'regional-inspector' \| 'regional-clerk' \| 'staff-officer' \| 'general'` | `administrator` 即太守；同一人物至多一职 |
| `leadership` / `might` / `intellect` / `politics` / `charisma` / `loyalty` | `number` | 整数，`0..100` |
| `reputation` | `number` | 整数，`0..1000`；开局按 `rules/10_identity.md` §4 初始化，规则行动变化尚未接入 |
| `status` | `'alive' \| 'deceased'` | 必填 |
| `deathDate` | 日期 \| `null` | 合法日期或空 |
| `successorId` | `string \| null` | 非空时必须存在于 `persons` |
| `politicalBlocId` | 派系枚举 \| `null` | 非空时必须存在于 `politicalBlocs` |
| `spouseId` | `string \| null` | 当前在世正妻/丈夫；双方互相引用；配偶死亡时清空，历史见 `familyHistory` |
| `concubineIds` | `string[]` | 当前妾室 ID；至多 3 个，目标均为女性且关系唯一；目标死亡时移除，历史见 `familyHistory` |
| `fatherId` / `motherId` | `string \| null` | 子女的生父、生母；非空时必须存在于 `persons` |
| `birthOrder` | `number \| null` | 子女在同一母亲名下的出生序号，正整数；非子女为空 |
| `adoptiveParentId` | `string \| null` | 养父母人物 ID；非空时须与子女同属一势力 |
| `adoptionDate` | 日期 \| `null` | 收养日期；`adoptiveParentId` 非空时必填 |
| `lineage` | `'none' \| 'legitimate' \| 'concubine'` | 非子女人物为 `none`；子女按出生时母亲关系设置 |
| `educationFocus` | `'civil' \| 'martial' \| 'strategy' \| 'administration' \| 'diplomacy' \| null` | 年龄 7–15 岁时必填；其余年龄为空 |
| `nextMemorySequence` | `number` | 正整数；每人下一个可分配的 NPC 记忆序号，初值为 1，裁剪记忆时不重置 |

### 2.4 Campaign

| 字段 | 类型 | 约束 |
|---|---|---|
| `id` | `string` | 唯一 |
| `factionId` | `string` | 存在于 `factions` |
| `fromCityId` / `targetCityId` | `string` | 存在于 `cities` |
| `commanderId` / `deputyId` | `string` | 存在于 `persons` |
| `infantry` / `cavalry` / `navy` | `number` | 整数，`>= 0`，总和 `>= 1` |
| `food` | `number` | 整数，`>= 0` |
| `remainingDays` | `number` | 整数，`>= 0` |

### 2.5 Proposal / Treaty

| 字段 | 类型 | 约束 |
|---|---|---|
| `Proposal.action` | `'peace' \| 'alliance' \| 'marriage' \| 'truce' \| 'submission' \| 'aid'` | 六种提议类型，对应求和 / 结盟 / 联姻 / 停战 / 劝降 / 借兵 |
| `Treaty.kind` | `'peace' \| 'alliance' \| 'marriage'` | 仅三种永久条约；停战另存为有期限协议，劝降与借兵不生成条约 |
| `fromFactionId` / `toFactionId` | `string` | 均存在于 `factions` 且不相同 |
| `Proposal.daysRemaining` | `number` | 整数，`0..31` |
| `Proposal.createdDate` / `Proposal.expiresDate` | 日期 | 合法日期 |
| `Proposal.status` | `'pending' \| 'withdrawn' \| 'expired' \| 'accepted' \| 'rejected'` | 枚举值限定 |
| `Treaty.formedDate` | 日期 | 合法日期 |

### 2.6 Transfer / PersonTransfer

| 字段 | 类型 | 约束 |
|---|---|---|
| `fromCityId` / `targetCityId` | `string` | 存在于 `cities` |
| `route` | `string[]` | 发起时锁定的城市序列 |
| `Transfer.troops` / `Transfer.food` | `number` | 整数，`>= 0` |
| `PersonTransfer.personId` | `string` | 存在于 `persons` |
| `remainingDays` | `number` | 整数，`>= 0` |

### 2.7 Ambition

| 字段 | 类型 | 约束 |
|---|---|---|
| `holderPersonId` | `string` | 必须指向存活人物；当前君主野望必须指向玩家或一名 NPC 君主 |
| `id` | `'AMB-L-01' \| 'AMB-L-02' \| 'AMB-L-03' \| 'AMB-L-04' \| 'AMB-L-05'` | 本实现支持的君主野望类型 |
| `title` | `string` | 与 `content/04_ambitions.md` §1 的类型名称一致 |
| `generatedIdentity` | `'ruler'` | 当前只实现君主野望 |
| `generatedDate` | 日期 | 合法日期，且不得晚于当前日期 |
| `chain` | `number` | 正整数；完成时递增，失效时不变 |
| `targetRegion` | 州 \| `null` | `AMB-L-01` 必填；其他当前支持类型为空 |
| `targetValue` | `number \| null` | `AMB-L-01` 为空；其余类型为正整数 |
| `status` | `'active' \| 'completed' \| 'failed'` | 当前野望为 `active`；玩家死亡等待接替时允许终止为 `failed` |
| `completedDate` | 日期 \| `null` | `active`/`failed` 时为空；`completed` 时为合法日期 |

`LegacyAmbition` 仅用于当前非君主玩家的既有 `'earn-merit'` 占位；它不属于已实现的武将/浪人野望规则。`AmbitionRecord` 保留已解决君主野望的完整参数、`completed`/`failed` 状态、解决日期与实际奖励（含好感）。NPC 君主野望以 `holderPersonId` 唯一。

### 2.8 规则要求但尚未完整建模的字段

以下字段由 `rules/` 要求，当前 `Liubiao196State` 尚未包含或仅有结构占位。落地时如改变持久化结构 MUST 递增 `version` 并提供显式迁移（§5），MUST NOT 以默认值静默补齐。

| 字段 | 所属实体 | 类型 | 约束 | 规则来源 |
|---|---|---|---|---|
| `captive` | Person | `{ byFactionId: string; cityId: string; sinceDate: 日期 } \| null` | 非空表示被俘；`byFactionId` 与 `cityId` 必须存在；处置或死亡时置空 | `rules/04_military.md` §5.3 |
| `truces` | 顶层 | `Truce[]` | 每条含双方势力 ID、`remainingDays`（整数 `>= 0`）与 `expiresDate`；同一对势力至多一条 | `rules/05_diplomacy.md` §7 |
| `cityWorks` | City | `{ lastDevelopDate?: 日期; lastFortifyDate?: 日期 }` | 用于 30 日冷却；易主时随城保留 | `rules/03_economy.md` §8 |
| `welfare` | City | `number` | 民生修正，整数 `-40..30`，开局 0；治安按 `100 + welfare - 2 × 动员 - 局势` 重算 | `rules/03_economy.md` §3、§9 |
| `training` | City | `number` | 训练度，整数 `0..100`，开局 50；影响攻方战力与可调守军防御 | `rules/04_military.md` §2、§2.1 |
| `civicWorks` | City | `{ lastPacifyDate?: 日期; lastRelieveDate?: 日期; lastLevyDate?: 日期; lastTrainDate?: 日期 }` | 三项民生行动与训练的冷却记录；易主时随城保留 | `rules/03_economy.md` §9、`rules/04_military.md` §2.1 |
| `trainingAtLaunch` | Campaign | `number` | 整数 `0..100`；发起出征时复制出发城市训练度，战斗使用此快照 | `rules/04_military.md` §2 |
| `diplomacyCooldowns` | 顶层 | `{ factionAId: string; factionBId: string; action: 'gift' \| 'submission' \| 'aid' \| 'break-treaty'; treatyKinds: ('peace' \| 'alliance' \| 'marriage')[]; lastUsedDate: 日期 }[]` | 势力引用必须存在；`factionAId` 与 `factionBId` 按字典序存储；每对势力、行动与适用条约类型至多一条 | `rules/05_diplomacy.md` §8–§11 |
| `PersonMemory` | 顶层数组元素 | `{ id: string; observerPersonId: string; sequence: number; actorPersonId: string \| null; targetPersonId: string \| null; cityId: string \| null; eventType: 'appointment' \| 'visit' \| 'gift' \| 'recruitment' \| 'aid' \| 'proposal' \| 'treaty' \| 'break-treaty' \| 'attack' \| 'occupation' \| 'capture' \| 'release' \| 'execution' \| 'succession' \| 'marriage' \| 'adoption' \| 'birth' \| 'education' \| 'death'; date: 日期; source: 'witnessed' \| 'visible' \| 'public'; importance: 0 \| 1 \| 2 }` | 城市为空表示无城市地点；`id` 与 `sequence` 按 `rules/06_npc.md` §9；事件类型、来源与重要度按该节限定 | `rules/06_npc.md` §9 |

补充约束：

- 当前 `Ambition` 仅实现 `content/04_ambitions.md` §1 的君主类型 `AMB-L-01` 至 `AMB-L-05`；武将/浪人类型、军功基准和被俘状态仍未建模。当前野望的解决记录完整保存在 `ambitionHistory`，不得覆盖既有记录。
- 身份 MUST 由 `factionId`、势力君主映射与存活状态推导，MUST NOT 新增 `identity` 字段（`rules/10_identity.md` §1）。
- 从场景内容恢复的既有家庭关系 MUST 将 `FamilyRelationRecord.formedDate` 设为 `null`，表示准确成立日期未知；运行中新增关系 MUST 写入实际游戏日期。
- `16 -> 17` 迁移 MUST 显式注入人物生命周期、身份和家庭字段并保持旧存档可读：旧存档的 `scenarioId` 固定为 `s196`；人物生卒年、性别、健康、声望、家庭关系与家庭履历按 `content/01_world.md` 与相关规则注入；亲子、出生序号和收养字段为空，`lineage` 为 `none`、`educationFocus` 为 `null`；势力君主与继承人按场景内容恢复；所有人物的 `nextMemorySequence` 初始化为 1；`personActionCooldowns` 与 `personMemories` 初始为空。`reputation` MUST 由 `rules/10_identity.md` §4 从既有属性计算；既有 `personRelations` MUST 保留。既有城市与出征字段按该版本已有迁移规则补齐；`Proposal.action` 的新枚举值只允许新命令使用，既有提议值保持不变。
- `17 -> 18` 迁移 MUST 将旧玩家君主野望映射为 `AMB-L-01` 荆州目标，注入 `rulerAmbitions` 与 `ambitionHistory` 并为未记录野望的存活 NPC 君主生成一条野望；旧的已完成荆州占位记录 MUST 保留为已完成历史，其旧格式不含奖励时记录零奖励。旧非君主玩家的 `earn-merit` 占位 MUST 保留为 `LegacyAmbition`，不得冒充已实现的武将/浪人目标。

### 2.9 IntelligenceReport

`intelligenceReports` 为顶层必需数组，元素结构为 `{ observerFactionId: string | null; observerPersonId: string | null; cityId: string; observedDate: 日期; source: 'own-city' | 'adjacent-city' | 'person-location'; ownerFactionName: string; population: number; land: number; fort: number; fixedGarrison: number; movableGarrison: number }`。每条记录 MUST 恰有一个观察者 ID 非空，引用的观察者与城市 MUST 存在，观测日期 MUST 不晚于当前日期；同一观察者/城市组合 MUST 至多一条。人口 MUST 为正整数，土地与守军 MUST 为非负整数，城防 MUST 为 `0..100` 的整数。`ownerFactionName` MUST 是观测时名称快照，不形成势力引用。报告 MUST NOT 记录隐藏资源、人物关系或敌方命令；己方城市来源 MUST 优先于相邻城市来源。

- `18 -> 19` 迁移 MUST 为缺少情报字段的旧存档初始化空数组，再按迁移时当前视野写入当日真实观测；MUST NOT 推断迁移日期之前的历史视野。迁移后的存档仍须通过完整情报引用、日期、数值及唯一性校验。

## 3. 全局不变量

- 城市归属唯一性：每座城市恰好归属一个势力。
- 引用闭包：所有 `*Id` 引用必须可解析，禁止悬挂引用。
- 资源非负：`gold`、`food`、兵力、人口、守军任何时刻不得为负。
- 时间单调：`advance-day` 成功后日期只能前进 1 天。
- 决定性：同状态 + 同命令 + 同 RNG 状态，结果必须一致。
- 提议唯一性：同一势力对同目标同类型的在途提议同时最多一条。
- 条约一致性：同一对势力同类型条约不得重复。

## 4. 加载校验与失败策略

加载存档时按顺序执行：

1. JSON 可解析校验；
2. 版本校验；
3. 字段完整性与类型校验；
4. 跨实体引用与不变量校验；
5. 迁移（如需要）后再次校验。

任一步失败时：

- MUST 返回明确错误；
- MUST NOT 部分载入；
- MUST 保持当前运行状态不变。

## 5. 迁移策略

- 每次状态结构变更必须递增 `version`。
- 每个版本迁移器只负责 `N -> N+1`，按序串联，不允许跨版本“猜测补齐”。
- 迁移器不得修改行为语义，只允许结构重排、字段重命名、明确默认值注入。
- 无法安全迁移时必须拒绝加载，并给出可操作错误信息。

## 6. 变更模板

每次数据结构变更必须在 PR/任务中记录：

- 变更字段：新增/删除/重命名/类型变化；
- 不变量影响：新增或移除哪些约束；
- 迁移方案：版本号、迁移步骤、回滚策略；
- 测试覆盖：至少 1 个迁移成功用例 + 1 个迁移失败用例。
