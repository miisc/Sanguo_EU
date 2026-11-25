# 事件归属变化导致城中人物撤离 · 最小切片（Gap 21.05 / §5.2 事件分支）任务实现规格

- **状态：`Approved`**。依据用户 2026-11-24「全部连续推进所有缺口」的明确授权，本轮 Designer 直接产出可实施的 Approved 规格；按 `.github/copilot-instructions.md` 工作流，Developer 实施前由 Orchestrator 复核本确切版本并对 §11 的开放项（尤其 U7 张绣事件转移条款冲突）登记处置。规格为任务级要求，**不创设、不改写游戏规则**。
- **来源需求**：`docs/tasks/21_remaining_gaps.md:33` 子任务 `21.05`（全军覆没战死与城破人物撤离，状态「部分完成」）的剩余最小切片「§5.2 事件导致城市归属变化时的城内人物撤离」。前序切片：`spec/battle-death-21-05.md`（§5.1）、`spec/city-fall-evacuation-21-05.md`（G9，§5.2 战斗占领分支）均已实现；G9 规格 §2.3、U3、B10/TC-12 明确把本分支登记为「后续切片」，本规格承接该移交。
- **权威规则（唯一行为依据）**：`docs/rules/04_military.md` §5.2:121-127；§5.1:108-116（仅用于说明「攻方获胜」才触发战死）；§5.3:129-147（仅用于说明「攻方获胜」才触发被俘）；`docs/rules/02_map.md` §4（目的地天数与并列口径）；`docs/rules/01_time.md` §7.1（暂停判定不变）；`docs/content/02_events.md` §1.1（事件清单与固定结果）。本规格不新增数值、不改规则正文。
- **追踪 ID**：`R-MIL-004`（`docs/implementation/02_rule_map.md:41`、`:87`）；既有交互 `UI-MIL-001`、动作 `A-MIL-001`、流程 `F-MIL-001`。
- **Designer 工具边界**：本轮只创建本文件 `spec/event-city-transfer-evacuation-21-05.md`；**不修改** `docs/`、`src/`、`tests/`、`e2e/`、`package.json`、其它 `spec/` 或任何状态文件；不实现代码/测试；不委派。
- **依赖前提（已就绪）**：G9 撤离 helper 三件套（`evacuationDestination` / `clearFactionlessReferences` / `evacuatePersons`，`src/simulation/liubiao196.ts:1005-1082`）、`resolvePersonDeaths`、显式 `Person.captive` / `factionId: string | null`。**零 schema / 零 version / 零迁移 / 零加载校验结构变化**；现行版本为 **v24**（`:138`、`:888`、`:4317`，加载接受表 `:3656` 含 24），所有措辞一律写 v24，**禁止写成 v23**。若实现中发现确需字段/版本变更，MUST 停止并报告 Orchestrator。

---

## 1. 权威来源与关键代码事实（只读核对，Developer 以源码为准）

### 1.1 逐条规则锚点

| 锚点 | 本切片对应要求 |
|---|---|
| `04_military.md` §5.2:121 | 城市归属改变（战斗占领或 `content/02_events.md` 规定的归属变化）时，城内原归属势力人物 MUST 在改变归属的同一步内撤离。本切片只承接**事件归属变化分支**（FR-1）。 |
| §5.2:122 | 目的地为原势力控制城市中按 `02_map.md` §4 总天数最少者，并列取城市 ID 字典序最小者（逐字段复用 G9 FR-2 / U1）。 |
| §5.2:123 | 原势力无控制城市（含 G9 U7「有城但不可达」）时转浪人：`factionId=null`、`office='none'`、留原城、忠诚/好感不变、满足引用闭包（FR-4/FR-5）。 |
| §5.2:124-125 | 不耗天/粮、不改属性/健康/忠诚/关系、不带走守军/金粮；驻地变更（FR-6）。 |
| §5.2:126 | 新归属势力人物不撤离；原太守迁出后原城无太守（FR-4/FR-8）。 |
| §5.2:127 | 只写日志与天下动态，不产生暂停通知（FR-9）。 |
| §5.1:112/115、§5.3:133 | 战死/被俘明文限定「攻方获胜」的战斗；事件易主不属攻方获胜战斗，故**不新增战死、不新增被俘**（U5）。 |
| `02_events.md` §1.1:21/:24 | 「张绣归附曹操」「孙权攻取江夏」为规定的城市归属变化；其余历史事件与 25 个随机事件不改城市归属。 |

### 1.2 触发面事实（全量核对，非推断）

`src/simulation/liubiao196.ts` 全文件对 `ownerFactionId` 的写入**只有三处**：

1. `:1684`（`resolveCampaigns` 攻方胜，战斗占领）——**G9 已实现，本切片不改**。
2. `:2440`（`zhang-xiu-submits-199`：宛城 `zhang-xiu` → `cao-cao`）——本切片触发点 A。
3. `:2475`（`sun-quan-takes-jiangxia-208`：江夏 `huang-zu` → `sun-quan`）——本切片触发点 B。

因此事件触发面**精确等于这两个分支**，无其它城市 owner 变更路径：

