# 数据契约与存档迁移

**层级** `implementation/` ｜ **用途** 统一定义状态字段、类型约束、不变量与存档迁移规则 ｜ **读者** 实现者、验收者、自动化 agent ｜ **上游** `docs/rules/`、`docs/content/`、`docs/implementation/01_architecture.md` ｜ **下游** 实现、测试、存档兼容

> 本文定义“数据必须长什么样”。行为判定仍以 `rules/` 为准。

## 0. 契约边界

Agent configuration is a v1, non-save migration. `.github/model-tool-mapping.md`
contains the model alias, logical operation, and actual tool table; it is not
stored in `Liubiao196State`. Authorization is checked before mapping, and
mapping, alias, tool, or handshake rejection is atomic: no tool call, file
write, game-state change, or silent fallback. Mapping failures use the fixed
`model tool mapping failed` message and include role, operation, model, path,
and mappings loaded from the Markdown configuration. Configuration schema
validation rejects unknown, duplicate, or conflicting rows before exposing a
partial mapping set.

- 规范状态是唯一权威数据源；UI 临时状态不得写入存档。
- 城市执行资格从人物驻地、年龄、存活、健康、势力与在途集合派生；`move-garrison` 命令要求 `officerId`，仅用于发起时校验、不写入在途调兵实体（该实体本轮已按 §2.6 由 `troops` 合计改为步/骑/水军三兵种结构）。旧存档的出征将领即使仍记录原城，也按出征集合排除，结算后更新实际驻地（`rules/03_economy.md` §1.1；实现入口 `src/simulation/liubiao196.ts`）。
- 实体状态维度与转换落点见 §2.10；各维度独立检查，不引入状态机框架，不增加组合状态字段。状态表是现有字段与规则的映射；本轮分兵种切片的字段变更与 19→20 迁移见 §5–§6；被俘状态由 v23 字段/迁移/校验基础设施建模，21.06 的判定、释放及 NPC 俘虏处置沿用该字段。当前规则要求玩家势力君主被 NPC 俘获时与其他 NPC 一样届满普通释放，不触发个人赎金、处斩或接替流程；旧版 NPC 俘玩家专属处理仅为历史记录，见 §2.10 与 §6.8。资格联动维度已由新框架验证闭合；§9 记忆事件覆盖由 C-54 审计完成；仍待的身份动作不属于本数据字段切片。其余尚未建模的浪人等状态仍须显式标为差异。
- 任何字段变更必须同步：本文件、`implementation/01_architecture.md`、`implementation/02_rule_map.md`、相关测试。
- 违反不变量的数据 MUST 在加载阶段被拒绝或显式迁移，MUST NOT 静默放行。

## 1. 顶层状态契约

字段名与类型以 `Liubiao196State` 为准；集合字段均为只读数组，元素按 `id` 或本契约指定的领域复合键唯一。

| 字段 | 类型 | 必填 | 约束 | 规则来源 |
|---|---|---|---|---|
| `version` | `36` | 是 | 当前格式版本；当前实现读档接受 4–36，按既有链逐级升级。已批准墓碑规格（`spec/extinct-faction-id-tombstones.md`，2026-12-17 裁决 B）的目标口径为 `37` 且只接受 37 及以后、4–36 整档拒绝且不迁移；落地前保持本条现状。29→30 按 §6.11 映射玩家势力并写入 `gameOutcome`，30→31 按 §6.12 注入战斗状态缺省值，31→32 按 §6.13 补齐权威世界目录并注入空世界关系状态，32→33 按 §6.14 注入势力成长、设施与人物成长缺省值，33→34 按 §6.15 补入缺失的推断个性/特技与特产归属，34→35 按 §6.16 注入疲劳、季节快照与关键节点状态，35→36 按 §6.17 迁移独立待决围城处置集合 | `rules/01_time.md` §8、`rules/10_identity.md` §1、`implementation/01_architecture.md` §3.1 |
| `seed` | `number` | 是 | 整数，`0..0xffffffff` | `rules/01_time.md` §8 |
| `rngState` | `number` | 是 | 整数，`0..0xffffffff` | `rules/01_time.md` §8 |
| `date` | `{ year, month, day }` | 是 | 公历合法日期 | `rules/01_time.md` §2 |
| `scenarioId` | `'s196' \| 's200' \| 's208'` | 是 | 当前新局固定为 `s196`；加载校验仅接受 `s196` | `content/03_scenarios.md` |
| `playerFactionId` | `string` | 是 | 唯一玩家控制锚点；必须存在于 `factions`，开局固定且本局不变 | `rules/01_time.md` §8、`rules/10_identity.md` §1 |
| `playerPersonId` | `string` | 是 | 兼容字段；通常引用玩家势力当前君主 NPC。若迁移映射的势力没有存活君主，则可保留旧人物 ID；仍须引用存档中存在的人物。不得用于玩家权限、个人身份或玩家界面身份判定 | `rules/10_identity.md` §1 |
| `gameOutcome` | `null \| { result: 'defeat'; reason: 'last-city-lost'; date: 日期 } \| { result: 'victory'; reason: 'unification' \| 'diplomatic'; date: 日期 }` | 是 | 新局为 `null`；失败档日期 MUST 等于当前存档日期且合法；失败档玩家势力城市数必须为 0；胜利档 MUST 在结算时点满足 §13 条件且玩家不得为任何势力附庸；终局后不得继续模拟；保存/读取/新开局仍可执行 | `rules/01_time.md` §4、§8；`rules/05_diplomacy.md` §13 |
| `rulerPersonId` | `string \| null` | 是 | 非空时必须存在于 `persons` | `content/02_events.md` §1.1 |
| `designatedHeirPersonId` | `string \| null` | 是 | 非空时必须存在于 `persons` | `content/02_events.md` §1.1 |
| `ambition` | `Ambition \| LegacyAmbition` | 是 | 兼容字段；不作为玩家个人目标、胜利条件或 UI 目标；新局及 29→30 迁移写入已完成 `earn-merit` legacy placeholder（含合法 `completedDate`）；NPC 君主活动野望见 `rulerAmbitions` | `rules/09_ambition.md` |
| `rulerAmbitions` | `Ambition[]` | 是 | 每名存活君主（均为 NPC 世界人物）恰有一条进行中野望，包含玩家势力君主 | `rules/09_ambition.md` §1 |
| `ambitionHistory` | `AmbitionRecord[]` | 是 | NPC 君主完成与失效记录按解决日期顺序保留 | `rules/09_ambition.md` §2–§3 |
| `historicalEvent` | `HistoricalEvent` | 是 | 荆州局势状态 | `rules/07_events.md` §2 |
| `historicalEvents` | `HistoricalEventRecord[]` | 是 | 每条历史事件恰一条记录 | `rules/07_events.md` §2 |
| `randomEventHistory` | `RandomEventRecord[]` | 是 | 至多一条 `pending` | `rules/07_events.md` §3–§4 |
| `successionEvent` | `SuccessionEvent` | 是 | 蔡夫人干政检查记录 | `content/02_events.md` §1.1 |
| `politicalBlocs` | `PoliticalBloc[]` | 是 | 领袖与继承候选必须存在于 `persons` | `content/02_events.md` §1.1 |
| `court` | `{ capital: 'changan'; rank }` | 是 | `rank` 整数 `1..100` | `capital: content/01_world.md §1.1；rank: 无权威来源，待确认（见 tasks/18 §8.2 #2）` |
| `factions` | `Faction[]` | 是 | 至少 1 个势力 | `content/01_world.md` §3.4 |
| `cities` | `City[]` | 是 | 至少 1 座城市 | `content/01_world.md` §3.3 |
| `persons` | `Person[]` | 是 | 至少 1 名人物 | `content/01_world.md` §3.5 |
| `personRelations` | `PersonRelation[]` | 是 | 双方人物必须存在 | 无 |
| `familyHistory` | `FamilyRelationRecord[]` | 是 | 婚姻、妾室、收养的起止日期与双方人物 ID；记录不可覆盖 | `rules/08_character.md` §9 |
| `personActionCooldowns` | `PersonActionCooldown[]` | 是 | 兼容数组；玩家人物拜访、个人登用、人物赠礼入口已移除，不消费该字段 | `rules/10_identity.md` §3 |
| `personMemories` | `PersonMemory[]` | 是 | 每名观察者最多 100 条；观察者、可选人物/城市引用、事件类型、日期、来源、重要度和序号均经加载校验 | `rules/06_npc.md` §9 |
| `armies` | `Army[]` | 是 | 可空 | `rules/04_military.md` |
| `campaigns` | `Campaign[]` | 是 | 在途出征，可空；v31 原生档逐条显式携带 `food`、`morale`、`supplyStatus`、`launchDate`，详细约束见 §2.4 | `rules/04_military.md`、`rules/03_economy.md` §6.1 |
| `sieges` | `Siege[]` | 是（v31 起） | 持续围城，可空；v35 每条新增冬季/撤退/关键节点快照，详细约束见 §2.12、§2.17 | `rules/04_military.md` §1.4–§1.5 |
| `pendingSiegeDecisions` | `PendingSiegeDecision[]` | 是（v36 起） | 每个 siege/round 组合至多一项，必须引用玩家势力仍存在的围城，围城日及原因与对应围城记录相同；v35 单值迁移为零或一项，详见 §2.17 | `rules/04_military.md` §1.5、`rules/01_time.md` §7–§8 |
| `transfers` | `Transfer[]` | 是 | 在途调兵，可空 | `rules/02_map.md` §4 |
| `personTransfers` | `PersonTransfer[]` | 是 | 在途人物调动，可空 | `rules/02_map.md` §4 |
| `proposals` | `Proposal[]` | 是 | 外交提议，可空 | `rules/05_diplomacy.md` |
| `treaties` | `Treaty[]` | 是 | 永久条约，可空；`kind` 仍仅 `peace` / `alliance` / `marriage`，停战不得写入本字段 | `rules/05_diplomacy.md` §1、§5 |
| `truces` | `Truce[]` | 是（v26 起） | 有期限停战，可空；每条含规范化有序势力对、`effectiveDate`、`expiresDate`、`remainingDays`；同一对至多一条，详细约束见 §2.8 | `rules/05_diplomacy.md` §7 |
| `intelligenceReports` | `IntelligenceReport[]` | 是 | 每个观察者/城市组合至多一条最新观测；详细结构见 §2.9 | `rules/02_map.md` §7、§9 |
| `scoutedRoads` | `ScoutedRoad[]` | 是（v24 起） | 每个观察者/道路组合至多一条最新记录；详细结构见 §2.11 | `rules/02_map.md` §9 |
| `notifications` | `Notification[]` | 是 | 联合类型保留旧通知 kind 以兼容存档，并含 v33 新增 `growth-complete` 研发完成通知；玩家个人野望、赎金、病重、死亡与接替通知不再生成或呈现；通知阻断以 `rules/01_time.md` §7 为准 | `rules/01_time.md` §7；`rules/11_technology.md` §4 |
| `wars`（v32 新增） | `War[]` | 是（v32 起） | 每条含攻守势力、目标城、理由、开始日、最近战斗日/胜方与状态；引用势力/城市必须存在；同一对势力至多一条活动战争，详细约束见 §2.14 | `rules/05_diplomacy.md` §1、§10、§16 |
| `peaceProposals`（v32 新增） | `PeaceProposal[]` | 是（v32 起） | 每条引用有效战争，条款为割城 / 钱粮 / 臣服三类之一；期限、状态与日期合法；玩家收件可回应，NPC 收件第 7 日回应，详细约束见 §2.14 | `rules/05_diplomacy.md` §1–§4、§16–§17 |
| `vassalRelations`（v32 新增） | `VassalRelation[]` | 是（v32 起） | 宗主—附庸有序对唯一且双方不同；仅由臣服条款建立；无朝贡字段；宗主消亡时自动解除，详细约束见 §2.14 | `rules/05_diplomacy.md` §17 |
| `independenceRequests`（v32 新增） | `IndependenceRequest[]` | 是（v32 起） | 附庸独立专属请求，不占 §15 提议额度；玩家宗主可回应，NPC 宗主第 7 日回应，详细约束见 §2.14 | `rules/05_diplomacy.md` §13、§17 |
| `stageGoals`（v32 新增） | `StageGoal[]` | 是（v32 起） | 由 `content/01_world.md` §2.2 十三州机械生成，每州一条；`progress <= total`，状态仅 `pending` / `achieved`；不写奖励、不暂停、不改胜利，详细约束见 §2.14 | `rules/05_diplomacy.md` §14；`content/01_world.md` §2.2、§3.3 |
| `factionMeasures`（v33 新增） | `FactionMeasure[]` | 是（v33 起） | 每势力恰一条；`reputation` / `stability` 为 `0..100` 整数；`research` 为 null 或合法单项目；`completedResearch.military` / `domestic` 为 `0..3`，详细约束见 §2.15 | `rules/11_technology.md` §2–§4；`rules/12_faction.md` §2–§3 |
| `log` | `string[]` | 是 | 最多 500 条，按时间顺序 | `implementation/01_architecture.md` §3.1 |

**21.08/21.10 切片 A 历史记录（不覆盖上表当前口径）：**该切片实施时 `version` 为 `27`，读档接受 `4–27`，v4–v26 经既有链逐级迁移到 27（含 25→26 的 `truces: []`），并对 `saveVersion < 27` 注入顶层 `diplomacyCooldowns: []`；v27 原生存档缺该字段或含非法记录整档拒绝。当前格式为 v36、读档接受 4–36；29→30 迁移见 §6.11，30→31 战斗状态迁移见 §6.12，31→32 世界状态迁移见 §6.13，32→33 成长状态迁移见 §6.14，33→34 推断归属迁移见 §6.15，34→35 campaign / siege 状态迁移见 §6.16，35→36 待决选择集合迁移见 §6.17。

