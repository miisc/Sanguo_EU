# 系统架构

**层级** `implementation/` ｜ **用途** 定义分层、数据流、命令、存档与 Reducer 合约，并标注实现状态 ｜ **读者** 实现者 ｜ **上游** 全部 `rules/` 与 `content/`

## 0. 文档定位

本文以当前代码为准，记录模块边界、状态流转、存档、事件分发与 Reducer 合约。行为判定以 `docs/rules/` 为准，本文不重新定义规则；代码与规则、内容的差异记录在 §6。当前存档版本为 29（读档 4–29）；文中较低版本均为对应切片实施时点的历史口径，不覆盖本句当前口径。

运行链路为 `src/Liubiao196.tsx` 与 `src/simulation/liubiao196.ts`。`gameState.ts` 与 Phase 0 模拟属于历史原型，不在运行链路中。

## 1. 系统架构

Agent capability requests use a separate boundary: the request path is
normalized and authorized first, then the model alias and logical operation
are resolved, then the registered actual tool is called. Startup performs a
capability handshake over the Markdown-loaded mapping rows, registered tools,
and canonical role/path rows. Until it is ready, requests fail closed with
`model tool mapping failed`. `Reviewer` is normalized to `Verifier` only at
the request boundary; mapping configuration is not part of game state.

### 1.3 Capability acceptance matrix

| AC | scenario | named test | assertion |
|---|---|---|---|
| authorization precedes mapping | unauthorized path | MTM-12 authorization-before-mapping | `AUTHORIZATION_DENIED`, zero mapping/tool calls |
| canonical roles and paths | Reviewer and role matrix | MTM-03 / MTM-04 | Reviewer becomes Verifier; read/write rows match |
| no path escape | absolute or parent path | MTM-05 normalized path rejection and unchanged state | rejection and unchanged snapshot |
| exact mapping | six logical operations | MTM-06 logical-to-actual mapping | exact actual tools |
| fail closed | missing/unavailable model tool | MTM-07 / MTM-08 | no default, fallback, or tool call |
| structured failure | mapping failure | MTM-09 mapping error schema | fixed message and configured mappings |
| startup gate | complete/incomplete capability set | MTM-10 / MTM-11 | ready only after handshake; otherwise blocked |
| configuration separation | mapping configuration and game state | MTM-13 implementation documentation sync | mapping is loaded separately and is not stored in saves |

### 1.1 分层

```mermaid
flowchart TB
    UI[React 表现层<br/>Liubiao196.tsx] --> APP[应用层<br/>输入适配 / 时间控制 / 存档槽]
    APP --> RED[模拟核心<br/>命令校验与状态转移]
    RED --> STATE[规范游戏状态<br/>日期 / 城市 / 势力 / 人物 / 军队]
    RED --> DOMAIN[规范状态通知与日志]
    APP --> STORE[持久化适配器<br/>浏览器 localStorage]
    STORE --> APP
    CONTENT[场景内容<br/>初始城市 / 势力 / 人物 / 道路] --> RED
```

各层职责如下：

| 层 | 职责 | 禁止事项 |
|---|---|---|
| 表现层 | 展示快照、收集输入、管理地图缩放、面板选择等纯 UI 状态 | 不直接修改城市、资源、人物或军队数据；不自行实现模拟规则 |
| 应用层 | 将 UI 输入转成命令；驱动日推进；协调载入与保存 | 不复制领域规则；不在渲染帧中产生模拟副作用 |
| 模拟核心 | 校验命令、按固定顺序结算，返回新规范状态（含通知与日志） | 不依赖 React、DOM、localStorage、系统时钟或浏览器随机源 |
| 内容层 | 提供场景初始数据和静态地图关系，并在进入模拟前校验引用 | 不把运行中的可变状态藏在模块级共享对象中 |
| 持久化适配层 | 对存档编码、解码、版本检查及槽位读写 | 不承担状态规则或静默修复非法存档 |

本场景为前端单机应用，无服务端、账号或多人同步层。React 组件直接持有 `Liubiao196State`，用 `applyLiubiao196Command` 转换状态，并通过 `localStorage` 实现三个存档槽。分层不要求一次性拆成更多目录或服务；新增抽象应由真实复用需求驱动。

### 1.2 规范状态与非规范状态

**规范游戏状态**是模拟结果的唯一事实来源。`Liubiao196State` 的完整字段见 §3.1。

以下属于 UI 会话状态，不进入模拟核心：选中的城市/势力、详情面板模式、常驻指令模式、内政/军事动作、待确认目标、当前操作对话框、地图缩放和平移、征兵令与编组草稿、时间运行/倍速，以及界面临时提示。`Liubiao196.tsx` 的 `commandMode` 驱动与地图并列的操作区，`ActionDialog` 复用表单并通过 `docked` 区分操作区和 Portal 快捷弹窗。未确认草稿不提交命令；取消指令与成功读档清理草稿；军事动作切换清理目标并返回当前城编组；势力印章退出指令并显示势力检查器。人物指令复用当前人物所在城的人物与家庭信息，不新增独立人物页。影响模拟规则或需要确认后才能继续的状态 MUST 放入规范状态并通过命令修改，MUST NOT 只留在 React state。

## 2. 数据流

### 2.1 玩家命令

```mermaid
sequenceDiagram
    actor P as 玩家
    participant UI as React UI
    participant APP as 应用层
    participant SIM as 模拟 Reducer
    participant BUS as EventBus
    participant SAVE as 存档适配器
    P->>UI: 输入操作
    UI->>APP: 提交命令
    APP->>SIM: reduce(当前状态, 命令)
    SIM-->>APP: 新状态 + 领域事件
    APP->>APP: 原子提交新状态
    APP-->>BUS: 发布已提交事件
    BUS-->>UI: 刷新提示/通知
    UI-->>P: 展示新状态与结果
    APP->>SAVE: 玩家请求保存时写入状态快照
```

应用层先计算转换结果，前置校验拒绝时显示错误且不提交新状态；合法执行的结果（含规则定义的执行失败）整体原子提交，不能把登用失败、外交被拒或战败当成命令结构错误。UI 只发送公开命令，不先行乐观地改写规范状态。图中 EventBus 与领域事件一环的现状见 §4.3。

城市行动通过 `getLiubiao196CityActionPersons` 共享驻地、势力、年龄、存活、健康和在途筛选（`rules/03_economy.md` §1.1）；在途包含人物调动与出征主副将。征募、太守任命、出征及调兵在命令边界再次校验；`move-garrison` 命令新增必填 `officerId`，只用于发起时校验，不写入在途调兵实体。全境征募逐城校验驻将，NPC、临战征募、历史出征和顾问建议使用本城候选。战斗胜利或友军入城后主副将驻地更新为目标城，失利后返回出发城。可调守军与在途调兵已改为步/骑/水军三兵种结构，命令校验与守恒按兵种独立进行；该结构变化与 19→20 显式迁移见 §3.1；训练度单一垂直切片另完成 20→21 显式迁移，城市发展切片完成 21→22 显式迁移，后续切片再完成 22→23、23→24 显式迁移；太守城市自动发展方向切片新增 `City.developmentFocus` 并完成 24→25 显式迁移；21.09 停战切片新增顶层 `truces` 并完成 25→26 显式迁移，21.08/21.10 切片 A 新增顶层 `diplomacyCooldowns` 并完成 26→27 显式迁移；21.02 新增 `City.welfare` 并完成 27→28 显式迁移（见 §3.1、`implementation/03_data_contract.md`），安民合并完成 28→29 显式迁移，当前存档版本为 29。安民与临时征税命令复用本城资格过滤与共同参数/结算；玩家 `pacify-city` 命令无 `method` 参数，固定同时扣除规则规定的金钱与粮草并沿用原 gold 增量；NPC 走 gold-only 专用安民分支，月度征募及训练/民生 pass 共用按来袭敌军数、敌对邻邦数、城市 ID 的完整优先级。

`visit-person`、`recruit-person` 与 `gift-person` 经公开命令入口提交，资格、预览与结果共用模拟规则；UI 人物详情入口仅展示派生预览并派发命令。三行动复用既有 `personActionCooldowns` 状态，不新增字段或迁移。身份行动参数由 `rules/10_identity.md` 唯一机器表经 `scripts/generate-identity-action-params.ts` 生成 `src/simulation/generated/identityActionParams.ts`，模拟与 UI 共用生成结果；生成器接入 `pretest`、`pretypecheck`、`prebuild` 与 `pretest:e2e`。