- `liu-bei-arrives-201`（`:2446-2462`）只做人物改属与驻地迁新野，目标势力已无本场景城市，**不改任何城市归属** → 不触发 §5.2。
- `cai-intervention-207`（`:2390-2420`）、`jingzhou-tension-196`（`:2364-2380`）、随机事件 `applyEventEffect`（`:2637`）均不改归属。
- `cao-cao-south-208`（`:2483-2505`）通过 `launch-campaign` 走战斗路径，由 `resolveCampaigns` 的 G9 逻辑处理 → 本切片不改。
- 劝降/割城：`docs/rules/05_diplomacy.md` §9:85 规定全城并入，但代码 `Liubiao196Command` 的 `propose-diplomacy.action` 仅 `'alliance' | 'peace' | 'marriage'`（`:220`），劝降未实现（属 `21.07`/`21.10`）→ 当前无此路径，本切片不预留、不实现。

### 1.3 触发点事实与 G9 helper 可复用签名

- 结算入口：`advanceDay`（`:2820-2890`）先 `resolveCampaigns(next)`（`:2842`），后 `updateAdditionalHistoricalEvents(next)`（`:2866`）。事件撤离 MUST 发生在**事件结算函数内部、各触发分支的 `if (triggered)` 块中**，与既有事件通知（`:2508-2513`）和 `historicalEvents` 状态/事件 log（`:2514-2520`）处于**同一次 `advanceDay` 调用的同一步**；MUST NOT 放在 `advanceDay` 末尾统一处理、MUST NOT 放进 `resolveCampaigns`、MUST NOT 新增命令。
- `updateAdditionalHistoricalEvents` 定义于 `:2422-2523`，按 `src/simulation/eventCatalog.ts:242-248` 的固定顺序遍历 `additionalHistoricalEvents`，仅处理 `status === 'unseen'` 且日期已到的定义，`next` 逐条累积。
- 可复用 helper（**签名与行为逐字段复用，禁止重写算法、禁止改 helper 源码**）：
  - `evacuationDestination(state: Liubiao196State, originalFactionId: string, fromCityId: string): string | null`（`:1005-1034`）
  - `clearFactionlessReferences(state: Liubiao196State, evacueeIds: ReadonlySet<string>): Liubiao196State`（`:1040-1057`）
  - `evacuatePersons(state: Liubiao196State, evacuees: readonly Liubiao196Person[], fromCityId: string, originalFactionId: string): Liubiao196State`（`:1061-1082`）
  - 该 helper 内部过滤条件固定为 `status === 'alive' && captive === null && cityId === fromCityId && factionId === originalFactionId`（`:1062-1063`）；有目的地只写 `cityId` 并追加「撤离至…」日志，无可用目的地则 `clearFactionlessReferences` + `factionId=null`/`office='none'`/留原城 + 「转为浪人」日志。调用方 MUST 传入**归属写入前**的原势力 ID 与**事件城市 ID**。
- 开局事实：宛城内 `zhang-xiu`/`jia-xu`/`hu-che-er` 3 人属 `zhang-xiu`（`:334`）；江夏仅 `huang-zu` 1 人属 `huang-zu`（`:332`），故默认开局下江夏事件在黄祖死亡后无存活原势力人物可撤，TC 须构造额外黄祖余部才能覆盖撤离分支。

---

## 2. 范围

### 2.1 In-Scope（本切片 MUST 完成）

仅两处事件归属变化分支的同一步撤离：`zhang-xiu-submits-199`（宛城→曹操）与 `sun-quan-takes-jiangxia-208`（江夏→孙权）。逐字段复用 G9 §5.2 口径：

1. 在两分支的 `if (triggered)` 块内、城市 `ownerFactionId` 写入生效后，以**写入前的城市归属势力**为 `originalFactionId`、以事件城市为 `fromCityId`，调用 `evacuatePersons`。
2. 对象精确为事件城市中 `status === 'alive'`、`captive === null`、`factionId === 原归属势力` 的人物；新归属势力人物与其它城人物不动（helper 已过滤）。
3. 目的地算法、并列字典序、不实际行军、不写路线/日期/粮草：**完全复用** `evacuationDestination`（G9 FR-2/U1）。
4. 原势力无城或 G9 U7 不可达：转浪人（`factionId=null`、`office='none'`、留原城、忠诚/好感不变），**完全复用** `clearFactionlessReferences`（G9 FR-4/FR-5/U8）。
5. 官职：撤离者 `office` 保持原值随城迁出；无城浪人置 `'none'`；不新任命太守、原城无该势力存活太守（G9 FR-6/U6）。
6. 原子/不变量：同一步完成，不耗天/粮/兵/RNG，不改城市数值/资源/人物属性/健康/忠诚/好感/关系/战报/通知/pause（G9 FR-8/FR-11）。
7. 日志：只追加 `log`（helper 自带「撤离至…」与「转为浪人」两类），天下动态按既有派生呈现；不新增 `notifications`（G9 FR-11/U5）。
8. 张绣分支的**事件固定结果改写与撤离的互斥**：撤离对象 MUST NOT 再被事件的「张绣势力人物转入曹操」条款改写（U7），保证 §5.2 用例 14 的 `factionId` 保持原势力。
9. 测试覆盖：`tests/liubiao196.test.ts` 覆盖两个触发分支、目的地/浪人两后果、太守、引用闭包、原子/确定性、存档往返 v24、与 G9 战斗路径区分；迁移 G9 TC-12 旧断言（U6）；UI 若新增断言 **MUST NOT 用 `exact`**。