**21.02 民生切片增补（不覆盖上表及 v27 历史口径）：**`version` 当时为 `28`；读档接受 `4–28`，v4–v27 经既有链逐级迁移后，对每座城市注入 `welfare: 0`；v28 原生存档缺少 `welfare` 或含非法值整档拒绝。v27 的 `diplomacyCooldowns` 与全部既有冷却保持原值。本轮安民合并后续升为 v29（读档 4–29），见下文 28→29 记录。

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
| `developmentFocus` | `'commerce' \| 'agriculture' \| null` | v25 必填；新城市初值 `null`；城市易主后重置 `null`，太守更换后保留；旧版本迁移显式注入 `null` |
| `cityWorks` | `{ lastDevelopDate?: 日期; lastAgricultureDate?: 日期; lastFortifyDate?: 日期 }` | v22 必填记录；商业、农业冷却分别存储，可选城防日期保留；日期合法且不晚于当前日期；易主随城保留 | `rules/03_economy.md` §8 |
| `fort` | `number` | 整数，`0..100` |
| `fixedGarrison` | `number` | 整数，`>= 0` |
| `movableGarrison` | `{ infantry: number; cavalry: number; navy: number }` | 步/骑/水军三个整数，均 `>= 0`；总兵力由三者求和派生，MUST NOT 持久化第二份可写合计字段；按兵种独立校验与原子扣减 |
| `mobilizedPopulationPercent` | `number` | `0..20`，允许小数 |
| `training` | `number` | 训练度，整数 `0..100`，开局 / 旧档注入 `50`；易主随城保留（`rules/04_military.md` §2.1，`[状态: 推断]`） |
| `campaignFatigue` | `number` | v35 必填，整数 `0..campaignParameters.fatigueMaximum`；新局及 34→35 迁移初始化为 0；随城市易主保留，旧档不得推断历史疲劳 |
| `campaignFatigueRecoveryProgress` | `number` | v35 必填，整数 `0..campaignParameters.fatigueRecoveryIntervalDays - 1`；新局及 34→35 迁移初始化为 0；疲劳为 0 时必须为 0，活动出征期间保留已有进度但不增加 |
| `civicWorks` | `{ lastTrainDate?: 日期; … }` | 训练冷却记录，`lastTrainDate` 为合法日期或空，易主随城保留；旧档注入 `{}`（冷却视为届满，`[状态: 推断]`） |
| `facilities`（v33 新增） | `Facility[]` | 每城至多 `liubiao196FacilitySlots = 3` 个；同类唯一，`kind` 限市集/农庄/兵营/城墙，`completedDate` 合法且不晚于当前日；旧档注入 `[]` |
| `facilityProjects`（v33 新增） | `FacilityProject[]` | 每城至多一条在建设施；与已建设施同类互斥、合计占用槽位；执行者、起始日、完工日引用合法；旧档注入 `[]` |
| `specialty`（v34 新增） | `{ kind: 'gold' \| 'food'; bonusPercent: number } \| null` | 推断特产归属；`bonusPercent` 为整数 `0..100`，当前目录值为 `5`，`null` 表示无特产加成；v34 原生存档缺字段或结构非法整档拒绝，33→34 仅对缺字段或 null 按目录注入 |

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
| `factionId` | `string \| null` | 非空时必须存在于 `factions`；`null` 仅用于无所属人物（`office` 必为 `none`，且不得作为势力君主/太守/在途/出征引用） |
| `captive` | `{ byFactionId: string; cityId: string; sinceDate: 日期 } \| null` | v23 必填且显式存在；非空表示被俘，`byFactionId` / `cityId` 必须存在、`sinceDate` 合法且不晚于当前日期、`cityId` 必须等于人物驻地；21.06 已消费该字段（被俘判定写入对象、届满一般释放/死亡清 `null`，零 schema 变化）；NPC 俘虏的释放、登用、处斩与索赎由规则处置入口处理，玩家势力君主被 NPC 俘获时不提供个人赎金或接替流程，期限届满按普通 NPC 规则释放 |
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
| `personality` / `specialty`（v33 新增，v34 注入推断归属） | `Personality \| null` / `Specialty \| null` | 值必须在各自枚举内；开局按 `content/01_world.md` §3.11 推断目录注入，未登记人物保持 `null`；33→34 仅补缺字段或 null，已有非 null 值不改写；加载校验不强制目录一一对应，允许合法测试夹具 |
| `traitSource`（v33 新增） | `'verified' \| null` | 运行时消费个性/特技的允许标记；`verified` 在本切片表示用户授权推断附卷且允许消费，MUST NOT 解释为史实核验或用户逐项确认；有 traits 时必须为 `verified`，无 traits 时必须为 `null` |
| `experience`（v33 新增） | `number` | 非负整数，`0..liubiao196GrowthParams.experienceThreshold - 1`；达到阈值按固定顺序成长并归零；旧档注入 `0` |

### 2.4 Campaign

| 字段 | 类型 | 约束 |
|---|---|---|
| `id` | `string` | 唯一 |
| `factionId` | `string` | 存在于 `factions` |
| `fromCityId` / `targetCityId` | `string` | 存在于 `cities` |
| `commanderId` / `deputyId` | `string` | 存在于 `persons` |
| `infantry` / `cavalry` / `navy` | `number` | 整数，`>= 0`，总和 `>= 1` |
| `food` | `number` | 非负整数，表示携粮余量；发起时按锁定路线行军天数 + 10 日扣除，按 `rules/03_economy.md` §6 的日耗逐日扣减；耗尽后归零并由 `supplyStatus` 表达补给结果；v31 原生档显式必填 |
| `remainingDays` | `number` | 整数，`>= 0` |
| `winterLaunch` | `boolean` | v35 必填；发起日季节快照；34→35 迁移对既有在途出征设为 `false`，不得从当前日期或旧日期回推 |
| `withdrawalBaselineTroops` | `number` | v35 必填，正整数且不小于当前剩余兵力；新出征设为出发时总兵力，供 NPC 围城撤退阈值使用；34→35 对既有在途实体以迁移时当前兵力设为新评估基准，不代表历史出发兵力 |
| `trainingAtLaunch` | `number` | 发起出征时锁定出发城训练度，整数 `0..100`；旧档在途出征注入 `50`；战斗结算按此快照（`rules/04_military.md` §2，`[状态: 推断]`） |
| `morale` | `number` | v31 原生档显式必填，整数 `0..100`，发起时 `70`；战斗胜负 ±10、围城每日 −1、断粮每日 −5、单挑 ±20/±10；0 按负方结算；30→31 对旧档注入 `70`，v31 缺字段整档拒绝 |
| `supplyStatus` | `'carried' \| 'resupplied' \| 'interrupted' \| 'starving'` | v31 原生档显式必填；旧档注入 `'carried'`，缺字段或越界整档拒绝。每日补给结算实际产生四类状态：携粮未耗尽为 `carried`，耗尽后由己方库存补给为 `resupplied`，补给线在锁定路线与敌军交会为 `interrupted`，无连通库存或补给被切断且携粮耗尽为 `starving`；`interrupted` / `starving` 每日士气 −5，恢复补给后停止 |
| `launchDate` | 日期 | v31 原生档显式必填，发起日快照，用于遭遇战平局的先出发判定；旧档注入当前存档日期，缺字段或非法日期整档拒绝 |

`Liubiao196Campaign` 的 TypeScript 类型仅为直接构造既有测试夹具保留 `morale` / `supplyStatus` / `launchDate` 可选；运行时缺省值统一经 `campaignMoraleOf` / `campaignSupplyOf` / `campaignLaunchDateOf` 取得，规范状态由 `launch-campaign`、战斗结算或 30→31 迁移显式补齐，MUST NOT 把可选类型当作 v31 存档允许缺省。

v35 原生存档的 `remainingDays` 范围 MUST 不小于 1；非冬季出征 MUST 不大于权威道路天数，冬季出征 MUST 不大于 `向上取整(道路天数 × campaignParameters.marchMultiplierNumerator / campaignParameters.marchMultiplierDenominator)`。该上限只适用于出征；调兵与人物调动仍按道路表天数校验。

### 2.5 Proposal / Treaty

| 字段 | 类型 | 约束 |
|---|---|---|
| `Proposal.action` | `'peace' \| 'alliance' \| 'marriage' \| 'truce' \| 'submission' \| 'aid'` | 按 `rules/05_diplomacy.md` §1 恰为六类（求和 / 结盟 / 联姻 / 停战 / 劝降 / 借兵）；21.07 仅扩字符串值域，21.09 把 `truce` 的第 7 日回应改为按规则生成停战；劝降与借兵的接受判定仍待 `21.08` / `21.10`，不得新增第七类 |
| `Treaty.kind` | `'peace' \| 'alliance' \| 'marriage'` | 仅三种永久条约；21.09 后仍为三类，停战存于独立顶层 `truces`，劝降与借兵不生成条约 |
| `fromFactionId` / `toFactionId` | `string` | 均存在于 `factions` 且不相同 |
| `Proposal.daysRemaining` | `number` | 整数，`0..31` |
| `Proposal.createdDate` / `Proposal.expiresDate` | 日期 | 合法日期 |
| `Proposal.status` | `'pending' \| 'withdrawn' \| 'expired' \| 'accepted' \| 'rejected'` | 枚举值限定 |
| `Treaty.formedDate` | 日期 | 合法日期 |

**21.08/21.10 切片 A 增补：**`Proposal.action` 六类与 `Treaty.kind` 三类枚举均不变；`submission` / `aid` 的第 7 日判定按 `05_diplomacy.md` §4 落地，两者接受时均**不生成条约**（永久条约仍三类、停战仍在 `truces`）。劝降接受时目标势力的永久条约（求和/结盟/联姻）全部解除，其提议（含本次已接受记录）随势力消亡一并清除、结果由一条 `pause=true` 的回应通知承载；被拒时仅扣好感并写冷却。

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
| `holderPersonId` | `string` | 必须指向存活 NPC 君主；玩家势力君主也按 NPC 世界人物处理 |
| `id` | `'AMB-L-01' \| 'AMB-L-02' \| 'AMB-L-03' \| 'AMB-L-04' \| 'AMB-L-05'` | 本实现支持的君主野望类型 |
| `title` | `string` | 与 `content/04_ambitions.md` §1 的类型名称一致 |
| `generatedIdentity` | `'ruler'` | 当前只实现君主野望 |
| `generatedDate` | 日期 | 合法日期，且不得晚于当前日期 |
| `chain` | `number` | 正整数；完成时递增，失效时不变 |
| `targetRegion` | 州 \| `null` | `AMB-L-01` 必填；其他当前支持类型为空 |
| `targetValue` | `number \| null` | `AMB-L-01` 为空；其余类型为正整数 |
| `status` | `'active' \| 'completed' \| 'failed'` | 当前野望为 `active`；已结束记录保留最终状态 |
| `completedDate` | 日期 \| `null` | `active`/`failed` 时为空；`completed` 时为合法日期 |

`Liubiao196State.ambition` 的兼容联合类型仍包含 `LegacyAmbition`：其旧形状为 `{ id: 'unify-jingzhou' | 'earn-merit'; title: string; status: 'active' | 'completed'; completedDate: 日期 | null }`。当前新局和 29→30 迁移实际写入 `{ id: 'earn-merit', title: '以功立名', status: 'completed', completedDate: 当前日期 }`；它只是 schema 兼容占位，不表示玩家目标。NPC 君主活动野望保存在 `rulerAmbitions`；`AmbitionRecord` 保留 NPC 君主已解决野望的完整参数、`completed`/`failed` 状态、解决日期与实际奖励（含好感），NPC 君主野望以 `holderPersonId` 唯一。

### 2.8 规则要求但尚未完整建模的字段

以下字段由 `rules/` 要求；其中 `training` / `civicWorks` / `trainingAtLaunch` 已按用户 2026-11-15 授权标 `[状态: 推断]` 落地（见下表对应行与 §5–§6.2），民生字段与三项冷却现由 21.02 接入（见 §5、§6.8），`captive` 已按 v23 基础设施落地为显式字段与迁移、加载校验（见 §5、§6.4），21.06 最小切片已消费该字段（判定写入对象、届满一般释放与死亡清 `null`，零 schema/version 变化；NPC 俘虏处置命令已实现）。旧版本曾实现的 NPC 俘玩家专属赎金/届满分叉已不属于当前规则；现行 v31 延续普通 NPC 俘虏期限释放处理，全面权限仍待 `21.13`。其余字段当前 `Liubiao196State` 尚未包含或仅有结构占位。落地时如改变持久化结构 MUST 递增 `version` 并提供显式迁移（§5），MUST NOT 以默认值静默补齐。本节 `:182` 为上一轮历史结论，保留不改。21.07 发起侧已把六类 `Proposal.action` 建模（仅扩字符串值域，零 schema/version/迁移）；21.09 已把 `truces` 落地为 v26 顶层字段并实现停战发起去重、第 7 日接受生成、每日递减 / 失效、出征限制与只读预览；`diplomacyCooldowns` 及劝降 / 借兵的接受判定、30 日冷却仍待 `21.08` / `21.10`。

| 字段 | 所属实体 | 类型 | 约束 | 规则来源 |
|---|---|---|---|---|
| `captive` | Person | `{ byFactionId: string; cityId: string; sinceDate: 日期 } \| null` | v23 已落地为显式必填字段；非空表示被俘，`byFactionId` / `cityId` 必须存在、`sinceDate` 合法且不晚于当前日期、`cityId` 等于人物驻地；v23 缺字段整档拒绝，v22→v23 迁移注入 `null` 且 MUST NOT 推断旧档身份；21.06 消费该字段：被俘时写对象、届满普通释放/死亡时清 `null`，零 schema 变化；NPC 俘虏处置命令已实现。玩家势力君主按普通 NPC 俘虏规则届满释放，不适用旧版个人赎金或接替分支；全面资格联动仍待 | `rules/04_military.md` §5.3 |
| `truces` | 顶层 | `Truce[]` | v26 起显式必填、初值 `[]`、旧档迁移注入 `[]`，缺字段整档拒绝；每条恰含 `factionAId` / `factionBId`（现存且不同、字典序规范化，唯一键为该有序对）、`effectiveDate`（合法且不晚于当前日期）、`expiresDate`（= `effectiveDate` + 60 日且严格晚于当前日期）、`remainingDays`（整数 `= expiresDate - 当前日期`，有效值 `>= 1`）；归零残留与重复键整档拒绝；失效由每日第 1 步移除并只写一条日志，不产生通知 / 暂停；60 日由单一带类型常量承载，属 `docs/tasks/18` 差异延续 | `rules/05_diplomacy.md` §7、`rules/01_time.md` §4、§7–§8 |
| `cityWorks` | City | `{ lastDevelopDate?: 日期; lastAgricultureDate?: 日期; lastFortifyDate?: 日期 }` | 商业与农业分别冷却；保留可选城防日期；易主时随城保留，旧版本迁移注入 `{}` | `rules/03_economy.md` §8 |
| `welfare` | City | `number` | v28 必需，整数 `-40..30`，开局与旧档迁移注入 0；只由玩家安民/征税及规则规定的 NPC 安抚分支改变，易主随城保留；治安由共享 helper 派生、不单独持久化 | `rules/03_economy.md` §3、§9 |
| `training` | City | `number` | 城市训练度，整数 `0..100`，开局 / 旧档注入 `50`，易主随城保留；已按用户 2026-11-15 授权标 `[状态: 推断]` 落地（非来源核验通过、非用户明确确认，独立依据与局限见 `docs/tasks/18` §2.4） | `rules/04_military.md` §2、§2.1 |
| `civicWorks` | City | `{ lastPacifyDate?: 日期; lastLevyDate?: 日期; lastTrainDate?: 日期 }` | 训练、安民与征税冷却记录，字段及严格日期校验自 v21 已存在、旧档注入 `{}`；v29 当前仍只有既有 `lastPacifyDate` 承载安民冷却，玩家固定双资源安民不含路径参数，NPC 继续 gold-only；本次不新增字段、版本或迁移，冷却易主随城保留。训练数值状态仍按用户授权标 `[状态: 推断]`（见 `tasks/18` §2.4），不代表来源核验通过 | `rules/03_economy.md` §9、`rules/04_military.md` §2.1 |
| `trainingAtLaunch` | Campaign | `number` | 发起出征时锁定出发城训练度，整数 `0..100`，旧档在途出征注入 `50`；已按用户授权标 `[状态: 推断]` 落地（同上） | `rules/04_military.md` §2、§2.1 |
| `diplomacyCooldowns` | 顶层 | `{ factionAId: string; factionBId: string; action: 'gift' \| 'submission' \| 'aid' \| 'break-treaty'; treatyKinds: ('peace' \| 'alliance' \| 'marriage')[]; lastUsedDate: 日期 }[]` | 势力引用必须存在；`factionAId` 与 `factionBId` 按字典序存储；每对势力、行动与适用条约类型至多一条 | `rules/05_diplomacy.md` §8–§11 |
| `PersonMemory` | 顶层数组元素 | `{ id: string; observerPersonId: string; sequence: number; actorPersonId: string \| null; targetPersonId: string \| null; cityId: string \| null; eventType: 'appointment' \| 'visit' \| 'gift' \| 'recruitment' \| 'aid' \| 'proposal' \| 'treaty' \| 'break-treaty' \| 'attack' \| 'occupation' \| 'capture' \| 'release' \| 'execution' \| 'succession' \| 'marriage' \| 'adoption' \| 'birth' \| 'education' \| 'death'; date: 日期; source: 'witnessed' \| 'visible' \| 'public'; importance: 0 \| 1 \| 2 }` | 城市为空表示无城市地点；`id` 与 `sequence` 按 `rules/06_npc.md` §9；事件类型、来源与重要度按该节限定 | `rules/06_npc.md` §9 |

