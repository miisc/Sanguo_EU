# 修筑城防 · 最小切片（Gap 21.01 / §8）任务实现规格

- **状态：`Approved`**（Orchestrator 于 2026-11-20 显式批准；U1/U2/U3/U4/U5/U6 已裁定，见 §11 裁定记录）。
- **来源需求：**本轮自主循环 iteration 3/5 的 Designer 切片。具体缺口为 `docs/tasks/21_remaining_gaps.md:29` 子任务 `21.01`（「城市工程：发展商业、发展农业与修筑城防」，当前状态「部分完成」）的剩余最小切片「修筑城防」。发展商业、发展农业及其参数生成、v22 冷却记录与迁移已完成；修筑城防尚未实现。
- **任务性质：**把已确定的游戏规则转写为可测的任务规格。本规格**不创设、不改写游戏规则**；游戏行为唯一权威是 `docs/rules/03_economy.md` §8（`:87-122`）、§1.1（`:14-22`）、§10 用例 13（`:153`）与用例 25（`:165`），计量口径遵循 `docs/rules/00_scale.md` §2（`:15-24`）、§3（`:26-35`）、§5 用例 5（`:49`），城防的战斗含义遵循 `docs/rules/04_military.md` §2（`:52`、`:56`）、§7 用例 2（`:158`）。
- **追踪 ID：**`R-ECO-006`（`docs/implementation/02_rule_map.md:62`、`:92`，锚点 `docs/rules/03_economy.md` §8）；交互 `UI-CITY-002`、`UI-CITY-004`，动作 `A-ECO-003`、`A-ECO-004`、`A-ECO-008`，流程 `F-ECO-002`（同上表行）。
- **Designer 工具边界：**本轮 Designer 只创建/编辑本文件 `spec/fortify-city-21-01.md`；**不修改** `docs/`、`src/`、`tests/`、`e2e/`、`package.json`、其它 `spec/` 或任何状态文件；不委派；不实现代码或测试。
- **依赖前提：**商业/农业动作、独立冷却、v22 存档与迁移链已完成；`cityWorks.lastFortifyDate` 字段及其加载校验已在 v22 存在（`src/simulation/liubiao196.ts:19`、`:2893-2898`）。本切片**不需要**新增字段、不需要 schema/version/迁移改动。

---

## 1. 权威来源与当前边界

### 1.1 逐条规则锚点（仅引用，不改写）

| 规则锚点 | 本切片对应要求 |
|---|---|
| `docs/rules/03_economy.md` §8:89 | 城市工程 MUST 包含发展商业、发展农业、修筑城防；三者 MUST 分别独立结算，互不占用对方的冷却。 |
| §8:90 | 发展商业/农业的玩家权限与执行者资格条款；本切片**不修改**该条款，城防沿用其同类资格结构。 |
| §8:91 | 修筑城防的执行者 MUST 为该城太守或该势力君主，且 MUST 存活、未在途、未处于重病，并满足 §1.1。 |
| §8:92 | 每城修筑城防 MUST 独立受 30 日冷却；同一城两次执行日期之差 MUST ≥ 30 日，且 MUST NOT 占用商业或农业冷却。 |
| §8:94 | 任何非法工程请求 MUST 明确失败且规范状态完全不变（资源、等级、冷却日期、日志与 RNG）；工程成功 MUST NOT 推进时间或改变人口、治安、军队、城市归属及 RNG。（该条字面针对商业/农业；城防按 §8:116-122 的同类工程语义沿用同一原子性口径，见 §5。） |
| §8:116 | 修筑城防：城防 MUST 变为 `min(100, 城防 + 5)`，上限 100；成本 MUST 为 150 金钱与 100 粮草。 |
| §8:117 | 城防已达 100 时，修筑城防 MUST 失败。（商业/农业满级不阻止城防，因三者独立结算，§8:89。） |
| §8:118 | 资源不足或处于冷却期内时，工程 MUST 失败且 MUST NOT 改变城市、资源或人物状态。 |
| §8:119 | 工程 MUST NOT 消耗天数。 |
| §8:120 | 治安 MUST 始终按 §3 公式计算，MUST NOT 被工程改写。 |
| §8:121 | 城市归属改变后，该城各工程的冷却记录 MUST 随城保留，不因易主重置。 |
| §8:122 | 工程 MUST NOT 产生暂停通知，结果只写入日志与战报。（本项目以 `log` 承载非战斗事件的「战报」语义，见 §5 与未决问题 U5。） |
| §1.1:18 | 城市内政执行者 MUST 属于该城所属势力，存活、年满 16 岁、未处于重病，且当前驻地 MUST 为办理城。 |
| §1.1:19 | 人物调动途中或担任在途出征主将/副将 MUST NOT 视为驻城；君主 MUST NOT 豁免驻城要求。 |
| §1.1:21 | 无符合条件的驻城人物时，相关城市行动 MUST 失败且 MUST NOT 改变任何状态；玩家、NPC 与顾问建议 MUST 使用同一资格判定。 |
| §10 用例 13（`:153`） | 同一城市修筑后第 29 日再次修筑 MUST 拒绝且规范状态不变；第 30 日满足其余条件时 MUST 允许；其他城市与其他工程冷却不受影响。城防 98 修筑 MUST 消耗 150 金/100 粮并变为 100；城防 100 修筑 MUST 失败且资源不变。 |
| §10 用例 25（`:165`） | 非君主/该城太守玩家、未驻城、未成年、死亡、重病、被俘、在途或执行任务的执行者 MUST 被拒绝，君主 MUST NOT 豁免驻城资格；所有拒绝 MUST 保持规范状态不变。 |
| `docs/rules/00_scale.md` §2:18-19 | 城防 MUST 为 0 至 100 之间的整数百分比点；城防 MUST 只提高固定守军的防御力。 |
| §3:31-34 | 取整方向由公式规定；结果 MUST 为整数；`min(100, fort + 5)` 不引入取整歧义。 |
| §5 用例 5（`:49`） | 任何写入城防的结果 MUST 被限制在 0 至 100。 |
| `docs/rules/04_military.md` §2:52 | 守方防御 = `固定守军 + 向下取整(可调守军 × (1 + (训练度 - 50)/100)) + 向下取整(固定守军 × 城防 / 100)`。 |
| §2:56 | 城防 MUST 只放大固定守军，MUST NOT 放大可调守军，也 MUST NOT 直接增加守方伤亡或攻方战力。 |
| §7 用例 2（`:158`） | 固定守军 500、城防 20 时守方防御中城防部分为 100；证明城防变化经既有公式生效。 |

### 1.2 通读冲突检查