君主野望在 s196 开局时为玩家君主与各 NPC 君主初始化，并在每日第 12 步判定、发放奖励、记录结果及接续生成；玩家摘要与暂停通知、NPC 天下动态均已接入。被俘暂停的资格联动维度已由新框架验证闭合（仅该维度，见 §5.2），武将/浪人野望仍待 `21.18`，差异见 §6.1。

### 2.2 时间推进

- 时间控制器属于应用层，只决定何时发出 `advance-day`，不决定游戏规则。
- 暂停时不提交推进命令；1×/3× 改变命令发出频率，不改变单次日结算结果。
- 实际运行状态由手动运行意愿、本方阻断通知、指令模式和操作对话框共同决定，不覆盖手动运行意愿或倍速。常驻指令从选城、编组到目标确认均暂停，退出后恢复原状态；城市快捷弹窗编组转入地图选点时关闭弹窗并恢复原运行意愿。外交提议成功后退出操作，由事件通知接续暂停。
- 每个 `advance-day` 的权威结算顺序见 `rules/01_time.md` §4–§5；野望判定见 `rules/09_ambition.md` §3。秋收、月初健康/生育、1 月 1 日教育成长与君主野望第 12 步已接入；情报在规范状态转换后更新，见 `implementation/03_data_contract.md` §2.9–§2.10；本文不另列结算步骤。
- UI 重绘、浏览器帧率和真实时间不得改变模拟结果。固定种子、初始状态和相同命令序列必须产生相同终态。
- 若一次日结算触发需暂停的通知，应用层在提交结果后暂停时间控制器；暂停信号不能依靠 UI 监听时再补做一次模拟结算。

`Liubiao196.tsx` 用定时器定期提交 `advance-day`；模拟核心在 `applyLiubiao196Command` 内推进日期和 RNG。实时控制维持“调度器发命令、模拟器结算”的边界。

### 2.3 加载与保存

保存流程：取得同一时点的规范状态快照 → 序列化 → 写入指定槽位 → 向 UI 报告成功或存储错误。加载流程：读取原始字符串 → 解析和校验版本、字段及实体引用 → 必要时执行显式版本迁移 → 替换当前状态 → 刷新派生视图。无效存档不得部分载入，也不得悄悄回退到初始状态。

城市归属数、选中城市摘要等纯派生值由规范状态计算，不重复持久化。城市人口与情报报告人口加载校验接受非负整数（含 0），拒绝负数、小数和非有限值；失败整档拒绝且不替换当前状态。人口边界没有新增存档字段、版本或迁移；既有迁移链保留人口值并在迁移后执行完整校验。月初人口增长及事件效果不产生负人口，零人口征募命令在计算比例前拒绝，零人口城市的征募预览保持有限值。载入后继续执行相同命令序列，应与不中断运行得到相同状态。

## 3. Save 结构

### 3.1 存档格式

实现将整个 `Liubiao196State` 直接 JSON 序列化，`version` 为 `29`，存储在浏览器三个槽位中；读档接受版本 4–29，旧版本在反序列化时按既有链逐级升级（4–18 先升 19，再由 19→20 至 27→28、28→29 迁移）：`19→20` 将旧 `cities[].movableGarrison` 合计与 `transfers[].troops` 合计全量注入步兵、骑/水军置 0；`20→21` 为旧档注入 `cities[].training: 50`、`cities[].civicWorks: {}`（冷却视为届满）、在途 `campaigns[].trainingAtLaunch: 50`，MUST NOT 猜测历史训练值；每次迁移后重跑完整加载校验，非法存档整档拒绝，`version: 21` 存档缺上述训练字段 MUST NOT 静默补齐；`version: 22` 城市缺 `agriculture` 或 `cityWorks` MUST 拒绝；v4–v21 逐级迁移至 v22 并注入农业 0 / 空 `cityWorks`，v22 冷却日期非法或未来日期拒绝。28→29 迁移对每座 `saveVersion < 29` 城市取旧 `lastPacifyDate` 与 `lastRelieveDate` 中按日期序数较晚者写入唯一 `lastPacifyDate` 并删除 `lastRelieveDate`，旧档两级冷却取较晚者改变安民重新可用日（非零行为变化声明）；v29 原生存档含 `lastRelieveDate` 或非法冷却字段整档拒绝。`22→23` 迁移对每名既存人物显式注入 `captive: null`，保留其余字段、顺序与状态，MUST NOT 推断旧档俘虏/浪人身份；v4–v22 先经既有链再注入，不得跳过或重写旧迁移。`version: 23` 原生存档缺 `captive`、非法/悬挂的捕获势力/城市/日期引用、未来日期、`captive.cityId` 与人物驻地不一致、非法非空 `factionId` 引用，或 `factionId: null` 身兼官职/君主/在途/出征引用 MUST 整档拒绝，合法空 `factionId` 只用于无所属人物；迁移后及每次加载重跑完整 v23 校验，拒绝保持当前状态不变，且不改 RNG、日志、通知、情报、资源与既有行为数据。该切片仅为字段/迁移/校验基础设施，不实现任何玩法消费（见 `implementation/03_data_contract.md` §6.4）；六类提议、停战与冷却等结构仍待。`23→24` 迁移（主动谍报）对 `saveVersion < 24` 的旧档显式注入 `scoutedRoads: []`，保留其余字段、顺序与状态，MUST NOT 推断旧档谍报历史；v4–v23 先经既有链再注入，迁移后重跑完整 v24 校验，`version: 24` 原生存档缺 `scoutedRoads` 或含非法道路/报告记录 MUST 整档拒绝（见 `implementation/03_data_contract.md` §2.11、§5、§6.5）。城市发展参数由权威规则表生成，详见 `implementation/03_data_contract.md` §6.3；修筑城防切片（`fortify-city`）已由 `tasks/21_remaining_gaps.md` `21.01` 落地（见本节下文 `fortify-city` 段），复用既有 `cityWorks.lastFortifyDate`、不改存档版本，不代表整条 `R-ECO-006` / `R-SCALE-001` 或 `21.21` 完成。`19→20` 迁移会改变旧存档中已征募骑兵的后续可编组兵种分布，属非零行为变化，见 `implementation/03_data_contract.md` §5–§6 与 `spec/campaign-garrison-by-troop.md` §9；`20→21` 迁移口径见 `spec/training-degree-implementation.md` §5 FR-6 与 `implementation/03_data_contract.md` §5–§6：

v24→v25 为每座城市迁移注入 `developmentFocus: null`，v25 原生存档须包含且只可使用合法方向值；具体校验、旧档迁移与测试覆盖见 `implementation/03_data_contract.md` §1、§2.1、§5、§6.6。v25→26 为所有 `saveVersion < 26` 旧档注入顶层 `truces: []`，不推断历史停战；v26 原生存档缺 `truces`、形状 / 引用 / 有序对 / 日期 / 剩余天数 / 重复键非法均整档拒绝，且校验独立于 `treaties`，永久条约与停战可共存；停战 `expiresDate = effectiveDate + 60 日` 按 `rules/05_diplomacy.md` §7:64 公式（D5：196-01-08 → 196-03-08，196 闰年），规格记录 §12:8 的 `196-03-09` 为验收示例笔误，本切片不改规则正文；具体见 `implementation/03_data_contract.md` §2.8、§5、§6.7 与 `spec/truce-21-09.md` §11 D5。

**27→28 增补（21.02）：**每座旧城显式注入 `welfare: 0`，不推断历史民生；v28 原生档必须含整数且范围合法的 `welfare`，缺失或非法整档拒绝。城市 `civicWorks` 三项民生冷却字段沿用既有结构及严格日期校验。详见 `implementation/03_data_contract.md` §5、§6.9。

```text
sanguo-eu-liubiao196-slot-1
sanguo-eu-liubiao196-slot-2
sanguo-eu-liubiao196-slot-3
```

规范状态字段：

