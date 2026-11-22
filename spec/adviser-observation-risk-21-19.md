# 顾问建议的观测时效与风险判定 · 最小切片（Gap 21.19 / §8）任务实现规格

- **状态：`Approved`**（Orchestrator 于 2026-11-20 显式批准；U1–U5 已裁定，见 §11 裁定记录）
- **来源需求：**本轮自主循环 iteration 5/10 的 Designer 切片。目标为 `docs/tasks/21_remaining_gaps.md:47` 子任务 `21.19`（「顾问完整动作候选与持久观测时效/风险」，当前状态「待执行」）的**最小切片**「顾问建议的观测时效与风险判定」。仅处理既有 `getLiubiao196AdviserRecommendations` 输出的 `observedDate` 与 `risk` 正确性。
- **任务性质：**把已确定的游戏规则转写为可测的任务规格。本规格**不创设、不改写游戏规则**；游戏行为唯一权威是 `docs/rules/06_npc.md` §8（`:95-112`）与 §8.1（`:114-121`）、`docs/rules/02_map.md` §7（`:62-75`）与 §8（`:77-85`）、`docs/design/01_vision.md` §3.5（`:79-87`）。
- **追踪 ID：**`R-NPC-003`（`docs/implementation/02_rule_map.md:46`、`:80`，锚点 `docs/rules/06_npc.md` §8；关联 `R-MAP-004` 的观测时效口径）；交互 `UI-GOV-003`，动作 `A-GOV-003`/`A-GOV-004`，流程 `F-NPC-001`（同上表行）。
- **Designer 工具边界：**本轮 Designer 只创建/编辑本文件 `spec/adviser-observation-risk-21-19.md`；**不修改** `docs/`、`src/`、`tests/`、`e2e/`、`package.json`、其它 `spec/` 或任何状态文件；不委派；不实现代码或测试。
- **依赖前提：**七类官职、玩家任免、NPC 补位、只读建议的候选生成、情报报告（`intelligenceReports`）与观测刷新链均已在当前运行链中存在（`src/simulation/liubiao196.ts`、既有测试 `tests/liubiao196.test.ts:1441-1472`、`:2660-2682`）。本切片**不需要**新增字段、不需要 schema/version/迁移改动，也不实现 `21.19` 的完整动作候选扩展。

---

## 1. 权威来源与当前边界

### 1.1 逐条规则锚点（仅引用，不改写）

| 规则锚点 | 本切片对应要求 |
|---|---|
| `docs/rules/06_npc.md` §8:103 | 君主打开建议面板时每名合格在任官员至多一条只读建议；建议 MUST 包含官员、官职、建议行动、依据、**依据数据的观测日期与风险等级**；MUST NOT 创建可自动执行的命令。 |
| §8:104 | 建议只能使用该官员依 `rules/02_map.md` §7 有权获知的信息；缺少任一关键事实时 MUST 标示「情报不足」，MUST NOT 以隐藏状态补足。 |
| §8:105 | 患病、重病、被俘或在途官员 MUST NOT 提供建议；太守离开任职城市时 MUST NOT 提供该城建议；其他七职官员须驻于本势力城市方可提供建议。 |
| §8:106 | 建议领域按官职固定：太守/主簿/别驾从事/治中从事 → 治理；军师/参军/将军 → 军事；长史 → 外交。 |
| §8:107–109 | 候选动作、动作 ID 字典序、目标 ID 字典序、全部必需参数与「情报不足」标示口径；本切片**不改**候选逻辑（见 §2.3）。 |
| §8:110 | **风险等级 MUST 按建议所依赖的最旧观测记录判定**：全部当前可见信息为低；至少一条 31–90 日过期信息为中；关键事实未知或最旧信息超过 90 日为高。风险等级只描述信息时效，不改变命令结果。 |
| §8:111 | 官职本身 MUST NOT 改变命令权限、资源产出、战斗公式、命令成功率或势力决策结果。 |
| §8.1:120 | 建议所依赖的最新数据为 30 日时风险 MUST 为低；31 日时 MUST 为中；91 日时 MUST 为高，**并 MUST 标示过期依据**。 |
| §8.1:121 | 打开/关闭建议面板 MUST NOT 改变规范状态、日期或 RNG 状态；建议 MUST NOT 绕过命令校验。 |
| `docs/rules/02_map.md` §7:66 | 情报可见状态 MUST 分为当前可见、已知但过期、未知三种；玩家与 NPC 使用同一判定。 |
| §7:67–69 | 可见范围口径（势力全部城市 + 与任一己方城市道路直接相连的城市）；当前可见城市的归属/人口/土地/城防/固定守军/可调守军 MUST 以当前状态精确呈现；隐藏资源、人物关系、未公开命令与其它城市 MUST NOT 因相邻视野公开。 |
| §7:71 | 每次成功状态转换写入一条观测记录，同一观察者与城市只保留最新；记录含观察者、城市、观测日期、来源 `own-city`/`adjacent-city`/`person-location` 及可见数值；写入不消耗随机数。 |
| §7:72 | 失去视野后的时效口径：≤30 日近期；31–90 日过期并提示可能变化；>90 日数值显示为未知。 |
| §7:74–75 | 观察者未获知的城市、人物、军队与资源状态 MUST NOT 被该观察者的决策、建议或界面读取；渲染、读取 UI 或浏览地图 MUST NOT 更新观测、消耗随机数或改变游戏状态。 |
| §8.1/§8.3 | 第 31 日标记过期、第 91 日隐去数值；反复打开面板 MUST NOT 改变观测日期、RNG 或规范状态。 |
| `docs/design/01_vision.md` §3.5:83–85 | 有效且未处于被俘/患病/远离辖区/执行任务状态的官员提供建议；每条建议都能看到**信息来源、时效和可信度**，定性风险提示由玩家自行取舍；不替玩家执行。 |