- Designer 逐条核对 `03_economy.md` §8/§1.1/§10 用例 13、25、`00_scale.md` §2/§3/§5、`04_military.md` §2/§7、`21_remaining_gaps.md:29`、`02_rule_map.md:62/:92`、`03_data_contract.md:68/:172/:209/:287` 及真实代码落点后，**规则正文之间未发现直接矛盾**；本规格全部要求均为对既有规则的可测转写，未创设数值、未改写规则、未扩大范围。
- 需要在 `Draft` 阶段登记的落地/边界问题共 6 项（U1 参数来源、U2 易主时冷却保留、U3 无合法执行者禁用原因文案、U4 命令命名、U5 `log` 之外的既有情报刷新、U6 21.01/R-ECO-006 完成判定措辞），见 §11。Designer 不自行裁决，保持 `Draft`。
- 关键代码事实（只读核对，Developer 实现时以源码为准）：
  - 命令联合 `Liubiao196Command` 在 `src/simulation/liubiao196.ts:171-194`，现有发展命令联合项在 `:185`（`develop-commerce | develop-agriculture`）。
  - 城市动作处理分支：`develop-commerce`/`develop-agriculture` 在 `:2350-2377`，训练守军在 `:2378-2394`；二者均用 `fail(...)`（`:343`）抛错实现原子拒绝。
  - 执行者资格：`getLiubiao196CityActionPersons` 在 `:1105-1109`（同势力/驻城/存活/≥16 岁/非重病/非在途，`isPersonInTransit` 在 `:1100-1103`）；太守或君主过滤先例 `getLiubiao196DevelopmentOfficers` 在 `:428-433`、`getLiubiao196TrainTroopsOfficers` 在 `:415-420`。
  - 冷却 helper：`getLiubiao196DevelopmentCooldownRemaining` 在 `:435-439`（按 `dateOrdinal` 差，已有 `lastDevelopDate`/`lastAgricultureDate` 分支，无 `fortify`）。
  - 城防字段：`Liubiao196CityWorks` 在 `:19` 已含可选 `lastFortifyDate`；初始化 `cityWorks: {}` 在 `:870`；加载校验 `:2893-2898` 已含 `lastFortifyDate` 日期合法性/未来日期校验。
  - 城防防御公式 `liubiao196CityDefense` 在 `:408-413`，第三项为 `Math.floor(target.fixedGarrison * target.fort / 100)`；MUST NOT 修改。
  - 命令包装 `applyLiubiao196Command` 在 `:2522-2526`，成功后经 `refreshLiubiao196Intelligence`（`:2596-2636`）刷新可见城市的 `intelligenceReports[].fort`（`:2623`）；这是既有包装行为，非本切片新结算后果（见 U5）。
  - UI：`src/Liubiao196.tsx` 内部动作状态在 `:166`，发展预览/禁用原因在 `:344-368`，内政动作按钮组在 `:851-854`，发展表单在 `:922-938`，城市详情快捷入口在 `:1251`，右键菜单动作列表在 `:1441-1486`。
  - 生成脚本 `generate:domestic-development-params`（`package.json`）只覆盖商业/农业参数表（`docs/rules/03_economy.md:100-114`），城防参数不在其中（见 U1）。

---

## 2. 范围

### 2.1 In-Scope（本切片 MUST 完成）

仅「修筑城防」这一城市工程动作，共 9 项硬要求：

1. 新增 `fortify-city` 命令（命令名见 U4），作用对象为己方城市，执行者为符合资格的该城太守或该势力君主。
2. 成功后城防变为 `min(100, 当前城防 + 5)`；城防已达 100 时 MUST 失败。
3. 成功后扣该势力共同库存 150 金钱与 100 粮草；资源恰好等于成本时允许，任一资源不足时 MUST 失败。
4. 成功后按 `cityWorks.lastFortifyDate = 当前日期` 记录冷却；同城两次修筑间隔 < 30 日 MUST 失败，≥ 30 日 MUST 允许。
5. 城防冷却 MUST 与商业、农业、训练与民生冷却独立计时，互不阻塞。
6. 冷却记录随城，易主不重置；读档后剩余天数连续。
7. 所有拒绝/非法请求 MUST 原子拒绝：规范状态深度不变、不耗天、不耗 RNG、不追加 `log`/`notifications`。
8. 成功 MUST 不耗天、不改变人口/土地/农业/治安/动员比例/固定守军/可调守军/城市归属/民生修正，且 MUST NOT 改动商业或农业的冷却与等级；结果只追加 `log`（U5 的既有情报刷新除外），不新增 `notifications`、不构造或扩展 `Liubiao196BattleReport`、不暂停。
9. 按既有城市动作模式提供「修筑城防」UI 入口与禁用原因/预览；数值 MUST 来自模拟结果或模拟与 UI 共用的常量，UI MUST NOT 写死玩法数值副本。

### 2.2 同步义务（Developer 实现阶段，Designer 本轮不改）

- 在 `tests/liubiao196.test.ts`（模拟）、`tests/liubiao196-ui.test.tsx`、`e2e/mvp.spec.ts`（按需）覆盖 §9 用例；新增 UI 用例 MUST NOT 使用 `exact`（沿用基线问题登记）。
- 按 `docs/README.md` §6 联动登记受影响文档（§8），其中 `02_rule_map.md` 的 `R-ECO-006`、`21_remaining_gaps.md` 的 `21.01` 状态由 Developer 在实现并有测试覆盖后按各自三态规则更新；Designer 本轮不改任何文档。完成判定措辞见 U6。

### 2.3 Out-of-Scope / 硬边界（MUST NOT 越界，留后续切片）

- **商业/农业**：MUST NOT 重做、重构、改参数、改生成器或改其 UI；城防参数不进入 `domestic-development-parameters` 表与 generated 模块（见 U1）。
- **民生/治安（21.02）**：MUST NOT 实现安抚、赈济、临时征税，MUST NOT 改 `civicWorks` 字段语义、治安公式或民生修正；本切片不触碰 §9 任何条款。
- **训练**：MUST NOT 改 `liubiao196TrainingParams`、`civicWorks.lastTrainDate` 或训练动作。
- **防御/战斗公式**：MUST NOT 改 `liubiao196CityDefense`（`:408-413`）、`04_military.md` §2 防御公式或任何战斗结算；城防变化只通过既有公式自然生效。
- **schema/version/迁移**：MUST NOT 新增/删除/重命名字段，MUST NOT 改 `version`（当前 22）、MUST NOT 加 `N→N+1` 迁移或改加载校验结构；`lastFortifyDate` 与校验已存在（§5）。
- **战报/通知/暂停**：MUST NOT 新增 `notifications`、MUST NOT 构造或扩 `Liubiao196BattleReport`、MUST NOT 改暂停判定（`01_time.md` §7.1）。
- **新玩法数值**：MUST NOT 在规则、`docs/` 正文或 UI 复制/新设玩法数值；城防参数的权威来源是 `03_economy.md` §8 明文，代码常量化与差异登记按 U1 裁定执行。
- **不修复基线失败**：既有 `TS2769`、既有 UI/E2E 历史失败一律保持（见 `docs/tasks/21_remaining_gaps.md:49/:82/:134`）；新增 UI 用例 MUST NOT 用 `exact`。
- **不新建 `docs/` 文档层文件**、不改 `docs/rules/**` 正文、不改 `docs/content/**`、不改 `package.json` 脚本、不引入框架/状态机/EventBus。