| 字段 | 内容 | 恢复用途 |
|---|---|---|
| `version` | 状态格式版本（29） | 拒绝不支持的格式，选择迁移路径；读档接受 4–29；既有 `developmentFocus`、`truces`、`diplomacyCooldowns` 迁移顺序不变；27→28 为每城注入 `welfare: 0`，28→29 取较晚冷却并删除 `lastRelieveDate`，v29 含 `lastRelieveDate` 或非法冷却字段整档拒绝 |
| `seed`, `rngState` | 起始种子、当前伪随机数状态 | 继续确定性推进 |
| `date` | 年、月、日 | 恢复模拟时间 |
| `scenarioId` | 开局剧本 ID；当前新局固定为 `s196` | 验证并恢复场景标识 |
| `playerPersonId` | 玩家人物 ID；新局固定为刘表 | 恢复玩家身份 |
| `rulerPersonId`, `designatedHeirPersonId` | 玩家势力当前君主与指定继承人 | 恢复继承政治状态 |
| `ambition` | 玩家当前野望；君主野望含持有人、类型、固定目标、链序号与生成日期，非君主玩家保留旧身份占位 | 恢复玩家当前野望 |
| `rulerAmbitions` | NPC 君主当前野望 | 恢复 NPC 君主进行中的野望链 |
| `ambitionHistory` | 玩家与 NPC 君主已完成/失效的逐条结果与奖励 | 防止结果丢失并恢复接续参数 |
| `historicalEvent` | 196 年“荆州局势恶化”的状态：未触发、进行中、已错过、已结束与结束日期 | 恢复在途局势 |
| `historicalEvents`, `successionEvent` | 5 条历史事件与蔡夫人干政的一次性检查记录 | 恢复“已触发 / 已错过”，保证同一事件不重复检查 |
| `randomEventHistory` | 随机事件抽取记录：事件、城市、日期、所选项、是否已处理 | 恢复冷却与待选事件 |
| `politicalBlocs` | 荆州派系及其支持度 | 恢复继承派系状态 |
| `court` | 朝廷首都与官制品级 | 恢复全局政治状态 |
| `factions` | 势力身份、方针与钱粮 | 恢复资源和势力状态 |
| `cities` | 归属、坐标、人口、土地（兼商业等级）、农业等级、`developmentFocus`、`welfare`（民生修正）、城防、固定守军、可调守军（步/骑/水军三兵种）、动员比例、`training`、`civicWorks`（训练、安民与征税冷却）、`cityWorks`（商业/农业/城防冷却） | 恢复地图、城市经营、发展方向、民生、训练及冷却；治安由共享 helper 派生 |
| `persons` | 性别、生卒年、健康、声望、家庭关系、教育重点、官职、六项属性、存歿与继承信息 | 恢复当前人物状态 |
| `personRelations` | 人物间好感与信任 | 恢复人物关系 |
| `familyHistory`, `personActionCooldowns`, `personMemories` | 家庭履历、人物行动冷却与记忆序号/记录 | 恢复人物关系历史与行动状态；`personActionCooldowns` 独立于可剪裁记忆；§9 全部记忆事件类型均有写入与具名验证，详见 `tasks/21_remaining_gaps.md` §21.20 |
| `armies`, `campaigns` | 军队编组与进行中的出征（含 `trainingAtLaunch`，`0–100` 整数，发起时锁定出发城训练度，旧档在途出征注入 `50`） | 恢复军事状态、剩余时间与发起快照 |
| `transfers`, `personTransfers` | 在途调兵（步/骑/水军三兵种）与人物调动（含锁定路线） | 恢复在途行动 |
| `proposals` | 外交提议及剩余期限 | 恢复待处理外交流程 |
| `treaties` | 求和 / 结盟 / 联姻永久条约 | 恢复永久条约约束 |
| `truces` | 有期限停战（有序势力对 + 生效日 / 失效日 / 剩余天数） | 恢复停战期限与出征限制；每日第 1 步递减、失效日移除 |
| `intelligenceReports` | 观察者对城市的最新观测记录；每个观察者/城市组合至多一条 | 恢复已知城市情报及其日期、来源 |
| `notifications` | 待展示通知（战斗、外交、事件、野望达成） | 恢复尚未处理的玩家提示 |
| `log` | 最近 500 条可读模拟记录 | 恢复近期战报；命令提交时丢弃更早条目 |

反序列化依次检查 JSON、版本、标量与日期、必需数组，并逐实体校验势力、城市、人物、出征、调动、提议、条约与通知，并校验 `training` / `trainingAtLaunch` 为 `0..100` 整数、`civicWorks.lastTrainDate` 为合法日期、引用闭包与确定性；v23 另校验每名人物 `captive` 显式存在且为 null 或合法对象、捕获势力/城市/日期引用闭包、日期不晚于当前日、`captive.cityId` 等于人物驻地、非空 `factionId` 引用现存势力、空 `factionId` 仅用于无所属人物（不得身兼官职/君主/在途/出征引用）；任一项失败即抛出错误，UI 只显示错误信息、不替换当前状态。

本轮新增命令 `train-troops`（训练守军，动作 `A-MIL-006`）：参数 `{ type:'train-troops'; factionId; cityId; officerId }`，与 `recruit` 同构，执行者由 UI 提交并校验；经 `applyLiubiao196CommandCore` 线性 `if (command.type === …) return …` 分派，`fail()` 前置实现原子拒绝，成功只含规则规定后果（训练度 `min(100,+5)`、扣 `120` 金 / `120` 粮、写 `civicWorks.lastTrainDate`、写一条 `log`，不消耗天数 / RNG、不产生通知、不扩 `Liubiao196BattleReport`）。训练参数集中为单一带类型常量对象（`min/max/initial/base/divisor/costGold/costFood/increment/cooldownDays/npcThreshold`），数值状态为 `[状态: 推断]`（用户 2026-11-15 授权合理推断，非来源核验通过、非用户明确确认，独立依据与局限见 `docs/tasks/18` §2.4）；该对象在 §6.3 登记为既有「手写副本 / 无生成入口」差异的延续，MUST NOT 宣称已满足 `docs/README.md` §4 第 172 行「从文档读取或生成」。

召回切片新增命令 `recall-campaign`（动作 `A-MIL-003`，追踪 `R-MIL-005` / `UI-MIL-003` / `F-MIL-002`）：参数 `{ type:'recall-campaign'; factionId; campaignId }`，只新增 TS 联合类型变体与 `applyLiubiao196CommandCore` 的一个线性分派分支，不进存档、不改 `version`、不写迁移；沿用公开入口 `applyLiubiao196Command` 的 `fail()` 原子拒绝、`log` 截断与情报刷新语义。成功仅移除目标 `campaign`、把存活三兵种加入出发城 `movableGarrison`、追加一条 `log`；权限按该势力 `rulerPersonId === playerPersonId` 校验（U2：君主亲自挂帅允许、非君主失败），损失 `min(总兵力−1, ceil(总兵力×10/100))` 按 `rules/04_military.md` §4 分摊。U1 战报口径沿用训练同型裁定：仅追加 `log`，不新增 notifications、不扩 `Liubiao196BattleReport`，登记为 `[状态: 推断]` 知悉项（局限见 `docs/tasks/18` §2.4，不改规则正文）。10% 损失率在本代码库以手写常量提供，属 §6.3 既有「手写副本 / 无生成入口」差异的延续，MUST NOT 宣称完成文档读取或生成。规格见 `spec/recall-campaign-21-04.md`。

修筑城防切片新增命令 `fortify-city`（动作 `A-ECO-004`，追踪 `R-ECO-006` / `UI-CITY-002` / `F-ECO-002`）：参数 `{ type:'fortify-city'; factionId; cityId; officerId }`，经 `applyLiubiao196CommandCore` 线性分派，`fail()` 前置拒绝；执行者资格复用 `getLiubiao196CityActionPersons` 与太守/君主过滤，玩家须为势力君主或该城太守，玩家与 NPC 同一判定。成功只写目标城 `fort = min(100, fort + 5)` 与既有 `cityWorks.lastFortifyDate`、按势力共同库存扣 150 金/100 粮、追加一条 `log`，不耗天/RNG、不改通知/战报/暂停、不改其它城市或商业/农业/训练/民生字段；城防冷却仅读写 `lastFortifyDate`，随城保留、易主不重置，读档连续。城防参数由单一带类型常量对象 `liubiao196FortifyParams` 提供，模拟与 UI 共用，数值权威为 `rules/03_economy.md` §8 明文，但该常量不在 `domestic-development-parameters` 生成表内，按 §6.3 既有「手写副本 / 无生成入口」差异延续登记于 `tasks/18_document_numeric_sources.md` §2.4.10，MUST NOT 宣称完成文档读取或生成。规格见 `spec/fortify-city-21-01.md`。

### 3.2 格式与兼容性

存档 MUST NOT 混入非确定性时间戳。引入外层封套时采用以下结构：

```typescript
interface GameSaveV1 {
  format: 'sanguo-eu-save';
  version: number;
  state: Liubiao196State;
}
```

无论是否采用封套，都必须遵守：

- 每次改变持久化结构时递增格式版本，并提供显式迁移或明确拒绝旧版本；不得静默补齐关键字段。
- 持久化所有继续模拟所需数据，包括 RNG 状态、未完成出征、提议期限和未处理通知；UI 选择、地图视口和表单草稿默认不保存。
- 如需命令回放，另行保存带稳定顺序号的命令日志及起始种子/快照；`log` 是可读记录，不是可重放命令日志。
- 写入失败（包括配额和浏览器存储不可用）必须反馈给用户，不得报告保存成功。
- 事件确认状态若影响游戏是否可继续，应进入规范状态；单纯关闭非阻断的 UI 提示可以保持为临时界面状态。