### 1.2 通读冲突检查与关键代码事实

- Designer 逐条核对 `06_npc.md` §8/§8.1、`02_map.md` §7/§8、`01_vision.md` §3.5、`21_remaining_gaps.md:47`、`02_rule_map.md:46/:80`、`03_data_contract.md:50/:189-193/:218` 及真实代码/测试落点后，**规则正文之间未发现直接矛盾**；本规格全部要求均为对既有规则的可测转写，未创设玩法数值、未改写规则。
- 当前供 Draft 登记的落地/边界问题共 5 项（U1 依赖观测集合与等价当前信息、U2 `insufficientInformation` 与 >90 日 high 的统一、U3 无建议/无观测时 `observedDate` 取值、U4 是否新增 UI 断言、U5 「当前可见城市必须已被当日刷新」与阈值合成状态的方法），见 §11。Designer 不自行裁决，保持 `Draft`。
- 关键代码事实（只读核对，Developer 实现时以源码为准；行号为本轮定位，最终须记录实际位置与符号）：
  - 输出类型 `Liubiao196AdviserRecommendation`：`src/simulation/liubiao196.ts:137-140`（`observedDate: Liubiao196Date`、`risk: 'low' | 'medium' | 'high'` 均为**必填**，当前无 nullable）。
  - 主函数 `getLiubiao196AdviserRecommendations`：`:1257-1400`；领域映射 `:1261-1265`；合格官员过滤 `:1266-1271`；无领域返回 `:1274-1277`；治理候选 `:1285-1323`；军事候选 `:1325-1372`；外交候选 `:1374-1388`；最终选取与返回 `:1390-1399`。
  - 失败分支现状（`:1392-1398`）：`insufficientInformation = !selected && domain !== 'governance' && visibleCityIds.size < state.cities.length`；`observedDate: state.date`；`risk: insufficientInformation ? 'high' : 'low'`。此为待修正的核心缺口。
  - 可见城市集合：`getLiubiao196VisibleCityIds:2617`；实际几何推导 `getObserverVisibleCityIds:2599-2615`；调用点 `:1279`。
  - 情报报告类型 `Liubiao196IntelligenceReport` `:47-51`（含 `observerFactionId`/`observerPersonId`/`cityId`/`observedDate`/`source`/可见数值）；状态字段 `state.intelligenceReports` `:133`；按观察者派生时效的 `getLiubiao196IntelligenceForObserver:2621-2641`（`age = dateOrdinal(state.date) - dateOrdinal(report.observedDate)`，`:2634`；`status` 几何优先 `current`，再按 ≤30/≤90 分 `recent`/`expired`/`unknown`，`:2635-2639`）。
  - 日期差 helper `dateOrdinal:2592-2597`；观测刷新 `refreshLiubiao196Intelligence:2643-2684`（可见城市写入 `state.date`，`:2665-2672`）。
  - 候选依赖的共享 helper：`getLiubiao196CityActionPersons:1120-1124`（同势力、驻城、存活、≥16 岁、非重病、非在途）、`getLiubiao196FriendlyRoute:250`、`minimumWinningTroops:410`、`liubiao196CityDefense:416`。
  - UI 展示：`src/Liubiao196.tsx:1399-1410`（`风险低/中/高` 与 `观测 YYYY-MM-DD` 已渲染，本切片不新增组件）。
  - 既有测试：`tests/liubiao196.test.ts:1441-1472`（含 `observedDate === initial.date`、`risk === 'low'`、情报不足 `risk === 'high'`、查询前后 `serializeLiubiao196State` 深度相等）、`:2660-2682`（只读/命令参数合法性）。
  - 验证脚本：`package.json` 的 `test`/`typecheck`/`build`/`test:e2e`；**无 `lint`**，`docs/tasks/19_automatic_spec_checks.md` 的 `spec-check` 尚未实现。

---

## 2. 范围

### 2.1 In-Scope（本切片 MUST 完成）

仅「既有顾问建议的 `observedDate` 与 `risk` 输出正确性」，共 8 项硬要求：

1. `risk` MUST 按该建议实际依赖的**最旧观测记录**分档：全部当前可见信息（最旧距当日 ≤30 日）→ `low`；至少一条 31–90 日过期信息 → `medium`；关键事实未知或最旧信息 >90 日 → `high`。
2. 30/31/91 日阈值 MUST 与 `02_map.md` §7:72、`06_npc.md` §8.1:120 一致；风险为 `medium`/`high` 时 MUST 在 `rationale` 中标示过期依据（日期与来源），不得只输出等级。
3. `observedDate` MUST 为该建议实际依赖观测中**最旧的一条**的 `observedDate`，而非无条件取 `state.date`。输出类型 MUST 保持 `Liubiao196Date` 必填，MUST NOT 新增 nullable/`null` 或改类型形状。
4. 依赖观测 MUST 至少覆盖治理、军事、外交三类现有推荐路径所依据的目标城市与相关人物位置情报，且 MUST 只取该官员依 `02_map.md` §7 有权获知的信息。
5. 缺关键事实（无观测、观测 >90 日、或所需信息依 §7 不可见）时 MUST 沿用 `insufficientInformation` 的「情报不足」语义判 `high`；但正常且全部依赖为当前可见信息的建议 MUST 判 `low`，MUST NOT 把所有情况都判 `high`。
6. `risk`/`observedDate` 为**输出派生值**：MUST NOT 改变候选动作集合、`actionId`、推荐命令、`command` 参数、资格判定、权限、资源、战斗或任何命令结果。
7. 查询 MUST 为只读：`getLiubiao196AdviserRecommendations` 调用前后规范状态（含 `intelligenceReports`、`rngState`、`date`）MUST 深度相等；MUST NOT 推进日期、刷新观测或消耗随机数。
8. UI 已展示 `risk`/`observedDate`，本切片 MUST NOT 新增组件；如补 UI 用例，只在 `tests/liubiao196-ui.test.tsx` 用既有 dispatch 路径，MUST NOT 用 `exact`。