### 2.4 重要边界说明（为何无悬挂状态）

`cityWorks.lastFortifyDate` 已在 v22 契约中存在（`03_data_contract.md:68/:172/:287`）且加载校验已覆盖（`:2893-2898`），初始化为 `{}`（`liubiao196.ts:870`），故本切片只**写入既有可选字段**，不需要补字段、补迁移或补默认值，不产生旧档不可读或悬挂引用。冷却记录绑定城市对象，城市易主时随 `cityWorks` 一起保留（§8:121），无需额外同步；城防值绑定 `City.fort`，同样随城保留。因此本切片不产生任何跨实体悬挂状态。

---

## 3. 受影响模块与依赖

> 以下落点为 Designer 起草阶段只读核对所得，用于定位，**不构成对 Developer 的额外授权**；实现以源码为准。

| 模块 / 依赖 | 位置（代码事实） | 本任务中的用途 |
|---|---|---|
| 命令联合 `Liubiao196Command` | `src/simulation/liubiao196.ts:171-194`（发展项 `:185`） | 新增 `fortify-city`（命名见 U4）联合项；不改其它命令。 |
| 城市动作处理分支 | `src/simulation/liubiao196.ts:2350-2377`（商业/农业先例）、`:2378-2394`（训练先例） | 主落点；新增与 `:2350-2377` 同构的原子分支。 |
| 失败原语 `fail` | `src/simulation/liubiao196.ts:343` | 所有拒绝在返回新 state 前抛错，保证深度不变。 |
| 执行者资格（共享） | `getLiubiao196CityActionPersons:1105-1109`、`isPersonInTransit:1100-1103` | 复用 §1.1 资格判定；MUST NOT 改资格逻辑。 |
| 太守/君主过滤先例 | `getLiubiao196DevelopmentOfficers:428-433`、`getLiubiao196TrainTroopsOfficers:415-420` | 城防可使用同类 helper 或复用发展 helper；资格口径 MUST 一致。 |
| 冷却 helper 先例 | `getLiubiao196DevelopmentCooldownRemaining:435-439`、`getLiubiao196TrainingCooldownRemaining:422-426` | 新增城防专用剩余天数判定（`lastFortifyDate`，30 日）；不复用商业/农业字段。 |
| 城防字段与初始化 | `Liubiao196CityWorks:19`、`cityWorks: {}:870` | 写入既有可选 `lastFortifyDate`，不新增字段。 |
| 加载校验 | `src/simulation/liubiao196.ts:2893-2898` | 已含 `lastFortifyDate` 校验；MUST NOT 改结构、MUST NOT 放宽或收紧。 |
| 防御公式 | `liubiao196CityDefense:408-413`、`docs/rules/04_military.md:52/:56` | 验证城防 +5 经既有公式影响固定守军防御；公式 MUST NOT 改。 |
| 命令包装与情报刷新 | `applyLiubiao196Command:2522-2526`、`refreshLiubiao196Intelligence:2596-2636`（`:2623`） | 成功后的既有情报刷新按 U5 处理；拒绝路径在包装前抛错，不会刷新。 |
| UI 内部动作状态 | `src/Liubiao196.tsx:166`、`:713` | 新增 `fortify-city` 到内部动作联合与切换分支。 |
| UI 预览与禁用原因 | `src/Liubiao196.tsx:344-368` | 按发展表单同构新增城防预览/禁用原因，数值读常量与模拟结果。 |
| UI 内政动作按钮 | `src/Liubiao196.tsx:851-854` | 新增「修筑城防」按钮；沿用 `canIssueCommands` 过滤口径。 |
| UI 表单 | `src/Liubiao196.tsx:922-938` | 新增「修筑城防表单」：`aria-label`、执行者选择、禁用原因 `role="status"`、确认按钮。 |
| UI 城市详情快捷入口 | `src/Liubiao196.tsx:1251` | 新增快捷按钮；仅己方城市可见。 |
| UI 右键菜单 | `src/Liubiao196.tsx:1441-1486`（动作表 `:1442`、点击 `:1484`） | 新增内政二级动作；沿用 `lockReason` 与 `governorDevelopmentAccess` 资格口径。 |
| 生成脚本 | `package.json` `generate:domestic-development-params`（pre* 钩子） | 城防参数不进入生成表（U1）；MUST NOT 改生成脚本或 generated 模块。 |
| 测试入口 | `tests/liubiao196.test.ts`（模拟，`structuredClone` + `deepEqual` 先例 `:2921-2931`）、`tests/liubiao196-ui.test.tsx`（三入口先例 `:1299-1353`）、`e2e/mvp.spec.ts`（`:911-958`） | 覆盖 §9 用例；真实调用链 `applyLiubiao196Command` / UI dispatch / E2E。 |
| 验证脚本 | `package.json`：`test` / `typecheck` / `build` / `test:e2e`；无 `lint`、无 `spec-check` | 见 §10。 |

---

## 4. 功能需求（可测试，FR-*）

### FR-1 命令与执行者资格（§8:91、§1.1:18-21、§10 用例 25）

- 新增命令 `fortify-city`（命名见 U4），字段形态与 `develop-commerce` 同类：`{ type, factionId, cityId, officerId }`。
- 执行者 MUST 为该城太守或该势力君主，且必须属于该城所属势力、存活、年满 16 岁、未处于重病、当前驻地为办理城，并且不在人物调动或在途出征主/副将集合中。
- 上述资格 MUST 复用 `getLiubiao196CityActionPersons`（`:1105-1109`）及太守/君主过滤（`:428-433` 同类 helper），MUST NOT 新增或放宽资格逻辑；君主 MUST NOT 豁免驻城要求。
- 无合格执行者时命令 MUST 失败且规范状态不变；不得回退为「任意本城人物」或「任意本势力人物」。

### FR-2 玩家授权与实体合法性（§8:90 同类结构、§1.1:21）

- 提交命令的玩家人物 MUST 为该势力君主或该城太守；否则 MUST 失败（沿用 `:2358-2360` 的权限判定结构）。
- 目标城市 MUST 存在且 MUST 属于 `factionId` 指定势力；`factionId` MUST 存在。敌城、中立城、不存在的城市/势力 MUST 失败。
- 玩家所属势力 MUST 与 `factionId` 一致（沿用 `:2357` 的 `playerCharacter.factionId !== owner.id` 判定）。

### FR-3 城防提升与上限（§8:116、§8:117、§10 用例 13、`00_scale.md` §5 用例 5）

- 成功后城防 MUST 变为 `min(100, 执行前城防 + 5)`；结果 MUST 为 0..100 的整数。
- 执行前城防已达 100 时 MUST 失败；城防 98 时 MUST 成功、扣费照常、城防变为 100。
- 商业 `land` 已达 10 或农业已达 10 MUST NOT 阻止修筑城防（三者独立结算，§8:89）。