### 2.2 Out-of-Scope / 硬边界（MUST NOT 越界）

- **战斗占领路径不变**：`resolveCampaigns` 的 G9 撤离（含守军合计判定、副将出发城易主、§5.3 被俘判定）MUST NOT 被改写；G9 既有断言（撤离 TC-1~TC-11、副将 TC-2/B6、被俘 TC-1~TC-12 等）保持。
- **事件易主不产生被俘/战死**：§5.1/§5.3 仅限「攻方获胜」战斗；事件易主不生成战斗报告、不写 `Person.captive`、不新增 §5.1 战死（U5）。`sun-quan-takes-jiangxia-208` 中黄祖死亡是 `02_events.md` §1.1 的**事件固定结果**（现有代码 `:2476-2478`），本切片 MUST NOT 把它改写为战死/被俘，也 MUST NOT 删除它。
- **事件本身的目标/概率/条件/固定结果不变**：`eventCatalog.ts:242-248` 的日期、`factionIds`、触发条件与结果文案不变；随机事件目录（25 项）不变；只新增撤离副作用（U7 的互斥处理除外，其为规则优先的必要落地）。
- **非归属变化事件不变**：刘备入荆州、蔡夫人干政、荆州局势恶化、曹操南下（战斗路径）及随机事件一律不改。
- **资格联动与记忆**：`21.13` 完整身份系统、`21.17`/`21.18` 资格联动、`21.20` 俘虏/事件记忆——均不纳入。
- **不改规则/内容/生成器/UI/version/schema**：MUST NOT 改 `docs/rules/**`、`docs/content/**`、generated 模块、`package.json`、持久化字段、version（现行 24）、迁移与加载校验结构；MUST NOT 新增玩法数值。
- **不误标完成**：MUST NOT 把整条 `21.05`、`R-MIL-004` 或 `21.06` 标记为完成（见 §12）。
- **不修复基线失败**：既有失败用例保持；不借本切片放宽任何既有断言（U6 的 TC-12 迁移是**加强**而非放宽）。

---

## 3. 受影响模块与依赖

| 模块 / 依赖 | 位置（代码事实） | 用途 |
|---|---|---|
| 事件结算 `updateAdditionalHistoricalEvents` | `src/simulation/liubiao196.ts:2422-2523` | 主落点；两分支 `:2432-2445`、`:2467-2482`；通知追加 `:2508-2513`；状态/log `:2514-2520`。 |
| 张绣分支 | `:2432-2445`（owner 写入 `:2440`、人物改属 `:2441`、君主引用清空 `:2442`） | 触发点 A：owner 写入后、人物改属前插入撤离；撤离者 MUST 从 `:2441` 的改属中排除（U7）。 |
| 江夏分支 | `:2467-2482`（owner 写入 `:2475`、黄祖死亡 `:2476-2478`、君主引用清空 `:2479`） | 触发点 B：死亡写入之后插入撤离；helper 的 `status==='alive'` 过滤自然排除黄祖本人。 |
| 日推进顺序 | `advanceDay :2820-2890`；`resolveCampaigns :2842`；`updateAdditionalHistoricalEvents :2866` | 事件撤离发生在战斗结算之后、月度结算之前；与 G9 路径严格区分。 |
| G9 撤离 helper | `:1005-1082`（`evacuationDestination` / `clearFactionlessReferences` / `evacuatePersons`） | 逐字段复用；MUST NOT 修改这三个函数。 |
| 道路表 | `liubiao196Roads :241-252` | 天数/并列口径来源，G9 helper 已封装。 |
| 事件定义目录 | `src/simulation/eventCatalog.ts:242-248` | 固定遍历顺序；两归属变化事件 ID 与日期。 |
| 开局人物 | `src/simulation/liubiao196.ts:330-342` | 宛城 3 人属张绣；江夏仅黄祖属黄祖（TC 需构造余部）。 |
| v24 校验/版本 | `:138`、`:888`、`:3656`、`:4317` | 存档往返断言；零 schema/version/迁移变化。 |
| 测试入口 | `tests/liubiao196.test.ts`（`evacuationLogs` helper `:4029`，G9 撤离用例 `:4042-4310`，旧 TC-12 `:4245-4261`，张绣事件断言 `:969-994`，江夏事件断言 `:1015-1052`） | 迁移旧断言、补充新用例；UI `tests/liubiao196-ui.test.tsx`，E2E `e2e/mvp.spec.ts`。 |
| 验证脚本 | `package.json` 的 `test` / `typecheck` / `build` / `test:e2e` | 见 §10。 |

---

## 4. 功能需求（可测试，FR-*）

### FR-1 触发分支与对象