补充约束：

- 当前 `Ambition` 仅实现 `content/04_ambitions.md` §1 的君主类型 `AMB-L-01` 至 `AMB-L-05`；武将/浪人类型、军功基准和被俘状态仍未建模。当前野望的解决记录完整保存在 `ambitionHistory`，不得覆盖既有记录。
- 身份 MUST 由 `factionId`、势力君主映射与存活状态推导，MUST NOT 新增 `identity` 字段（`rules/10_identity.md` §1）。
- 从场景内容恢复的既有家庭关系 MUST 将 `FamilyRelationRecord.formedDate` 设为 `null`，表示准确成立日期未知；运行中新增关系 MUST 写入实际游戏日期。
- `16 -> 17` 迁移 MUST 显式注入人物生命周期、身份和家庭字段并保持旧存档可读：旧存档的 `scenarioId` 固定为 `s196`；人物生卒年、性别、健康、声望、家庭关系与家庭履历按 `content/01_world.md` 与相关规则注入；亲子、出生序号和收养字段为空，`lineage` 为 `none`、`educationFocus` 为 `null`；势力君主与继承人按场景内容恢复；所有人物的 `nextMemorySequence` 初始化为 1；`personActionCooldowns` 与 `personMemories` 初始为空。`reputation` MUST 由 `rules/10_identity.md` §4 从既有属性计算；既有 `personRelations` MUST 保留。既有城市与出征字段按该版本已有迁移规则补齐；`Proposal.action` 的新枚举值只允许新命令使用，既有提议值保持不变。
- `17 -> 18` 迁移 MUST 将旧玩家君主野望映射为 `AMB-L-01` 荆州目标，注入 `rulerAmbitions` 与 `ambitionHistory` 并为未记录野望的存活 NPC 君主生成一条野望；旧的已完成荆州占位记录 MUST 保留为已完成历史，其旧格式不含奖励时记录零奖励。旧非君主玩家的 `earn-merit` 占位 MUST 保留为 `LegacyAmbition`，不得冒充已实现的武将/浪人目标。
- 本轮 `docs/tasks/18_document_numeric_sources.md` 训练参数来源核验与状态裁定切片结论仍 `待确认`（权威缺口登记，见其 §2 / §7）：训练参数状态与来源核验备注沿用该历史结论；其中民生字段与冷却原有待接入状态已由 21.02 更新，v28 迁移详见 §5 与 §6.8。

**21.08/21.10 切片 A 增补（§2.8 落地状态）：**`diplomacyCooldowns` 由占位升级为 v27 顶层显式必填字段，形状沿用上表：`{ factionAId, factionBId, action, treatyKinds, lastUsedDate }[]`，双方字典序规范化，`action` 值域四类不变但本切片只写 `submission` / `aid`（`gift` / `break-treaty` 保留给切片 B），`treatyKinds` 对这两类恒为 `[]`。唯一键为 `(factionAId, factionBId, action)`，数组按势力对 + 动作排序；每条势力引用必须存在、端点不同且字典序、`lastUsedDate` 合法且不晚于当前日期，重复键/非法形状/非法动作/未来日期均整档拒绝。截止日由 `lastUsedDate + 30` 派生，不另存字段；剩余天数按日期序数差计算，`date >= 截止日` 恢复资格（D1）。数值均来自权威规则并以单一带类型常量承载，属 `docs/tasks/18` 差异延续，MUST NOT 宣称文档读取/生成入口已具备。

**世界规则切片字段规划登记（纯文档，未落地）：**按 `docs/README.md` §6 同步，以下状态字段由 `rules/05_diplomacy.md` §13–§17、`rules/06_npc.md` §4.1–§4.2、`rules/07_events.md` §6 要求，本轮 ONLY 登记规划，未新增字段、未递增 version、未写迁移、未改代码：胜利终局字段 `gameOutcome` 需表达胜利类型（统一/外交）与达成原因（`rules/01_time.md` §8 现仅表达失败）；`Proposal.action` 值域需含和约及臣服/独立相关条款（`rules/05_diplomacy.md` §1、§16、§17）；附庸关系（宗主/附庸映射）、战争记录（开始日期、双方、理由）、阶段目标达成与世界记录、边境集结调兵与情报估算结果均为规划状态。实现切片 MUST 递增 version、提供显式迁移与整档校验，MUST NOT 以默认值静默补齐；全部为 `[状态: 推断]`（D-15/D-35 gate），MUST NOT 冒充已确认。民变事件条目由 `content/02_events.md` §2 提供，代码 MUST 直接消费该表、MUST NOT 自定义额外数值。

### 2.9 IntelligenceReport

`intelligenceReports` 为顶层必需数组，元素结构为 `{ observerFactionId: string | null; observerPersonId: string | null; cityId: string; observedDate: 日期; source: 'own-city' | 'adjacent-city' | 'person-location' | 'scouted'; ownerFactionName: string; population: number; land: number; fort: number; fixedGarrison: number; movableGarrison: number }`。`source:'scouted'` 表示由主动谍报探听所得的真实当前数值（v24 新增，观察者为玩家势力、`observerPersonId` 为 `null`）。每条记录 MUST 恰有一个观察者 ID 非空，引用的观察者与城市 MUST 存在，观测日期 MUST 不晚于当前日期；同一观察者/城市组合 MUST 至多一条。人口 MUST 为有限非负整数，0 MUST 合法；土地与守军 MUST 为非负整数，城防 MUST 为 `0..100` 的整数。人口不变量违反时 MUST 拒绝整份存档并保持当前规范状态不变，MUST NOT 静默修复报告值或部分替换状态。人口边界不新增存档字段、版本或迁移；既有迁移链保持人口值并在迁移后执行完整状态校验。`ownerFactionName` MUST 是观测时名称快照，不形成势力引用。报告 MUST NOT 记录隐藏资源、人物关系或敌方命令；己方城市来源 MUST 优先于相邻城市来源。

- `18 -> 19` 迁移 MUST 为缺少情报字段的旧存档初始化空数组，再按迁移时当前视野写入当日真实观测；MUST NOT 推断迁移日期之前的历史视野。迁移后的存档仍须通过完整情报引用、日期、数值及唯一性校验。

### 2.10 实体状态维度与转换落点

本节记录当前类型、派生状态及其规则出处，不重新定义玩法。动作卡用规则描述状态前提与转换，字段绑定通过本表定位；`待实现` 表示代码缺口，不表示一份新游戏规则。字段取值限制见 §1–§2，全局不变量见 §3。

| 绑定键 | 实体 / 维度 | 当前状态表达与派生入口 | 允许转换的规则出处 / 实现状态 |
|---|---|---|---|
| `S-PER-LIFE` | 人物 / 存活 | `Person.status: alive / deceased` 与 `deathDate`；`resolvePersonDeaths` 处理死亡收尾 | 存活 → 已故，无复活；`rules/08_character.md` §5、`rules/04_military.md` §5.1、§5.3；疾病死亡与 §5.1 攻方全军覆没战死已接入（同一步写 `deathDate=结算日` 并复用 `resolvePersonDeaths` 原子收尾，已故主将不重写 `deathDate`）；21.06 已在死亡写入处补 `captive=null` |
| `S-PER-HEALTH` | 人物 / 健康 | `Person.health: healthy / ill / severe`；`getLiubiao196HealthOutcome`、`getLiubiao196EffectiveAttribute` | 月初健康转换及有效属性、行动限制见 `rules/08_character.md` §3–§4；已接入，存活维度单独检查 |
| `S-PER-LOCATION` | 人物 / 驻地与在途 | `Person.cityId`；`isPersonInTransit` 从 `personTransfers` 和 `campaigns` 主副将集合派生；`getLiubiao196CityActionPersons` 共享驻城资格 | 驻城 → 人物调动/出征在途 → 实际抵达驻城；死亡取消人物移动；`rules/03_economy.md` §1.1、`rules/02_map.md` §4、`rules/08_character.md` §5；在途时旧 `cityId` 不代表可执行驻城动作 |
| `S-PER-CAPTIVE` | 人物 / 被俘 | `Person.captive: { byFactionId; cityId; sinceDate } \| null`，v23 为显式字段并经加载校验；v22→v23 注入 `null`，MUST NOT 推断旧档身份 | 非被俘 → 被俘 → 释放/登用/索赎释放/处斩；死亡同步清理；`rules/04_military.md` §5.3、`rules/08_character.md` §5；字段/迁移/校验已就绪；21.06 最小切片已实现被俘判定（守军合计 0 时俘 1 撤离其余）、一般届满释放（序数比较、当天释放、越档补释放）与死亡清理（均零 schema/version/迁移/校验结构变化）；处置命令中索赎/登用/处斩三个分支已落地（处斩见 `spec/execute-captive-21-06.md`，无 `deathReason` 字段、标记 `deathDate` 后复用既有死亡收尾）。玩家势力君主被 NPC 俘获时与其他 NPC 一样届满普通释放，不产生个人赎金或接替流程；§5.2 撤离切片消费该字段：`captive !== null` 者不属于撤离对象，零 schema 变化；事件归属变化分支（张绣归附 / 孙权取江夏）同样按该谓词过滤，v24 字段被事件撤离分支消费、零 schema 变化。全面资格联动仍待 `21.13`，不得把缺少字段视为资格校验完成 |
| `S-PER-IDENTITY` | 人物 / 身份与所属 | `Person.factionId: string \| null`，`null` 仅用于无所属人物并受 v23 加载校验约束；君主由 `Faction.rulerPersonId` 映射；没有持久化 `identity` 字段 | 君主/武将/浪人即时推导，规则见 `rules/10_identity.md`；玩家控制权由顶层 `playerFactionId` 固定锚定，旧档迁移规则见 §6.11。当前玩家人物仕官、下野、起兵、自立等身份转换命令已移除并被拒绝；历史 21.13–21.15 中关于这些玩家命令成功写入所属和君主身份的记录已被当前固定势力契约取代，不是当前行为。§5.2 撤离与历史事件归属变化仍按各自规则更新 `factionId`，不新增持久化 `identity` 字段 |
| `S-PER-OFFICE` | 人物 / 官职 | `Person.office` 枚举见 §2.3；太守辖城使用人物驻地，势力官职按同席唯一性查找 | 任命、同席替换、免职、死亡解除及健康限制见 `rules/06_npc.md` §3.1、§8、`rules/08_character.md` §4–§5；任免与被俘边界按相应规则处理。§5.2 撤离及事件归属变化时，有目的地的太守随 `cityId` 迁出并保留官职，无城/不可达浪人置 `'none'`。历史 21.14–21.15 中关于玩家仕官、下野或自立成功写入官职的描述已被当前固定势力契约取代，不表示当前玩家入口 |
| `S-PER-FAMILY` | 人物 / 家庭 | `spouseId`、`concubineIds`、亲子与收养字段、`familyHistory`、`educationFocus` | 婚配/纳妾/收养与死亡收尾、教育更新；`rules/08_character.md` §9–§11；同势力家庭循环已接入，浪人与被俘边界待实现 |
| `S-CITY-CONTROL` | 城市 / 归属与资源 | `City.ownerFactionId`、固定守军（标量）、可调守军（步/骑/水军三兵种库存，总兵力派生求和）、人口与动员、`welfare`、`training`、`fort` | 征募、扣兵、入城、战斗占领或势力并入；`rules/03_economy.md` §3、§5、§9、`rules/02_map.md` §4、`rules/04_military.md` §1.1、§5、`rules/05_diplomacy.md` §9；分兵种库存、守军守恒、训练度与民生字段已接入；`welfare` v28 必需并随城易主保留，治安仅从共享 helper 派生；民生行动及 NPC 安抚分支按规则写入 `welfare`，其他路径不改；城防由既有修筑动作写入。历史 21.15 起兵/自立字段变更记录不代表当前玩家操作；玩家身份转换命令已移除 |
| `S-CITY-FOCUS` | 城市 / 发展方向 | `City.developmentFocus: 'commerce' \| 'agriculture' \| null` | 玩家按权限设置方向；月初按 `rules/01_time.md` §5、`rules/03_economy.md` §8 自动投资；太守替换保留，易主清空方向但保留等级与工程冷却；v25 必填、v24→25 旧档注入 `null`，非法值拒绝；方向由模拟状态保存并参与确定性 |
| `S-CITY-WORKS` | 城市 / 训练、民生与发展冷却 | `training` / `civicWorks.lastTrainDate`；民生日期 `lastPacifyDate` / `lastLevyDate`；`cityWorks` 商业、农业与城防日期 | 训练、商业、农业、城防及民生动作原子结算；安民与征税冷却互不阻塞，工程冷却分属 `cityWorks`；全部随城易主保留。历史 21.02 / 28→29 字段与迁移记录不变；当前玩家安民无路径参数并使用固定双资源结算，NPC 保持 gold-only 分支；成功使用既有 `welfare`、资源、`lastPacifyDate` 与一条 log，不新增通知/战报、不耗天/RNG或改变存档结构。参数手写常量差异见 `tasks/18` §2.4.18 |
| `S-FACTION-RULE` | 势力 / 君主与继承 | `rulerPersonId`、`designatedHeirPersonId`；玩家势力另有顶层镜像；资源来自 `Faction.resources` | 死亡继承、指定继承与无君主边界见 `rules/08_character.md` §6；继承与无君主 NPC 停止已接入；符合规则资格时玩家可执行 `designate-heir`，不是统一拒绝。旧 21.14–21.15 中下野清理继承字段及起兵/自立创建新势力、变更君主的描述属于已移除玩家身份转换命令的历史实现记录，不是当前契约；顶层君主与继承人镜像按当前势力身份和规则校验 |
| `S-CAMPAIGN-LIFE` | 出征 / 生命周期 | `campaigns` 集合中存在表示在途，`remainingDays` 到期后结算并移除，无独立 `status`；出征编组按步/骑/水军三兵种记录，按兵种独立校验与原子扣减；`trainingAtLaunch` 发起快照已建模 | 发起 → 在途 → 战斗或友军入城 → 终止；在途撤军由 `recall-campaign` 纯命令移除实体并把存活三兵种返入出发城，不新增字段、不写人物字段、不耗 RNG（`rules/04_military.md` §1.2，U1 仅记 `log` 为 `[状态: 推断]` 知悉项）；路线与到达见 `rules/02_map.md` §4；`trainingAtLaunch` 发起快照已按用户授权标 `[状态: 推断]` 落地；§5.1 攻方全军覆没战死已实现（出征先移除再复用 `resolvePersonDeaths`，副将不升任主将、存活返出发城不带兵），§5.2 撤离仍待实现；21.14 下野资格沿用 `isPersonInTransit` 并把 `campaigns` 主/副将引用单列为 `campaign-reference` 原子拒绝，在途出征实体不被删改，零结构变化；21.15 起兵/自立「在途目标」仅计 `campaigns[].targetCityId`（`transfers[].targetCityId` 与 `armies[].cityId` 不计入），撤离人物若仍被在途出征主副将引用按 §5 停止并报告（整笔不落库），零结构变化 |
| `S-TRANSFER-LIFE` | 调兵 / 人物调动 | `transfers` / `personTransfers` 中保存锁定 `route` 与 `remainingDays`，结算后移除；在途调兵按步/骑/水军三兵种记录，发起扣减与抵达入城逐兵种守恒 | 发起 → 在途 → 入城，人物死亡取消移动；`rules/02_map.md` §4、`rules/01_time.md` §4、`rules/08_character.md` §5；已接入，调兵执行者本人不因此移动 |
| `S-DIP-PROPOSAL` | 外交提议 / 处理状态 | `Proposal.status: pending / withdrawn / expired / accepted / rejected`；`Proposal.action` 六类值域见 §2.5 | 待回应 → 撤回/超期/接受/拒绝，终态不可再次回应；`rules/05_diplomacy.md` §2–§4；现有三类的第 7 日唯一回应与联姻接受判定已按规则修正；21.07 发起侧已建模六类提议、发起前置（劝降目标 ≤1 城、借兵需生效盟约）、加载白名单与只读资格 helper（零 schema/version/迁移）；新三类第 7 日走既有 `accepted=false` 分支原子拒绝，属过渡安全而非回应实现；新三类接受判定待 `21.08`，停战与冷却待 `21.09`–`21.10` |
| `S-DIP-TREATY` | 外交关系 / 条约、停战与冷却 | `treaties` 表示永久条约有效（三类）；`truces` 为 v26 顶层有期限停战（有序势力对 + 生效日 / 失效日 / 剩余天数），外交冷却仍未建模 | 永久条约接受生成 / 断交解除仍按既有实现；21.09 停战发起去重、第 7 日接受生成、每日递减与失效、玩家 / NPC 出征限制及 UI 文书显示已落地；停战与永久条约共存互不影响，劝降并入保留（§9:88）、断交结算与 30 日冷却待 `21.10`；`rules/05_diplomacy.md` §5、§7–§11 |
| `S-EVENT-LIFE` | 事件 / 检查与确认 | 历史记录 `unseen / triggered / missed`；荆州局势 `unseen / active / missed / ended`；随机记录 `pending / resolved`，选择后通知移除选项但保留结果 | 历史单次检查；随机待选择 → 已结算待确认 → 确认移除通知；`rules/07_events.md` §2–§4；已接入，随机无势力分支待实现 |
| `S-AMB-LIFE` | 野望 / 进行与终止 | 当前野望 `active`，历史保留 `completed / failed`；非君主旧占位见 §2.7 | 生成 → 完成/失效 → 记录并接续；`rules/09_ambition.md` §2–§6；仅当前君主链完整接入 |
| `S-PLAYER-SUCCESSION` | 玩家 / 不提供玩家人物接替流程 | 玩家不绑定具体人物；`playerFactionId` 在君主继承、更替后保持不变；`playerPersonId` 通常为当前 NPC 君主兼容引用，但迁移映射势力无存活君主时可保留旧人物 ID | NPC 君主继承按 `rules/08_character.md` §7 更新势力君主；不生成玩家 `succession-choice` 通知、不提供接替选择或改变玩家势力锚点。旧玩家人物接替通知由 29→30 迁移移除，见 §6.11 |
| `S-INT-KNOWLEDGE` | 观察者城市情报 / 视野与时效 | `intelligenceReports`、`getLiubiao196IntelligenceForObserver` 按观测日期与当前视野派生，不新增持久化时效枚举 | 当前可见/近期/过期/未知的显示与更新见 `rules/02_map.md` §7–§8；已接入，查询不更新报告。顾问建议的 `observedDate`/`risk` 同样按依赖最旧观测派生（阈值 ≤30/31–90/>90 与 `getLiubiao196IntelligenceForObserver` 同口径），查询只读、不回写报告；不改字段、版本（22）、迁移与加载校验 |
| `S-INT-SCOUT` | 主动谍报 / 探听所得道路 | `scoutedRoads` 持久化道路观测，`getLiubiao196ScoutPreview` / `getLiubiao196ScoutedRoadsForObserver` 从权威状态派生预览与时效 | 接壤判定、非可见城市 `scouted` 报告、道路天数与 30/90 时效见 `rules/02_map.md` §9；v24 已接入，`scout-faction` 成功只改情报/道路/log，失败原子拒绝；预览与查询只读 |

