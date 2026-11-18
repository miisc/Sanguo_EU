# 数据契约与存档迁移

**层级** `implementation/` ｜ **用途** 统一定义状态字段、类型约束、不变量与存档迁移规则 ｜ **读者** 实现者、验收者、自动化 agent ｜ **上游** `docs/rules/`、`docs/content/`、`docs/implementation/01_architecture.md` ｜ **下游** 实现、测试、存档兼容

> 本文定义“数据必须长什么样”。行为判定仍以 `rules/` 为准。

## 0. 契约边界

- 规范状态是唯一权威数据源；UI 临时状态不得写入存档。
- 城市执行资格从人物驻地、年龄、存活、健康、势力与在途集合派生；`move-garrison` 命令要求 `officerId`，仅用于发起时校验、不写入在途调兵实体（该实体本轮已按 §2.6 由 `troops` 合计改为步/骑/水军三兵种结构）。旧存档的出征将领即使仍记录原城，也按出征集合排除，结算后更新实际驻地（`rules/03_economy.md` §1.1；实现入口 `src/simulation/liubiao196.ts`）。
- 实体状态维度与转换落点见 §2.10；各维度独立检查，不引入状态机框架，不增加组合状态字段。状态表是现有字段与规则的映射；本轮分兵种切片的字段变更与 19→20 迁移见 §5–§6，尚未建模的被俘、浪人等状态必须显式标为差异。
- 任何字段变更必须同步：本文件、`implementation/01_architecture.md`、`implementation/02_rule_map.md`、相关测试。
- 违反不变量的数据 MUST 在加载阶段被拒绝或显式迁移，MUST NOT 静默放行。

## 1. 顶层状态契约

字段名与类型以 `Liubiao196State` 为准；集合字段均为只读数组，元素按 `id` 或本契约指定的领域复合键唯一。

| 字段 | 类型 | 必填 | 约束 | 规则来源 |
|---|---|---|---|---|
| `version` | `22` | 是 | 当前格式版本；读档接受 4–22，按既有链逐级升级至 22；`22` 必需城市字段缺失整档拒绝 | `rules/01_time.md` §8 |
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
| `notifications` | `Notification[]` | 是 | 当前 `kind` 取 `'battle-complete' \| 'diplomacy' \| 'event' \| 'ambition-complete' \| 'succession-choice' \| 'person-event'`；通知是否阻断以 `rules/01_time.md` §7 为准；被俘通知仍为实现差异 | `rules/01_time.md` §7 |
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
| `population` | `number` | 非负整数，`>= 0` |
| `land` | `number` | 整数，`>= 0`；商业等级沿用此字段，历史范围保持不收紧 |
| `agriculture` | `number` | 整数，`0..10`；新局初值 0；旧版本迁移注入 0 |
| `cityWorks` | `{ lastDevelopDate?: 日期; lastAgricultureDate?: 日期; lastFortifyDate?: 日期 }` | v22 必填记录；商业、农业冷却分别存储，可选城防日期保留；日期合法且不晚于当前日期；易主随城保留 | `rules/03_economy.md` §8 |
| `fort` | `number` | 整数，`0..100` |
| `fixedGarrison` | `number` | 整数，`>= 0` |
| `movableGarrison` | `{ infantry: number; cavalry: number; navy: number }` | 步/骑/水军三个整数，均 `>= 0`；总兵力由三者求和派生，MUST NOT 持久化第二份可写合计字段；按兵种独立校验与原子扣减 |
| `mobilizedPopulationPercent` | `number` | `0..20`，允许小数 |
| `training` | `number` | 训练度，整数 `0..100`，开局 / 旧档注入 `50`；易主随城保留（`rules/04_military.md` §2.1，`[状态: 推断]`） |
| `civicWorks` | `{ lastTrainDate?: 日期; … }` | 训练冷却记录，`lastTrainDate` 为合法日期或空，易主随城保留；旧档注入 `{}`（冷却视为届满，`[状态: 推断]`） |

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
| `trainingAtLaunch` | `number` | 发起出征时锁定出发城训练度，整数 `0..100`；旧档在途出征注入 `50`；战斗结算按此快照（`rules/04_military.md` §2，`[状态: 推断]`） |

### 2.5 Proposal / Treaty