- 撤离 MUST 只在 `updateAdditionalHistoricalEvents` 的两个归属变化分支的 `if (triggered)` 块内发生：`zhang-xiu-submits-199`（原势力 `zhang-xiu`，城市 `wancheng`）与 `sun-quan-takes-jiangxia-208`（原势力 `huang-zu`，城市 `jiangxia`）。
- 原势力 ID MUST 取自归属写入**前**的城市 `ownerFactionId`（由触发条件保证分别为 `zhang-xiu` / `huang-zu`），MUST NOT 取事件目标势力（`cao-cao` / `sun-quan`）。
- 撤离对象 MUST 精确等于 `evacuatePersons` 的内部过滤集合；MUST NOT 扩大到新势力人物、其它城人物、已故人物或 `captive !== null` 人物。
- 未触发（`triggered === false` / `missed`）时 MUST NOT 产生任何撤离与撤离日志。

### FR-2 插入位置与事件改写互斥（关键落地）

- **触发点 A（张绣）**：Developer MUST 把 `:2438-2443` 的单个 `next = {...}` 拆成有序三步：① 写 `cities` 的 `ownerFactionId='cao-cao'` 与 `factions` 中 `zhang-xiu.rulerPersonId=null`；② 用归属写入前的 `next.persons` 按与 helper 完全相同的谓词（`status==='alive' && captive===null && cityId==='wancheng' && factionId==='zhang-xiu'`）取得撤离者 ID 集合，并调用 `evacuatePersons(next, next.persons, 'wancheng', 'zhang-xiu')`；③ 再执行原 `:2441` 的 `factionId === 'zhang-xiu' → 'cao-cao'` 改写，**但 MUST 排除步骤②的撤离者 ID**，使撤离后 `factionId`/`office`/`cityId` 不被事件改写覆盖。
  - 理由：G9 helper 按调用时 `factionId === originalFactionId` 过滤，若先执行改属则无对象可撤（事件路径变成空操作）；若改属不排除撤离者，则原势力仍有城的构造场景中撤离者会被重新改属，违反 §5.2 用例 14。
  - 默认开局下张绣仅宛城一城，撤离者全部转浪人（`factionId=null`），步骤③自然跳过；MUST NOT 依赖这一偶然性而不写排除逻辑。
- **触发点 B（江夏）**： Developer MUST 在 `:2473-2480` 的 `next = {...}`（owner 写入 + 黄祖死亡 + 君主引用清空）**之后**、`:2481` 的 `result = ...` **之前**调用 `evacuatePersons(next, next.persons, 'jiangxia', 'huang-zu')`。黄祖本人已 `status='deceased'`，由 helper 过滤自然排除；MUST NOT 为黄祖新增 §5.1 战死逻辑或战报。
- 两处均 MUST NOT 改动既有事件通知（`:2508-2513`）与 `historicalEvents`/log（`:2514-2520`）的文案和条件；撤离日志由 helper 追加，顺序在 `历史事件：…` 结果日志之前。

### FR-3 目的地与撤离写入（复用 G9 FR-2/FR-3）

- 有目的地时，每名撤离者 `cityId` 变为 `evacuationDestination` 返回值；`factionId`（保持原势力）、`office`、`status`、`deathDate`、健康、五维属性、`loyalty`、好感、人物关系、`captive`（显式 `null`）逐字段不变。
- 算法 MUST 只选目的地，不实际行军、不写路线/剩余天数/粮草/`date`；结果 MUST NOT 依赖遍历顺序、UI 状态或随机数。

### FR-4 无城/不可达转浪人（复用 G9 FR-4/U7）

- 原势力无控制城市，或有城但按 `02_map.md` §4「不穿敌城/无主城」约束无可达路径时，撤离者 `factionId=null`、`office='none'`、`cityId` 留事件城市、`loyalty`/好感/关系不变、`captive===null`。
- 日志 MUST 含 helper 既有「无可达目的地，…转为浪人，留于…。」文案；MUST NOT 编造目的地或写悬挂 `cityId`。

### FR-5 v24 引用闭包（复用 G9 FR-5/U8）

- 浪人 MUST NOT 同时作为任何势力 `rulerPersonId` / `designatedHeirPersonId`、顶层 `designatedHeirPersonId`、`personTransfers[].personId`、`rulerAmbitions[].holderPersonId` 存在；`clearFactionlessReferences` 已覆盖，调用方 MUST NOT 改它。
- 若撤离者仍被 `campaigns[].commanderId` / `deputyId` 引用，`clearFactionlessReferences` 抛出「§5 停止并报告」错误：MUST 让其传播，不得吞掉、不得产出部分写入状态；测试须如实标注该构造场景。
- `playerPersonId` 与状态身份保持；不实现继承/接替；不放宽 v24 校验。

### FR-6 太守清理（复用 G9 FR-6/U6）

- 撤离后事件城市 MUST NOT 存在 `factionId === 原势力.id && cityId === 事件城市.id && office === 'administrator' && status === 'alive'` 的人物。
- 有目的地时太守本人 `office` 保持 `'administrator'` 随城迁出；无城浪人时置 `'none'`。目的地城若已有同势力太守，本切片不新增免职/任命/去重规则。

### FR-7 原子、确定性与不变量（复用 G9 FR-8）

- 同一步完成；`date`、`rngState`、任何城市 `fixedGarrison`/`movableGarrison`/`population`/`land`/`fort`/`mobilizedPopulationPercent`/`resources`/`ownerFactionId`（除事件既有写入）、任何非撤离者人物字段 MUST 保持。
- 相同初始状态 + 相同命令序列 MUST 产出深度相等状态；读取战报、渲染 UI、读档 MUST NOT 触发撤离。