按批准规格 `spec/captive-guard-closure-21-05-06.md` 的验证型收口增补：`S-PER-CAPTIVE` 的资格联动维度已由新框架验证闭合——公开命令入口统一守卫、专用原因码、顾问/继承/接替候选过滤、野望起始快照暂停及四类例外边界均由具名测试证明（`tests/liubiao196.test.ts`，「被俘全面联动 TC-1–TC-7」与「被俘资格联动收口 C-01–C-16」）。本轮零 schema/version/migration/通知 kind/eventType 变化，不写死历史版本号、不改版本表结构与现行存档校验口径；整条 `21.05`/`21.06` 与规则映射仍为部分完成/待实现，越界缺口 `settleLiubiao196MonthlyBirths` 未过滤 captive 只登记归属 `docs/rules/08_character.md` §5 / `21.17`，不修、不进本轮待办。

校验落点：命令结构与引用 → 按动作检查上述独立状态维度 → 对应规则结果 → 原子提交规范状态。提交拒绝不提交新状态；合法执行的失败结果不是异常或成功结果的替代值，只结算对应规则后果。当前缺口均登记在 `implementation/02_rule_map.md` §2，对应工单与剩余子任务见 `tasks/21_remaining_gaps.md` §2–§3，MUST NOT 依据本表将其标为已实现。用户 2026-11-15 授权推断后，训练度相关维度已按 `[状态: 推断]` 落地（非来源核验通过、非用户明确确认，独立依据与局限见 `docs/tasks/18` §2.4），民生与城市工程冷却维度仍「待实现」；上一轮 `docs/tasks/18` 训练参数来源核验与状态裁定结论 `待确认` 保留为历史记录（见 `:182`），MUST NOT 依据本表或推断将整条规则标为完成。

### 2.11 ScoutedRoad（主动谍报道路记录，v24 新增）

`scoutedRoads` 为顶层必需数组（v24 起，旧档迁移注入 `[]`），元素结构为 `{ observerFactionId: string; scoutedFactionId: string; fromCityId: string; toCityId: string; days: number; observedDate: 日期 }`。`fromCityId` / `toCityId` 必须引用现存城市且 `fromCityId < toCityId`（字典序）；两个势力 ID 必须引用现存势力；`days` 必须为正整数且与 `liubiao196Roads` 对应道路的权威天数一致；`observedDate` 必须合法且不晚于当前日期。键 `(observerFactionId, fromCityId, toCityId)` 至多一条，数组按观察者、`fromCityId`、`toCityId` 字典序排序。时效不新增持久化枚举：`getLiubiao196ScoutedRoadsForObserver` 按观测日期派生 `current`（≤30 日）/`recent`（31–90 日）/`expired`（>90 日，不返回天数）。详见 `rules/02_map.md` §9 与 `spec/active-scouting.md`。

### 2.12 战斗状态维度（M-02 已实现主体）

M-02 已在 v31 落地遭遇战、逐日围城、援军解围、战斗因子、补给与断粮的规范状态和显式迁移。权威依据为 `rules/04_military.md` §1.3–§1.4、§2.2–§2.7、`rules/03_economy.md` §6.1、`rules/02_map.md` §4.1 与 `content/05_terrain.md`；地形逐条归属已由 M-01 核验为 `[状态: 推断]`。本表只描述当前实现与剩余差异，不重新定义规则。

| 状态维度 | 当前字段/实体 | 当前约束与消费入口 | 持久化与规则落点 |
|---|---|---|---|
| `S-MIL-ENCOUNTER` | 在途 `campaigns` 与 `notifications[].battleReport.kind='encounter'` | 同一锁定路线敌对相向、同日同节点或交叉时在第 3 步只结算一次；双方均按攻方战力口径，高者胜、相等时先出发方胜；胜方续行、败方残部返城 | battleReport 为通知内嵌只读报告；入口 `resolveEncounters`；`rules/04_military.md` §1.3、`rules/02_map.md` §4.1 |
| `S-MIL-SIEGE` | 顶层 `sieges` | 到达敌城只建立围城状态（`day=0`），次日起每日第 3 步推进；同轮战报记录 `siegeDay`、攻防比较与逐项因子；破城、撤军、解围、攻方溃败或 30 日上限结束 | v31 显式必填；`id` 唯一，`campaignId` 指向触发围城的原出征 ID 且可不再存在于 `campaigns`；攻守势力必须存在且不同；城市与人物引用闭包；三兵种为非负整数且合计 `>= 1`；`trainingAtLaunch` 为 `0..100` 整数；`morale` 为 `0..100` 整数；`supplyStatus` 在四类值域内；`startDate` 合法；`day` 为 `0..29` 整数。入口 `resolveCampaigns` / `resolveSieges` / `resolveReliefEncounters` / `withdraw-siege`；`rules/04_military.md` §1.4 |
| `S-MIL-RELIEF` | 到达被围城的在途 `campaigns` 与 `battleReport.kind='relief'` | 援军抵达己方被围城时，先与围城部队结算遭遇战，再进入当日围城步骤；援军胜则解除围城并合流残部，败则围城继续并恢复士气 +10；一方全灭时同一步写 `deathDate` 并复用死亡收尾 | 入口 `resolveReliefEncounters`；`rules/04_military.md` §1.3–§1.4 |
| `S-MIL-MORALE` | `campaigns[].morale`、`sieges[].morale` | 整数 `0..100`；出发 `70`，战斗胜 +10、败 −10，围城每日 −1，断粮每日 −5，单挑先行改变当日计算士气；0 按负方结算 | v31 原生档显式必填，30→31 对旧档注入 `70`；`rules/04_military.md` §2.5、§2.7 |
| `S-ECO-SUPPLY` | `campaigns[].food`、`campaigns[].supplyStatus`、`sieges[].supplyStatus` | `food` 为携粮余量，覆盖行军天数 + 10 日；日耗用 `max(1, ceil(总兵力))`；携粮耗尽后从己方共同库存补给并写 `resupplied`，补给线在锁定路线与敌军交会写 `interrupted`，无法补给写 `starving`；`interrupted` / `starving` 每日士气 −5，恢复补给后停止；围城前 10 轮按携粮口径 | v31 原生档显式必填，30→31 对旧档注入 `'carried'`；`supplyCut` 保持派生判据而非独立持久化字段；`rules/03_economy.md` §6.1 |
| `S-MIL-BATTLE-FACTORS` | `getLiubiao196BattlePreview`、`battleReport.factorDetails` | 兵种克制 → 地形 → 士气 → 计谋 → 单挑；单挑先行改变士气，守方粮尽修正位于地形之后；最终战力向下取整，不使用战斗 RNG；地形目录与道路地形来自 `src/simulation/terrainCatalog.ts` | preview 与 report 只由模拟层导出，UI 不重复公式；`factorDetails` 只在战斗结算存在时写入；`rules/04_military.md` §2.2–§2.7、`content/05_terrain.md` |

`notifications[].battleReport.defenderCommanderId?: string` 是报告时点已知守方主将的人物引用；`resolveSieges` 与普通 `settleLiubiao196Assault` 在占领/撤离/被俘改写官职前记录。存在时必须为字符串并引用现存 `persons[].id`，不要求该人物当前仍任太守、驻原城或属原势力；非法类型（含 null）或悬挂引用整档拒绝。字段可缺省，不改 v36 或读档 4–36 范围；旧报告不补主将，也不按当前官职恢复历史。可选 `siegeDay` 存在时校验为 `1..liubiao196SiegeParams.maxDays` 整数，缺省仍合法；UI 对缺省日数/主将分别显示“围城天数未记录”/“守将未记”。

破城最终报告复用该次真实日结算报告，只更新 `won:true`；战前兵力、本轮损失、实际日数、战力/因子/城防/补给不被扣损后的占领输入替换。报告只作历史数据，不能再次扣除已应用的每日伤亡；破城日的战争记录只消费一次最终报告。既有占领、俘虏、撤离及终局收尾保持同一原子点。模拟 `C-36/C-37/C-39 capture report snapshot` 覆盖实际到达后第 1/2 日破城、状态差值与本轮/累计损失区分、残部不二次扣损、身份往返和非法引用拒绝；完整应用 `C-36`、`C-37`、`C-39 capture report snapshot` 经可见载入入口检查摘要、展开详情及旧报告显式未知。

**具名测试入口：**模拟层 `tests/liubiao196.test.ts` 的 `R5-M02 C-01`（遭遇战一次结算与确定性）、`C-02`（到达建围城、次日推进、破城/撤军/30 日超期）、`C-03`（援军先于围城）、`C-04`（preview 因子顺序与无 RNG）、`C-05`（carried / resupplied / interrupted / starving 与恢复）、`C-09`（v31 往返与非法拒绝）；完整应用 `tests/liubiao196-ui.test.tsx` 的 `M-02 C-06`（战前预判）、`C-07`（战报逐项修正）、`C-08`（围城撤军与无手动战斗入口）；终局关联 `tests/player-faction-only.test.ts` 与 `tests/player-faction-only-ui.test.tsx`。文档同步入口为 `implementation/01_architecture.md` §3.1 与 `implementation/02_rule_map.md` 的 v31 补充段。

**M-02 规则-实现差异登记（MUST NOT 据此宣称 CAP-11–CAP-13 全部验收闭合）：**

- **已闭合（2026-12-12，M02-RESIDUAL-01）**：围城守方粮尽 ×0.5 已由围城日数驱动接入每日结算——`resolveSieges` 中 `day > carriedSiegeDays(10)` 时置 `defenderStarvation=true`，复用既有纯函数与战报因子；判据仅由围城日数派生，零 schema 变化，见 `spec/m02-residual-01-closure.md`。
- **已闭合（2026-12-12，M02-RESIDUAL-01）**：补给源改由 `nearestSupplyCity` 按 `rules/02_map.md` §3–§4 道路最短路选最近连通己方城市，出发城易主后改由道路网上最近己方城市供给；无可连通城市判 `starving`，敌军交会仍优先 `interrupted`。
- **已闭合（M-04）**：城墙设施使围城每轮城防下降由 2 变 1，按 `rules/03_economy.md` §8.1 用例 35 由 `target.facilities` 中 `wall` 驱动（`resolveSieges` 的 `fortDrop`）。
- 战斗数值仍由 `battleMechanics.ts` 与 `liubiao196SiegeParams` 的单一带类型常量承载，没有文档读取 / 生成入口，沿用 `docs/tasks/18_document_numeric_sources.md` 的既有差异登记。

### 2.13 成长规则状态维度（规划记录，v33 已按 §2.15 落地）

本表保留规则切片时的规划口径；以下字段与实体由 `rules/08_character.md` §13–§15、`rules/11_technology.md` §2–§5、`rules/12_faction.md` §2–§4、`rules/03_economy.md` §8.1 要求，已在 v33 中按 §2.15 的具体字段与实体落地，并以 §6.14 的显式迁移和加载校验落地。规划表中的 `factions[].reputation` / `stability` 实际规范位置为顶层 `factionMeasures[]`；`cities[].specialtyBonus` 的规划字段在 v34 中以 `cities[].specialty` 落地并按推断目录消费，当前口径见 §2.16 与 §6.15。