### 2.2 同步义务（Developer 实现阶段，Designer 本轮不改）

- 在 `tests/liubiao196.test.ts` 覆盖 §9 的 TC-1–TC-10；若 U4 裁定新增 UI 断言，在 `tests/liubiao196-ui.test.tsx`（MUST NOT 用 `exact`）补 TC-11。
- 按 `docs/README.md` §6 联动登记受影响文档（§8）；其中 `02_rule_map.md` 的 `R-NPC-003`、`docs/tasks/21_remaining_gaps.md:47` 的 `21.19` 状态由 Developer 在测试覆盖后按各自三态规则更新。

### 2.3 Out-of-Scope / 硬边界（MUST NOT 越界，留后续切片）

- **完整动作候选扩展（`21.19` 其余部分）**：MUST NOT 实现 `08_npc.md` §8:107–109 的完整候选动作集、新增动作 ID、候选选择顺序调整或字典序重裁；候选生成逻辑保持现状（`:1285-1388`）。本切片结束后 `21.19` 仍为未完成。
- **schema/version/迁移**：MUST NOT 新增/删除/重命名字段，MUST NOT 改 `version`（当前 22）、MUST NOT 加 `N→N+1` 迁移或改加载校验结构；`observedDate`/`risk` 已存在。
- **玩法数值与命令结果**：MUST NOT 改 `30`/`90` 日以外的任何阈值、成本、冷却、战斗公式、成功率或权限；风险档位只是展示派生值。
- **候选取数来源**：MUST NOT 顺带把候选判定从当前可见状态改为读取持久报告数值（那属于完整动作候选扩展）；本切片只在输出层追加时效归因，候选仍按现状生成。MUST NOT 以隐藏状态补足缺事实。
- **不修复基线失败**：既有已知基线失败保持，新增 UI 用例 MUST NOT 用 `exact`。
- **不改 `docs/rules/**` 正文**、不改 `docs/content/**`、不改 `package.json` 脚本、不引入框架/状态机/EventBus、不新增 `docs/` 文档层文件。

### 2.4 重要边界说明（为何无悬挂状态）

`observedDate` 与 `risk` 均是 `Liubiao196AdviserRecommendation` 的既有必填输出字段，由 `state.intelligenceReports`（`:133`）与 `state.date` 派生，不新增持久化实体或引用；查询不写状态，故不产生任何跨实体悬挂状态。时效归因只读取既有报告，不缓存，不返回引用。`21.19` 的完整动作候选扩展仍需另立切片，本规格不关闭该子任务。

---

## 3. 受影响模块与依赖

> 以下落点为 Designer 起草阶段只读核对所得，用于定位，**不构成对 Developer 的额外授权**；实现以源码为准。

| 模块 / 依赖 | 位置（代码事实） | 本任务中的用途 |
|---|---|---|
| 建议输出类型 | `src/simulation/liubiao196.ts:137-140` | 保持 `observedDate: Liubiao196Date`、`risk: 'low'\|'medium'\|'high'` 必填，不改形状。 |
| 主函数 | `src/simulation/liubiao196.ts:1257-1400` | 主落点：在返回前计算依赖观测最旧日期与风险档位。 |
| 失败/返回分支 | `src/simulation/liubiao196.ts:1390-1399` | 修正 `observedDate: state.date`、`risk: insufficientInformation ? 'high' : 'low'` 的恒定取值。 |
| 可见城市集合 | `getLiubiao196VisibleCityIds:2617`、`getObserverVisibleCityIds:2599-2615`、调用点 `:1279` | 判定该官员有权获知的城市；MUST NOT 读取不可见城市隐藏状态。 |
| 情报报告与时效派生 | `Liubiao196IntelligenceReport:47-51`、`state.intelligenceReports:133`、`getLiubiao196IntelligenceForObserver:2621-2641`（`age` 计算 `:2634`） | 取观测日期与来源、判定是否关键事实未知。MUST NOT 把 `current` 状态等同于任意旧报告（见 U1/U5）。 |
| 日期差 helper | `dateOrdinal:2592-2597` | 与 `getLiubiao196IntelligenceForObserver` 同口径计算 `age`（日差）。 |
| 观测刷新 | `refreshLiubiao196Intelligence:2643-2684`（写入 `state.date` `:2665-2672`） | 说明正常游玩下可见城市报告为当日；阈值合成状态方法见 U5。 |
| 候选依赖 helper | `getLiubiao196CityActionPersons:1120-1124`、`getLiubiao196FriendlyRoute:250`、`minimumWinningTroops:410`、`liubiao196CityDefense:416` | 仅用于定位现有三类路径的判定依据，不修改其逻辑。 |
| UI 展示 | `src/Liubiao196.tsx:1399-1410` | 已展示 `风险低/中/高` 与 `观测 YYYY-MM-DD`；本切片不新增组件。 |
| 既有测试入口 | `tests/liubiao196.test.ts:1441-1472`、`:2660-2682`；`tests/liubiao196-ui.test.tsx`（dispatch 先例） | 新增/复用时效与风险断言；UI 用例 MUST NOT 用 `exact`。 |
| 验证脚本 | `package.json`：`test`/`typecheck`/`build`/`test:e2e`；无 `lint`、无 `spec-check` | 见 §10。 |

---

## 4. 功能需求（可测试，FR-*）

### FR-1 建议生成前提与只读性不变（§8:103–106、§8.1:121）