**21.08/21.10 切片 A 增补（§3.1 字段表与迁移链）：**状态格式现行版本为 `27`；顶层新增规范化 `diplomacyCooldowns`（字典序势力对 + `action` + `treatyKinds` + `lastUsedDate`），初值 `[]`，唯一键 `(factionAId, factionBId, action)`，截止日由 `lastUsedDate + 30` 派生；读档接受 `4–27`，v4–v26 经既有链（含 25→26 `truces: []`）逐级到 27，`saveVersion < 27` 注入空冷却，`saveVersion < 18` 最终分支写 `version: 27`；v27 原生存档缺字段 / 非法形状 / 悬挂引用 / 非字典序 / 非法日期 / 重复键 / 未按势力对+动作排序均整档拒绝。Reducer 侧 `resolveNpcDiplomacy` 在同一次状态转换完成 `submission` / `aid` 判定、并入或转账、冷却记录、提议终态与一条 `pause=true` 回应通知；`propose-diplomacy` 与 `getLiubiao196ProposalPreview` 共用同一冷却派生判据，UI 仅渲染权威 helper 的中文禁用原因与文书剩余天数。上表 `version: 26` 与接受 4–26 为 21.09 时点记录，保留不改。

21.02 民生切片新增 `City.welfare`（整数 `-40..30`，开局 0）并完成 v27→v28 迁移；28→29 安民合并（历史上曾为 `pacify-city` 增加 `method` 参数）后，现行玩家 `pacify-city` 不含 `method`，固定同时扣除规则规定的金钱与粮草并沿用原 gold 增量；它与 `levy-tax` 通过共享资格 helper、`liubiao196CivicParams` 与同一权威预览派生写入民生字段、唯一 `civicWorks.lastPacifyDate`/`lastLevyDate` 冷却及规则要求的资源/log。治安统一由 `getLiubiao196CityPublicOrder` 派生并传导到人口增长、征募/起兵/UI 消费；NPC 只在规则规定的训练条件不满足时尝试一次 gold-only 安民（不扣玩家安民粮草成本）、不征税，gold 不足原子跳过。月度征募及训练/民生 pass 共用完整目标优先级。参数常量手写，无文档读取/生成入口，差异延续见 `docs/tasks/18_document_numeric_sources.md` §2.4.18；不表示全量数值迁移或整条 `R-ECO-007` / `R-NPC-001` 完成。

## 4. EventBus

### 4.1 语义与边界

EventBus 是进程内的观察者通知机制，用于把一次成功状态转换产生的事实通知给 UI、日志输出或音效等消费者。它不是状态容器，也不替代命令接口：

- **命令（Command）**表达请求，例如 `launch-campaign`、`appoint`、`advance-day`。
- **领域事件（Domain Event）**表达已发生事实，例如 `CampaignLaunched`、`BattleResolved`、`ProposalExpired`、`MonthAdvanced`。
- 命令可能失败；事件只在状态转换成功并提交后发布。
- 订阅者可以展示反馈或发起新的用户交互，但不得直接修改已提交状态。

### 4.2 发布规则

建议 Reducer 返回 `{ state, events }`，应用层先提交 `state`，再按固定顺序将 `events` 发布到 EventBus。事件应包含稳定的事件 ID、类型、模拟日期及必要实体 ID；需要审计或存档的事件事实同时写入规范状态中的事件历史/日志。UI 通知由领域事件映射产生，而非成为第二份可写的权威状态。

EventBus 消费者应短小、可替换，不得参与核心结算，也不得依赖订阅注册顺序决定模拟结果。取消订阅应与组件生命周期绑定，异常消费者不能回滚已经提交的状态。任何可能再次改变模拟状态的响应都必须转成新命令，经 Reducer 校验后执行。

### 4.3 实现状态

代码没有独立 EventBus，Reducer 也不返回领域事件。通知与日志存放在规范状态的 `notifications` 与 `log` 中，UI 直接读取；玩家确认通过 `acknowledge-notification` 从规范状态移除通知。§4.1–§4.2 是接入 EventBus 时必须遵守的约束：同一条通知 MUST NOT 既由规范状态驱动又由总线重复触发。

`Liubiao196.tsx` 的“局势概览”将非玩家通知列为天下动态，以按通知 ID 独立维护的浏览器定时器自动从 `notifications` 移除，不提供忽略按钮；定时器不保存，成功读档后全部重建，组件卸载时清理。该显示计时不改变日志、RNG 或玩家通知，对应 `rules/01_time.md` §7.1。

`resolve-random-event` 按 `rules/07_events.md` §4 一次结算后，将原通知替换为同 ID 的普通 `event` 结果通知；`title` 记录所选方案，`eventDescription` 记录结算前后实际差值，不保留 `eventChoices`、`eventId` 与 `eventCityId`。结果通知继续阻断时间并随存档保存，确认只移除通知。复用现有字段，不改存档结构；该切片实施时存档版本为 24，当前版本为 26。

野望通知的 ID 为 `ambition-{持有人物 ID}-{日期序号}-{历史记录数}`。`isLiubiao196PlayerNotification` 按其中的持有人物 ID 与当前 `playerPersonId` 判定归属，不使用存档中的 `pause` 标记判定归属；旧存档中误标为暂停的 NPC 野望通知仍进入天下动态，不阻断日推进。此处对应 `rules/09_ambition.md` §3 与 `rules/01_time.md` §7.1；通知字段与存档版本不变。

## 5. Reducer 设计

### 5.1 合约

模拟核心采用确定性、同步、无副作用的状态转移：

```typescript
type ReduceResult<State, Event> = Readonly<{
  state: State;
  events: readonly Event[];
}>;

function reduce(
  state: Liubiao196State,
  command: Liubiao196Command
): ReduceResult<Liubiao196State, Liubiao196DomainEvent>;
```

代码中的 `applyLiubiao196Command(state, command): Liubiao196State` 承担状态转移和命令校验，返回值只含新状态；上述 `ReduceResult` 是接入领域事件分发时的接口形式。

Reducer 必须满足：

1. **输入只读**：不修改传入状态、数组或实体对象；成功时返回新状态。
2. **确定性**：结果只依赖输入状态、命令和显式 RNG 状态；不读取系统时间、Math.random、DOM 或网络。
3. **原子拒绝与结算**：前置条件不合法时抛出明确领域错误或返回拒绝结果，原状态保持不变；前置校验通过后的成功或执行失败，按对应规则原子返回新状态，禁止半执行扣费与范围合法但规则未规定的变化。
4. **规则唯一**：所有玩家与 NPC 命令共用同一校验和结算路径，不允许 UI 或 AI 绕过规则直接改对象。
5. **顺序固定**：集合遍历、同日事件和多个战事的结算顺序稳定且可测试。
6. **可回放**：命令及 RNG 状态是确定性输入；UI 的倍速、重绘和 EventBus 订阅者不进入模拟输入。

### 5.2 命令与状态转换

`Liubiao196Command` 是有限、可判别的命令联合类型。新增命令前应明确：执行者、目标、状态绑定、前置条件、资源成本、成功后的状态变化、拒绝原因、执行失败后果、领域事件及存档/回放影响。实体状态表见 `implementation/03_data_contract.md` §2.10；状态维度独立检查，不引入状态机框架。命令处理可以按领域拆分内部函数，但公开入口保持单一，避免 UI 根据操作类型选择不同规则实现。

`advance-day` 是系统命令，执行日期推进及到期处理。其结算顺序由 `rules/01_time.md` §4（每日 1–12 步）与 §5（月初 1–6 步）唯一定义，本文不另给顺序；实现若调整顺序，MUST 视为规则变化并同步更新规则文件与回放测试，MUST NOT 只改代码。

21.05 §5.2 事件归属变化撤离切片（批准规格 `spec/event-city-transfer-evacuation-21-05.md`）在同一 `applyLiubiao196Command` 的 `advance-day` 入口内落地，不新增命令、不改结算顺序：`updateAdditionalHistoricalEvents` 遍历到 `zhang-xiu-submits-199`（宛城 `zhang-xiu`→`cao-cao`）与 `sun-quan-takes-jiangxia-208`（江夏 `huang-zu`→`sun-quan`）时，在城市归属写入的同一步以写入前原势力为基准、以事件城市为起点调用 G9 `evacuatePersons`；撤离对象精确为城内 `status==='alive' && captive===null && factionId===原势力` 的人物，黄祖死亡维持 `02_events.md` 事件固定结果并由 helper 存活过滤自然排除，不新增战死/被俘/战报。张绣事件「部众转入曹操」条款排除撤离者（U7，规则优先于内容固定结果）。只消费现行 v24 既有字段，逐字段复用 G9 目的地/并列字典序/无城转浪人/官职清理/引用闭包，只追加 log 并沿用既有事件通知与 pause，零 schema/version（现行 24）/迁移/加载校验结构变化。