### FR-8 无被俘/无新增战死（U5）

- 事件易主 MUST NOT 写 `Person.captive`、MUST NOT 生成 `battle-complete` 通知或 `Liubiao196BattleReport`、MUST NOT 触发 §5.1 战死判定。
- `captive !== null` 人物由 helper 过滤自然排除；其 §5.3 处置仍属 `21.06`。黄祖死亡维持事件固定结果原样。

### FR-9 日志、通知与天下动态（复用 G9 FR-11/U5）

- 只追加 `log`；不新增 `notifications`、不改事件通知 `pause`（`definition.factionIds.includes('liu-biao')` 既有逻辑）、不扩战报结构。
- 天下动态经既有 `worldNotifications` 派生呈现；UI MUST NOT 重复计算目的地或天数。

---

## 5. 数据 / 状态行为

- **零 schema / 零 version（v24） / 零迁移 / 零加载校验结构变化**：只消费 v24 既有字段 `factionId`、`office`、`cityId`、`captive`（始终显式 `null`）。MUST NOT 加字段、改 `version`、改加载接受表或迁移；变更即停止报告。
- **对 `persons`**：仅两分支命中的撤离者按 FR-3/FR-4/FR-5/FR-6 写入；张绣分支另受 FR-2 步骤③的「排除撤离者」约束；其余人物逐字段深度不变。
- **对 `cities`**：仅事件既有的 `ownerFactionId` 写入（与守军/人口/城防等既有结算）；撤离不叠加城市写入。`administrator` 仍由人物 `office`/`cityId` 推导。
- **对 `log` / `notifications` / 战报 / `pause`**：按 FR-9；撤离日志先于事件结果日志；通知数量与 pause 除既有事件通知外不变。
- **对 `date` / `rngState`**：全程不变。
- **失败原子性**：本切片无新命令、无新拒绝路径；`clearFactionlessReferences` 抛错时整次推进按既有错误处理传播，MUST NOT 留下半撤离状态。

## 6. UI 行为

- **无新 UI（Not applicable for new UI）**：事件撤离不是新玩家命令，不新增组件、菜单、动作品类或数值展示；追踪 ID 仍为既有 `UI-MIL-001` / `A-MIL-001` / `F-MIL-001`。
- 玩家可在既有日志（及天下动态派生面板）看到撤离/浪人记录；文案来自模拟结果，UI MUST NOT 重复计算。
- 暂停表现不变：事件通知的 pause 沿用既有逻辑；撤离不产生新暂停。
- 若需新增 UI 断言，只在 `tests/liubiao196-ui.test.tsx` 用既有 dispatch/`advance-day` 路径，**MUST NOT 用 `exact`**。
- Not applicable：身份权限 UI（`21.13`）、被俘处置 UI（`21.06`）、劝降 UI（`21.07`/`21.10`）均不属本任务。

---

## 7. 边界用例

| 编号 | 边界 | MUST / MUST NOT 判定 |
|---|---|---|
| B1 | 张绣归附，张绣无其它城（默认） | 宛城 3 人全部转浪人、留宛城、`office='none'`、`factionId=null`；不得被事件改属条款改写为曹操人。 |
| B2 | 张绣归附，张绣另有城市（构造） | 撤离者按 §5.2 目的地算法迁往最少天数城，`factionId` 保持 `zhang-xiu`、`office` 保持；事件改属条款 MUST NOT 覆盖撤离者。 |
| B3 | 江夏易主，存在黄祖余部（构造） | 存活余部按同口径撤离（无黄祖城则浪人留江夏）；黄祖本人保持事件死亡，不撤离、不战死、不被俘。 |
| B4 | 目的地并列天数 | 取城市 ID 字典序最小者；重放深度相等、不依赖遍历顺序。 |
| B5 | 太守 | 原城无该势力存活太守；有城官职随迁、无城置 none；不新任命。 |
| B6 | 未触发事件 | `missed` 时无撤离、无撤离日志；城市归属与人物不变。 |
| B7 | 非归属变化事件 / 随机事件 / 刘备入荆州 / 曹操南下战斗 | 不因本切片产生撤离；曹操南下走 G9 战斗路径。 |
| B8 | 新势力人物 | 目标城内 `cao-cao` / `sun-quan` 人物字段逐项不变。 |
| B9 | 引用闭包 | 君主/继承人/在途/野望持有者被撤离时按 G9 U8 最小化清理；在途出征引用按 §5 停止并报告；`playerPersonId` 不变。 |
| B10 | 只读与确定性 | 渲染/读档不触发撤离；相同状态 + 命令序列结果深度相等；不耗 RNG。 |
| B11 | 存档往返 v24 | 序列化/反序列化通过 v24 校验，无悬挂浪人引用；version/字段/迁移不变。 |
| B12 | 通知/战报/资源 | 只追加 log；不新增通知、不改 pause、不扩战报；资源/城市数值/人物属性不变量保持。 |
| B13 | 事件同批多个 | 按 `eventCatalog.ts:242-248` 固定顺序与 `next` 累积；同输入确定性；不重排。 |