| 字段 | 类型 | 约束 |
|---|---|---|
| `Proposal.action` | `'peace' \| 'alliance' \| 'marriage'` | 当前只实现求和 / 结盟 / 联姻；规则要求的停战 / 劝降 / 借兵类型尚未建模，见 `implementation/02_rule_map.md` §2 |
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
| `Transfer.infantry` / `Transfer.cavalry` / `Transfer.navy` / `Transfer.food` | `number` | 三项兵力与粮草均为整数，`>= 0`；三项兵力总和 `>= 1`；旧 `Transfer.troops` 合计在 19→20 迁移时全量注入步兵 |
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

以下字段由 `rules/` 要求；其中 `training` / `civicWorks` / `trainingAtLaunch` 已按用户 2026-11-15 授权标 `[状态: 推断]` 落地（见下表对应行与 §5–§6.2），其余字段当前 `Liubiao196State` 尚未包含或仅有结构占位。落地时如改变持久化结构 MUST 递增 `version` 并提供显式迁移（§5），MUST NOT 以默认值静默补齐。本节 `:182` 为上一轮历史结论，保留不改。

| 字段 | 所属实体 | 类型 | 约束 | 规则来源 |
|---|---|---|---|---|
| `captive` | Person | `{ byFactionId: string; cityId: string; sinceDate: 日期 } \| null` | 非空表示被俘；`byFactionId` 与 `cityId` 必须存在；处置或死亡时置空 | `rules/04_military.md` §5.3 |
| `truces` | 顶层 | `Truce[]` | 每条含双方势力 ID、`remainingDays`（整数 `>= 0`）与 `expiresDate`；同一对势力至多一条 | `rules/05_diplomacy.md` §7 |
| `cityWorks` | City | `{ lastDevelopDate?: 日期; lastAgricultureDate?: 日期; lastFortifyDate?: 日期 }` | 商业与农业分别冷却；保留可选城防日期；易主时随城保留，旧版本迁移注入 `{}` | `rules/03_economy.md` §8 |
| `welfare` | City | `number` | 民生修正，整数 `-40..30`，开局 0；治安按 `100 + welfare - 2 × 动员 - 局势` 重算 | `rules/03_economy.md` §3、§9 |
| `training` | City | `number` | 城市训练度，整数 `0..100`，开局 / 旧档注入 `50`，易主随城保留；已按用户 2026-11-15 授权标 `[状态: 推断]` 落地（非来源核验通过、非用户明确确认，独立依据与局限见 `docs/tasks/18` §2.4） | `rules/04_military.md` §2、§2.1 |
| `civicWorks` | City | `{ lastPacifyDate?: 日期; lastRelieveDate?: 日期; lastLevyDate?: 日期; lastTrainDate?: 日期 }` | 训练与民生冷却记录，易主时随城保留，旧档注入 `{}`；已按用户授权标 `[状态: 推断]` 落地（同上），民生三项冷却字段仍为后续切片 | `rules/03_economy.md` §9、`rules/04_military.md` §2.1 |
| `trainingAtLaunch` | Campaign | `number` | 发起出征时锁定出发城训练度，整数 `0..100`，旧档在途出征注入 `50`；已按用户授权标 `[状态: 推断]` 落地（同上） | `rules/04_military.md` §2、§2.1 |
| `diplomacyCooldowns` | 顶层 | `{ factionAId: string; factionBId: string; action: 'gift' \| 'submission' \| 'aid' \| 'break-treaty'; treatyKinds: ('peace' \| 'alliance' \| 'marriage')[]; lastUsedDate: 日期 }[]` | 势力引用必须存在；`factionAId` 与 `factionBId` 按字典序存储；每对势力、行动与适用条约类型至多一条 | `rules/05_diplomacy.md` §8–§11 |
| `PersonMemory` | 顶层数组元素 | `{ id: string; observerPersonId: string; sequence: number; actorPersonId: string \| null; targetPersonId: string \| null; cityId: string \| null; eventType: 'appointment' \| 'visit' \| 'gift' \| 'recruitment' \| 'aid' \| 'proposal' \| 'treaty' \| 'break-treaty' \| 'attack' \| 'occupation' \| 'capture' \| 'release' \| 'execution' \| 'succession' \| 'marriage' \| 'adoption' \| 'birth' \| 'education' \| 'death'; date: 日期; source: 'witnessed' \| 'visible' \| 'public'; importance: 0 \| 1 \| 2 }` | 城市为空表示无城市地点；`id` 与 `sequence` 按 `rules/06_npc.md` §9；事件类型、来源与重要度按该节限定 | `rules/06_npc.md` §9 |