### FR-4 成本与资源原子性（§8:116、§8:118、§1:12）

- 成本 MUST 为 150 金钱与 100 粮草，从该势力共同库存扣除。
- 金钱与粮草均恰好等于成本时 MUST 允许执行；任一资源少于成本时 MUST 失败且 MUST NOT 扣减任何资源。
- 资源不足 MUST 在写入任何状态前判定（沿用 `:2366` / `:2387` 的先扣费校验顺序）。

### FR-5 独立 30 日冷却（§8:92、§8:121、§10 用例 13）

- 成功后 MUST 写入 `cityWorks.lastFortifyDate = 当前日期`；该日期 MUST 不晚于当前日期且为合法日期。
- 同城两次修筑的日期差 MUST ≥ 30 日；第 29 日 MUST 拒绝、第 30 日 MUST 允许；跨月、跨年按实际经过天数（`dateOrdinal`）判断。
- 城防冷却 MUST 只读写 `cityWorks.lastFortifyDate`；MUST NOT 读写 `lastDevelopDate`、`lastAgricultureDate`、`civicWorks.*` 或训练冷却。
- 城防冷却 MUST 与其他城市、商业、农业、训练、民生冷却互不阻塞；任一项处于冷却 MUST NOT 改变其它项的剩余天数。

### FR-6 随城保留与读档连续（§8:121、`03_data_contract.md:68/:172/:209`）

- `lastFortifyDate` 与 `fort` 均属城市字段；城市易主后 MUST 保留原值与原冷却记录，MUST NOT 因易主重置或清空。
- 保存/读档后剩余冷却天数 MUST 与保存前一致；现有加载校验（`:2893-2898`）MUST NOT 因本切片放宽或收紧。

### FR-7 原子拒绝与确定性（§8:94、§8:118、§1.1:21）

- 以下任一情形 MUST 原子拒绝：无合法执行者、玩家权限不足、目标城/势力非法、城防已达 100、资源不足、冷却未满。
- 原子拒绝 MUST 保持规范状态深度不变，包括但不限于 `cities`（含 `fort`、`cityWorks`）、`factions[].resources`、`persons`、`log`、`notifications`、`intelligenceReports` 与 `rngState`；MUST NOT 耗天、MUST NOT 追加日志。
- 城防命令 MUST NOT 消耗 RNG；相同初始状态 + 相同命令序列 + 相同 RNG 状态 MUST 产生深度相等状态（沿用商业/农业 `:2911`/`:2918` 的 `rngState` 断言口径）。

### FR-8 成功结果边界：不耗天、只写日志（§8:119、§8:120、§8:122、`03_economy.md` §9 不联动）

- 成功 MUST NOT 耗天、MUST NOT 改变人口、土地等级、农业等级、治安、动员比例、固定守军、可调守军、城市归属、民生修正或训练度。
- 成功 MUST NOT 产生暂停通知、MUST NOT 新增 `notifications`、MUST NOT 构造或扩展 `Liubiao196BattleReport`；结果 MUST 仅追加一条明确日志（含城市名、城防前后值与 150 金/100 粮成本口径）。
- 治安 MUST 继续按 §3 公式派生，MUST NOT 因城防提升被改写（§8:120）。
- 城防变化对战斗的影响 MUST 仅经既有 `liubiao196CityDefense`（`:408-413`）的 `Math.floor(固定守军 × 城防 / 100)` 项体现；MUST NOT 改公式、MUST NOT 直接改守军或伤亡。

### FR-9 UI 入口、禁用原因与数值来源（§2.1 第 9 项、`copilot-instructions.md` 实现约定）

- 按既有城市动作模式在**常驻内政栏**、**城市详情快捷入口**、**城市右键菜单（内政二级）**同步提供「修筑城防」入口；MUST NOT 新增顶层菜单或新品类。
- 表单 MUST 展示执行者、当前城防 → 目标城防、成本、冷却剩余/本项冷却天数、禁用原因与成功日志；预览中的城防/防御数值 MUST 来自模拟结果或模拟与 UI 共用的常量对象，MUST NOT 在 JSX 写死玩法数值副本。
- 禁用时确认按钮 MUST 禁用并通过 `role="status"` 展示原因；原因文案按 U3 登记口径，不新增玩法数值、不暴露敌城隐藏信息。
- 新增 UI 测试 MUST NOT 用 `exact`；己方之外城市的详情/菜单 MUST NOT 出现修筑城防入口或资格信息。

---

## 5. 数据 / 状态行为

- **无 schema 变更、无版本迁移。** `Liubiao196CityWorks.lastFortifyDate` 已在 `:19` 定义、`:870` 初始化语境中存在、`:2893-2898` 校验；本切片只写入该既有可选字段与 `City.fort`，扣减 `Faction.resources.gold/food`，追加一条 `log`。MUST NOT 新增/删除/重命名持久化字段，MUST NOT 改 `version`（22）或加载校验结构。若 Developer 实现中发现确需字段变更，MUST 停止并报告 Orchestrator，由 Designer 修订规格，不得静默补字段或默认值。
- **对 `cities` 的影响（仅一条目标城）**：`fort = min(100, fort + 5)`（整数钳制）、`cityWorks.lastFortifyDate = 当前日期`；其余城市逐项深度不变。目标城的 `land`、`agriculture`、`population`、`publicOrderMood`/治安派生输入、`mobilizedPopulationPercent`、`fixedGarrison`、`movableGarrison`、`training`、`civicWorks`、`ownerFactionId` MUST 不变。
- **对 `factions` 的影响（仅一条势力）**：`resources.gold -= 150`、`resources.food -= 100`；其余字段与其它势力不变。资源恰好等于成本时扣后为 0，合法。
- **对 `log` / `notifications` / 战报 / 暂停的影响**：成功仅追加一条日志（如「襄阳修筑城防，城防由 98 提升至 100，耗费 150 金与 100 粮。」，98→100 取 §10 用例 13 的权威示例）；MUST NOT 新增 notifications、MUST NOT 构造或扩 `Liubiao196BattleReport`、MUST NOT 改 `pause` 判定。`applyLiubiao196Command`（`:2522-2526`）成功后会经 `refreshLiubiao196Intelligence`（`:2596-2636`）刷新可见城市情报中的 `fort`/`observedDate`（`:2623`），此为**既有包装行为**，沿用商业/农业成功路径，不算本切片新增结算后果；其是否需在规格中显式约束见 U5。
- **对 `rngState` 与日期的影响**：成功与拒绝均 MUST NOT 改 `rngState`；成功 MUST NOT 改 `date` 或任何日历/月度状态；拒绝路径在 `fail` 处抛错，不进入包装与情报刷新。
- **成本常量来源**：150 金 / 100 粮 / +5 / 30 日的权威出处是 `docs/rules/03_economy.md` §8:92、:116（规则明文，非「缺来源的推断值」）；但城防参数不在 `domestic-development-parameters` 生成表（`:100-114`），故代码常量化与差异登记按 U1 裁定执行。与 `docs/tasks/18_document_numeric_sources.md` §2.4.8 的 10% 损失率先例同构：`[状态: 推断]` 知悉项的对象是「代码手写常量 / 无文档读取生成入口」这一落地差异，**不是数值本身的规则出处**。裁定前 Developer MUST NOT 改生成表或 generated 模块，MUST NOT 宣称已完成文档读取/生成或把该差异标为已消除，MUST NOT 借机制造与权威规则不同的数值。