---

## 8. 文档联动（Developer 实现阶段义务，Designer 本轮不改）

按 `docs/README.md` §6 同步下列文件，每份改后按该文档 §4 通读自检：

| 文档 | 须同步内容 |
|---|---|
| `docs/implementation/02_rule_map.md` | `R-MIL-004`（`:41`、`:87`）备注补记「§5.2 事件归属变化（张绣归附/孙权取江夏）同一步撤离已实现，逐字段复用 G9 口径、零字段/版本变化」；**MUST NOT** 因本切片把整条 `R-MIL-004`、`21.05`、`21.06` 或 §5.3 标为完成。 |
| `docs/tasks/21_remaining_gaps.md` | `21.05`（`:33`）第④项把「§5.2 事件归属变化分支（U3）仍待」改为「已实现」；**仍待**项保留「NPC 俘玩家专门分支以外整条 21.06 未闭合、资格联动 21.13/17/18 与 21.20 记忆未闭合」；MUST NOT 标整条 `21.05` 完成。 |
| `docs/implementation/03_data_contract.md` | **无需改字段/版本/迁移/校验结构**；在 §2.10 `S-PER-IDENTITY` / `S-PER-CAPTIVE` / `S-PER-OFFICE` 与 §6.4 登记「v24 字段被事件撤离分支消费（浪人写 `factionId=null`/`office='none'`，`captive` 保持 `null`），零 schema 变化」。 |
| `docs/implementation/01_architecture.md` | 在事件结算/人物状态流转清单登记本节撤离（触发点、`updateAdditionalHistoricalEvents` 同一步、只追加 log）；不改架构/版本/字段表结构。 |
| `docs/design/02_ui.md` / `04_actions.md` / `05_flows.md` | 仅按既有 ID 行登记一致性；**无新 UI、MUST NOT 创设新玩法或数值**。 |
| `docs/tasks/18_document_numeric_sources.md` | 本切片无数值变化（天数/并列口径复用 `02_map.md` §4），可不改；若 Developer 需新增手写数值常量，MUST 先交 Designer/Orchestrator 裁定。 |
| `docs/rules/**` | **不改正文**（唯一权威）；落地歧义按 §11 由 Orchestrator 裁定，MUST NOT 由 Developer 改写规则。 |

---

## 9. 验收标准与测试用例

### 9.1 验收标准（AC-*）

| AC | 验收项 |
|---|---|
| AC-1 | 仅两个事件归属变化分支触发，对象精确为原势力驻城存活非被俘人物（FR-1）。 |
| AC-2 | 插入位置精确（FR-2）：张绣分支在 owner 写入后、人物改属前且撤离者被排除；江夏分支在死亡写入后；helper 未改。 |
| AC-3 | 目的地算法与写入逐字段复用 G9（FR-3）；并列字典序、不实际行军。 |
| AC-4 | 无城/不可达转浪人并满足 v24 引用闭包（FR-4/FR-5）；存档往返通过、零 schema/version 变化。 |
| AC-5 | 太守清理正确、不新任命（FR-6）。 |
| AC-6 | 同一步原子、不耗天/粮/兵/RNG、只读不触发、确定性（FR-7）。 |
| AC-7 | 不产生被俘/新增战死/战报/新通知（FR-8/FR-9）；黄祖死亡维持事件固定结果。 |
| AC-8 | 战斗占领 G9 路径不变；非归属变化事件不变（§2.2、B7）。 |
| AC-9 | G9 TC-12 旧断言已迁移为正向覆盖，判别力不降（U6）。 |
| AC-10 | 文档联动完成；`R-MIL-004` 与 `21.05` 不得误标整条完成；无 lint/spec-check；不修复基线失败。 |

### 9.2 具体测试用例（TC-*，Given / When / Then）

> 统一前提：使用 `applyLiubiao196Command(state, { type: 'advance-day' })` 真实链；状态构造参照既有张绣/江夏事件用例（`:969-994`、`:1015-1052`）。`evacuationLogs` 沿用 `:4029` helper。