补充约束：

- 当前 `Ambition` 仅实现 `content/04_ambitions.md` §1 的君主类型 `AMB-L-01` 至 `AMB-L-05`；武将/浪人类型、军功基准和被俘状态仍未建模。当前野望的解决记录完整保存在 `ambitionHistory`，不得覆盖既有记录。
- 身份 MUST 由 `factionId`、势力君主映射与存活状态推导，MUST NOT 新增 `identity` 字段（`rules/10_identity.md` §1）。
- 从场景内容恢复的既有家庭关系 MUST 将 `FamilyRelationRecord.formedDate` 设为 `null`，表示准确成立日期未知；运行中新增关系 MUST 写入实际游戏日期。
- `16 -> 17` 迁移 MUST 显式注入人物生命周期、身份和家庭字段并保持旧存档可读：旧存档的 `scenarioId` 固定为 `s196`；人物生卒年、性别、健康、声望、家庭关系与家庭履历按 `content/01_world.md` 与相关规则注入；亲子、出生序号和收养字段为空，`lineage` 为 `none`、`educationFocus` 为 `null`；势力君主与继承人按场景内容恢复；所有人物的 `nextMemorySequence` 初始化为 1；`personActionCooldowns` 与 `personMemories` 初始为空。`reputation` MUST 由 `rules/10_identity.md` §4 从既有属性计算；既有 `personRelations` MUST 保留。既有城市与出征字段按该版本已有迁移规则补齐；`Proposal.action` 的新枚举值只允许新命令使用，既有提议值保持不变。
- `17 -> 18` 迁移 MUST 将旧玩家君主野望映射为 `AMB-L-01` 荆州目标，注入 `rulerAmbitions` 与 `ambitionHistory` 并为未记录野望的存活 NPC 君主生成一条野望；旧的已完成荆州占位记录 MUST 保留为已完成历史，其旧格式不含奖励时记录零奖励。旧非君主玩家的 `earn-merit` 占位 MUST 保留为 `LegacyAmbition`，不得冒充已实现的武将/浪人目标。
- 本轮 `docs/tasks/18_document_numeric_sources.md` 训练参数来源核验与状态裁定切片结论仍 `待确认`（权威缺口登记，见其 §2 / §7）：§2.8 的 `training` / `civicWorks` / `trainingAtLaunch` 仍为「尚未完整建模 / 参数来源核验前不得固化草案值 / 待来源核验」，§2.10 的 `S-CITY-WORKS` / `S-CITY-CONTROL` / `S-CAMPAIGN-LIFE` 训练度维度仍「待实现」；口径不变，未写入任何数值、未标已实现，未改 §1 `version`、§5 迁移与 §6.1。

### 2.9 IntelligenceReport

`intelligenceReports` 为顶层必需数组，元素结构为 `{ observerFactionId: string | null; observerPersonId: string | null; cityId: string; observedDate: 日期; source: 'own-city' | 'adjacent-city' | 'person-location'; ownerFactionName: string; population: number; land: number; fort: number; fixedGarrison: number; movableGarrison: number }`。每条记录 MUST 恰有一个观察者 ID 非空，引用的观察者与城市 MUST 存在，观测日期 MUST 不晚于当前日期；同一观察者/城市组合 MUST 至多一条。人口 MUST 为非负整数，土地与守军 MUST 为非负整数，城防 MUST 为 `0..100` 的整数。`ownerFactionName` MUST 是观测时名称快照，不形成势力引用。报告 MUST NOT 记录隐藏资源、人物关系或敌方命令；己方城市来源 MUST 优先于相邻城市来源。

- `18 -> 19` 迁移 MUST 为缺少情报字段的旧存档初始化空数组，再按迁移时当前视野写入当日真实观测；MUST NOT 推断迁移日期之前的历史视野。迁移后的存档仍须通过完整情报引用、日期、数值及唯一性校验。

### 2.10 实体状态维度与转换落点

本节记录当前类型、派生状态及其规则出处，不重新定义玩法。动作卡用规则描述状态前提与转换，字段绑定通过本表定位；`待实现` 表示代码缺口，不表示一份新游戏规则。字段取值限制见 §1–§2，全局不变量见 §3。