---

## 6. UI 行为

- **新增入口（沿用既有三处模式）**：常驻内政栏按钮组（`src/Liubiao196.tsx:851-854`）新增「修筑城防」；城市详情的 `city-development-shortcuts`（`:1251`）新增同名快捷按钮；城市右键菜单内政二级动作表（`:1442`）与点击分支（`:1484`）新增同名项。MUST NOT 新增顶层菜单、MUST NOT 改变 `commandLockReason` / `governorDevelopmentAccess` 的既有资格语义（`:1446-1449`）。
- **表单**：新增与 `:922-938` 同构的「修筑城防表单」（`aria-label` 固定），含执行者 `<select>`（候选来自同一资格 helper）、当前城防 → 目标城防（`min(100, fort+5)`）、成本（150 金/100 粮）、冷却剩余与 30 日说明、禁用原因 `role="status"`、确认按钮 `aria-describedby` 指向原因。预览数值 MUST 从共用常量/模拟结果读取，不在 JSX 写死。
- **禁用原因优先级**：无可用己方城市数据 → 玩家权限不足 → 城防已满（100）→ 冷却未满（剩余 N 日）→ 金/粮不足 → 无合格执行者；与 `developmentBlockReason`（`:357-363`）同构。无合法执行者时的文案见 U3。
- **不泄露敌情**：仅己方城市显示城防修筑入口与资格/成本信息；敌城详情与菜单 MUST NOT 出现这些字段（沿用 `:1351` 的 `doesNotMatch` 断言口径）。
- **成功反馈**：提交后日志区出现城防提升记录；不弹暂停、不生成战报弹窗；MUST NOT 在 UI 重复计算城防或防御数值。
- **UI 测试**：新增用例沿用 `tests/liubiao196-ui.test.tsx:1299-1353` 的 dispatch 与 `screen.getByRole` 模式；MUST NOT 用 `exact`（基线问题登记）。

---

## 7. 边界用例

| 编号 | 边界 | MUST / MUST NOT 判定 |
|---|---|---|
| B1 | 城防 100（§8:117、§10 用例 13） | MUST 失败；资源、`cityWorks`、`log`、`rngState` 与日期深度不变。 |
| B2 | 城防 98（§10 用例 13） | MUST 成功、城防变为 100、扣 150 金/100 粮、写 `lastFortifyDate`、追加一条 log。 |
| B3 | 城防 0 / 非整数非法存档 | 城防 0 合法可修；非整数/越界存档按既有加载校验拒绝，本切片 MUST NOT 放宽校验。 |
| B4 | 成本边界（§8:118） | 金/粮恰好等于 150/100 → 成功且扣后为 0；少 1 金或少 1 粮 → 失败且深度不变。 |
| B5 | 冷却 29/30 日（§10 用例 13） | 第 29 日拒绝、第 30 日允许；跨月、跨年按 `dateOrdinal` 差；失败不写 `lastFortifyDate`。 |
| B6 | 冷却独立（§8:89/:92） | 同城同日商业、农业、城防可各自成功一次；城防冷却不阻塞商业/农业，反之亦然；训练/民生字段不受影响。 |
| B7 | 执行者资格（§1.1） | 未成年、死亡、重病、在途（人物调动/出征主副将）、未驻城、非本势力、君主未驻城 → 均拒绝；无合格执行者 → 拒绝且状态不变。 |
| B8 | 玩家/实体合法性 | 非君主/非太守玩家、敌城、`factionId` 不存在、城市不存在 → 均拒绝且深度不变。 |
| B9 | 易主与读档（§8:121） | 修筑后城市易主，`fort` 与 `lastFortifyDate` 随城保留；读档后剩余冷却连续；新 owner MUST NOT 因易主获得重置。 |
| B10 | 不耗天与不联动（§8:119-120、§9） | 成功后日期不变；人口、土地、农业、治安、动员、守军、归属、民生修正、训练度逐项不变；不实现 `21.02` 任何民生动作。 |
| B11 | log-only（§8:122） | 成功仅追加一条 log；`notifications` 长度不变、无 `pause:true`、不构造/扩 `battleReport`；既有情报刷新按 U5 处理。 |
| B12 | RNG 与确定性 | 成功/拒绝均不耗 RNG；相同种子 + 命令序列 + RNG 状态结果深度相等；拒绝路径不触发情报刷新。 |

---

## 8. 文档联动（Developer 实现阶段义务，Designer 本轮不改）

按 `docs/README.md` §6 同步下列文件；每份改后 MUST 按该文档 §4 通读自检一次：

| 文档 | 须同步内容 |
|---|---|
| `docs/implementation/02_rule_map.md` | `R-ECO-006`（`:62`、`:92`）备注由「商业/农业已实现、城防仍未实现、整条待实现」更新为「三项城市工程均已实现」；状态是否改为 `已实现` 按 §0 三态规则与 `21.21` 核验结果裁定，**MUST NOT 因本切片顺带标整条 `R-ECO-006` 完成**（见 U6）。 |
| `docs/tasks/21_remaining_gaps.md` | `21.01`（`:29`、`:87`）在完成条件中登记「修筑城防已实现（+5/150 金/100 粮/30 日独立冷却/log-only），商业/农业/城防三项切片均完成」；状态与完成条件措辞按 U6 裁定，其它子任务一律保持。 |
| `docs/implementation/03_data_contract.md` | **无需改字段/版本/迁移/加载校验结构**；仅在 §2.10 `S-CITY-WORKS`（`:209`）把「城防动作仍未实现」登记为已实现，`S-CITY-CONTROL`（`:208`）城防写入口径补记；§1/§2.8/§5/§6 保持。 |
| `docs/implementation/01_architecture.md` | 在城市动作/工程清单登记修筑城防命令与城防写入、独立冷却、log-only 口径；若 U1 采用手写常量，按 §6.3 既有「手写副本 / 无生成入口」差异延续登记；不改架构、版本、字段表结构。 |
| `docs/design/02_ui.md` / `04_actions.md` / `05_flows.md` | 仅按既有 ID（`UI-CITY-002`/`UI-CITY-004`、`A-ECO-003`/`A-ECO-004`/`A-ECO-008`、`F-ECO-002`）行登记修筑城防入口/动作/流程一致性；**MUST NOT 创设新玩法或新数值**。 |
| `docs/tasks/18_document_numeric_sources.md` | 若 U1 采用候选 (a)，追加一节（建议接在 §2.4.9 之后）登记「权威出处 `03_economy.md` §8 明文，但代码以手写常量提供、无文档读取/生成入口」为 `[状态: 推断]` 知悉项（沿用 §2.4.8 的 10% 损失率措辞：知悉项对象是落地差异，数值权威出处仍是规则明文；MUST NOT 宣称完成文档读取/生成或把差异标为已消除）；不改规则正文，全量迁移仍待后续。 |
| `docs/rules/**` | **不改正文**（唯一权威）。任何落地歧义按 §11 由 Orchestrator 裁定，MUST NOT 由 Developer 自行改写规则。 |