- 资格、领域映射、候选生成、命令构造与最终选取 MUST 保持现状（`:1257-1391`）；本切片只改输出层的 `observedDate`/`risk`（及为标示过期依据所需的 `rationale` 文案增补，MUST NOT 改变候选判定）。
- 查询 MUST 为纯函数式只读：调用前后 `serializeLiubiao196State(state)` MUST 深度相等；`rngState`、`date`、`intelligenceReports` 逐项不变；MUST NOT 推进日期或刷新观测。

### FR-2 风险等级三档判定（§8:110、§8.1:120、`02_map.md` §7:72）

- 设 `age(obs) = dateOrdinal(state.date) - dateOrdinal(obs.observedDate)`，`oldest` 为该建议依赖观测中的最大 `age`。
- `oldest ≤ 30` → `risk === 'low'`；`31 ≤ oldest ≤ 90` → `risk === 'medium'`；`oldest > 90` → `risk === 'high'`；关键事实未知 → `risk === 'high'`（见 FR-5）。
- 边界 MUST 精确：`30` 日低、`31` 日中、`90` 日中、`91` 日高（与 §8.1:120 的 30/31/91 用例一致）。
- MUST NOT 因建议无候选就把所有情况判 `high`；仅有关键事实未知（原 `insufficientInformation` 语义）或无有效观测时才可判 `high`。

### FR-3 observedDate 取最旧依赖观测（§8:103、§8:110、`01_vision.md` §3.5:85）

- `observedDate` MUST 等于该建议依赖观测中 `observedDate` 最早（即 `age` 最大）的一条的日期；MUST NOT 无条件取 `state.date`。
- 输出类型 MUST 保持 `Liubiao196Date` 必填；MUST NOT 新增 nullable、`null`、`unknown` 或改类型形状。
- 无候选/无可追溯观测时的取值规则见 U3（Draft 建议 `state.date` 兜底，但 MUST 在 `rationale` 中说明其为不可追溯兜底，MUST NOT 冒充观测来源）。

### FR-4 依赖观测集合与过期依据（§8:110、§8.1:120、`02_map.md` §7:67-74）

- 依赖观测 MUST 取「该建议实际用来判定前置条件」的观测记录；至少覆盖以下三类现有路径（`visibleCityIds` 由 `:1279` 派生）：
  - **治理**：`A-ECO-001` 的目标己方城市（人口/动员/城防等可见数值）；`A-GOV-001` 的目标己方城市及太守候选人的驻城位置；`A-GOV-003` 的受任人物驻城位置。
  - **军事**：`A-MIL-001` 的出发城（可调守军/训练）、目标城（城防/固定与可调守军/归属）与出征主将驻城位置；`A-MIL-002` 的出发城、目标城与调兵执行者驻城位置。
  - **外交**：`A-DIP-001` 的目标势力所在可见城市（归属）及其观测日期；条约/提议本身不是观测，不依赖观测日期。
- 每条依赖观测 MUST 来自观察者为该势力的报告（`observerFactionId === factionId`、`observerPersonId === null`），且对应城市 MUST 在 `visibleCityIds` 内；MUST NOT 读取不可见城市或报告以外的隐藏字段（隐藏资源、人物关系、未公开命令）。
- `risk` 为 `medium`/`high` 时 `rationale` MUST 含可追溯过期依据：至少一个依赖城市的 `cityId`/名称、其 `observedDate` 与距当日天数（如「依赖观测已过期 45 日」）；MUST NOT 编造来源或日期。

### FR-5 情报不足与未知口径（§8:104、§8:109、§8:110）

- 所需关键事实在依赖观测中不存在、`age > 90`、或依 `02_map.md` §7 不可见时，MUST 沿用 `insufficientInformation` 语义判 `risk === 'high'`，并在 `rationale` 标示「情报不足」。
- 仅当上述情形成立时判 `high`；正常且所有依赖为当前可见信息（≤30 日）的建议 MUST 判 `low`，避免把所有无候选情况泛化为 `high`。
- MUST NOT 以隐藏状态补足缺事实，MUST NOT 为凑出低风险而伪造 `observedDate`。

### FR-6 时效输出不改变玩法（§8:110–111、§8.1:121）

- `risk`/`observedDate` MUST 为输出派生值：MUST NOT 改变候选集合、`actionId`、推荐 `command` 及参数、`rationale`（除 FR-4/FR-5 要求的过期依据文案）、资格判定、权限、资源、战斗、命令成功率或 RNG。
- 同一状态与官员，无论风险高低，其 `command` MUST 保持与现状逐字段一致；采纳仍由玩家提交正常命令。

### FR-7 UI 展示与测试约束（`01_vision.md` §3.5:85、`src/Liubiao196.tsx:1399-1410`）

- `风险低/中/高` 与 `观测 YYYY-MM-DD` MUST 继续由既有 UI 直接渲染 `risk`/`observedDate`；本切片 MUST NOT 新增组件、改变面板结构或新增交互。
- 若补 UI 用例，MUST 只在 `tests/liubiao196-ui.test.tsx` 用既有 dispatch 路径，MUST NOT 用 `exact`（沿用基线问题登记）。

### FR-8 确定性与一致性（§8.1:121、`02_map.md` §7:75）

- 相同状态 + 相同 `factionId` 的重复查询 MUST 返回深度相等的建议数组；查询前后状态深度相等、`rngState`/`date` 不变。
- 风险阈值 MUST 与 `getLiubiao196IntelligenceForObserver`（`:2635-2639`）的 ≤30/≤90 时效分档使用同一 `age` 口径，MUST NOT 另立算法或另一套天数来源。

---

## 5. 数据 / 状态行为