| 状态维度 | 规划字段/实体 | 规则约束 | 迁移约定与阻断 |
|---|---|---|---|
| `S-PER-GROWTH` | `persons[].personality`、`persons[].specialty`、`persons[].experience` | 个性恰取有限集之一；特技至多一项；经验为非负整数，成长按确定性并列顺序与上限结算；水将效果为 `[状态: 推断]` 的水军部分战力 ×1.1 | 本行为规划时点口径；v34 当前由 §6.15 按 `content/01_world.md` §3.11 推断目录对缺字段或 null 显式补入，已有非 null 值不改写，水将允许消费且标明推断 |
| `S-PER-LOYALTY` | 人物忠诚离开结果与在野归属表达 | 月初按规则判定投奔或在野；不带走城市与兵力；目标受结盟、停战与好感约束 | 本行为规划时点口径；旧档不得推断历史离开记录；v34 赠礼忠诚按 `[状态: 推断]` 的接受方势力全体存活、非被俘人物 +5 接入，原势力好感语义不变 |
| `S-FACTION-TECH` | 顶层或势力级科研项目集合：线别、级别、发起日、完成日、状态 | 同时至多一项；完成日唯一确定；玩家与 NPC 共享效果；无分支/前置/科技树 | 旧档 MUST 注入空在研集合与已完成级别集合，不得推断历史研发；既有资源与完成效果不得被迁移改写 |
| `S-FACTION-MEASURES` | `factions[].reputation`、`factions[].stability` 或等价势力级字段 | 范围 `0..100`；声望来源四类；稳定度开局、月靠拢与事件变化；低稳定度只放宽既有民变候选条件 | 旧档 MUST 显式迁移并拒绝非法范围；不得把人物名望或治安副本当作势力数值 |
| `S-CITY-FACILITY` | `cities[].facilities`、在建设施、完成日与 `cities[].specialty` | 槽位唯一、同类唯一、与城市工程互斥；易主保留、破城毁坏最近建成设施；特产加成只取内容目录 | 本行为规划时点口径；旧档 MUST 注入空设施集合，不推断历史设施；v34 特产归属按 `content/01_world.md` §3.13 推断目录补入并允许 +5% 消费，当前字段见 §2.16 |

### 2.14 世界状态实体（v32，M-03 已实现）

| 实体 | 必需字段 | 约束与结算口径 |
|---|---|---|
| `Liubiao196War` | `id`、`attackerFactionId`、`defenderFactionId`、`targetCityId`、`reason`、`startDate`、`lastBattleDate`、`lastWinnerFactionId`、`status`、`endDate` | `reason` 仅 `take-city` / `retaliation` / `ally-defense` / `independence`；同一对势力至多一条 `active`；出征记录战争，战斗更新最近战斗日与胜方，和约接受将对应战争置 `ended` |
| `Liubiao196PeaceProposal` | `id`、`warId`、`fromFactionId`、`toFactionId`、`term`、`daysRemaining`、`createdDate`、`expiresDate`、`status` | `term` 为判别联合：`cede-city` 目标必须为对应战争目标且仍属败方、`resources` 必须为权威 25% 金粮公式结果、`subjection` 要求胜方城市数至少为败方 2 倍；玩家收件由命令回应，NPC 收件于第 7 日回应；失败/过期不改变战争与归属 |
| `Liubiao196VassalRelation` | `suzerainFactionId`、`vassalFactionId`、`establishedDate` | 有序对唯一；仅臣服条款建立；不含朝贡；附庸不得对宗主出征，双方互视盟友；宗主消亡自动解除；玩家为附庸时禁止胜利 |
| `Liubiao196IndependenceRequest` | `id`、`vassalFactionId`、`suzerainFactionId`、`daysRemaining`、`createdDate`、`expiresDate`、`status` | 附庸专属状态请求，不占 §15 NPC 月度提议额度；玩家宗主经命令回应，NPC 宗主第 7 日回应；拒绝时以 `independence` 理由开战 |
| `Liubiao196StageGoal` | `region`、`title`、`progress`、`total`、`status`、`achievedDate` | 每州恰一条，州与城市集合分别来自 `content/01_world.md` §2.2 / §3.3；`progress` 为玩家据有数且不超过 `total`；状态仅 `pending` / `achieved`；达成/失效写 `log`，不发奖励、不暂停、不改 `gameOutcome` |

### 2.15 成长与势力治理实体（v33，M-04 已实现）

| 实体 | 必需字段 | 约束与结算口径 |
|---|---|---|
| `Liubiao196FactionMeasure` | `factionId`、`reputation`、`stability`、`research`、`completedResearch` | 每势力恰一条；声望/稳定度 `0..100` 且仅由 §12 批准来源变化；`research` 为 null 或 `{ factionId, line, level, startDate, completionDate }`，单一活动项目；`completedResearch.military` / `domestic` 为 `0..3`，完成只提升对应线等级与永久乘数 |
| `Liubiao196Facility` | `id`、`cityId`、`kind`、`completedDate` | `kind` 限 `market` / `farm` / `barracks` / `wall`；同类至多一件，ID 唯一，完成日合法且不晚于当前日；设施效果只按 `src/simulation/growthCatalog.ts` 权威目录消费 |
| `Liubiao196FacilityProject` | `id`、`cityId`、`kind`、`officerId`、`startDate`、`completionDate` | 每城至多一条；与已建设施同类互斥、合计占用槽位；执行者为合法驻城人物；完工按日期派生，不消耗 RNG |
| 人物成长字段 | `personality`、`specialty`、`traitSource`、`experience` | 开局按推断目录注入，未登记人物为 null/null/null；经验达 `10` 时按统率→武力→智力固定顺序在三项最高且未满 `100` 中取第一项 `+1` 并归零；年龄达到 `50` 不再成长；`traitSource: 'verified'` 的推断归属参与战斗因子 |
| 城市特产 | `specialty`：`{ kind: 'gold' \| 'food'; bonusPercent: number } \| null` | `growthCatalog.ts` 的 `liubiao196CitySpecialtyCandidates` 为 `[状态: 推断]` 目录；开局按目录注入，运行时对对应月金或月粮 +5%，`null` 不加成；UI 显示推断归属且不冒充史实核验 |

### 2.16 Discovery 推断消费与联动契约（v34 历史记录）

| 契约 | 规范位置 | 结算口径 |
|---|---|---|
| 逐人个性 / 特技 | `persons[].personality` / `specialty` / `traitSource` | 开局与 33→34 缺字段补入按 `content/01_world.md` §3.11 候选原值确定；`traitSource: 'verified'` 只表示允许消费，不表示史实核验或用户逐项确认 |
| 水将效果 | `battleMechanics.ts` 的兵种加权因子 | 主将特技为水将且来源可消费时，水军部分战力 ×1.1，其余兵种不变；总体乘数为 `(总兵力 + 水军兵力 × 0.1) / 总兵力` |
| 逐城特产 | `cities[].specialty` | `kind` 为 `gold` 或 `food` 时，对应月收入乘 `1 + bonusPercent / 100`；目录值为 `5`，`null` 不加成；与设施 / 科技乘数按乘法合成后才向下取整 |
| 赠礼忠诚联动 | `gift-diplomacy` 命令的成功分支 | 赠礼成功后，接受方势力全体 `status: 'alive'` 且 `captive === null` 的人物忠诚 `+5`，上限 100；发送方与既有君主好感 +10 语义不变 |
| 版本与迁移 | 本节为 v34 历史口径；当前 `version: 36`，读档 4–36（已批准墓碑规格落地后改为 `37` 且只接受 37 起、4–36 拒绝） | 33→34 只对缺字段或 null 按目录补入；不改写已有非 null 值，不猜目录外实体；当前版本及后续迁移见 §6.16–§6.17 |

### 2.17 Campaign pacing / siege report 状态（v36）

本节描述当前运行 schema 和加载校验；规则仍以 `rules/` 为准。v36 原生存档必须显式包含新增状态字段；34→35 只赋予安全的新基线，不推断迁移前未保存的历史，35→36 保留原有待决选择而不合并 siege。

| 状态位置 | 字段与约束 | 新局/迁移默认 |
|---|---|---|
| `cities[]` | `campaignFatigue` 为整数 `0..campaignParameters.fatigueMaximum`；`campaignFatigueRecoveryProgress` 为整数 `0..fatigueRecoveryIntervalDays-1`，疲劳为 0 时进度必须为 0 | 新局与 34→35 均为 `0`；城市易主随城市保留 |
| `campaigns[]` | `winterLaunch` 为布尔值；`withdrawalBaselineTroops` 为正整数且不小于当前剩余兵力；`remainingDays` 必须 `>=1`，不超过由 `winterLaunch` 快照修正的锁定道路天数上限 | 34→35 的既有在途出征设 `winterLaunch:false`；撤退基线取迁移时现存兵力，不声称是历史出发兵力；迁移不重算 `food` / `remainingDays` |
| `sieges[]` | 必须有 `winterLaunch`、`winterSiegeEntry`、`withdrawalBaselineTroops`、`consecutiveSetbacks`、`consumedKeyNodes`。季节快照独立校验为布尔值，不要求与历史 `startDate` 相符；撤退基线为正整数且不小于当前兵力；挫折计数为非负整数；消费键由 `{ siegeDay, reason }` 组成，日数 `1..day`，reason 属于 `attacker-setback / siege-day / low-morale / troop-loss`，同一围城日与原因不得重复 | 34→35 迁移把既有围城两个季节快照均设为 `false`，即使历史 `startDate` 落在冬季也合法；撤退基线取迁移时当前兵力；挫折计数 `0`；消费键 `[]` |
| 顶层 `pendingSiegeDecisions` | `PendingSiegeDecision[]`；每项仅允许 `{ siegeId, siegeDay, reasons }`，`siegeId:siegeDay` 唯一，原因非空且去重；引用当前玩家势力仍存在的围城，`siegeDay` 必须等于该 siege 的 `day`，并与该轮 `consumedKeyNodes` 原因集合一致 | 34→35 为空；35→36 将旧 `null` 变为空数组，将单个决策保留为一项并补齐对应报告通知的决策引用 |

每项待决选择只绑定一场 siege 与一个 siege-day；多场围城的报告与选择独立保存，所有待决项处理前不推进下一日。`Liubiao196Campaign` 还保存 `winterLaunch` 与 `withdrawalBaselineTroops`；`Liubiao196Siege` 保存其启动/入围城快照及逐围城消费键。攻击方在途日补给只用 launch snapshot，围城日攻击方补给只用 siege-entry snapshot；守方饥饿维持既有 siege-day 规则，无城市粮食库存或季节乘数。

待决原因集合、该轮消费键原因集合及唯一匹配报告通知的 `siegeDecision.reasons` 完整相等，不接受缺项、额外原因或重复原因。通知 ID 为 `siege-${siegeId}-${siegeDay}`，类型为阻断的 `battle-complete`，其 `battleReport` 为同轮未攻占的 siege 报告，攻守势力、出发/目标城及主副将均与对应围城一致；不一致整档拒绝，不修补原生档。`acknowledge-notification` 对关键节点通知明确拒绝；只有有效的继续/撤军命令消费该报告与选择，拒绝不改日期、RNG 或其他规范字段。模拟 C-69/C-99 与完整应用 C-69 定向测试覆盖拒绝、有效往返和失败载入不替换当前局。

34→35 迁移对城市注入零疲劳/零恢复进度；既有 campaign 使用非冬季快照并以迁移时现存兵力重设撤退评估基线；既有 siege 使用非冬季启动/入围城快照、迁移时现存兵力撤退基线、零挫折和空消费键；待决选择为 `null`。不得按迁移日期推断历史季节状态、出发兵力、疲劳或关键节点处置；迁移不重算 campaign 粮草或剩余行军天数。`tests/liubiao196.test.ts` 的 C-89 覆盖保留在途实体、非冬季安全快照、无追溯成本/延误及跨存读档；季节快照不必与历史启动/入围城日期一致。v36 原生存档缺任一字段或含非法值时整档拒绝。

待决 `reasons`、消费键 `reason` 和通知 `siegeDecision.reasons` 的每个原因值先校验为实际字符串且属于上述枚举，再进行去重和完整集合比较；不得通过 `String(...)` 或数组连接把嵌套数组、对象或其他非字符串转换为合法原因。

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

- **已批准墓碑规格的读档门槛（待实现）：**`spec/extinct-faction-id-tombstones.md`（2026-12-17 用户裁决 B）规定墓碑落地时 `version` 升至 `37`，顶层新增 `retiredFactionIds`，读档只接受 `37` 及以后，`v4`–`v36` 旧档整档拒绝、不迁移、不补历史。实现落地前当前行为仍为 `36` 与 `4–36`；本节及 §6 各历史条目中的“读档接受 4–N”均为其修订时点口径，不构成该门槛落地后的读档范围。
- 每次状态结构变更必须递增 `version`。
- 每个版本迁移器只负责 `N -> N+1`，按序串联，不允许跨版本“猜测补齐”。
- 迁移器不得修改行为语义，只允许结构重排、字段重命名、明确默认值注入。
- 无法安全迁移时必须拒绝加载，并给出可操作错误信息。
- `19 -> 20` 迁移（分兵种守军切片，`spec/campaign-garrison-by-troop.md` §9）：`version` 由 19 升 20，读档接受 4–20；旧 `cities[].movableGarrison` 合计与 `transfers[].troops` 合计全量注入 `infantry`，`cavalry` / `navy` 置 0；4–18 先经既有链升 19 再升 20；迁移后重跑完整加载校验，非法存档整档拒绝且当前状态不变。**行为非零变化声明**：旧存档不区分兵种，已征募骑兵的语义被注入步兵，后续可编组兵种分布改变，MUST NOT 报告为零行为变化；此变化按「明确默认值注入」落地，与「迁移器不得修改行为语义」的张力见 `spec/campaign-garrison-by-troop.md` §14 Q3（知悉项，不阻断）。
- `20 -> 21` 迁移（训练度单一垂直切片，`spec/training-degree-implementation.md` §5 FR-6）：`version` 由 20 升 21，读档接受 4–21；旧档注入 `cities[].training: 50`（中性基准、零战力回归）、`cities[].civicWorks: {}`（冷却视为届满）、在途 `campaigns[].trainingAtLaunch: 50`，MUST NOT 猜测历史训练值；4–18 先经既有链升 19→20 再升 21；迁移后重跑完整加载校验（`training` / `trainingAtLaunch` 为 `0..100` 整数、`civicWorks.lastTrainDate` 为合法日期、引用闭包、确定性）；`version: 21` 存档缺 `training` / `civicWorks` / `trainingAtLaunch` 任一字段 MUST NOT 静默补齐，整档拒绝且当前状态不变；迁移 MUST NOT 消耗 RNG、MUST NOT 改写 `log` / `notifications`。三个训练字段数值状态为 `[状态: 推断]`（用户 2026-11-15 授权合理推断，非来源核验通过、非用户明确确认，独立依据与局限见 `docs/tasks/18` §2.4）。