| 绑定键 | 实体 / 维度 | 当前状态表达与派生入口 | 允许转换的规则出处 / 实现状态 |
|---|---|---|---|
| `S-PER-LIFE` | 人物 / 存活 | `Person.status: alive / deceased` 与 `deathDate`；`resolvePersonDeaths` 处理死亡收尾 | 存活 → 已故，无复活；`rules/08_character.md` §5、`rules/04_military.md` §5.1、§5.3；疾病死亡已接入，战死及被俘清理待实现 |
| `S-PER-HEALTH` | 人物 / 健康 | `Person.health: healthy / ill / severe`；`getLiubiao196HealthOutcome`、`getLiubiao196EffectiveAttribute` | 月初健康转换及有效属性、行动限制见 `rules/08_character.md` §3–§4；已接入，存活维度单独检查 |
| `S-PER-LOCATION` | 人物 / 驻地与在途 | `Person.cityId`；`isPersonInTransit` 从 `personTransfers` 和 `campaigns` 主副将集合派生；`getLiubiao196CityActionPersons` 共享驻城资格 | 驻城 → 人物调动/出征在途 → 实际抵达驻城；死亡取消人物移动；`rules/03_economy.md` §1.1、`rules/02_map.md` §4、`rules/08_character.md` §5；在途时旧 `cityId` 不代表可执行驻城动作 |
| `S-PER-CAPTIVE` | 人物 / 被俘 | 当前无 `captive` 字段，目标结构见 §2.8 | 非被俘 → 被俘 → 释放/登用/索赎释放/处斩；死亡同步清理；`rules/04_military.md` §5.3、`rules/08_character.md` §5；待实现，不得把缺少字段视为资格校验完成 |
| `S-PER-IDENTITY` | 人物 / 身份与所属 | 当前 `factionId` 必须非空；君主由 `Faction.rulerPersonId` 映射；没有持久化 `identity` 字段 | 君主/武将/浪人即时推导，转换与权限见 `rules/10_identity.md` §1、§3、§5–§6；无所属浪人与主动身份动作待实现 |
| `S-PER-OFFICE` | 人物 / 官职 | `Person.office` 枚举见 §2.3；太守辖城使用人物驻地，势力官职按同席唯一性查找 | 任命、同席替换、免职、死亡解除及健康限制见 `rules/06_npc.md` §3.1、§8、`rules/08_character.md` §4–§5；任免已接入，被俘边界待实现 |
| `S-PER-FAMILY` | 人物 / 家庭 | `spouseId`、`concubineIds`、亲子与收养字段、`familyHistory`、`educationFocus` | 婚配/纳妾/收养与死亡收尾、教育更新；`rules/08_character.md` §9–§11；同势力家庭循环已接入，浪人与被俘边界待实现 |
| `S-CITY-CONTROL` | 城市 / 归属与资源 | `City.ownerFactionId`、固定守军（标量）、可调守军（步/骑/水军三兵种库存，总兵力派生求和）、人口与动员、`training` | 征募、扣兵、入城、战斗占领或势力并入；`rules/03_economy.md` §5、`rules/02_map.md` §4、`rules/04_military.md` §1.1、§5、`rules/05_diplomacy.md` §9；分兵种库存、按兵种独立校验与守军增减全路径守恒已接入；训练度字段与战力 / 防御消费已按用户授权标 `[状态: 推断]` 落地 |
| `S-CITY-WORKS` | 城市 / 训练、民生与发展冷却 | `training` / `civicWorks.lastTrainDate` 保留训练与民生字段；`cityWorks.lastDevelopDate` / `lastAgricultureDate` 已记录商业、农业冷却，字段随城且在 v22 加载时严格校验；城防动作仍未实现 | 训练、商业与农业动作原子结算，易主保留已接入；民生 / 城防仍由 `tasks/21_remaining_gaps.md` 子任务 `21.01` / `21.02` 跟进 |
| `S-FACTION-RULE` | 势力 / 君主与继承 | `rulerPersonId`、`designatedHeirPersonId`；玩家势力另有顶层镜像；资源来自 `Faction.resources` | 死亡继承、指定继承与无君主边界见 `rules/08_character.md` §6；继承与无君主 NPC 停止已接入，`designate-heir` 当前统一拒绝，立嗣待实现 |
| `S-CAMPAIGN-LIFE` | 出征 / 生命周期 | `campaigns` 集合中存在表示在途，`remainingDays` 到期后结算并移除，无独立 `status`；出征编组按步/骑/水军三兵种记录，按兵种独立校验与原子扣减；`trainingAtLaunch` 发起快照已建模 | 发起 → 在途 → 战斗或友军入城 → 终止；召回见 `rules/04_military.md` §1.2；路线与到达见 `rules/02_map.md` §4；`trainingAtLaunch` 发起快照已按用户授权标 `[状态: 推断]` 落地；召回、战死 / 撤离待实现 |
| `S-TRANSFER-LIFE` | 调兵 / 人物调动 | `transfers` / `personTransfers` 中保存锁定 `route` 与 `remainingDays`，结算后移除；在途调兵按步/骑/水军三兵种记录，发起扣减与抵达入城逐兵种守恒 | 发起 → 在途 → 入城，人物死亡取消移动；`rules/02_map.md` §4、`rules/01_time.md` §4、`rules/08_character.md` §5；已接入，调兵执行者本人不因此移动 |
| `S-DIP-PROPOSAL` | 外交提议 / 处理状态 | `Proposal.status: pending / withdrawn / expired / accepted / rejected` | 待回应 → 撤回/超期/接受/拒绝，终态不可再次回应；`rules/05_diplomacy.md` §2–§4；当前回应日与联姻判定仍有差异 |
| `S-DIP-TREATY` | 外交关系 / 条约、停战与冷却 | `treaties` 中存在表示条约有效；当前没有 `truces` 与外交冷却字段 | 接受生成、断交解除、势力并入清理，停战生效/到期；`rules/05_diplomacy.md` §5、§7–§11；扩展类型、停战与冷却待实现 |
| `S-EVENT-LIFE` | 事件 / 检查与确认 | 历史记录 `unseen / triggered / missed`；荆州局势 `unseen / active / missed / ended`；随机记录 `pending / resolved`，选择后通知移除选项但保留结果 | 历史单次检查；随机待选择 → 已结算待确认 → 确认移除通知；`rules/07_events.md` §2–§4；已接入，随机无势力分支待实现 |
| `S-AMB-LIFE` | 野望 / 进行与终止 | 当前野望 `active`，历史保留 `completed / failed`；非君主旧占位见 §2.7 | 生成 → 完成/失效 → 记录并接续；`rules/09_ambition.md` §2–§6；仅当前君主链完整接入 |
| `S-PLAYER-SUCCESSION` | 玩家 / 接替等待 | 玩家死亡后 `succession-choice` 通知含候选；选择后更新 `playerPersonId` 并移除通知 | 已故待选 → 存活接替者及其身份/野望；`rules/08_character.md` §7；已接入，完整身份/被俘边界仍待实现 |
| `S-INT-KNOWLEDGE` | 观察者城市情报 / 视野与时效 | `intelligenceReports`、`getLiubiao196IntelligenceForObserver` 按观测日期与当前视野派生，不新增持久化时效枚举 | 当前可见/近期/过期/未知的显示与更新见 `rules/02_map.md` §7–§8；已接入，查询不更新报告 |