21.06 §5.3 最小切片（批准规格 `spec/captive-detention-21-06.md`）在上述单一入口内落地，不新增命令、不改结算顺序规则：被俘判定在 `resolveCampaigns` 攻方胜且守方结算合计 = 0 的同一步完成（恰好俘 1、其余复用 G9 `evacuatePersons` 撤离，二者互斥）；一般届满释放在 `advanceDay` 每日步按日期序数判定——推进日期前扫描越过届满日的存档（U5），并在战斗结算后按当日日期释放，`sinceDate + 30 日` 当天释放、此前不释放；死亡清理在既有 `resolvePersonDeaths` 死亡写入处补 `captive=null`。被俘期间只在太守/指定继承人/玩家接替/顾问建议候选等可达选择点追加 `captive !== null` 排除（U3）。全程只消费 v23 既有字段，复用 G9 目的地/引用闭包 helper，只追加 log 并沿用既有战斗暂停通知，零 schema/version/迁移/校验结构变化。

21.06 索赎单一处置切片（批准规格 `spec/ransom-captive-21-06.md`）在同一 `applyLiubiao196Command` 入口登记玩家命令 `ransom-captive`（`{ factionId, personId }`，`factionId` 为俘获方）：仅俘获方君主可发起，金额 `charisma × 10` 从权威人物字段派生，原势力 `resources.gold` 扣款、俘获方等额入账，不足/支付方不存在/届满原子拒绝；放人抽出并与 G10 届满释放共用单一人物释放核心（复用 §5.2 目的地与 v23 引用闭包 helper），逐字段同构且不改变 G10 既有行为；成功只追加一条索赎 log 与一条复用 `'release'` 的人物记忆，不新增 eventType/通知 kind、不改 pause/战报/RNG/date，仅扩展命令联合类型，零 state 字段/version/迁移/加载校验结构变化。

21.06 处斩单一处置切片（批准规格 `spec/execute-captive-21-06.md`）在同一 `applyLiubiao196Command` 入口登记玩家命令 `execute-captive`（`{ factionId, personId }`，`factionId` 为俘获方、`personId` 为被俘者）：仅俘获方君主可发起，无权限/无俘虏/非法引用/届满原子拒绝；成功先以 `deathDate`=当日标记（保持 alive 作触发标记）再复用既有 `resolvePersonDeaths` 完成 §5 死亡原子收尾与 §6 继承，MUST NOT 复制第二套死亡逻辑、MUST NOT 新增 `deathReason` 字段或改写 `deathYear`；原势力其余存活人物对俘获方君主经 `adjustPersonRelation` 好感各 −10（trust 不变、clamp 0–100），与 §6 继位忠诚 −10 独立并存，非君主不触发继承、君主处斩按 §6 立即确定新君主且顶层玩家君主引用不变。引用闭包显式清理 `rulerAmbitions`/`personTransfers`/势力与顶层继承人指向被处斩者，在途出征主副将引用按 §5 停止并报告（throw，整笔原子拒绝、不静默删改出征）；死亡/继位记忆与 `execution` 记忆分别由既有记忆函数写入，只追加一条处斩 log（合并死亡收尾文案，不追加第二条）。效果预览 `getLiubiao196ExecutePreview` 与结算共用对象集合与 −10 数值、继位提示从权威状态派生，UI 不复制公式；不耗天/RNG、不碰资源/城市数值/pause/战报/通知结构，仅扩展命令联合类型，零 state 字段/version/迁移/加载校验结构变化。

21.06 NPC 俘玩家专门分支（批准规格 `spec/player-captive-ransom-21-06.md`）在同一 `applyLiubiao196Command` 入口登记无参命令 `pay-ransom`（`Readonly<{ type: 'pay-ransom' }>`，U1：personId 从 `state.playerPersonId`、capturerFactionId 从 `captive.byFactionId` 派生，不经常规城市行动资格过滤）：金额 `charisma × 20` 由独立单一来源 `liubiao196PayRansomAmount` 派生（与 G11 `charisma × 10` 严格分离），原势力整笔支付、俘获方 NPC 不入账，复用 `releaseCaptiveCore` 放人并移除既有 `person-event` 被俘暂停通知（不新增通知 kind/字段）。`releaseExpiredCaptives` 的 NPC 俘玩家保持态由专门分叉替代：届满日按 `gold ≥ charisma×10` 复用从 G11 抽取的 `ransomCaptiveCore`、否则复用从 G17 抽取的 `executeCaptiveCore`（系统 actor = NPC 俘获方存活君主，玩家命令守卫仍留在 wrapper，不放宽 G11/G12/G17 既有守卫），处斩经既有 `resolvePersonDeaths` 完成 §5/§6/§7 且不直接改写 `playerPersonId`；失败前置保持被俘态并写说明 log。效果预览 `getLiubiao196PayRansomPreview` 与结算共用金额/库存/届满日期，UI 不复制公式；不新增 eventType/通知 kind、不耗天/RNG、不碰资源城市其它数值，仅扩展命令联合类型，零 state 字段/version（现行 24）/迁移/加载校验结构变化。

21.06 登用单一处置切片（批准规格 `spec/draft-captive-21-06.md`）在同一 `applyLiubiao196Command` 入口登记玩家命令 `draft-captive`（`{ factionId, personId }`，`factionId` 为俘获方、`personId` 为被俘者）：仅俘获方君主可发起，无权限/无俘虏/非法引用/届满原子拒绝；成功只写被登用者 `factionId=俘获方`、`loyalty=60`、`office='none'`、`cityId` 保持俘获城（不迁城、不复用 `releaseCaptiveCore` 或 §5.2 目的地算法）、`captive=null`，原君主（原势力君主且非被登用者本人）→俘获方君主经 `adjustPersonRelation` 好感 −40、trust 不变、clamp 0–100；本人即原君主/原势力无君主跳过 −40 并 log 注明。引用闭包按旧势力显式清理 `rulerPersonId`/`designatedHeirPersonId`、顶层 `designatedHeirPersonId`、`personTransfers`、`rulerAmbitions` 指向被登用者，在途出征主副将引用按 §5 停止并报告（throw，不静默删改出征），MUST NOT 简单复用面向 factionless 的 `clearFactionlessReferences`；不触发 §6 继承、不改 `playerPersonId`/顶层 `rulerPersonId`、不放宽 v23。效果预览 `getLiubiao196DraftPreview` 与结算共用规则数值和原君主判断，UI 不复制公式；成功只追加一条登用 log 与一条复用 `'recruitment'` 记忆，不新增 eventType/通知 kind、不碰资源/城市数值/date/RNG/pause/战报，仅扩展命令联合类型，零 state 字段/version/迁移/加载校验结构变化。

按批准规格 `spec/captive-guard-closure-21-05-06.md` 的验证型收口增补（不新增命令、不改结算顺序、不新增状态字段）：公开入口 `applyLiubiao196Command` 在统一包装内经 `assertNoCaptiveCommandActor`（`src/simulation/liubiao196.ts:3933`）拦截无专用守卫的玩家面向命令，`advance-day` / `acknowledge-notification` 为例外，`pay-ransom` 是被俘玩家唯一成功命令，三类俘虏处置目标豁免但专用守卫（约 `:1488`/`:1599`/`:1720`）显式检查玩家执行者并保持 `appoint` 专用原因码（`:4207`）；NPC/系统内部经 `applyLiubiao196CommandInternal(..., { playerGuard: false })` 复用 Core，不继承玩家被俘态。`advanceDay` 在任何释放/日期推进前快照当日开始被俘的野望持有者（`:3853`），`settleDailyAmbitions` 跳过达成/失效/奖励/历史/新目标生成（`:994`），日内释放仍跳过、次日恢复，命令提前释放当日照常判定，死亡终止仍照常。资格联动维度已由新框架验证闭合（具名测试「被俘全面联动 TC-1–TC-7」与「被俘资格联动收口 C-01–C-16」），零 schema/version/migration/通知 kind/eventType 变化；整条 `21.05` / `21.06` 与 `R-MIL-004` / `R-MIL-006` / `R-AMB-002` 仍为部分完成/待实现，UI 统一禁用提示归 `21.13`/`tasks/20`。