- **无 schema 变更、无版本迁移。** `Liubiao196AdviserRecommendation.observedDate`/`risk` 已存在（`:137-140`）；本切片只改变其派生规则与必要时的 `rationale` 文案。MUST NOT 新增/删除/重命名持久化字段，MUST NOT 改 `version`（22）、`intelligenceReports` 结构或加载校验。
- **读取范围**：只读取 `state.date`、`state.intelligenceReports`（观察者为该势力的记录）与 `visibleCityIds` 推导结果；MUST NOT 读取不可见城市的隐藏状态（隐藏资源、人物关系、未公开命令与其它城市），MUST NOT 读取其它观察者的私人情报。
- **写入范围**：零写入。查询结果只作为返回数组，不写回 `state`；不追加 `log`/`notifications`，不改 `intelligenceReports[].observedDate`，不改 `rngState`，不推进 `date`。
- **AGE 口径**：`age = dateOrdinal(state.date) - dateOrdinal(obs.observedDate)`，与 `:2634` 一致。观测日期 MUST NOT 晚于 `state.date`（既有加载校验约束）；若出现非法数据按既有校验拒绝，本切片 MUST NOT 放宽校验。
- **风险与日期的对应**：`low` 对应 `oldest ≤ 30`（含 0 日当前可见）；`medium` 对应 `31–90`；`high` 对应 `>90` 或关键事实未知。无建议/无有效观测时 `observedDate` 取值见 U3（Draft 建议 `state.date` 兜底）。
- **不联动**：MUST NOT 改任何动作前置条件、资源、冷却、战斗、事件或 NPC 决策结果；本切片不含数值变化，`docs/tasks/18_document_numeric_sources.md` 无需为此改动（见 §8）。

---

## 6. UI 行为

- **既有展示沿用**：`src/Liubiao196.tsx:1399-1410` 已将 `risk` 映射为「低/中/高」并输出 `观测 YYYY-MM-DD`；本切片 MUST NOT 修改该 JSX、新增组件或改变面板开合行为。
- **面板只读性**：打开/关闭建议面板 MUST NOT 改变规范状态、日期、观测日期或 RNG（§8.1:121、`02_map.md` §8.3）；本切片查询只读性由 FR-1/FR-8 保证。
- **过期依据可见**：`medium`/`high` 的 `rationale` 由 FR-4 携带过期依据，复用既有 `<span>{recommendation.rationale}</span>` 展示，不新增字段或控件。
- **UI 测试（仅 U4 裁定后）**：若补断言，MUST 在 `tests/liubiao196-ui.test.tsx` 用既有 dispatch 路径，断言风险文案「中」与 `观测 YYYY-MM-DD` 日期；MUST NOT 用 `exact`。当前无 UI 结构变化，是否新增用例由 U4 决定。

---

## 7. 边界用例（B-*）

| 编号 | 边界 | MUST / MUST NOT 判定 |
|---|---|---|
| B1 | 全部依赖观测为当前可见（age 0） | `risk === 'low'`、`observedDate` 为当日；MUST NOT 判 `high`。 |
| B2 | 最旧依赖恰好 30/31 日 | 30 日 → `low`；31 日 → `medium`，`rationale` 含过期依据。 |
| B3 | 最旧依赖恰好 90/91 日 | 90 日 → `medium`；91 日 → `high`，`rationale` 含过期依据。 |
| B4 | 多观测取最旧 | 建议依赖多条观测时，`observedDate` 取最早日期、`risk` 按最旧 `age` 判；MUST NOT 取最新或平均值（口径待 U1 裁定）。 |
| B5 | 关键事实未知 / 无观测 | 判 `high` 并标示「情报不足」；`observedDate` 按 U3 兜底，MUST NOT 伪造当天冒充观测。 |
| B6 | 不可见城市 | MUST NOT 读取其隐藏状态；MUST NOT 因相邻视野公开其未公开数值。 |
| B7 | 无候选建议 | 保持 `actionId: null`、`command: null`；`risk`/`observedDate` 按 U3/U2 口径，MUST NOT 泛化判 `high`。 |
| B8 | 无领域/不合格/患病/重病/在途官员 | 与现状一致（不提供建议或不进入时效归因），本切片不改变资格语义。 |
| B9 | 查询副作用 | 调用前后状态深度相等、`rngState`/`date`/`intelligenceReports` 不变；重复查询深度相等。 |
| B10 | 玩法不变 | `risk`/`observedDate` 不改变候选、`actionId`、`command`、权限、资源、战斗、RNG；建议仍不自动执行。 |
| B11 | 类型形状 | `observedDate` 仍为必填 `Liubiao196Date`、`risk` 仍为三值枚举；MUST NOT 新增 nullable 或改字段。 |

---

## 8. 文档联动（Developer 实现阶段义务，Designer 本轮不改）

按 `docs/README.md` §6 同步下列文件；每份改后 MUST 按该文档 §4 通读自检一次：

| 文档 | 须同步内容 |
|---|---|
| `docs/implementation/02_rule_map.md` | `R-NPC-003`（`:46`、`:80`）备注更新为「只读建议已按最旧观测日期输出时效风险（低/中/高）与过期依据」；整条状态按 §0 三态与 `21.21` 核验另定，**MUST NOT 因本切片标整条 `R-NPC-003` 完成**（完整动作候选扩展仍待）。 |
| `docs/tasks/21_remaining_gaps.md` | `21.19`（`:47`）登记「时效/风险切片完成：`observedDate` 取最旧依赖观测、`risk` 三档、过期依据、查询只读；动作候选扩展仍待」；状态/完成条件按裁定更新，**MUST NOT 标整条 `21.19` 完成**。 |
| `docs/implementation/01_architecture.md` | 在顾问建议/情报时效清单登记时效风险派生与只读查询口径；不改架构、版本、字段表结构。 |
| `docs/implementation/03_data_contract.md` | **不改字段/版本/迁移/加载校验结构**（`observedDate`/`risk` 已存在）；仅在 `S-INT-KNOWLEDGE`（`:218`）或相关行补记「顾问建议的时效/风险按依赖最旧观测派生、查询不更新报告」。 |
| `docs/design/02_ui.md` / `04_actions.md` / `05_flows.md` | 仅按既有 ID（`UI-GOV-003`、`A-GOV-003`/`A-GOV-004`、`F-NPC-001`）行登记风险/观测日期展示与只读建议一致性；**MUST NOT 创设新玩法或新数值**。 |
| `docs/tasks/18_document_numeric_sources.md` | **Not applicable（可不改）**：本切片无数值变化，30/90 日阈值来自 `02_map.md` §7:72 与 `06_npc.md` §8.1:120 明文，不新增手写玩法数值副本、不引入生成入口；若实现中新增常量需先按 U1/规则权威核对并报 Designer。 |
| `docs/rules/**` | **不改正文**（唯一权威）。任何落地歧义按 §11 由 Orchestrator 裁定，MUST NOT 由 Developer 改写规则。 |