| 用例 | 覆盖 | Given / When / Then |
|---|---|---|
| **TC-1** 张绣归附默认撤离 | AC-1/4/7 | **Given** 198-12-31、宛城属张绣、3 名张绣人物存活、历史事件前提满足；**When** `advance-day`；**Then** 宛城 owner=`cao-cao`，3 人均 `factionId=null`、`office='none'`、`cityId='wancheng'`、`captive===null`、忠诚/好感/属性不变，日志含 3 条「转为浪人，留于宛城」，事件通知与 pause 不变，存档往返通过。 |
| **TC-2** 有目的地与并列字典序 | AC-3 | **Given** 构造张绣另控两城且从宛城到两城天数相同（ID `city-a`/`city-b`）；**When** 撤离；**Then** 撤离者迁往 `city-a`、`factionId='zhang-xiu'`、`office` 保持，且不写路线/日期/粮草；重放深度相等。 |
| **TC-3** 江夏事件余部撤离 | AC-1/3/7 | **Given** 208-02-29、江夏属黄祖，构造 1 名存活黄祖余部（另可含太守）驻江夏；**When** `advance-day`；**Then** 江夏 owner=`sun-quan`，黄祖 `status='deceased'`（事件固定结果不变），余部按 §5.2 撤离（黄祖无其它城→浪人留江夏），无战报、无 `captive`、无新增通知。 |
| **TC-4** 太守官职清理 | AC-5 | **Given** 事件城市内有原势力太守；**When** 撤离；**Then** 不存在 `factionId===原势力 && cityId===事件城市 && office==='administrator' && status==='alive'` 的人物；有城时太守 `office` 保持、无城浪人时置 `'none'`；无新任命。 |
| **TC-5** v24 引用闭包 | AC-4 | **Given** 撤离对象命中 `rulerPersonId`/`designatedHeirPersonId`/`personTransfers`/`rulerAmbitions` 之一；**When** 撤离并序列化/反序列化；**Then** 无悬挂引用、整档通过 v24 校验、`playerPersonId` 不变；另 Given 命中出征主/副将；**Then** 按 §5 停止并报告（错误传播、不静默删改）。 |
| **TC-6** 原子与只读确定性 | AC-6 | **Given** 完整状态快照；**When** 事件撤离；**Then** 除事件既有 owner/人物改写、撤离者字段与 log 外逐字段深度相等，`date`/`rngState` 不变；读档/渲染/反复查询不产生撤离日志；相同状态重放深度相等。 |
| **TC-7** 新势力人物不动 | AC-1 | **Given** 事件城市内有新归属势力（`cao-cao` / `sun-quan`）人物；**When** 撤离；**Then** 其所有字段与战前深度相等。 |
| **TC-8** 与 G9 战斗占领区分 | AC-8 | **Given** 分别构造 G9 战斗占领（守军合计>0）与事件易主；**When** 两次结算；**Then** 战斗路径仍按 G9 判定（含副将出发城易主、守军合计 0 的 21.06 隔离），事件路径无战报/被俘/§5.1 战死；两条路径均只追加 log。 |
| **TC-9** G9 TC-12 契约迁移 | AC-9 | **Given** 旧 `tests/liubiao196.test.ts:4245-4261`（断言 `evacuationLogs.length===0`）；**When** 实施本切片；**Then** 旧断言改写为：事件触发后 `evacuationLogs.length>0` 且含「转为浪人，留于宛城」、`jia-xu.factionId===null`、`cityId==='wancheng'`、`wancheng.ownerFactionId==='cao-cao'`；`:981` 的 `jia-xu.factionId==='cao-cao'` 同步改为 `null`；**只读隔离断言（`serialize/deserialize` 深度相等、事件未触发时不撤离）必须保留**；判别力不降。 |
| **TC-10** 未触发/非归属变化事件 | AC-8 | **Given** 张绣前提不满足或江夏前提不满足，以及刘备入荆州/蔡夫人干政/随机事件/曹操南下各自状态；**When** `advance-day`；**Then** 事件 `missed`，无撤离日志，人物与城市除各事件既有后果外不变。 |
| **TC-11** 同批多事件顺序确定 | AC-6/B13 | **Given** 构造两归属变化事件在同一推进中满足触发（若内容日期不可同日，则以构造状态覆盖两分支）；**When** `advance-day`；**Then** 按 `eventCatalog.ts:242-248` 顺序累积，后一事件的候选集反映前一事件写入；相同初始状态重放深度相等、不重排目录。 |
| **TC-12** 存档往返 v24 | AC-4 | **Given** 事件撤离后状态；**When** `serializeLiubiao196State`→`deserializeLiubiao196State`；**Then** 与撤离后状态深度相等，`version===24`，字段/迁移/加载校验结构无变化。 |
| **TC-13** UI / E2E | AC-7/AC-8 | **Given** 既有张绣/江夏事件推进与日志呈现路径；**When** 经 `tests/liubiao196-ui.test.tsx` dispatch 与 `e2e/mvp.spec.ts` 夹具；**Then** 日志/天下动态可见撤离记录、暂停照旧、存档字段符合 TC-1/TC-3；**新增 UI 用例 MUST NOT 用 `exact`**。 |

**验收总标准**：TC-1–TC-13 覆盖 §5.2 八条 MUST 的事件分支落地、G9 口径逐字段复用、两触发点、U1–U8 裁定与 B1–B13。本任务完成 MUST NOT 被报告为整条 `R-MIL-004`、整条 `21.05`、`21.06` 或其它子任务完成。

---

## 10. 验证命令

仅使用 `package.json` 中真实存在的脚本（pre 钩子按既有约定生成开发参数）：

- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run test:e2e`

四项均为实现门禁；不得以仅类型检查替代。**项目无 `lint` 脚本、`spec-check` 未实现，MUST NOT 假定或新增**。当前基线：`npm test` 368✓/0✗、typecheck/build Exit 0；新增用例 MUST 通过且 MUST NOT 借机修复或放宽既有基线（TC-9 的断言改写是加强）。

---

## 11. 关键裁定 U1–U8（每项含推荐 + 理由）

> 由 Designer 起草并登记；本规格按用户 2026-11-24 授权标记 Approved，Developer 实施前由 Orchestrator 复核并对开放项登记处置。裁定均为既有规则的可测落地解释，不创设玩法、不改 `docs/rules/**`。

- **U1 触发面 → 推荐：仅 `content/02_events.md` 中两处实际改写城市归属的事件分支（张绣归附、孙权取江夏）。** 理由：全代码仅 3 处 `ownerFactionId` 写入，除 G9 战斗外恰好这两处；刘备入荆州只改人物、随机事件只改数值、曹操南下走战斗、劝降规则存在但未实现（属 `21.07`/`21.10`）。不为未实现路径预留空壳。
- **U2 同一步原子性与失败回退 → 推荐：直接复用 G9 helper，无目的地→浪人（非失败）；引用闭包冲突→沿用 G9 U8 的「§5 停止并报告」错误传播，无部分写入、无新回退逻辑。** 理由：G9 已裁定同型语义；helper 为纯函数，抛错发生在返回新状态之前，天然原子。
- **U3 多个事件同批导致同城多次易主的顺序 → 推荐：沿用 `eventCatalog.ts:242-248` 固定顺序与 `next` 累积，只要求同输入确定性；不重排、不自创跨事件语义。** 理由：与 G9 U9 同型；当前内容两事件日期不同（199/208），构造场景仅验证确定性。
- **U4 事件易主时被俘/战死 → 推荐：均不产生；不写 `captive`、不生成战报/§5.1 战死；黄祖死亡保持事件固定结果原样；`captive!==null` 人物由 helper 过滤排除，处置留 `21.06`。** 理由：§5.1:112/115 与 §5.3:133 明文以「攻方获胜」为条件，事件易主不是攻方获胜战斗。
- **U5 G9 TC-12 契约迁移 → 推荐：把 `:4245-4261` 的「事件不触发撤离」改写为「事件触发撤离」的正向断言（浪人字段 + 撤离日志 + owner + 通知/pause 不变），保留其中只读/存档往返断言；同步把 `:981` 贾诩 `factionId` 断言由 `'cao-cao'` 改为 `null`；判别力只增不减。** 理由：G9 U3 的排除边界已由本切片承接，旧断言与规则 §5.2:121 冲突必须迁移；保留只读隔离可维持原有用例的独立判别力。
- **U6 v24 措辞与文档联动 → 推荐：一律写「零 schema/version（现行 24）/迁移变化」，禁用 v23 表述（G9 规格中的 v23 是历史快照）；联动 §8 七类文档，`R-MIL-004` 与 `21.05` 保持整条未完成。** 理由：基线为 v24（`:138/:888/:3656/:4317`）；`copilot-instructions.md` 与 `docs/README.md` §6 要求同步且不得误标。
- **U7 张绣事件「势力人物转入曹操」固定结果与 §5.2 撤离冲突 → 推荐：规则优先（`docs/rules/` 权威高于 `docs/content/`），撤离者从事件改属条款中排除；默认开局张绣仅宛城一城，3 人转浪人而非成为曹操人；事件的目标/概率/条件/文案不变，仅该改写对撤离者不适用。** 理由：§5.2:121 明确覆盖 `content/02_events.md` 的归属变化，用例 14 要求撤离者 `factionId` 保持原势力；若让改属先执行则撤离空转、若事后覆盖则违反规则。需在存档中如实呈现这一可观察结果变化；已作为 Orchestrator 开放项登记。
- **U8 事件通知与日志 → 推荐：log-only，沿用既有 `event-${definition.id}` 通知与 pause，不新增通知种类/战报字段，不改天下动态派生。** 理由：与 G9 U5 及各 21.06 切片同型；§5.2:127 明文。

---

## 12. Designer 通读自检与交付摘要

- **自检结论**：逐条核对 `04_military.md` §5.1/§5.2/§5.3、`02_map.md` §4、`02_events.md` §1.1、`05_diplomacy.md` §9、`07_events.md`、`21_remaining_gaps.md:33`、`02_rule_map.md:41/:87`、`03_data_contract.md`、`city-fall-evacuation-21-05.md`（U1–U10、B10/TC-12）及真实代码/测试落点后，**规则正文之间未发现直接矛盾**；本规格全部要求均为对既有规则的可测转写，未创设数值、未改写规则。唯一需 Orchestrator 复核的落地冲突为 U7（内容固定结果 vs 规则 MUST，已按规则优先裁定并显式登记）。
- **状态**：`Approved`（用户 2026-11-24「全部连续推进所有缺口」授权；Developer 实施前 Orchestrator 复核本确切版本与 U1–U8 处置）。
- **覆盖摘要**：FR-1~FR-9（9 条）、AC-1~AC-10（10 条）、TC-1~TC-13（13 条）、B1~B13（13 条）、U1~U8（8 项）。
- **文档联动义务**：§8 列出 Developer 实现阶段须同步的 7 类文档；`docs/rules/**` 不改正文；`R-MIL-004` 与 `21.05` 不得误标整条完成。
- **交付物**：仅本文件 `spec/event-city-transfer-evacuation-21-05.md`；未修改任何其它文件。
- **明确声明**：**完成后 `21.05` 仍待：被俘处置部分分支已由 `21.06` 承接但整条未闭合**；整条 `21.05` 与 `R-MIL-004` MUST NOT 标为完成；资格联动（`21.13`/`21.17`/`21.18`）与 `21.20` 记忆仍待。