- `21 -> 22` 迁移（商业 / 农业发展）：`version` 由 21 升 22，读档接受 4–22；v4–v21 每个迁移路径对每个城市注入 `agriculture: 0` 与 `cityWorks: {}`，其中 4–18 仍按原顺序经过既有迁移链和扩城迁移；不得跳过或重写既有迁移语义。v22 缺少 `agriculture` / `cityWorks`、农业等级非整数或越界、冷却日期非法或晚于当前日期 MUST 整档拒绝；历史 `land` 非负整数范围不收紧。迁移与加载 MUST 保持其他数据、RNG、日志和通知不变；存读档及城市易主 MUST 保留发展冷却。
- `22 -> 23` 迁移（最小俘虏字段与无所属人物表达，批准规格 `spec/diplomacy-remaining-gaps-21-07-to-21-10.md` §数据契约与迁移）：`version` 由 22 升 23，读档接受 4–23；对每名既存人物显式注入 `captive: null`，保留其余字段、顺序与状态，MUST NOT 推断旧档俘虏/浪人身份；v4–v22 全部既有链完成后再执行本迁移，不得跳过或重写旧迁移语义。v23 原生存档缺 `captive`、非法/悬挂的捕获势力、捕获城市或日期引用、未来日期、`captive.cityId` 与人物驻地不一致、非法非空 `factionId` 引用，或 `factionId: null` 身兼官职/势力君主/在途人物调动/出征主副将引用 MUST 整档拒绝；合法的空 `factionId` 只用于无所属人物。迁移后及每次加载重跑完整 v23 校验，拒绝保持当前状态不变且不得部分载入。迁移与加载 MUST NOT 改变 RNG、日志、通知、情报报告、资源或既有行为数据。本切片仅为基础设施，不实现任何玩法消费（撤离、俘虏动作、身份推导/权限、六类提议、停战、赠礼/劝降/借兵/断交与 UI 浪人显示均不在范围）。
- `23 -> 24` 迁移（主动谍报，批准规格 `spec/active-scouting.md`）：`version` 由 23 升 24，读档接受 4–24；对 `saveVersion < 24` 显式注入 `scoutedRoads: []`，保留其余字段、顺序与状态，MUST NOT 推断旧档的谍报历史；v4–v23 全部既有链完成后再执行本迁移，不得跳过或重写旧迁移语义。v24 原生存档缺 `scoutedRoads`、非法势力/城市引用、端点非字典序或相等、`days` 非正整数或与 `liubiao196Roads` 权威天数不一致、`observedDate` 非法或晚于当前日期、键 `(observerFactionId, fromCityId, toCityId)` 重复或未排序 MUST 整档拒绝；情报报告 `source` 白名单扩为 `['own-city','adjacent-city','person-location','scouted']`。迁移与加载 MUST NOT 改变 RNG、日期、日志、通知、资源或既有行为数据；拒绝时保持当前状态不变。
- `24 -> 25` 迁移（城市发展方向）：`version` 由 24 升 25，读档接受 4–25；对每座城市显式注入 `developmentFocus: null`，保留其他字段、数组顺序与规范状态，MUST NOT 推断旧档方向；v4–v23 先经既有迁移链升至 v24，再执行本迁移。v25 原生存档缺少 `developmentFocus` 或其值不是 `null`、`'commerce'`、`'agriculture'` 时 MUST 整档拒绝。迁移与加载 MUST NOT 改变 RNG、日期、日志、通知、资源、城市商业 / 农业等级或工程冷却；迁移失败时当前状态 MUST 保持不变。
- `25 -> 26` 迁移（停战协议，批准规格 `spec/truce-21-09.md`，D5 日期口径）：`version` 由 25 升 26，读档接受 4–26；对 `saveVersion < 26` 显式注入顶层 `truces: []`，保留其他字段、数组顺序与规范状态，MUST NOT 推断旧档历史停战；v4–v24 先经完整既有链升 25 再执行本步，MUST NOT 跳过或重写旧迁移。`saveVersion < 18` 的最终迁移分支写 `version: 26`。v26 原生存档缺 `truces`、`truces` 非数组、非法 / 悬挂势力引用、端点相等或非字典序、`expiresDate ≠ effectiveDate + 60`、失效日不严格晚于当前日期、`remainingDays` 与失效日不一致、归零残留或同一对重复记录 MUST 整档拒绝且当前状态不变；校验独立于 `treaties`，永久条约与停战可共存。迁移与加载 MUST NOT 改变 RNG、日期、日志、通知、资源、提议、条约、情报与既有行为数据。D5：失效日按 §7:64 公式，`196-01-08 + 60 = 196-03-08`（196 闰年）；`05_diplomacy.md` §12 用例 8 原写的 `196-03-09` 是验收示例笔误，已于 2026-12-17 文档修订改为 `196-03-08`，本迁移口径不变。

- `26 -> 27` 迁移（劝降 / 借兵回应、结算与冷却，批准规格 `spec/submission-aid-diplomacy-21-08-10.md`，SHA 初版 `79949ba3…c1656`，D10 修订后 `3b0f3264…86ff3c4`，D1/D2/D10/D11）：`version` 由 26 升 27，读档接受 `4–27`；对 `saveVersion < 27` 显式注入顶层 `diplomacyCooldowns: []`，不推断历史冷却；v4–v26 先经完整既有链（含 25→26 的 `truces: []`）再执行本步，MUST NOT 跳过或重写旧迁移；`saveVersion < 18` 的最终迁移分支写 `version: 27`。v27 原生存档缺字段、非数组、非法/悬挂势力引用、端点相等或非字典序、非法动作、非空 `treatyKinds`（submission/aid）、非法/未来日期、重复键、数组未按势力对+动作排序 MUST 整档拒绝且当前状态不变。迁移与加载 MUST NOT 改 RNG、日期、日志、通知、资源、城市、人物、提议、条约、停战与情报。读档不重置行动限制；截止日与剩余天数从持久化 `lastUsedDate` 派生，拒绝以拒绝日为起点、成功以结果日为起点。
- `27 -> 28` 迁移（21.02 民生）：`version` 由 27 升 28，读档接受 `4–28`；对 `saveVersion < 28` 的每座城市显式注入 `welfare: 0`，不推断历史民生值；v4–v27 先经完整既有链（含 4–18 扩城迁移及 26→27 的 `diplomacyCooldowns`）再执行本步，MUST NOT 跳过或重写既有迁移；`saveVersion < 18` 的最终迁移分支写 `version: 28`。v28 原生存档缺 `welfare`、非整数/非有限/超出 `-40..30` MUST 整档拒绝，既有 `civicWorks` 三项冷却日期校验保持不变。迁移不得改 RNG、日期、日志、通知、资源、情报、其他城市字段或既有冷却；迁移后重跑完整校验，失败保持当前状态不变。


- `28 -> 29` 迁移（安民合并，批准规格 `spec/civic-appease-merge.md`）：`version` 由 28 升 29，读档接受 `4–29`；对每座 `saveVersion < 29` 城市取旧 `lastPacifyDate` 与 `lastRelieveDate` 中按日期序数较晚者写入唯一 `lastPacifyDate`，并删除 `lastRelieveDate`；其余字段、数组顺序、RNG、日志、通知、资源与既有冷却不变。v4–v27 先经完整既有链（含 27→28 的 `welfare: 0`）再执行本步，MUST NOT 跳过或重写既有迁移；`saveVersion < 18` 的最终迁移分支写 `version: 29`。迁移后重跑完整加载校验，v29 原生存档含 `lastRelieveDate`、非法日期或晚于当前日期、非法 `welfare` MUST 整档拒绝且当前状态不变。取较晚冷却改变旧档安民重新可用日，属按用户明确要求与 19→20 先例显式声明的非零行为变化。
- `29 -> 30` 迁移（固定玩家势力与终局状态）：`version` 由 29 升 30，读档接受 4–30；每个旧档 MUST 读取 `playerPersonId`，只在其指向存活人物、人物当前 `factionId` 非空且引用现存势力时，将该值映射为 `playerFactionId`。人物缺失、已故、无所属或势力引用非法时 MUST 拒绝整档，报告具体原因，MUST NOT 部分载入、清理数据或猜测其他势力。所有旧版本 MUST 先逐级经过完整既有迁移链到 v29，再执行映射。
- v29→v30 映射后，MUST 以 `playerFactionId` 的当前城市归属设置 `gameOutcome`：该势力城市数为 0 时为 `{ result: 'defeat', reason: 'last-city-lost', date: 当前存档日期 }`；城市数大于 0 时为 `null`。v30 原生档 MUST 含合法 `playerFactionId` 和 `gameOutcome`；终局日期 MUST 合法且不晚于当前日期；失败档的玩家势力 MUST 无城市。非法字段、悬挂势力引用或终局与城市归属矛盾时 MUST 整档拒绝。
- 历史迁移方案曾要求删除 `playerPersonId`、玩家个人 `ambition` 与 `personActionCooldowns`；29→30 的实际迁移未删除这三个 schema 字段，而是按 §6.11 保留兼容形状并停止将其用于玩家个人玩法。旧 NPC 君主野望记录 MUST 归入 `rulerAmbitions`，且不得因旧玩家身份重复。玩家人物专属野望、赎金、重病、死亡与接替待处理通知 MUST NOT 继续作为玩家通知呈现；迁移 MUST 保留日期、RNG、城市、势力、人物、资源、在途行动、NPC 俘虏处置状态与现有合法 NPC 野望记录。失败终局档 MUST 保存/载入稳定且 MUST NOT 恢复推进。
- `30 -> 31` 迁移（M-02 战斗与补给状态）：`version` 由 30 升 31，读档接受 4–31；对 `saveVersion < 31` 显式注入顶层 `sieges: []`，并对每条在途 `campaigns` 注入 `morale: 70`、`supplyStatus: 'carried'`、`launchDate = 当前存档日期`，MUST NOT 从历史存档推断未记录的战斗状态。v4–v29 仍先逐级完成既有链，再执行 29→30 与 30→31；v31 原生档缺 `sieges`，或在途出征缺 `morale` / `supplyStatus` / `launchDate`、围城记录非法或引用悬挂时 MUST 整档拒绝且当前状态不变。迁移与加载 MUST NOT 改 RNG、日期、日志、通知、资源、城市、人物、提议、条约、停战、冷却与情报；结果见 §6.12。
- 任一迁移失败时当前游戏状态 MUST 保持不变；迁移 MUST NOT 修改源存档字符串。字段校验与迁移成功/失败行为见 `rules/01_time.md` §8 与 `rules/10_identity.md` §5。

**验证型收口增补（21.05/21.06 资格联动）：** 现行版本整档校验与 serialize → deserialize 往返已对被俘拒绝、例外命令与野望跳过/恢复结果逐字段验证；资格联动维度已由新框架验证闭合。零 schema/version/migration/通知 kind/eventType 变化，本轮不新增版本表条目、不写死历史版本号；整条任务仍为部分完成，越界缺口归属 `docs/rules/08_character.md` §5 / `21.17`，仅登记不修。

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

### 6.4 变更记录（22→23 俘虏字段与无所属人物基础设施切片）

- 变更字段：`Person.captive`（`{ byFactionId; cityId; sinceDate } | null`，显式必填）、`Person.factionId` 由 `string` 扩为 `string | null`；`version` 22→23，读档接受 4–23。六类提议、停战、冷却与赠礼/劝降/借兵/断交等结构不在本切片范围。
- 不变量影响：新增「`captive` 必须显式存在且为 null 或合法对象」「捕获势力/捕获城市/日期引用闭包且日期不晚于当前日」「俘虏驻地等于 `captive.cityId`」「`factionId: null` 仅用于无所属人物、`office` 为 `none`，且不得作为势力君主/太守/在途人物调动/出征主副将引用」「非空 `factionId` 必须引用现存势力」；拒绝保持资源、RNG、日志、通知、情报与既有行为数据不变；MUST NOT 把缺少字段当作未被俘的资格校验完成。
- 迁移方案：22→23 显式注入 `captive: null`，4–22 先经既有链再注入；迁移后重跑完整 v23 校验；v23 缺字段或非法值整档拒绝且当前状态不变；不推断旧档身份，不存在自动回滚写回。
- 测试覆盖：v22/v21/v4 迁移成功、v23 原生档往返、合法 `factionId: null` 往返、缺 `captive` / 非法 captive 引用与日期 / 未来日期 / 驻地不一致 / 非法非空 `factionId` / null 身兼引用整档拒绝、RNG/日期/日志/通知/情报/资源不变与既有命令结果回归；入口 `tests/liubiao196.test.ts` 的「v23 基础设施 TC-1~TC-6」。本切片仅为基础设施，MUST NOT 据此标 `21.13` / `21.06` / `21.05` §5.2 或剩余外交子任务完成。
- 后续消费登记（21.05 §5.2 战斗占领撤离切片）：批准规格 `spec/city-fall-evacuation-21-05.md` 仅消费上述 v23 既有字段——撤离有目的地时只写 `cityId`（`factionId` / `office` / `captive` 保持原值），无城/不可达时写 `factionId=null`、`office='none'`、`captive` 保持显式 `null`，并最小化清空指向浪人的 `Faction.rulerPersonId` / `designatedHeirPersonId`、移除 `personTransfers` 与以其为持有者的活动野望；`playerPersonId` 与状态身份不变。**零新增字段、零 version 变更、零迁移变更、零加载校验结构变更**，v23 整档校验保持原样。
- 后续消费登记（21.05 §5.2 事件归属变化撤离切片）：批准规格 `spec/event-city-transfer-evacuation-21-05.md` 仅消费现行 v24 既有字段 `Person.factionId` / `office` / `cityId` / `captive`——`zhang-xiu-submits-199` 与 `sun-quan-takes-jiangxia-208` 在 `updateAdditionalHistoricalEvents` 同一步以归属写入前原势力为基准调用 G9 helper：有目的地时只写 `cityId`，无城/不可达时写 `factionId=null`、`office='none'`、`captive` 保持显式 `null`，并复用 `clearFactionlessReferences` 满足引用闭包；张绣事件「部众转入曹操」条款排除撤离者（规则优先）。**零新增 state 字段、零 version 变更（保持 24）、零迁移变更、零加载校验结构变更**，v24 整档校验保持原样。
- 后续消费登记（21.06 §5.3 被俘判定 + 释放 + 30 日届满切片）：批准规格 `spec/captive-detention-21-06.md` 同样仅消费上述 v23 既有字段——被俘时写 `captive={ byFactionId; cityId; sinceDate }`、`office='none'`、`factionId` 保持原势力、`cityId` 为俘获城；届满一般释放与死亡时清 `captive=null`、按 §5.2 目的地口径迁回或转浪人并复用 `clearFactionlessReferences`；被俘期间仅在太守/继承人/接替/顾问候选等可达选择点追加 `captive !== null` 排除。**零新增字段、零 version 变更、零迁移变更、零加载校验结构变更**，v23 整档校验保持原样；登用/处斩/索赎与 NPC 俘玩家专门分支不在本切片。
- 后续消费登记（21.06 §5.3:142 索赎单一处置切片）：批准规格 `spec/ransom-captive-21-06.md` 仅扩展 `Liubiao196Command` 联合类型（命令层，非 state schema），消费 `Person.captive` / `Person.charisma` / `Person.factionId` 与双方 `Faction.resources.gold`——成功后原势力扣款、俘获方等额入账，被俘者按 G10 释放核心清 `captive=null` 并迁往 §5.2 目的地（无城/不可达转浪人并复用 `clearFactionlessReferences`），只追加一条索赎 log 与一条复用 `'release'` 的人物记忆。**零新增 state 字段、零 version 变更（保持 23）、零迁移变更、零加载校验结构变更**；`captive.cityId` / `sinceDate` 引用合法性仍按 v23 既有约束校验，索赎结果通过整档往返；登用/处斩与 NPC 俘玩家专门分支仍待。
- 后续消费登记（21.06 §5.3:140 登用单一处置切片）：批准规格 `spec/draft-captive-21-06.md` 仅扩展 `Liubiao196Command` 联合类型（命令层，非 state schema），消费 v23 既有 `Person.captive` / `factionId` / `loyalty` / `office` / `cityId` 与 `PersonRelation.favor`，并写旧势力 `rulerPersonId`/`designatedHeirPersonId`、顶层 `designatedHeirPersonId`、`personTransfers`、`rulerAmbitions` 为 null/移除指向被登用者的记录（在途出征主副将引用按 §5 停止并报告）。成功写 `factionId=俘获方`、`loyalty=60`、`office='none'`、`cityId` 保持俘获城、`captive=null`、`status` 不变，指定关系 `favor −40`（trust 不变、clamp 0–100），只追加一条登用 log 与一条复用 `'recruitment'` 的人物记忆，不新增 eventType/通知 kind。**零新增 state 字段、零 version 变更（保持 23）、零迁移变更、零加载校验结构变更**；`captive.cityId` / `sinceDate` 引用合法性仍按 v23 既有约束校验，登用结果通过整档往返；处斩与 NPC 俘玩家专门分支仍待。
- 后续消费登记（21.06 §5.3:141 处斩单一处置切片）：批准规格 `spec/execute-captive-21-06.md` 仅扩展 `Liubiao196Command` 联合类型（命令层，非 state schema），消费 v23 既有 `Person.captive` / `Person.status` / `Person.deathDate` / `Person.factionId` / `PersonRelation.favor` 与 `rulerAmbitions`——以 `deathDate`=当日标记后复用既有 `resolvePersonDeaths` 完成死亡收尾与 §6 继承（不新增 `deathReason`、不写 `deathYear`、不改玩家接替），原势力其余存活人物对俘获方君主 `favor −10`（trust 不变、clamp 0–100，与继位忠诚 −10 独立），显式移除指向被处斩者的 `rulerAmbitions`（君主处斩且新君主无活动野望时沿用原记录改挂新君主以满足整档校验，不耗 RNG/不新增字段），在途出征主副将引用按 §5 停止并报告。只追加一条处斩 log 与一条复用 `execution` 的人物记忆（importance 2），不新增 eventType/通知 kind。**零新增 state 字段、零 version 变更、零迁移变更、零加载校验结构变更**；处斩结果通过整档往返；NPC 俘玩家专门分支仍待。
- 后续消费登记（21.06 §5.3:144-145 NPC 俘玩家专门分支）：批准规格 `spec/player-captive-ransom-21-06.md` 仅扩展 `Liubiao196Command` 联合类型（新增无参 `pay-ransom`，命令层，非 state schema）。现行版本（version = 24）下消费既有 `Person.captive` / `Person.charisma` / `Person.factionId` / `PersonRelation.favor` / `Faction.resources.gold` 与既有通知 `pause` 字段：缴纳赎金由原势力 `−charisma×20`、俘获方不入账，复用 `releaseCaptiveCore` 写 `captive=null`/`cityId` 目的地（无城转浪人），移除既有 `person-event` 被俘暂停通知；届满分叉按 `gold ≥ charisma×10` 复用 G11 索赎核心或 G17 处斩核心（死亡与 §6 继承由既有 `resolvePersonDeaths` 承担，§7 `succession-choice` 通知属既有流程，本切片不直接改写 `playerPersonId`）。只追加对应分支的一条 log 与一条复用 `release` / `execution` 的人物记忆，不新增 eventType、不新增通知 kind/字段。**零新增 state 字段、零 version 变更（现行 24）、零迁移变更、零加载校验结构变更**；结果通过现行整档校验；全面资格联动（21.13/21.17/21.18）与俘虏事件记忆（21.20）仍待。