---

## 9. 验收标准与具体测试用例

> 各用例 MUST 调用真实运行链：`tests/liubiao196.test.ts` 直接调用 `getLiubiao196AdviserRecommendations`，UI（若 U4 裁定新增）用 `tests/liubiao196-ui.test.tsx` 既有 dispatch 路径。时效期望唯一依据为 `06_npc.md` §8/§8.1 与 `02_map.md` §7，不构成新规则来源。合成状态 MUST 说明构造方式与干扰隔离，不把合成日期当作新玩法保证。

### 9.1 验收标准（AC-*，逐条可判定）

| AC | 验收项 |
|---|---|
| AC-1 | 资格、领域映射、候选生成、命令与只读查询保持现状；查询前后状态与 RNG 深度相等（FR-1）。 |
| AC-2 | 风险三档精确：≤30 低、31–90 中、>90 高、关键事实未知高；30/31/90/91 边界正确（FR-2）。 |
| AC-3 | `observedDate` 为依赖观测中最旧日期，非恒定 `state.date`；类型必填不变（FR-3）。 |
| AC-4 | 依赖观测覆盖治理/军事/外交三类路径的目标城市与人物位置；只取有权获知信息；`medium`/`high` 含过期依据（FR-4）。 |
| AC-5 | 情报不足沿用 `insufficientInformation` 语义判高，正常情况不泛化判高；不读隐藏状态、不伪造日期（FR-5）。 |
| AC-6 | 时效输出不改变候选/`actionId`/`command`/权限/资源/战斗/RNG；重复查询深度相等（FR-6、FR-8）。 |
| AC-7 | UI 沿用既有风险与观测日期展示，不新增组件；UI 测试（若有）不用 `exact`（FR-7）。 |
| AC-8 | 文档联动完成且不误标整条 `21.19`/`R-NPC-003` 完成；无 schema/version/迁移与数值变化（§5、§8）。 |

### 9.2 具体测试用例（TC-*，Given / When / Then）

| 用例 | 覆盖 | Given / When / Then（含精确状态断言） |
|---|---|---|
| **TC-1** 当前可见（复用既有） | AC-1/2/3 | **Given** 既有测试 `tests/liubiao196.test.ts:1442-1447` 的任命 `kuai-yue` 为 `principal-clerk` 状态；**When** 调用 `getLiubiao196AdviserRecommendations(state, 'liu-biao')`；**Then** 该建议 `actionId === 'A-ECO-001'`、`command.type === 'recruit'`、`risk === 'low'`、`observedDate` 深度等于该依赖观测日期（当前可见时期望等于 `state.date`），候选/命令与现状一致。 |
| **TC-2** 查询只读与确定性 | AC-1/6 | **Given** 记录 `serializeLiubiao196State`、`rngState`、`date`、`intelligenceReports` 快照；**When** 连续两次查询；**Then** 两结果 `deepEqual`，状态快照逐项深度相等，无 `log`/`notifications` 增量（复用 `:1445/:1450-1451/:2668-2671` 口径）。 |
| **TC-3** 30/31 日边界 | AC-2/3/4 | **Given** 以 `createLiubiao196State(seed)` 为基础，为某在任官员建议所依赖的己方城市构造 `intelligenceReports` 中该观察者的观测记录，令其 `observedDate` 距 `state.date` 分别为 30 日与 31 日（其余依赖为当日，合成方式见 U5）；**When** 查询；**Then** 30 日时 `risk === 'low'`，31 日时 `risk === 'medium'` 且 `rationale` 含过期依据（城市与天数）。 |
| **TC-4** 90/91 日边界 | AC-2/3/4 | **Given** 同 TC-3，依赖观测距当日 90 日与 91 日；**When** 查询；**Then** 90 日 `risk === 'medium'`、91 日 `risk === 'high'` 且含过期依据。 |
| **TC-5** 多观测取最旧 | AC-2/3/4 | **Given** 为一条军事建议（`strategist`/`staff-officer`/`general`）构造出发城 10 日、目标城 40 日、主将驻城 5 日三条依赖观测；**When** 查询；**Then** `observedDate` 等于目标城那条（40 日）的 `observedDate`、`risk === 'medium'`，不取最新也不取平均（具体依赖集合待 U1 裁定）。 |
| **TC-6** 治理路径归因 | AC-4 | **Given** 在任 `principal-clerk`/`administrator` 等治理官员，构造 `A-ECO-001` 依赖的己方城市观测为 45 日（或 `A-GOV-001` 目标城 + 太守候选驻城）；**When** 查询；**Then** `risk === 'medium'`、`observedDate` 取该 45 日日期、`rationale` 含过期依据；候选仍为治理路径既有结果（不扩展动作）。 |
| **TC-7** 外交路径归因 | AC-4 | **Given** 在任 `chief-of-staff`，构造 `A-DIP-001` 目标势力所在可见城市观测为 60 日；**When** 查询；**Then** `risk === 'medium'`、`observedDate` 取该观测日期；条约/提议不改变归因。 |
| **TC-8** 情报不足/关键事实未知 | AC-5 | **Given** 复用既有 `cai-mao` 任 strategist 的 `high` 场景（`:1458-1465`，`visibleCityIds.size < state.cities.length` 且无候选）或构造所需依赖观测缺失；**When** 查询；**Then** `risk === 'high'`、`rationale` 匹配 `/情报不足/`；`observedDate` 按 U3 兜底且 MUST NOT 冒充观测来源。 |
| **TC-9** 时效不影响玩法 | AC-6 | **Given** 同一状态分别构造依赖观测为当日与 40 日的两份副本（其余完全相同）；**When** 分别查询；**Then** 两份建议的 `actionId`、`command`（逐字段）、`rationale` 中候选判定部分、资格与权限一致，仅 `risk`/`observedDate`（及过期依据文案）不同；`rngState`/`date` 不变。 |
| **TC-10** 不可见状态不被读取 | AC-5 | **Given** 某敌城/未观测城市不在 `visibleCityIds`，其隐藏数值被故意设为极端值；**When** 查询；**Then** 建议的 `risk`/`observedDate`/`command` 不受该城隐藏值影响，MUST NOT 出现其数值或来源。 |
| **TC-11** UI 展示（仅 U4 裁定新增） | AC-7 | **Given** 玩家君主驻襄阳、顾问建议含一条 `risk === 'medium'` 与一条近期观测的初始/合成存档；**When** 通过既有 dispatch 打开建议面板；**Then** 中风险条目显示风险「中」与 `观测 YYYY-MM-DD` 日期，与 `observedDate` 一致；新增 UI 用例 MUST NOT 用 `exact`。 |