21.13/21.14 身份即时推导 + 仕官/下野最小切片（批准规格 `spec/identity-derivation-service-retire-21-13-14.md`）只扩展 `Liubiao196Command` 联合类型，登记两个无参命令 `serve-faction` / `retire-from-faction`（U1/U13：执行者固定 `state.playerPersonId`，目标/原势力从所在城与所属派生，不经参数传入），经 `applyLiubiao196CommandCore` 线性分派并沿用 `applyLiubiao196Command` 统一包装（日志裁剪 + 情报刷新）与 `fail()` 原子拒绝。新增导出纯 helper `getLiubiao196PersonIdentity` / `getLiubiao196PlayerFactionId` / `getLiubiao196IsRelatedToPlayerFaction` 与仕官/下野资格 helper，命令与 UI 共用同一原因码与派生数据：身份为浪人且所在城有存活君主、好感≥50 或名望≥200 仕官成功（忠诚 70、官职无、驻地不变，阈值不足为 `threshold-not-met` 合法执行失败且整份状态深度不变、无 log/记忆/通知）；身份为武将且非在途出征主副将可下野（所属空、官职无、名望−20、原君主好感−30 clamp、引用闭包清理、log-only）。预览 `getLiubiao196ServePreview` / `getLiubiao196RetirePreview` 与结算共用权威数值，UI 只在玩家本人的驻守人物条目/人物详情按身份显示按钮与禁用原因，不新建顶层菜单。零 state 字段/枚举/version（24）/迁移/加载校验结构变化；整条 `21.13` 权限表与 `21.14` 其余个人动作仍未闭合。

21.15 起兵/自立最小切片（批准规格 `spec/rise-in-arms-21-15.md`）只扩展 `Liubiao196Command` 联合类型，登记两个无参命令 `rise-in-arms`（浪人起兵）/ `declare-independence`（武将自立）（U1/U2：执行者固定 `state.playerPersonId`，无 `personId`/`factionId`/`cityId` 参数），经 `applyLiubiao196CommandCore` 线性分派并沿用 `applyLiubiao196Command` 统一包装与 `fail()` 原子拒绝。新增导出只读资格 helper `getLiubiao196RiseEligibility` / `getLiubiao196IndependenceEligibility`（身份推导 helper 的可见消费者）与权威预览 `getLiubiao196RiseInArmsPreview` / `getLiubiao196DeclareIndependencePreview`；原因码分资格拒绝类（`not-ronin` / `not-officer` / `in-transit` / `severe-health` / `captive` / `no-home-city` / `no-owner-faction` / `rebel-id-exists`）与合法条件不满足类（`reputation-below-threshold` / `public-order-too-high` / `city-targeted-by-campaign` / `not-governor` / `fewer-than-two-cities` / `city-not-owned-by-faction`），后者为合法执行失败（整份状态深度不变、无 log/记忆/通知）。成功同一步追加 `rebel-{personId}` 势力（起兵 `wodao`、固定守军清零且可调守军全部置步兵「名望×2」、新势力金=名望/粮=名望×2；自立沿用原 `doctrine`、守军逐字段保留、金 500/粮 1000），写城归属、执行者任新势力君主且顶层 `rulerPersonId` 镜像同一步写入、`playerPersonId` 不变、原君主好感 −50 clamp、复用 G9 §5.2 撤离并排除执行者、一条主 log 与一条复用 `occupation` 的记忆；在途目标仅计 `campaigns[].targetCityId`（`transfers[].targetCityId` 与 `armies[].cityId` 不计入），不新增 eventType/通知 kind、不耗天/RNG。UI 只在玩家本人的驻守人物条目/人物详情按身份显示按钮与权威预览和禁用原因、不用 `exact`、不新建顶层菜单。零 state 字段/枚举/version（现行 24）/迁移/加载校验结构变化；21.15 整条与 `R-IDN-003` 仍未闭合（NPC 触发、野望转型与身份权限表其余项留后续切片）。

### 5.3 派生数据与校验

派生数据（例如某势力城市数、地图显示名称、可否选择目标）由状态和查询函数计算，不在 Reducer 中维护重复缓存，除非有经测试的性能理由。命令校验分为：

- 结构校验：ID、整数、枚举、正负范围；
- 引用校验：势力、城市、人物、军队存在且关联一致；
- 规则校验：所有权、相邻道路、资源、兵力、时限及权限许可；
- 转换后不变量：资源合法、引用仍有效、城市所有权唯一且状态结构有效。

存档加载校验与命令校验都应复用同一组领域不变量，避免加载出游戏运行永远无法产生的非法状态。

### 5.4 测试契约

每个命令至少覆盖成功、拒绝和边界路径；具有合法执行失败分支的动作还必须覆盖规则规定的失败后果、未变字段与结果不变量；推进命令还需覆盖月末、出征到期、提议过期及多个结果同日发生的顺序。架构级验收包括：

- 相同初始状态、种子和命令序列产生深度相等的规范状态与领域事件；
- 命令被拒绝后规范状态（含资源、冷却、RNG、日志与通知）不变，错误反馈位于应用层；
- 合法执行失败只改变对应规则明确规定的字段，结果仍满足合法状态与不变量；
- 保存后读取再执行相同命令，结果与不中断执行一致；
- UI 只通过命令改变模拟数据；
- 观察者订阅、卸载和异常不会改变模拟结果；
- 系统能力不以占位行为改变场景规则；历史事件与继承政治按 §2.2 和 §3.1 记录。

## 6. 与规则、内容的差异

以下条目是代码与 `rules/`、`content/` 不一致之处。MUST 以规则与内容为准修改代码；修复后 MUST 删除对应行，MUST NOT 反过来修改规则迁就代码。规则条目、代码入口与测试的映射见 `implementation/02_rule_map.md`。既有独立工单以外的剩余缺口、待核验覆盖与暂缓项见 `tasks/21_remaining_gaps.md` §3；任务登记不代表实现完成。

### 6.1 规则差异