---

## 9. 验收标准与具体测试用例

> 各用例 MUST 调用真实运行链：`tests/liubiao196.test.ts` 用 `applyLiubiao196Command`（命令名见 U4），UI 用 `tests/liubiao196-ui.test.tsx` 的既有 dispatch 路径，E2E 用 `e2e/mvp.spec.ts`。数值/状态预期唯一依据为 `03_economy.md` §8/§10 用例 13、25 与 `00_scale.md` §2，不构成新规则来源。

### 9.1 验收标准（AC-*，逐条可判定）

| AC | 验收项 |
|---|---|
| AC-1 | 命令存在且执行者符合 §1.1（太守或君主、驻城、存活、成年、非重病、非在途），资格逻辑未改；无合格执行者拒绝（FR-1）。 |
| AC-2 | 玩家须君主/该城太守，目标城须己方、势力合法；非法玩家/敌城/非法实体均拒绝且深度不变（FR-2）。 |
| AC-3 | 城防 `+5` 且钳制到 100；98→100 成功、100 拒绝；商业/农业满级不阻止城防（FR-3）。 |
| AC-4 | 扣 150 金/100 粮；恰好足够成功、少任一资源拒绝且不扣费（FR-4）。 |
| AC-5 | 30 日独立冷却：`lastFortifyDate` 写入、29 日拒绝/30 日允许、跨月跨年正确、与其它冷却互不阻塞（FR-5）。 |
| AC-6 | 易主与读档保留 `fort`/`lastFortifyDate`，剩余冷却连续；无 schema/version/迁移改动（FR-6、§5）。 |
| AC-7 | 所有拒绝原子：状态深度不变、不耗天、不耗 RNG、无日志/通知增量；确定性保持（FR-7）。 |
| AC-8 | 成功不耗天、不改人口/土地/农业/治安/动员/守军/归属/民生/训练；只追加一条 log，不新增通知/战报/暂停（FR-8）。 |
| AC-9 | 城防只经既有 `liubiao196CityDefense` 影响固定守军防御，公式未改（FR-8、§1.1）。 |
| AC-10 | UI 三入口、表单预览/禁用原因、数值不写死、不泄露敌情、UI 测试不用 `exact`；文档联动完成且不误标整条完成（FR-9、§8）。 |

### 9.2 具体测试用例（TC-*，Given / When / Then）

| 用例 | 覆盖 | Given / When / Then（含精确状态断言） |
|---|---|---|
| **TC-1** 成功链路 | AC-1/3/4/5/8 | **Given** `createLiubiao196State(seed)`，`xiangyang` 城防 `F<95`、己方、玩家为君主 `liu-biao` 且驻该城，金 ≥150、粮 ≥100，`cityWorks.lastFortifyDate` 为空；**When** `applyLiubiao196Command(state, {type:'fortify-city', factionId:'liu-biao', cityId:'xiangyang', officerId:'liu-biao'})`；**Then** 该城 `fort === F+5`、`cityWorks.lastFortifyDate` 深度等于 `state.date`，势力 `resources.gold === G-150`、`resources.food === S-100`，`log.at(-1)` 匹配 `/修筑城防/`，`date` 与 `rngState` 与执行前深度相等，其它城市逐项深度不变。 |
| **TC-2** 上限与钳制 | AC-3 | **Given** 同 TC-1 但 `fort=98`；**When** 修筑；**Then** `fort===100`、扣费照常、log 追加；另 Given `fort=100`、资源充足；**When** 修筑；**Then** 抛错，`structuredClone` 快照深度相等（资源、`fort`、`cityWorks`、`log`、`rngState` 全不变）。 |
| **TC-3** 成本边界 | AC-4 | **Given** 金恰好 150、粮恰好 100；**When** 修筑；**Then** 成功且两项资源为 0。另 Given 金 149 或粮 99（分别构造）；**When** 修筑；**Then** 抛错且快照深度相等、无部分扣费。 |
| **TC-4** 冷却 29/30 日 | AC-5 | **Given** 第 0 日已修筑，`lastFortifyDate` = 第 0 日；**When** 第 29 日以 `advance-day` 推进后提交修筑；**Then** 抛错且快照深度相等、`lastFortifyDate` 不变。另 Given 推进至第 30 日；**When** 修筑；**Then** 成功、`lastFortifyDate` 更新为第 30 日。跨月/跨年用真实日历构造重复断言（沿用 `:3053` 的跨年先例口径）。 |
| **TC-5** 冷却独立 | AC-5 | **Given** 同城同日，商业/农业/城防三项均未冷却、资源充足；**When** 依次提交 `develop-commerce`、`develop-agriculture`、`fortify-city`；**Then** 三项均成功，`lastDevelopDate`/`lastAgricultureDate`/`lastFortifyDate` 均等于当日；随后任一单项处于冷却时提交该单项被拒绝，但其它两项的剩余天数与记录不变。断言 `civicWorks` 与训练度不变（不联动 `21.02`/训练）。 |
| **TC-6** 执行者资格 | AC-1 | 沿用 `:2986-2987` 的构造口径，逐项 Given 非驻城君主、未成年驻城武将、重病驻城武将、已故驻城武将、在人物调动途中、在途出征主/副将、非本势力人物、无合格执行者的城市；**When** 以该 `officerId` 提交修筑；**Then** 全部抛错且快照深度相等（含 `log`/`rngState`/`date`）。再 Given 合格太守（非君主）驻城；**When** 以该太守执行且玩家为该城太守；**Then** 成功。 |
| **TC-7** 玩家与实体合法性 | AC-2 | **Given** `playerPersonId` 指向非君主/非太守人物；**When** 提交修筑；**Then** 抛错且快照深度相等。另 Given 目标城为敌城（如 `wancheng`）、`factionId` 不存在、`cityId` 不存在（分别构造）；**When** 提交；**Then** 抛错且快照深度相等。 |
| **TC-8** 易主与读档 | AC-6 | **Given** 第 0 日修筑成功；**When** 通过既有战斗/事件路径使该城易主（沿用既有易主测试夹具），或序列化后反序列化同一状态；**Then** 该城 `fort` 与 `cityWorks.lastFortifyDate` 与易主/读档前深度相等，第 29 日仍拒绝、第 30 日允许（在资源/资格满足时），新 owner 不因易主重置冷却。 |
| **TC-9** 防御公式生效 | AC-9 | **Given** 固定守军 `G>0`、可调守军与训练度固定，`fort=F`；**When** 记录 `liubiao196CityDefense(city)`；**Then** 修筑后 `fort=F+5`（或 100），新防御 = 旧防御 + `Math.floor(G × (F+5)/100) - Math.floor(G × F/100)`（钳制时按 100 计算）；公式源码与战斗结算未被本切片改动。 |
| **TC-10** 原子拒绝与确定性 | AC-7 | **Given** 记录 `rngState`、`date`、完整状态快照；**When** 对 TC-2/3/4/6/7 的每条拒绝路径调用命令；**Then** 每次 `assert.deepEqual(state, snapshot)` 成立且无日志/通知增量。另 Given 相同种子与初始状态；**When** 两次执行相同修筑命令序列；**Then** 两结果深度相等、`rngState` 不变。 |
| **TC-11** UI / E2E | AC-8/10 | **Given** 玩家君主驻襄阳的初始存档；**When** 经常驻内政栏、城市详情快捷入口、右键菜单内政二级分别进入「修筑城防表单」；**Then** 表单显示执行者、当前→目标城防、成本 150 金/100 粮、30 日冷却、禁用原因（构造资源不足/冷却/满级分别断言按钮 disabled），确认后日志出现 `/修筑城防/`；敌城详情/菜单不含入口与资格信息。E2E 在 `e2e/mvp.spec.ts` 复用既有暂停+存档夹具，断言存档中 `lastFortifyDate` 与城防值。新增 UI 用例 MUST NOT 用 `exact`。 |