校验落点：命令结构与引用 → 按动作检查上述独立状态维度 → 对应规则结果 → 原子提交规范状态。提交拒绝不提交新状态；合法执行的失败结果不是异常或成功结果的替代值，只结算对应规则后果。当前缺口均登记在 `implementation/02_rule_map.md` §2，对应工单与剩余子任务见 `tasks/21_remaining_gaps.md` §2–§3，MUST NOT 依据本表将其标为已实现。用户 2026-11-15 授权推断后，训练度相关维度已按 `[状态: 推断]` 落地（非来源核验通过、非用户明确确认，独立依据与局限见 `docs/tasks/18` §2.4），民生与城市工程冷却维度仍「待实现」；上一轮 `docs/tasks/18` 训练参数来源核验与状态裁定结论 `待确认` 保留为历史记录（见 `:182`），MUST NOT 依据本表或推断将整条规则标为完成。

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
- `19 -> 20` 迁移（分兵种守军切片，`spec/campaign-garrison-by-troop.md` §9）：`version` 由 19 升 20，读档接受 4–20；旧 `cities[].movableGarrison` 合计与 `transfers[].troops` 合计全量注入 `infantry`，`cavalry` / `navy` 置 0；4–18 先经既有链升 19 再升 20；迁移后重跑完整加载校验，非法存档整档拒绝且当前状态不变。**行为非零变化声明**：旧存档不区分兵种，已征募骑兵的语义被注入步兵，后续可编组兵种分布改变，MUST NOT 报告为零行为变化；此变化按「明确默认值注入」落地，与「迁移器不得修改行为语义」的张力见 `spec/campaign-garrison-by-troop.md` §14 Q3（知悉项，不阻断）。
- `20 -> 21` 迁移（训练度单一垂直切片，`spec/training-degree-implementation.md` §5 FR-6）：`version` 由 20 升 21，读档接受 4–21；旧档注入 `cities[].training: 50`（中性基准、零战力回归）、`cities[].civicWorks: {}`（冷却视为届满）、在途 `campaigns[].trainingAtLaunch: 50`，MUST NOT 猜测历史训练值；4–18 先经既有链升 19→20 再升 21；迁移后重跑完整加载校验（`training` / `trainingAtLaunch` 为 `0..100` 整数、`civicWorks.lastTrainDate` 为合法日期、引用闭包、确定性）；`version: 21` 存档缺 `training` / `civicWorks` / `trainingAtLaunch` 任一字段 MUST NOT 静默补齐，整档拒绝且当前状态不变；迁移 MUST NOT 消耗 RNG、MUST NOT 改写 `log` / `notifications`。三个训练字段数值状态为 `[状态: 推断]`（用户 2026-11-15 授权合理推断，非来源核验通过、非用户明确确认，独立依据与局限见 `docs/tasks/18` §2.4）。