| 规则 | 规则要求 | 代码现状 | 影响 |
|---|---|---|---|
| `rules/00_scale.md` §1–§5（R-SCALE-001） | 非负人口（含 0）、人口基础产出与农业月粮加项、百分数值换算/取整、势力共同资源、城防范围与兵力人单位 | 现行链为 `src/main.tsx` → `src/Liubiao196.tsx` → `src/simulation/liubiao196.ts`；现有测试已覆盖增长后产出与当前所属势力入账、人口加载边界、随机事件和 `fortify-city` 城防写入、征募及战斗的人单位、治安 half-up 边界。当前验收仍有未验证的百分比精度/边界，详见 `implementation/02_rule_map.md` 与 `tasks/21_remaining_gaps.md` | 仅部分验收有证据，不标整条规则已实现；历史 `core.ts` / `gameState.ts` 不作为现行实现或测试依据 |
| `rules/04_military.md` §1.1 | 各兵种分别校验可调守军 | 分兵种切片已落地：城市可调守军为步/骑/水军三兵种库存，出征/调兵/征募/NPC/顾问按兵种独立校验与原子扣减、守军增减全路径守恒，旧存档 19→20 显式迁移（旧合计注入步兵，行为非零变化见 §3.1） | 分兵种差异已消除；训练度快照切片亦已落地（发起时锁定 `trainingAtLaunch` 并由战斗消费，见下方 `rules/04_military.md` §2 行），「出征未锁定发起时训练度」不再是当前差异；历史记录：上一轮曾登记本规则族剩余差异仅为「出征未锁定发起时训练度」（依赖 `tasks/18_document_numeric_sources.md` 来源核验），结论 `待确认`（权威缺口登记），用户 2026-11-15 授权合理推断后该依赖已解除（见 `docs/tasks/18` §2.4「用户授权推断后已解除」）；训练数值仍为 `[状态: 推断]`；本行不标整条 `R-MIL-001` 完成，其余验收待 `tasks/21_remaining_gaps.md` 子任务 `21.21` |
| `rules/08_character.md` §6；`design/04_actions.md` §25 | 玩家君主能立嗣，候选来自本势力合法人物 | `designate-heir` 参数仅刘琦/刘琮，处理分支统一报错，不存在可执行立嗣流程 | 不能主动指定继承人；任务见 `tasks/17_designated_heir_candidates.md` |
| `rules/05_diplomacy.md` §3 | 回应恰在第 7 日执行一次 | 现有三类回应已锁定为剩余天数首次为 24 当日（196-01-01 发起→01-08 回应）且仅一次；01-07 尚未回应、01-09 不再回应、无存活接受方跳过至作废、存读档/推进速度一致均由测试覆盖 | 第 7 日唯一回应差异已消除；停战/劝降/借兵等新增提议类型的回应时点仍待 `21.07`–`21.10` |
| `rules/05_diplomacy.md` §4 | 联姻在无冲突时被接受，且不受势力方针限制 | 现有三类回应判定已按 §4 分派：求和接受；联姻接受且不受 `doctrine` 限制；结盟仅当接受方非霸道时接受；共同拒绝（在途相互进攻/同类条约）对所有类型优先，接受仅生成对应永久条约与回应通知/日志/人物记忆，不改个人家庭字段 | 联姻恒拒差异已消除（行为修正，无字段/版本/迁移变更）；新增类型回应分支与 v23 仍待 `21.07`–`21.10`，本行不代表整条 `R-DIP-002` 完成 |
| `rules/09_ambition.md` §1–§6 | 玩家与 NPC 君主各自持有并推进野望链；每日第 12 步判定，按目录生成、奖励、失效并保留历史 | s196 君主目标、判定、奖励、历史、接续、摘要与通知已接入；武将/浪人类型、被俘暂停和 s200/s208 初始目标未接入 | 非君主玩家身份切换与被俘状态尚不能完整推进野望链 |
| `rules/04_military.md` §5.1~§5.2 | 全军覆没时主将战死、副将返回；城破时守方人物撤离 | §5.1 攻方全军覆没战死已实现（结算后攻方存活 0 时主将同一步战死并复用 `resolvePersonDeaths`、副将返城不带兵，只由全军覆没触发）；§5.2 战斗占领且守方结算合计 > 0 的城中人物撤离已按批准规格 `spec/city-fall-evacuation-21-05.md` 在 `resolveCampaigns` 同一步实现：撤离对象为归属写入前原势力驻城存活且未被俘人物，专用目的地算法以刚易主城为起点、中间节点限原势力当前控制城市、只按道路天数与并列字典序选目的地而不行军，有目的地只写 `cityId`，无城/不可达写 `factionId=null`/`office='none'` 并最小化清理 v23 引用闭包，太守 `office` 随城迁出，出发城易主副将按同口径撤离；只在同一步追加 log，不改 notifications/pause/战报结构，零 schema/version/迁移变化 | §5.2 事件归属变化分支（张绣归附 199 / 孙权取江夏 208）已按批准规格 `spec/event-city-transfer-evacuation-21-05.md` 在 `updateAdditionalHistoricalEvents` 同一步实现：触发点为两事件归属写入后，以写入前原势力为基准调用 G9 helper，张绣事件「部众转入曹操」条款排除撤离者（U7），只追加 log、不新增通知/战报/暂停、零字段/version（现行 24）/迁移变化；用例 15（守军合计 0 被俘）已由 21.06 最小切片承接（判定 + 释放 + 30 日届满一般释放，同一步、log-only、零 schema/version 变化，见 §5.2 与 `03_data_contract.md` §2.10）；城破撤离仅覆盖战斗占领 > 0 切片，战死不以伤亡率/被俘触发 |
| `rules/10_identity.md` §2 | 玩家先选剧本，再从该剧本人物表中选择任一存活人物 | 只有 196 单剧本，玩家人物固定为刘表 | 其余剧本与身份开局不可用 |
| `rules/10_identity.md` §3~§6；`design/04_actions.md` §8–§16 | 身份行动按规则独立提交，权限按身份校验 | `visit-person`、`recruit-person`、`gift-person` 已接入，并消费生成参数与既有人物行动冷却；自身移动及完整声望变化表仍未接入 | 行动覆盖状态见 `docs/implementation/02_rule_map.md` 的 `R-IDN-002` 与 `docs/tasks/21_remaining_gaps.md` 的 `21.14` |
| `rules/10_identity.md` §2；`content/03_scenarios.md` §1 | 存档记录所选剧本，并按剧本创建开局状态 | 状态包含 `scenarioId`，但新局固定创建 `s196`，加载校验也只接受 `s196` | 无法选择或恢复 `s200`、`s208` 开局 |
| `rules/04_military.md` §2 | 出征时锁定出发城市训练度，战斗读取该快照 | 训练度单一垂直切片已落地：`City.training` / `City.civicWorks` / `Campaign.trainingAtLaunch` 已建模并经 20→21 显式迁移（旧档注入 `training: 50` / `civicWorks: {}` / `trainingAtLaunch: 50`），攻方用 `trainingAtLaunch`（发起锁定）、守方用结算时 `target.training`，固定守军部分恒 `600` 不受训练度影响，公式各调用点同步、UI 健康缩放与模拟对齐，初值 50 乘数 1.0 保证零回归 | 训练度差异已消除；数值状态为 `[状态: 推断]`（用户 2026-11-15 授权合理推断，非来源核验通过、非用户明确确认，独立依据与局限见 `docs/tasks/18` §2.4）；本行不标整条 `R-MIL-001` / `R-MAP-002` 完成，其余验收待 `tasks/21_remaining_gaps.md` 子任务 `21.21` 按当前运行链与真实测试逐项裁定（§13 第 10 条）；确认状态 MUST NOT 冒充实现完成 |
| `rules/05_diplomacy.md` §1–§4、§9 | 支持六类提议；势力并入时清理并入方作为观察者的情报记录 | 势力并入时的情报观察者清理已接入；`Proposal.action` 仅支持求和、结盟、联姻 | 停战、劝降与借兵提议不能发起/结算 |
| `rules/05_diplomacy.md` §8–§11；`rules/10_identity.md` §5.2、§5.5–§5.6 | 势力与人物行动冷却须跨存档保留 | 外交冷却使用既有 `diplomacyCooldowns`；拜访、登用与人物赠礼使用既有 `personActionCooldowns`，与可剪裁记忆分离 | 字段结构、校验及迁移见 `implementation/03_data_contract.md` §1、§5–§6 |
| `rules/03_economy.md` §3、§9 | 城市民生修正、玩家固定双资源安民与临时征税命令及 NPC 规则要求的 gold-only 安民分支 | 21.02 已接入 `welfare`、共享治安派生与人口增长联动；28→29 曾合并为安民两条路径，现行玩家安民无路径选择、`pacify-city` 无 `method`，固定同时扣除金钱与粮草，与临时征税并列，共用安民冷却；仅训练条件不成立且治安/民生满足规则条件时 NPC 执行 gold-only 安民；月度征募及训练/民生 pass 共用完整排序 | `welfare` v28 与安民合并 28→29 迁移及加载校验已接入；其他城市行为不改变民生状态；手写参数与全量规则覆盖差异见 `docs/tasks/18` §2.4.18、`docs/implementation/02_rule_map.md` |
| `rules/01_time.md` §7；`rules/07_events.md` §3；`rules/10_identity.md` §1 | 浪人玩家按玩家人物本人判定通知关联，且没有势力时不抽取势力事件 | 固定刘表开局；时间与事件分支没有无玩家势力路径 | 浪人开局时暂停关联与随机事件目标不符合规则 |
| `rules/06_npc.md` §8–§9 | 官职任免、顾问建议与人物记忆按共同规则运行 | §8 适用条款由历史清单 59/59 项核验、既有 C-01–C-07/C-09–C-20/C-55–C-56/C-59 覆盖记录及本任务 C-01–C-08 核对；同城现任太守不得再次任命，拒绝原子且规范状态不变，不同合格候选人可接任。C-54 对照 §9 全部记忆事件类型并确认具名验证，含三种人物行动 | `21.20` / `R-NPC-004` 保持已完成；`21.19` / `R-NPC-003` §8 适用覆盖已闭合并标记完成 |
| `rules/08_character.md` §5–§11；`content/01_world.md` §3.9 | 人物死亡、君主继承、玩家接替、婚配、生育、子女教育与嫡庶继承按规则结算 | 生卒年、健康、生育、教育重点/成长、指定继承、玩家接替、死亡关系收尾、同势力家庭动作、无副将死亡主将零统率及无君主 NPC 停止已实现；浪人婚配和被俘边界未完成 | 家庭与子女循环、浪人婚配及部分死亡边界仍不完整 |

### 6.2 内容差异

| 内容 | 内容层 | 代码现状 |
|---|---|---|
| `content/01_world.md` §3 | 十三州、43 城、30 势力、32 人物、54 条道路 | 九州、32 城、24 势力、26 人物、37 条道路；州枚举不含并、幽、交、司隶 |
| `content/01_world.md` §3.5、§3.7–§3.8 | 196 开局人物及剧本补充人物按内容提供身份、生卒年和属性数据 | 当前 `s196` 有 26 名人物且含性别、出生年、卒年字段；其余内容人物及 7 名剧本补充人物未建模 | 多数规则内容人物与 `s200`、`s208` 场景无法进入模拟 |