**验收总标准**：TC-1–TC-10 MUST 覆盖 §8 时效/风险全部 MUST、§8.1:120/121 与 §7 阈值；本任务完成 MUST NOT 被报告为整条 `R-NPC-003`、`21.19` 完成或完整动作候选扩展完成；未决问题 U1–U5 裁定前 Developer MUST NOT 擅自选定口径实现。

---

## 10. 验证命令

仅使用 `package.json` 中真实存在的脚本；`pretest`/`pretypecheck`/`prebuild`/`pretest:e2e` 的既有钩子行为按项目约定执行：

- `npm run typecheck` — MUST 独立运行。
- `npm test` — MUST 运行，含新增/复用模拟器测试。
- `npm run build` — MUST 运行（本切片改 `src/simulation/liubiao196.ts`，涉及生产模拟逻辑）。
- `npm run test:e2e` — 条件执行：仅当 U4 裁定新增 UI 用例时 MUST 运行；否则 Not applicable 并记录理由，不把历史结果当本轮结果。

**项目无 `lint` 脚本，`docs/tasks/19_automatic_spec_checks.md` 的 `spec-check` 尚未实现，MUST NOT 假定、新增或声称这两类工具通过。** 既有基线失败（含已知 `exact` 参数问题）保持，新增用例 MUST 通过且 MUST NOT 借机修复基线。

---

## 11. 未决问题与 Orchestrator 裁定记录（已裁定，2026-11-20）

> 以下 U1–U5 已由 Orchestrator 逐条裁定。裁定均为对既有规则的落地解释，不改 `docs/rules/**` 正文、不创设玩法、不构成产品方向决策；规格据此由 `Draft` 升为 `Approved`。

- **U1 裁定（依赖观测集合与「等价当前信息」）→ 采用 Designer 口径：取该建议实际用来判定前置条件的观测中最旧一条；等价当前信息（自身数据或 `observedDate === state.date`）视为 0 日、判 low。** 各路径依赖集按 FR-4 与 TC-5/TC-6/TC-7 所列执行；MUST NOT 取最新、平均或无关的更旧观测，MUST NOT 编造更早日期。几何可见但报告陈旧的合成状态按实际 `observedDate` 计风险（与 U5 裁定一致）。
- **U2 裁定（`insufficientInformation` 与 >90 日 high）→ 统一为同一 `high` 语义，但 `rationale` 必须区分原因。** 关键事实未知/情报不足用「情报不足」措辞；最旧观测 >90 日用「过期依据（城市与天数）」措辞。`observedDate` 仍取可追溯最旧观测，MUST NOT 为凑 low 而伪造当天。
- **U3 裁定（无建议/无有效观测兜底）→ 采用 `state.date` 兜底并显式声明。** 类型保持必填 `Liubiao196Date`，不新增 nullable；`rationale` MUST 明确说明该日期是「无可追溯观测时的兜底」，MUST NOT 表述为真实观测来源。此兜底只用于不可追溯场景，不得用于有报告但陈旧的建议。
- **U4 裁定（UI 用例）→ 纳入 1 个 UI 用例，但 E2E 可记 Not applicable。** 在 `tests/liubiao196-ui.test.tsx` 用既有 dispatch 路径断言风险文案「中」与观测日期格式；**MUST NOT 使用 `exact`**。本切片无新浏览器路径，`test:e2e` 若未新增用例须如实记 `NOT-RUN`/Not applicable，不得冒充通过或失败。
- **U5 裁定（阈值合成状态）→ 允许合成「几何可见但报告陈旧」状态，但 MUST 显式标注为测试夹具。** `refreshLiubiao196Intelligence`（`:2643-2684`）在正常游玩的成功状态转换后刷新可见城市，故正常路径下当前可见报告为当日、风险 low；`02_map.md` §7:69 约束的是正常渲染不得隐藏或改写当前可见数值，不禁止为验证 30/31/90/91 边界构造合成状态。Developer/Simulator/Reviewer MUST NOT 把合成日期说成正常游玩保证；同时保留 TC-1 的真实当前可见 low 用例作为正常路径对照。