- `21 -> 22` 迁移（商业 / 农业发展）：`version` 由 21 升 22，读档接受 4–22；v4–v21 每个迁移路径对每个城市注入 `agriculture: 0` 与 `cityWorks: {}`，其中 4–18 仍按原顺序经过既有迁移链和扩城迁移；不得跳过或重写既有迁移语义。v22 缺少 `agriculture` / `cityWorks`、农业等级非整数或越界、冷却日期非法或晚于当前日期 MUST 整档拒绝；历史 `land` 非负整数范围不收紧。迁移与加载 MUST 保持其他数据、RNG、日志和通知不变；存读档及城市易主 MUST 保留发展冷却。

## 6. 变更模板

每次数据结构变更必须在 PR/任务中记录：

- 变更字段：新增/删除/重命名/类型变化；
- 不变量影响：新增或移除哪些约束；
- 迁移方案：版本号、迁移步骤、回滚策略；
- 测试覆盖：至少 1 个迁移成功用例 + 1 个迁移失败用例。

### 6.1 本轮变更记录（19→20 分兵种守军切片）

- 变更字段：`City.movableGarrison` 由 `number` 改为 `{ infantry; cavalry; navy }`；`move-garrison` 命令与 `Liubiao196Transfer` 由 `troops` 合计改为 `infantry` / `cavalry` / `navy` 三项；`version` 19→20，读档接受 4–20。
- 不变量影响：新增「每一兵种为非负整数」「按兵种独立校验与原子扣减」「任一兵种超额整笔拒绝且规范状态（资源、三兵种兵力、冷却、`rngState`、`log`、`notifications`）深度不变」「守军增减全路径逐兵种守恒」；战斗保持 `[fixedGarrison, 可调守军合计]` 两槽伤亡总量、胜负与战报口径不变，第二步按 `rules/04_military.md` §4 比例分摊下钻到三兵种；事件正向守军注入步兵、负向按比例分摊并钳制任一兵种 ≥ 0。`Liubiao196IntelligenceReport.movableGarrison` 保持合计口径（§2.9 不变），§2.8 训练度字段与快照不变。
- 迁移方案：19→20 显式迁移（旧合计注入步兵、4–18 先升 19 再升 20、迁移后重跑完整校验、非法存档整档拒绝、非零行为变化声明）；不存在自动回滚写回，旧版本之上的非法数据一律拒绝加载。
- 测试覆盖：迁移成功 `TC-6`、迁移后行为变化 `TC-10`、非法存档整档拒绝 `TC-7`；按兵种校验 / 守恒 / 确定性 `TC-1`~`TC-5`、`TC-8`，UI 各兵种上限与禁用 `TC-9`；入口 `tests/liubiao196.test.ts`、`tests/liubiao196-ui.test.tsx`，必要时 `e2e/mvp.spec.ts`。