**验收总标准**：TC-1–TC-11 覆盖 §8 城防全部 MUST、§10 用例 13/25、`00_scale.md` §5 用例 5 与 §11 边界；本任务完成 MUST NOT 被报告为整条 `R-ECO-006` 完成、其它子任务（尤其 `21.02`）完成；`21.01` 的完成判定措辞按 U6 由 Orchestrator 裁定。

---

## 10. 验证命令

仅使用 `package.json` 中真实存在的脚本；`pretest`/`pretypecheck`/`prebuild`/`pretest:e2e` 会调用 `generate:domestic-development-params`（只生成商业/农业参数表；城防参数不在其中，见 U1），按既有约定执行：

- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run test:e2e`

四项均为实现完成门禁；涉及模拟命令、UI 三入口与 E2E 存档，不得以仅通过类型检查替代。**项目无 `lint` 脚本，`docs/tasks/19_automatic_spec_checks.md` 的 `spec-check` 尚未实现，MUST NOT 假定、新增或声称这两类工具通过。** 既有基线失败保持，新增用例 MUST 通过且 MUST NOT 借机修复基线。

---

## 11. 未决问题与 Orchestrator 裁定记录（已裁定，2026-11-20）

> 以下 U1–U6 已由 Orchestrator 逐条裁定。裁定均为对既有规则的落地解释，不改 `docs/rules/**` 正文、不创设玩法、不构成产品方向决策；规格据此由 `Draft` 升为 `Approved`。

- **U1 裁定（城防参数来源）→ 采用候选 (a)：单一带类型手写常量 + `[状态: 推断]` 知悉项。** Developer MUST 在 `src/simulation/liubiao196.ts` 以单一常量对象（如 `liubiao196FortifyParams`，含 150 金 / 100 粮 / +5 / 30 日）提供，模拟与 UI 共用同一常量；在 `docs/tasks/18_document_numeric_sources.md` 登记「数值权威来自 `03_economy.md` §8 明文，但代码手写常量、无文档读取/生成入口」为 `[状态: 推断]` 知悉项——知悉项对象是**落地差异**，不得宣称数值本身无出处或来源核验通过。**MUST NOT** 改 `docs/rules/**`、`scripts/generate-domestic-development-params.ts`、`src/simulation/generated/domesticDevelopmentParams.ts` 或 `package.json` 钩子；MUST NOT 宣称已完成文档读取/生成或差异已消除；MUST NOT 制造与权威规则不同的数值。全量数值迁移仍由 `docs/tasks/18` 后续切片承接。
- **U2 裁定（易主后冷却）→ 确认「随城保留」口径。** `03_economy.md` §8:121 明文各工程冷却随城保留，`lastFortifyDate` 存于 `City.cityWorks`，随城对象转移自然成立。B9/TC-8 按此断言：`fort` 与 `lastFortifyDate` 在易主/读档前后深度相等，新 owner 不重置冷却。
- **U3 裁定（无合法执行者文案）→ 确认复用 `developmentBlockReason` 结构，原文排除项照抄。** 文案使用「无合格执行者：需要驻城的太守或本势力君主，且存活、成年、健康、未被俘、未在途或执行任务。」的修筑语境版本；即使当前 schema 无被俘字段，MUST NOT 删去「未被俘」等规则层资格表述（§10 用例 25）；不新增玩法数值、不改资格判定。
- **U4 裁定（命令命名）→ 采用 `fortify-city`。** 与本规格 slug 一致，语义明确且与既有内政命令同构；FR-1/§9 所有候选占位名按此定案。MUST NOT 另立别名或第二个命令。
- **U5 裁定（既有情报刷新）→ 确认为既有包装行为，不构成新后果，不绕过包装。** `applyLiubiao196Command:2522-2526` 成功后刷新可见城市 `intelligenceReports[].fort`/`observedDate` 与商业/农业路径一致；Developer MUST NOT 为本切片改包装函数。测试硬断言「成功仅追加一条 log、`notifications` 长度与内容不变、无 `pause:true`、不构造/扩战报」，情报刷新按既有行为记录、不算本切片新增结算后果。
- **U6 裁定（完成判定措辞）→ 可以把 `21.01` 记为「三项切片完成」并更新 `R-ECO-006` 备注，但 MUST NOT 顺带把整条 `R-ECO-006` 标 `已实现`。** `21.01`（`:29`）状态按 Developer 实际实现与测试更新为完成，明确仅指商业/农业/城防三项城市工程切片；`02_rule_map.md` `R-ECO-006` 的整条状态须按 §0 三态规则与 `21.21` 逐验收项核验另定，**不得因本切片闭合 `21.21`**。

### 原始未决问题（Designer 提交 Draft 时记录，供追溯）

- **U1（城防参数来源；主问题，需裁定）**：`docs/rules/03_economy.md` §8:92、:116 明文 150 金/100 粮/+5/30 日，来源明确；但城防参数**不在** `domestic-development-parameters` 表（`:100-114`，生成表仅商业/农业），运行代码若按既有 `domesticDevelopmentParams[kind]` 模式消费将无入口。候选：
  - **(a)（Designer 推荐）** 沿用 `spec/recall-campaign-21-04.md` U1、`spec/training-degree-implementation.md` §13 第 12 条与 `docs/tasks/18_document_numeric_sources.md` §2.4.8 的先例：在 `src/simulation/liubiao196.ts` 以单一带类型常量对象（如 `liubiao196FortifyParams`）提供 150/100/5/30，模拟与 UI 共用；在 `docs/tasks/18_document_numeric_sources.md` 登记「权威来自 `03_economy.md` §8 明文，但代码手写常量、无文档读取/生成入口」为 `[状态: 推断]` 知悉项（知悉项对象是落地差异，数值权威出处仍是规则明文；MUST NOT 宣称完成文档读取/生成或把差异标为已消除）；**不改规则正文、不改生成器与 generated 模块**。
  - **(b)** 扩展规则参数表并接入生成器钩子（改 `03_economy.md` 表格、`scripts/generate-domestic-development-params.ts`、generated 模块、`package.json` 生命周期）。代价大、超出最小切片，且会把「权威规则不改正文」的边界推给 Designer/Orchestrator。
  - **推荐理由**：(a) 与已批准的两个同类先例口径一致，满足最小切片与「不扩展其它模块」边界；(b) 的收益仅是统一生成入口，而全量数值迁移本就由 `docs/tasks/18` 后续切片承接，不应由 21.01 顺带完成。裁定前 Developer MUST NOT 改生成表或 generated 模块。
- **U2（易主后 `lastFortifyDate` 是否随城保留；需确认口径）**：Designer 的**待确认理解**为「随城保留」——`03_economy.md` §8:121 明文「各工程的冷却记录 MUST 随城保留，不因易主重置」，且 `lastFortifyDate` 存于 `City.cityWorks`，随城对象一起转移自然成立，`03_data_contract.md:68/:172` 亦登记「易主随城保留」。请 Orchestrator 确认该理解与 B9/TC-8 的断言口径；若另有读法，以裁定为准。Designer 不自行改写规则。
- **U3（无合法执行者时的 UI 禁用原因文案；需确认口径）**：Designer 建议复用 `developmentBlockReason`（`src/Liubiao196.tsx:362`）既有文案结构，仅把「发展」语境换为「修筑」，**原文排除项照抄**：「无合格执行者：需要驻城的太守或本势力君主，且存活、成年、健康、未被俘、未在途或执行任务。」；不新增玩法数值、不改变资格判定。虽然当前 schema 无被俘字段（`03_data_contract.md:204`），文案 MUST NOT 删去「未被俘」等规则层资格表述，以免与 §10 用例 25 不一致。请 Orchestrator 确认文案口径；裁定前 Developer MUST NOT 引入与 §1.1 不一致的表述。
- **U4（命令命名；需确认口径）**：Designer 推荐 `fortify-city`，理由是与本规格 slug `fortify-city-21-01` 一致，且与 `docs/tasks/18_document_numeric_sources.md:135` 所述既有内政命令 `develop` / `fortify` 同构。备选 `fortify`（更短，与 `:135` 字面一致）。请 Orchestrator 裁定；裁定前本规格 FR-1/§9 所有命令名以 `fortify-city` 为候选占位，不视为已定案。
- **U5（`log` 之外的既有情报刷新；需知悉/裁定断言口径）**：`applyLiubiao196Command:2522-2526` 在成功后无条件调用 `refreshLiubiao196Intelligence:2596-2636`，会刷新可见城市情报的 `fort`/`observedDate`（`:2623`）；商业/农业成功路径同样受影响。Designer 的**待确认理解**是：这是既有包装行为，符合 §8:122「不产生暂停通知」的硬约束，不构成新增 `notifications`/战报，本切片 MUST NOT 为此改包装函数；测试对「log 追加 + notifications 长度不变 + 无 pause 通知」做硬断言，不把情报刷新当作本切片新后果。请 Orchestrator 确认；若要求严格「只写 log」，则需另行由 Designer 修订并要求 Developer 绕过既有包装（会扩大范围）。
- **U6（`21.01` / `R-ECO-006` 完成判定措辞；需裁定）**：`21.01` 涵盖商业、农业、城防三项工程，城防实现后三项切片均完成；但 `02_rule_map.md:62` 现备注「整条规则保持待实现」，`21.01:29` 完成条件写「不得据此标整条城市工程规则完成」。Designer 的**待确认理解**是：可把 `21.01` 记为「三项切片完成」并在 `R-ECO-006` 备注写明城防已实现；**MUST NOT 顺带把整条 `R-ECO-006` 标 `已实现`**，其状态按 `02_rule_map.md` §0 三态规则与 `21.21` 逐验收项核验结果由 Orchestrator 裁定。请 Orchestrator 确认该措辞；Designer 不自行裁决。

---

## 12. Designer 通读自检与交付摘要

- **自检结论**：逐条核对 `03_economy.md` §8/§1.1/§10 用例 13、25、`00_scale.md` §2/§3/§5、`04_military.md` §2/§7、`21_remaining_gaps.md:29/:87`、`02_rule_map.md:62/:92`、`03_data_contract.md:68/:172/:208-209/:287`、`18_document_numeric_sources.md:135/:158-165` 及真实代码/测试/E2E 落点后，规则正文之间未发现直接矛盾；规格全部要求均为对既有规则的可测转写，未创设数值、未改写规则、未扩大范围。已按 `spec/README.md` Required contents 覆盖 Title / 状态 / 来源需求 / 范围（含 Out-of-Scope）/ FR / 受影响模块（真实行号）/ 数据状态行为 / UI 行为 / 边界用例 / AC + Given-When-Then / 验证命令 / 未决问题。
- **状态**：`Approved`（Orchestrator 于 2026-11-20 显式批准；此行为 Designer 提交时的历史状态记录，权威状态以第 3 行与 §11 裁定记录为准）。
- **覆盖摘要**：
  - 功能需求 **9** 条（FR-1 ~ FR-9：命令与执行者资格、玩家/实体合法性、上限与钳制、成本原子性、独立冷却、随城保留、原子拒绝与确定性、不耗天与 log-only、UI 与数值来源）；
  - 验收标准 **10** 条（AC-1 ~ AC-10）；
  - 具体测试用例 **11** 条（TC-1 ~ TC-11，含 98→100 钳制、100 拒绝、29/30 日冷却、成本少 1、资格各过滤项、易主/读档、防御公式、原子深度、UI/E2E）；
  - 边界用例 **12** 条（B1 ~ B12）。
- **未决问题**：U1（参数来源，推荐候选 a）、U2（易主时冷却保留，理解为随城保留）、U3（禁用原因文案）、U4（命令命名，推荐 `fortify-city`）、U5（既有情报刷新断言口径）、U6（`21.01`/`R-ECO-006` 完成判定措辞）；裁定前保持 `Draft`。
- **文档联动义务**：已在 §8 列出 Developer 实现阶段须同步的 7 类文档，并标注 `docs/rules/**` 不改正文、`R-ECO-006` 与 `21.01` 不得误标整条完成。
- **交付物**：仅本文件 `spec/fortify-city-21-01.md`；未修改其它任何文件。