### 原始未决问题（Designer 提交 Draft 时记录，供追溯）

- **U1（依赖观测集合与「等价当前信息」，需裁定）**：一条建议可能依赖多条观测（目标城 + 相邻城 + 人物位置）。Designer 建议口径：取该建议**实际用来判定前置条件**的观测中最旧的一条（FR-4 已按治理/军事/外交三类列出候选依赖）；「等价当前信息」（如己方城市自身数据、`observedDate === state.date`）视为 0 日、判 `low`，MUST NOT 编造更早日期。请 Orchestrator 裁定各路径精确依赖集，并确认当前几何可见但报告陈旧的合成状态是否按实际报告日期计风险（见 U5）。裁定前 TC-5/TC-6/TC-7 的精确依赖不视为已定案。
- **U2（`insufficientInformation` 与 >90 日 high 的统一，需裁定）**：现状 `insufficientInformation` 已判 `high`（`:1392-1397`）；规则中「关键事实未知」与「最旧 >90 日」均判 `high`。Designer 建议统一为 `high`，但 `observedDate` 仍取可追溯最旧观测，MUST NOT 伪造当天。请 Orchestrator 确认二者是否共用同一 `high` 语义及 `rationale` 措辞区分（情报不足 vs 过期）。
- **U3（无建议/无有效观测时 `observedDate` 取值，需裁定）**：输出类型必填 `Liubiao196Date`，不新增 nullable。Designer 建议 `state.date` 作为不可追溯时的兜底，但 MUST 在 `rationale` 显式说明这是兜底、不冒充观测来源（避免与 `01_vision.md` §3.5:87「可追溯」冲突）。请 Orchestrator 确认该兜底措辞；若要求其它取值，需同步调整类型或另立口径。
- **U4（是否新增 UI 用例，需裁定）**：UI 已展示 `risk`/`observedDate`（`src/Liubiao196.tsx:1406`）。Designer 建议加 1 个 UI 用例断言风险文案「中」与观测日期，放在 `tests/liubiao196-ui.test.tsx` 用既有 dispatch 路径，MUST NOT 用 `exact`。请 Orchestrator 裁定是否纳入本切片；未纳入时 §10 的 `test:e2e` 为 Not applicable。
- **U5（「当前可见城市必已被当日刷新」与阈值合成方法，需知悉/裁定）**：`refreshLiubiao196Intelligence`（`:2643-2684`）会在每次成功状态转换后把可见城市的 `observedDate` 写为 `state.date`，故正常游玩路径下可见城市的报告为当日、风险应为 `low`。为验证 30/31/90/91 日阈值，TC-3/TC-4/TC-6/TC-7 需在测试内合成「几何可见但报告陈旧」的状态（直接构造 `intelligenceReports[].observedDate`），这并非正常游玩路径。Designer 建议允许此类合成并显式标注用途；请 Orchestrator 确认，并确认它不与 `02_map.md` §7:69「当前可见城市按当前状态精确呈现」冲突——若裁定冲突，需改为通过失去视野再逐日推进的真实路径构造过期观测，TC 断言与 U1 口径同步修订。

---

## 12. Designer 通读自检与交付摘要

- **自检结论**：逐条核对 `06_npc.md` §8/§8.1、`02_map.md` §7/§8、`01_vision.md` §3.5、`21_remaining_gaps.md:47`、`02_rule_map.md:46/:80`、`03_data_contract.md:50/:189-193/:218` 及真实代码/测试/E2E 落点后，规则正文之间未发现直接矛盾；规格全部要求均为对既有规则的可测转写，未创设玩法数值、未改写规则、未扩大范围（候选扩展明确划为 Out-of-Scope）。已按 `spec/README.md` Required contents 覆盖 Title / 状态 Draft / 来源需求 / 范围与 Out-of-Scope / FR / 受影响模块（真实行号）/ 数据状态行为 / UI 行为 / 边界用例 / AC + Given-When-Then / 验证命令 / 未决问题；未使用未配置的 lint/spec-check。
- **状态**：`Approved`（此行为 Designer 提交时的历史状态记录；权威状态以第 3 行与 §11 裁定记录为准，Orchestrator 于 2026-11-20 显式批准）。
- **覆盖摘要**：
  - 功能需求 **8** 条（FR-1 资格与只读性不变、FR-2 风险三档、FR-3 `observedDate` 取最旧、FR-4 依赖观测集与过期依据、FR-5 情报不足、FR-6 玩法不变、FR-7 UI 约束、FR-8 确定性与口径一致）；
  - 验收标准 **8** 条（AC-1 ~ AC-8）；
  - 具体测试用例 **11** 条（TC-1 ~ TC-11，含 30/31/90/91 边界、多观测取最旧、治理/军事/外交三路径归因、情报不足、只读性、不可见状态、UI）；
  - 边界用例 **11** 条（B1 ~ B11）。
- **未决问题**：U1（依赖观测集合与等价当前信息，推荐「取最旧、等价当前信息视为 0 日」）、U2（`insufficientInformation` 与 >90 日统一为 high、`observedDate` 仍可追溯）、U3（无建议兜底 `state.date` 并显式声明不冒充观测）、U4（建议加 1 个 UI 用例、不用 exact）、U5（当前可见报告陈旧的合成方法与 §7:69 一致性）。裁定前保持 `Draft`。
- **文档联动义务**：已在 §8 列出 Developer 实现阶段须同步的 7 类文档，并标注 `docs/rules/**` 不改正文、`21.19`/`R-NPC-003` 不得误标整条完成、`18_document_numeric_sources.md` 因无数值变化可不改并说明理由。
- **交付物**：仅本文件 `spec/adviser-observation-risk-21-19.md`；未修改其它任何文件。