### 6.2 变更记录（20→21 训练度单一垂直切片）

- 变更字段：`City.training`（`number`，`0..100` 整数，初值 / 旧档 `50`）、`City.civicWorks`（训练冷却记录，旧档 `{}`）、`Campaign.trainingAtLaunch`（`number`，`0..100`，发起时锁定出发城训练度，旧档在途出征 `50`）；新增 `train-troops` 命令；`version` 20→21，读档接受 4–21。三字段数值状态为 `[状态: 推断]`（用户 2026-11-15 授权合理推断，非来源核验通过、非用户明确确认；独立依据与局限见 `docs/tasks/18` §2.4）。
- 不变量影响：新增「`training` / `trainingAtLaunch` 为 `0..100` 整数」「训练度只作用可调守军、固定守军部分恒 600 不受训练度影响」「训练冷却随城保留、易主不重置」「初值 50 乘数 1.0 保证既有战斗零回归」「`train-troops` 前置校验失败规范状态深度不变；成功只含规则规定后果、不消耗天数 / RNG、不产生通知」；`Liubiao196BattleReport` 结构未扩。
- 迁移方案：20→21 显式迁移与默认注入（见 §5）；4–18 先升 19→20 再升 21；迁移后重跑完整加载校验；v21 缺字段整档拒绝、当前状态不变；不存在自动回滚写回。
- 测试覆盖：迁移成功 / v21 缺字段整档拒绝 / 4–18 逐级迁移链 / 确定性 / 原子拒绝 / 用例 20–22 与 12–14 数值验收 / UI 入口与 `推断` 标注；入口 `tests/liubiao196.test.ts`、`tests/liubiao196-ui.test.tsx`。
- 本轮结论另立记录：上一轮 `docs/tasks/18` 训练参数来源核验与状态裁定切片结论 `待确认`（见 `:182` 与 `docs/tasks/18` §2.1–§2.3）保留为历史记录、不改写；用户 2026-11-15 授权推断后「阻断不解除」已解除，见 `docs/tasks/18` §2.4。


### 6.3 变更记录（21→22 商业与农业发展切片）

- 变更字段：`City.agriculture`（整数 `0..10`，初始 / 旧档 `0`）、`City.cityWorks.lastDevelopDate`、`lastAgricultureDate`（并保留可选 `lastFortifyDate`）；增加 `develop-commerce` 与 `develop-agriculture` 命令；存档版本 21→22。商业仍使用 `land`，不新增商业等级。
- 不变量影响：严格校验农业范围与冷却日期；两项冷却独立；拒绝保持资源、等级、冷却、日志与 RNG 不变；月初按人口增长后的值计算两类收入；农业只影响月粮，商业只影响月金；秋收公式不变；敌情报告不增加农业字段。
- 迁移方案：v4–v21 完整既有链后注入农业 0 / 空 `cityWorks`；v22 缺字段或非法日期拒绝；城市易主与读写档保留工程记录。
- 参数生成：`npm run generate:domestic-development-params` 从 `rules/03_economy.md` 稳定参数表生成 `src/simulation/generated/domesticDevelopmentParams.ts`；`pretest`、`pretypecheck`、`prebuild`、`pretest:e2e` 调用生成器；模块只读且供模拟和 UI 共用。只覆盖本切片，不代表全量玩法参数迁移完成。
- 测试入口：`tests/liubiao196.test.ts`、`tests/liubiao196-ui.test.tsx`、参数生成器测试与 `e2e/mvp.spec.ts`。

- 第二轮评审修正：发展表单主预览使用当前城市的 `getLiubiao196NextMonthCityProjection`，仅合法可升级时另用封顶目标等级调用同一 helper 展示假设收入；成功后与冷却、满级时不再把下次假设当实际。模拟、参数及迁移语义不变；焦点测试增加两项费用/资格/跨年冷却、太守 UI 与非默认 v21 全状态迁移断言，保留扩城路径。城防规则的独立冷却条款已恢复，但城防仍未实现。