随机事件选项文案与效果数值以 `content/02_events.md` §2 为准，代码 MUST 直接消费该表，MUST NOT 自定义额外事件数值。

### 6.3 数值来源与规格覆盖差异

| 约束 | 当前事实 | 待执行任务 |
|---|---|---|
| 运行玩法数值从权威文档读取或生成，代码不维护副本 | `src/simulation/liubiao196.ts` 手写城市、人物、道路、资源初值、疾病概率、经济系数、野望参数与奖励，`liubiao196RecallLossPercent`、`liubiao196FortifyParams` 与 `liubiao196TruceDurationDays` 亦为手写常量；`src/simulation/eventCatalog.ts` 手写事件月份、权重和效果；`src/Liubiao196.tsx` 仍重复计算征募成本与战力，没有文档读取或生成入口 | `tasks/18_document_numeric_sources.md`；权威来源见 `docs/README.md` §4，迁移不能只改为另一份手写 TypeScript 常量 |
| 民生参数单一化与规则来源 | `liubiao196CivicParams` 是模拟与 UI 共用的单一带类型手写常量，参数出处为 `rules/03_economy.md` §3、§9 明文，不在现有生成表内 | 作为 `tasks/18_document_numeric_sources.md` §2.4.18 登记的既有「无文档读取/生成入口」差异延续；不宣称数值已完成全量迁移或来源生成化 |
| 自动检查动作卡、状态绑定、权威引用与验收追踪 | 当前只有类型检查、模拟/UI 测试与 E2E；没有完整规格静态检查或逐验收项覆盖门禁 | `tasks/19_automatic_spec_checks.md`；自动检查通过不得被解释为全部玩法已实现 |
| 玩家可触发入口与动作卡双向覆盖 | `select-player-character`、`designate-heir`、`appease-bloc` 都是当前会报错的占位命令；命令联合类型不证明存在玩家入口或已实现行为 | `tasks/20_player_action_coverage.md`；立嗣已有规则，单独实现；安抚派系无动作卡时先核对入口与规则，MUST NOT 自创新规则补卡 |
| 剩余缺口和待核验覆盖均有任务落点 | 既有差异表未逐项关联工单；状态表还包含民生等未实现维度；被俘维度由 21.06 最小切片部分落地（判定/释放/届满已实现，处置命令/专门分支仍待，见 `03_data_contract.md` §2.10）（训练度切片见 §6.1 与 `implementation/03_data_contract.md` §2.10；城市工程三项已由 `21.01` 落地、召回由 `21.04` 落地，均不代表对应整条规则完成）；历史工单记载 E2E 门禁失败但本次未重跑 | `tasks/21_remaining_gaps.md` §3；缺失维度、历史门禁和未核验项分开登记，菜单核对待核验 |

分兵种切片改动了持久化字段（城市可调守军、在途调兵改为步/骑/水军三兵种结构）并完成 19→20 显式迁移；训练度切片再完成 20→21 显式迁移（注入 `training: 50` / `civicWorks: {}` / `trainingAtLaunch: 50`）；v23 基础设施切片再完成 22→23 显式迁移（注入 `Person.captive: null`、`factionId` 扩为可空并补齐加载校验）；主动谍报切片再完成 23→24 显式迁移（注入 `scoutedRoads: []`），太守城市自动发展方向切片完成 24→25 显式迁移（每城注入 `developmentFocus: null`）；21.09 停战切片新增顶层 `truces` 并完成 25→26 显式迁移（所有旧档注入 `truces: []`）；21.08/21.10 切片 A 再新增顶层 `diplomacyCooldowns` 并完成 26→27 显式迁移，**当前存档版本为 27（读档 4–27）**（见 §3.1 与 `03_data_contract.md`；上文「当前 26」为 21.09 时点历史口径，保留不改）。v23 切片本身仅为字段/迁移/校验基础设施，不实现俘虏判定、撤离、身份权限、六类提议或停战等玩法；其中被俘判定/释放/届满、四类处置与 NPC 俘玩家专门分支已由后续 21.06 切片在零 schema/version/迁移变化前提下落地（见 §5.2）；21.05/21.06 被俘全面资格联动切片再补公开命令入口统一守卫与野望暂停：公开 `applyLiubiao196Command` 入口前置拦截被俘执行者/关联人物，NPC/系统内部改经 `applyLiubiao196CommandInternal(..., { playerGuard: false })` 复用同一 Core 而不继承玩家被俘态；`advanceDay` 以起始被俘快照令 `settleDailyAmbitions` 跳过达成/失效判定（死亡终止仍照常处理）。此切片零 schema/version/migration/通知 kind/eventType 变化，全面身份权限、UI 统一禁用提示与俘虏事件记忆仍未实现，相关规则仍按差异登记；其余差异登记不涉及运行代码或持久化字段变化。「手写玩法数值副本 / 无文档读取或生成入口」差异仍保留，MUST NOT 宣称已满足 `docs/README.md` §4 第 172 行「从文档读取或生成」；城市发展参数已由 `docs/rules/03_economy.md` 参数表经 `scripts/generate-domestic-development-params.ts` 生成 `src/simulation/generated/domesticDevelopmentParams.ts`，模拟与 UI 共用，且 `pretest` / `pretypecheck` / `prebuild` / `pretest:e2e` 自动生成；修筑城防参数（150 金/100 粮/+5/30 日）不在该生成表内，在 `src/simulation/liubiao196.ts` 以单一带类型常量 `liubiao196FortifyParams` 供模拟与 UI 共用，属既有「手写副本 / 无生成入口」差异的延续（见 `tasks/18_document_numeric_sources.md` §2.4.10），MUST NOT 宣称完成文档读取/生成或差异已消除；21.09 停战 60 日以单一带类型常量 `liubiao196TruceDurationDays` 承载，数值来自 `rules/05_diplomacy.md` §7:64，同属该差异延续（见 `tasks/18_document_numeric_sources.md` §2.4.17），MUST NOT 宣称差异已消除；本任务不改生成脚本与 generated 模块。其他玩法常数的全量迁移与数据入口仍待后续切片。历史默认精确数值的确认状态，本轮已由用户 2026-11-15 授权对四组 `待确认` 数值合理推断并统一改标 `[状态: 推断]`（推断 ≠ 来源核验通过、≠ 用户明确确认；独立依据与局限见 `docs/tasks/18` §2.4），不得将代码现值复制回文档冒充权威数据；上一轮 `docs/tasks/18` 训练参数来源核验与状态裁定切片结论 `待确认`（权威缺口登记，见其 §2 / §7）保留为历史记录，用户授权推断后其「阻断不解除」已解除（见 `docs/tasks/18` §2.4）。

**21.10 切片 B 追加（2026-11-29，历史口径保留不改）：**赠礼与断交以 `gift-diplomacy` / `break-treaty` 两个即时命令接入既有外交弹窗，复用 v27 顶层 `diplomacyCooldowns`（`gift` 恒空 `treatyKinds`、`break-treaty` 记录实际解除类型），**存档版本仍为 27（读档 4–27）**，零 schema/version/迁移/加载校验结构变化。外交数值来源已从手写常量切换为 `docs/rules/05_diplomacy.md` 末尾唯一机器表 → `scripts/generate-diplomacy-params.ts` → `src/simulation/generated/diplomacyParams.ts`；生成器渲染与写入均使用显式 CRLF 字节表示，生成文件因此在 Windows 与 Unix 保持字节一致；`pretypecheck` / `pretest` / `prebuild` / `pretest:e2e` 同时调用国内发展参数与外交参数两个生成器，模拟与 UI 共用生成结果。上文中「21.09 停战 60 日以手写常量承载 / 本任务不改生成脚本与 generated 模块」是 21.09 与 21.05/21.06 时点历史事实，现由本切片更新：停战 60 日与切片 A 的外交数值均改由生成模块派生。非外交数值的手写副本与无生成入口差异仍保留，`tasks/18` 全量迁移未完成；本切片不宣称整条 `21.10` / `21.08` / `21.07` 完成。

**21.02 民生切片增补（现行口径）：**存档现行为 v29（读档 4–29），每城新增必需 `welfare` 并完成 27→28 迁移，本轮再经 28→29 取较晚冷却并删除 `lastRelieveDate`；v27 为该增补前的历史版本。民生参数 `liubiao196CivicParams` 来源及无生成入口差异见 `docs/tasks/18_document_numeric_sources.md` §2.4.18。玩家安民现行为固定双资源、`pacify-city` 无 `method`，此调整不改变存档字段、版本或迁移链；NPC 仅新增规则要求的条件 gold-only 安民分支与共享城市排序修正；其他 NPC 决策不变。