### 6.5 变更记录（23→24 主动谍报切片，G13 / Increment-16）

- 变更字段：`Liubiao196State.scoutedRoads`（`ScoutedRoad[]`，显式必填，初值 `[]`）、`Liubiao196IntelligenceReport.source` 联合新增 `'scouted'`；`version` 23→24，读档接受 4–24；新增 `scout-faction` 命令（命令层）与 `getLiubiao196ScoutPreview` / `getLiubiao196ScoutedRoadsForObserver` 派生入口（无持久化时效枚举）。
- 不变量影响：道路记录引用闭包与端点字典序、`days` 与权威道路表一致且为正整数、`observedDate` 合法且不晚于当前日期、键 `(observerFactionId, fromCityId, toCityId)` 唯一且按观察者/from/to 排序；情报来源白名单扩为 `['own-city','adjacent-city','person-location','scouted']`。成功只改 `intelligenceReports` / `scoutedRoads` / `log`，失败原子拒绝且深度不变，不改 date/RNG/资源/城市/人物/势力/通知/记忆。
- 迁移方案：23→24 显式注入 `scoutedRoads: []`，4–23 先经既有链再注入；迁移后重跑完整 v24 校验；v24 缺字段或非法值整档拒绝且当前状态不变；MUST NOT 推断旧档谍报历史。
- 测试覆盖：`tests/liubiao196.test.ts` G13 TC-1–TC-8、TC-10 与 `tests/liubiao196-ui.test.tsx` G13 TC-9；v23→v24 迁移、v24 往返与非法数据拒绝、接壤/拒绝/可见城市不覆盖/道路写入排序时效、原子/确定性/只读、UI 预览/按钮/来源标签/道路列表。本切片 MUST NOT 据此标 `21.11` / `21.13` / `21.19` / `21.21` / `21.22` 或其它未完成缺口完成。

### 6.6 变更记录（24→25 太守城市自动发展方向）

- 变更字段：`City.developmentFocus`（`'commerce' | 'agriculture' | null`，v25 必填）；`Liubiao196State.version` 由 24 升 25。
- 不变量影响：每城仅有一个方向值；方向随保存 / 读档保留，更换太守不重置，城市易主重置为空；商业 / 农业等级与 `cityWorks` 冷却仍随城保留。
- 迁移方案：24→25 为每座旧城显式注入 `developmentFocus: null`；v4–v23 先逐级迁移至 v24 后再执行。迁移与加载完整校验；缺字段、非法方向或迁移失败时整档拒绝且当前状态不变，不推断旧方向，亦不改 RNG、日期、资源、日志、通知、等级或冷却。
- 测试覆盖：`tests/liubiao196.test.ts` 覆盖 v4–v24 迁移、v25 往返、缺失 / 非法字段拒绝及易主清除；其“city development focus is permission-checked persistent direction state” 用例明确验证非空方向在太守替换后保留、未授权的设置与清除均原子拒绝、合格在任太守城市的商业与农业直接命令均原子拒绝。月度自动发展跳过用例覆盖空方向、无在任太守、商业 / 农业等级封顶及两项各自的冷却，并以无方向的匹配结算结果比较完整规范状态；方向设置、自动发展与 UI 命令边界另由 `tests/liubiao196-ui.test.tsx` 及 `e2e/mvp.spec.ts` 覆盖。

### 6.7 变更记录（25→26 停战协议切片）

- 变更字段：新增顶层 `truces`（`Truce[]`，显式必填，初值 `[]`），每条含 `factionAId` / `factionBId` / `effectiveDate` / `expiresDate` / `remainingDays`；`Liubiao196State.version` 由 25 升 26；`Treaty.kind` 仍三类，`Proposal.action` 仍六类，均不新增枚举值。
- 不变量影响：同一对势力至多一条未到期停战；`expiresDate = effectiveDate + 60 日`（D5 公式口径）；有效停战 `remainingDays = expiresDate - 当前日期` 且 `>= 1`；每日结算第 1 步递减并在失效日移除、只写一条失效日志且不产生通知 / 暂停；停战与永久条约分离且可共存；玩家出征与 NPC 选敌均排除停战对方，调兵 / 第三方出征 / 外交提议不受影响。
- 迁移方案：25→26 对所有 `saveVersion < 26` 旧档注入 `truces: []`，v4–v25 先经完整既有链升 25 再执行；迁移后重跑完整 v26 校验，缺字段或非法记录整档拒绝且当前状态不变，不推断历史停战，亦不改 RNG、日期、日志、通知、资源、提议、条约与情报。
- 测试覆盖：`tests/liubiao196.test.ts` 21.09 TC-1–TC-11 覆盖迁移 / 整档校验 / 发起去重 / 第 7 日生成 / 接受判定 / 递减失效 / 出征原子拒绝 / 四处 NPC 选敌 / 存读往返 / 分离边界 / 无存活接受方；`tests/liubiao196-ui.test.tsx` TC-12 覆盖外交文书分组与剩余天数显示；`e2e/mvp.spec.ts` 覆盖 UI 发起→第 7 日生效→文书显示。60 日以单一带类型常量承载，属 `docs/tasks/18` 差异延续，MUST NOT 宣称文档读取 / 生成入口已具备。

### 6.8 变更记录（26→27 劝降 / 借兵切片 A）

- 变更字段：新增顶层 `diplomacyCooldowns`（`DiplomacyCooldown[]`，显式必填，初值 `[]`），每条含字典序势力对、`action`（本切片仅 `submission` / `aid`）、`treatyKinds`（恒 `[]`）、`lastUsedDate`；`Liubiao196State.version` 由 26 升 27；`Proposal.action` 六类、`Treaty.kind` 三类均不变。
- 不变量影响：同一对势力同一动作至多一条冷却；截止日 = `lastUsedDate + 30` 派生，`date >= 截止日` 恢复资格（D1，发起与只读预览同判据）；拒绝以拒绝日、借兵成功以结果日为起点；劝降成功后目标势力消亡、其 ID 不再作为活动引用（D7，含其提议记录），但 `truces` 按规则保留继续递减；借兵双向库存转移且接受方非负、不生成条约；所有结果恰一条 `pause=true` 的回应通知（D4）。
- 迁移方案：26→27 对所有 `saveVersion < 27` 旧档注入 `diplomacyCooldowns: []`，v4–v26 先经完整既有链升 26 再执行；迁移后重跑完整 v27 校验，缺字段或非法记录整档拒绝且当前状态不变，不推断历史冷却，亦不改 RNG、日期、日志、通知、资源、城市、人物、提议、条约、停战与情报。
- 测试覆盖：`tests/liubiao196.test.ts` A-TC-1–A-TC-20 覆盖 v27 迁移 / 整档校验 / 第 7 日判定（好感、条件 2、无城、第三方结盟、共同拒绝）/ 发起前置 / 拒绝后果 / 劝降并入与引用清理 / 被俘例外 / 借兵转移 / 冷却跨档 / 原子性与通知；`tests/liubiao196-ui.test.tsx` A-TC-21 覆盖禁用原因派生与文书剩余显示；`e2e/mvp.spec.ts` A-TC-22 覆盖 UI 发起→第 7 日结果→文书冷却→存读档后仍受限。本切片数值全部来自权威规则、以单一带类型常量承载，属 `docs/tasks/18` 差异延续；D3 生成器义务归切片 B，MUST NOT 宣称整条完成或赠礼 / 断交已实现。
- **D10 修订说明（Orchestrator 修订后裁定，追加不覆盖上文）：**上文「`truces` 按规则保留继续递减」现按 D10 收窄——`05_diplomacy.md:88`「停战不解除、继续递减」以停战双方均存续为前提；劝降使目标势力消亡且其 ID 不复用（D7）时，涉及该消亡势力的 `truces` 记录 MUST 随永久条约一并移除，否则 v27 整档校验（`factionIds.has(truce.factionAId/BId)`）会拒绝含悬挂引用的存档。仅移除指向消亡势力的停战，不涉及第三方的停战保留并继续递减（`mergeSubmissionState` 的 `truces` 过滤）。回归测试 `tests/liubiao196.test.ts` A-TC-23/AC-21 锁定该清理与整档往返。
- **D11 修订说明（Orchestrator 确认）：**劝降成功时目标势力已消亡、ID 不复用（D7），故成功 MUST NOT 写冷却（写则以消亡 ID 为悬挂引用且再发起无对象），属 D7 引用闭包推论而非规则豁免；劝降被拒、借兵成功 / 被拒均按 D1/D2 写冷却。

**21.05/21.06 被俘全面资格联动增补（不覆盖上文历史口径）：**批准规格 `spec/captive-command-guard-21-05-06.md` 只消费既有 `Person.captive`、命令字段与身份/野望结构：公开 `applyLiubiao196Command` 入口按被俘态拒绝无专用守卫的玩家面向命令，`advanceDay` 用起始快照令 `settleDailyAmbitions` 跳过被俘持有者的达成/失效判定；`version` 仍为 27，读档仍为 4–27，`captive` 约束、`rulerAmbitions` / `ambitionHistory` 形状、迁移链与整档校验结构均不变，不新增通知 kind、eventType、字段或枚举值。UI 层统一禁用提示与俘虏事件记忆分别归 `21.13`/`tasks/20` 与 `21.20`，本增补不宣称整条规则完成。上文冷却口径据此理解。

**21.10 切片 B 增补（追加不覆盖上文历史口径）：**批准规格 `spec/gift-break-diplomacy-21-10-b.md` 把 `diplomacyCooldowns.action` 的四个预留值域全部落地：`gift` 与 `submission` / `aid` 一样 `treatyKinds` 恒空；`break-treaty` 必须含至少一类实际被解除的永久条约（`peace` / `alliance` / `marriage`，去重），空或重复 `treatyKinds` 与未来日期、悬挂势力引用、重复键一样整档拒绝。截止日仍由 `lastUsedDate + 30` 派生、不另存字段；`break-treaty` 冷却按 `treatyKinds` 冻结对应永久提议的再发起。赠礼保护期方向由玩家固定身份 `liu-biao` 派生，不新增方向或期限字段。`version` 仍为 27，读档仍为 4–27，迁移链与整档校验结构不变；本增补不宣称整条 `21.10` 或 `docs/tasks/18` 完成。

### 6.9 变更记录（27→28 民生切片 21.02）

- 变更字段：每个 `City` 新增必需整数 `welfare`（`-40..30`，新局初值 0）；`Liubiao196State.version` 由 27 升 28；复用既有 `civicWorks.lastPacifyDate` / `lastRelieveDate` / `lastLevyDate`，不新增冷却字段或城市治安副本。
- 不变量影响：严格校验 `welfare`；治安仅由 `getLiubiao196CityPublicOrder` 派生并纳入 `welfare`，人口增长及既有消费者共用该结果；民生行动只改变规则列明资源、`welfare`、相应日期与一条日志，不耗天/RNG、不新增通知/战报。城市易主保留 `welfare` 与三项民生冷却。
- 迁移方案：27→28 对所有 `saveVersion < 28` 城市显式注入 `welfare: 0`，完整既有链后迁移；v28 缺字段或非整数/非有限/越界整档拒绝；既有冷却与其他状态不变。
- NPC 范围：仅训练条件不成立且治安低于规则阈值、民生低于上限时尝试一次 NPC 安抚；训练优先；月度征募及训练/民生 pass 共用完整城市优先级。其他 NPC 决策不变，`R-NPC-001` 不因此闭合。
- 参数来源：单一带类型手写常量 `liubiao196CivicParams` 供模拟与 UI 共用，数值权威为 `rules/03_economy.md` §3、§9 明文；无文档读取/生成入口，属 `docs/tasks/18` §2.4.18 登记的既有差异延续。
- 测试覆盖：模拟 `tests/liubiao196.test.ts`（CIV 场景：命令/原子拒绝、冷却、边界、权限、迁移与 NPC 排序/分支）、UI `tests/liubiao196-ui.test.tsx`（三入口/预览/禁用与信息隔离）、`e2e/mvp.spec.ts`（行动及保存读档）。详见 Approved `spec/civil-relief-tax-21-02.md` AC-1–AC-14、B1–B16 与交接矩阵。

### 6.10 变更记录（28→29 安民合并）

- 历史变更（28→29）：`Liubiao196State.version` 由 28 升 29；`civicWorks` 移除 `lastRelieveDate`，当时 `pacify-city` 增加必填 `method: gold | food`，两个旧路径共用 `lastPacifyDate` 与单一冷却；`relieve-city` 命令类型移除。
- 不变量影响：安民与临时征税互不阻塞；成功只写规则列明的 `welfare`、资源、冷却日期与一条日志，不耗天/RNG、不新增通知/战报；城市易主保留 `welfare` 与冷却。
- 迁移方案：28→29 取旧两字段较晚者写入 `lastPacifyDate` 并删除 `lastRelieveDate`，逐级串联不跳步，迁移后重跑完整校验，失败整档拒绝且当前状态不变。取较晚冷却改变旧档安民重新可用日，为显式声明的非零行为变化。
- 历史 NPC 范围（原 28→29 实施记录）：训练条件不成立且治安/民生满足条件时尝试一次安民，旧命令以 `method='gold'` 进入 gold-only 结算；不征税，金钱不足原子跳过。
- 参数来源：现行玩家固定双资源成本与增量、NPC gold-only 成本的数值权威为 `rules/03_economy.md` §9；28→29 时的旧两路径数值仅作为历史记录见 `docs/tasks/18` §2.4.18「参数来源与实现」条末的历史说明，不再出现在 §9。`liubiao196CivicParams` 仍为手写常量、无文档读取/生成入口，属 `docs/tasks/18` §2.4.18 既有差异延续，MUST NOT 宣称全量迁移完成。
- 当前规则行为（后续固定双资源安民）：玩家 `pacify-city` 命令不含路径参数，结算同时扣除规则规定的金钱与粮草并应用原 gold 增量；NPC 仍使用 gold-only 专用分支。成功仍只写既有 `welfare`、资源、`civicWorks.lastPacifyDate` 与一条日志；失败原子拒绝。此行为调整不新增/删除存档字段、不改变 `Liubiao196State.version`、加载校验或迁移链。
- 测试覆盖：原 28→29 合并行为测试见 Approved `spec/civic-appease-merge.md` 与 `spec/civic-appease-merge.checklist.json`；固定双资源后续回归测试见 `tests/liubiao196.test.ts`（C-02、C-03）与 `tests/liubiao196-ui.test.tsx`（C-04，完整应用玩家可见入口）。

### 6.11 变更记录（29→30 固定玩家势力与失败终局）

- 变更字段：新增必需 `playerFactionId` 与 `gameOutcome`；`version` 由 29 升 30，读档接受 4–30。
- 玩家控制锚点：新局 `playerFactionId` 取固定开局势力；该值在本局不变。旧档按旧 `playerPersonId` 指向的存活人物当前有效 `factionId` 映射，人物缺失、已故、无所属或势力引用非法时整档拒绝；映射势力无城时写入失败终局，有城时保持非终局。
- 通知迁移：29→30 移除旧玩家人物专属的野望、病重、死亡、赎金与接替待处理通知，避免其载入后继续作为玩家通知或阻断模拟；有效势力级通知和 NPC 世界动态保留并按 `rules/01_time.md` §7.1 分类。
- 29→30 字段处理：`playerPersonId` 不删除；迁移先用旧档该字段引用的人物当前有效 `factionId` 设置 `playerFactionId`，再将 `playerPersonId` 设为该势力 `rulerPersonId`（仅当该 ID 指向存活人物）；否则回退为旧人物 ID。顶层 `rulerPersonId` 与 `designatedHeirPersonId` 同时从映射势力字段写入，随后执行完整引用校验；字段缺失或引用非法时整档拒绝。若映射势力没有存活君主，旧人物 ID 因此可能继续作为 `playerPersonId`；该字段仍须引用存档中存在的人物，但不决定玩家控制权。`ambition` 不删除；迁移将其覆盖为 `status: 'completed'`、`completedDate` 为迁移时当前日期的 `earn-merit` legacy placeholder，不表示玩家目标或当前 NPC 君主野望（后者由 `rulerAmbitions` 保存）。`personActionCooldowns` 不转换或删除；29→30 原样保留已有集合，v30 仍要求该兼容字段存在，但当前玩家个人行动不消费它。三字段均继续存在于 v30 schema；不得将其描述为迁移删除项。
- 失败状态：`gameOutcome` 为 null 或 `{ result: 'defeat', reason: 'last-city-lost', date }`；失败档日期与当前日期一致，玩家势力无城市。失败后改变该局的命令与推进不改变规范状态；保存/读取和新开局仍可执行。
- 原子终局：城市最后归属转移及其必需后果后立即写入失败状态并停止当日剩余结算；终局档序列化/反序列化稳定保留玩家势力 ID、日期和失败状态，不会恢复模拟。
- 测试覆盖：`tests/player-faction-only.test.ts` 的 C-31–C-35、C-24–C-30、C-47 覆盖命令门禁、往返/迁移/拒绝、转移与终局边界；`tests/player-faction-only-ui.test.tsx` 的 C-44–C-45 覆盖终局与保存/载入可见入口。

### 6.12 变更记录（30→31 战斗与补给状态，M-02）

- 变更字段：新增顶层 `sieges`（`Siege[]`，显式必填，初值 `[]`）；`campaigns` 在 v31 原生档中新增显式 `morale`（整数 `0..100`）、`supplyStatus`（`carried` / `resupplied` / `interrupted` / `starving`）、`launchDate`（合法日期），`food` 明确为携粮余量；`Liubiao196BattleReport` 新增可选 `kind` / `terrain` / `factorDetails` / `siegeDay` / `supplyStatus` / `attackingFactionId` / `defendingFactionId`，旧战报保持缺省。`version` 由 30 升 31，读档接受 4–31。
- 不变量影响：围城记录 ID 唯一且保留来源 `campaignId`，攻守势力存在且不同，城市与人物引用闭包，三兵种非负且合计 `>= 1`，`trainingAtLaunch` / `morale` 在 `0..100`，`supplyStatus` 在四类值域，`startDate` 合法且 `day` 为 `0..29`；在途出征剩余天数仍受道路天数约束。v31 原生档缺新字段或含非法记录整档拒绝，`launch-campaign` 与 `withdraw-siege` 失败时规范状态深度不变；战斗结算不消耗额外 RNG。
- 迁移方案：30→31 对旧档注入 `sieges: []`、在途出征 `morale: 70` / `supplyStatus: 'carried'` / `launchDate = 当前日期`，不推断历史围城、士气、补给或先出发日期；v4–v29 经完整既有链升至 30 后再执行本步。迁移后重跑完整加载校验；失败保持当前状态不变，不存在自动回滚写回。`supplyCut` 仍是派生判据，不单独持久化。
- 测试覆盖：`tests/liubiao196.test.ts` 的 `R5-M02 C-01/C-02/C-03/C-04/C-05/C-09` 与 `C-18 v31 版本常量、序列化与读档范围 4–31` 覆盖遭遇、围城终局、援军、因子、carried/resupplied/starving/interrupted 补给与恢复、v31 原生档往返、旧档迁移、缺字段与非法值拒绝；`tests/liubiao196-ui.test.tsx` 的 `M-02 C-06/C-07/C-08` 覆盖完整应用战前预判、逐项战报与围城撤军。本切片时点的规则-实现差异（守方粮尽、最近补给线与城墙设施日降量）已于 2026-12-12 闭合，当前口径见 §2.12 与 `spec/m02-residual-01-closure.md`，MUST NOT 据本切片宣称整条规则族完成。

### 6.13 变更记录（31→32 世界与终局状态，M-03）

- 变更字段：`version` 由 31 升 32，读档接受 4–32；顶层新增 `wars`、`peaceProposals`、`vassalRelations`、`independenceRequests`、`stageGoals`（详见 §2.14），`gameOutcome` 由仅失败扩展为失败或统一/外交胜利。初始城市目录从 32 城扩为权威 43 城/13 州，势力 24→30、人物 26→32、道路 37→54，目录转写位于 `src/simulation/worldCatalog.ts`。
- 不变量影响：战争/和约/附庸/独立请求引用闭包与状态唯一性按 §2.14 校验；阶段目标由权威目录机械生成且不得带奖励字段；终局档其后所有状态改写命令与时间推进均被拒绝且规范状态不变；v32 原生存档缺少新字段、引用非法或条款越界整档拒绝。
- 迁移方案：31→32 对旧档按 seed 生成权威目录种子并向 `cities` / `factions` / `persons` 补入缺失 ID，不覆盖已有实体字段；注入 `wars: []`、`peaceProposals: []`、`vassalRelations: []`、`independenceRequests: []` 与按权威目录派生的 `stageGoals`，不推断历史战争、和约、附庸或独立过程。v4–v30 经既有链升至 31 后再执行本步，迁移后重跑完整加载校验。
- 测试覆盖：`tests/liubiao196.test.ts` 的 `R5-M03 C-02/C-03/C-04/C-07/C-08/C-10/C-11/C-13/C-14/C-16/C-18/C-20` 覆盖胜利终局、v32 往返与非法拒绝、NPC 提议/回应、情报限制与边境集结、阶段目标、战争和约、附庸、民变目录与确定性；`tests/liubiao196-ui.test.tsx` 的 `R5-M03 C-01/C-05/C-09/C-12/C-15/C-17/C-19` 覆盖完整应用常驻胜利/阶段目标入口、来函回应、战事与和约、独立请求、边境动态与民变二选一。规则-实现边界仍按 `rules/` 正文追踪，不因本切片宣称整条规则族完成。

### 6.14 变更记录（32→33 成长与势力治理状态，M-04）

- 变更字段：`version` 由 32 升 33，读档接受 4–33；顶层新增 `factionMeasures`（每势力声望、稳定度、在研科技与完成级别），每城新增 `facilities` / `facilityProjects`，每人新增 `personality` / `specialty` / `traitSource` / `experience`；通知 kind 增加 `growth-complete`；目录转写位于 `src/simulation/growthCatalog.ts`。
- 不变量影响：声望/稳定度、完成级别、经验与槽位均为严格整数/范围校验；同类设施、在建设施与城市工程互斥；研发单活动项目、原子扣费与固定 90 日完工；低稳定度只放宽既有民变阈值分支；v33 原生存档缺字段、非法值、重复势力条目或越界引用整档拒绝。
- 迁移方案：32→33 对旧档按 seed 生成默认 `factionMeasures`（声望 0、稳定度 60、空研发），对每城注入 `facilities: []` / `facilityProjects: []`，对每人注入 `personality: null` / `specialty: null` / `traitSource: null` / `experience: 0`，不推断历史研发、设施、经验或 `[待确认]` 历史归属。v4–v31 经既有链升至 32 后再执行本步；迁移后重跑完整加载校验，失败保持当前状态不变。
- 测试覆盖：`tests/liubiao196.test.ts` 的 `R5-M04 C-01/C-02/C-04/C-05/C-07/C-08/C-09/C-11/C-13/C-14` 覆盖成长确定性、v33 往返与 v32 迁移、研发/NPC 同轨与声望稳定、设施边界与效果、忠诚叛变；`tests/liubiao196-ui.test.tsx` 的 `R5-M04 C-03/C-06/C-10/C-12/C-14` 覆盖完整应用研发目录与进度/通知/资源反馈、城市设施与特产待确认、人物成长/忠诚预警/赠礼/月初离队结果。该行为 M-04 时点记录；v34 当前口径见 §6.15。

### 6.15 变更记录（33→34 Discovery 推断闭合）

- 变更字段：`version` 由 33 升 34，读档接受 4–34；每城新增 `specialty: { kind: 'gold' | 'food'; bonusPercent: number } | null`；人物 `personality` / `specialty` / `traitSource` 从 M-04 的空占位改为按推断目录注入；逐城特产、逐人个性/特技、水将效果与赠礼忠诚联动在规则和 UI 中标注为 `[状态: 推断]`。目录转写保持于 `src/simulation/growthCatalog.ts`。
- 不变量影响：`specialty.kind` 只允许 `gold` / `food`，`bonusPercent` 为 `0..100` 整数且当前目录值均为 `5`，`null` 表示无加成；人物 traits 必须取合法枚举，且 `traitSource === 'verified'` 当且仅当存在个性或特技；加载校验不强制实体与目录一一对应，合法测试夹具仍可使用目录外 traits。v34 原生存档缺 `specialty`、结构非法、traits 值域非法或 `traitSource` 不一致均整档拒绝。
- 迁移方案：33→34 对旧档按 ID 查推断目录；城市 `specialty` 缺字段或 null 时按目录补入，人物 `personality` 缺字段或 null 时同时补入 `personality` / `specialty` / `traitSource: 'verified'`，未登记实体保持 `null`；已有非 null 值不改写，不推断目录外历史实体。v4–v32 经既有链升至 33 后再执行本步；迁移后重跑完整加载校验，失败保持当前状态不变，不消耗 RNG。
- 结算联动：城市特产对 `kind` 对应的月金或月粮乘 `1 + bonusPercent / 100`，与设施、科技乘数相乘后再取整；水将对主将水军部分战力 ×1.1；`gift-diplomacy` 成功后接受方势力全体存活、非被俘人物忠诚 `+5`（上限 100），原君主好感 `+10` 语义不变。
- 测试覆盖：`tests/liubiao196.test.ts` 的 `R5-DISC-C1` 至 `R5-DISC-C5` 与 `R5-DISC-AC-10` 覆盖开局注入、战斗因子、水将限定、赠礼忠诚、特产收入、v34 往返与迁移、外交胜利可达性；`tests/liubiao196-ui.test.tsx` 的 `R5-DISC-UI` 覆盖完整应用人物、城市与赠礼入口的推断标注。规则权威与推断依据见 `spec/discovery-pending-authority-closure.md`。

### 6.16 变更记录（34→35 Campaign pacing / siege report）

- 变更字段：`version` 由 34 升 35，读档接受 4–35；城市新增疲劳与恢复进度；campaign 新增冬季出征快照、撤退评估基线；siege 新增冬季出征/入围城快照、撤退评估基线、连续挫折计数、关键节点消费键；顶层新增单一 `pendingSiegeDecision`。campaign 数值由权威生成模块 `src/simulation/generated/campaignParameters.ts` 提供，详见 §2.17。
- 不变量影响：城市疲劳范围及恢复进度联动、在途出征 `remainingDays` 至少为 1 且不超过按 launch 快照修正的道路天数、围城快照/消费键/引用和待决选择校验见 §2.17；v35 原生存档缺字段或非法拒绝。
- 迁移方案：34→35 将疲劳与恢复进度初始化为 0；在途 campaign 与 siege 的季节快照设为非冬季，历史实体的撤退基线以迁移时现存兵力建立，不伪称为历史出发兵力；围城连续挫折设 0、消费键设空，待决选择设 `null`。不得倒推旧档历史季节、疲劳、战前兵力、围城关键节点或选择。
- 实现边界（v35 时点记录）：当时顶层 `pendingSiegeDecision` 为单数，后续已由 §6.17 迁移为独立集合；此历史记录不覆盖 v36 当前格式。
- 测试覆盖：v35 时点具名覆盖冬季行军与口粮、攻击方在途/围城补给分离、非冬季行为及守方既有断粮的 `tests/liubiao196.test.ts` C-28–C-35；当前迁移与围城选择测试见 §6.17。不得据单一版本记录宣称 R2 验收完成。

### 6.17 变更记录（35→36 Campaign pacing / siege report）

- 变更字段：`version` 由 35 升 36，读档接受 4–36；顶层 `pendingSiegeDecision: PendingSiegeDecision | null` 替换为 `pendingSiegeDecisions: PendingSiegeDecision[]`，按 `siegeId:siegeDay` 独立唯一；siege 报告通知保存其对应决策引用。
- 不变量影响：每场围城每个已结算轮次至多一项待决选择；各 siege 的原因与消费键分别校验；任何待决选择存在时不推进下一日。围城季节快照只校验布尔类型，不要求与历史 `startDate` 相符，以允许安全迁移旧冬季围城。
- 迁移方案：35→36 要求 v35 输入显式含有 `pendingSiegeDecision`，缺失拒绝；将旧 `null` 迁为空数组、旧单项迁为单元素数组，仅为匹配的旧 siege 报告补齐缺失的决策引用，已有引用仍完整校验；不合并或丢弃选择。更早合法存档先由 34→35 显式注入 `null`，安全非冬季快照默认保留在途实体，不重新计算粮草或剩余行军天数。
- 实现边界：本次实现覆盖多场玩家围城的独立选择、逐项处理与下一日阻塞；NPC 撤围、其余规则覆盖与完整产品验收仍以 Approved R2 checklist 的状态为准。
- 测试覆盖：`tests/liubiao196.test.ts` 的 C-91 覆盖并行选择及存档往返，C-89 覆盖 v34 在途 campaign/siege 迁移与无追溯成本/延误；`tests/liubiao196-ui.test.tsx` 的 C-92 覆盖完整应用逐项显示与处理。
