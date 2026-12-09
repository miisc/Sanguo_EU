# 主动谍报：探听相邻势力城市与道路（Active Scouting）

- **状态：`Approved`**（本规格曾于 2026-11-22 获 Orchestrator 批准；现依权威规则修订权限/人物资格条款，已获 Orchestrator 重新批准。原始用户指令：「增加谍报功能，可以探听周围势力的情况，包括城市，道路等」。）
- **来源需求**：用户 2026-11-22 新指令。该指令**显式覆盖**此前 `docs/design/04_actions.md:627` 与 `docs/tasks/15_city_intelligence_fog.md:21` 将「间谍行动/独立侦察」列为 Non-Goal 的旧边界；本切片只做**真实情报探听**，不生成虚假情报、不改战斗/外交/人物行动。
- **追踪 ID**：新增 `R-MAP-005`（主动谍报）；新增动作 `A-INT-002`（探听邻邦）；新增交互 `UI-INT-001`（谍报面板）；复用流程 `F-INT-001`。`R-MAP-004` 被动视野规则保持不变。
- **版本**：**v23 → v24**。新增 `Liubiao196ScoutedRoad` 状态字段与情报来源 `scouted`；必须提供 23→24 迁移与加载校验。

## 1. 权威规则与裁定

### 1.1 既有规则（保持不变）
- `docs/rules/02_map.md` §7（`R-MAP-004`）：可见性为「己方全部城市 + 与其道路直连的城市」；报告三态 current/recent/expired/unknown；30 日近期、90 日过期；道路仅两端已知时显示；不得生成虚假情报；读取 UI 不改状态/RNG。
- `docs/design/04_actions.md` §38（`A-INT-001`）：查看城市情报为只读，不改状态。

### 1.2 新规则 `R-MAP-005`（本切片新增，状态 `[状态: 推断]`）
- 玩家以固定 `playerFactionId` 为权限锚点，可对与该玩家势力接壤的势力发起谍报探听；人物指针的存活状态、所属势力或浪人状态不改变玩家权限。
- 「接壤势力」定义：该势力至少有一座城市与玩家势力任一城市通过 `liubiao196Roads` 中的道路**直接相连**。
- 探听成功后，对被探听势力**当前不位于玩家当前视野内**的城市写入一条 `source:'scouted'` 的 `Liubiao196IntelligenceReport`，内容为探听当时的真实规范数值；同观察者+同城市只保留最新一条。
- 探听成功后，对「玩家势力城市 ∪ 被探听势力城市」集合内的所有道路写入 `scoutedRoads` 记录，包含道路天数与观测日期；同观察者+同道路只保留最新一条。
- 探听报告与道路记录沿用 `R-MAP-004` 的 30/90 日时效：30 日内可用，31–90 日仅提示可能变化，超过 90 日不显示数值/道路天数。
- 探听 MUST NOT 生成虚假情报、MUST NOT 消耗天数或随机数、MUST NOT 产生通知或暂停、MUST NOT 改变资源/守军/归属/人物/命令状态；只追加一条 log、更新情报报告与道路记录。
- 目标势力非接壤、目标势力不存在或目标为玩家自身势力时，命令 MUST 原子拒绝，状态深度不变；兼容 `playerPersonId` 指向浪人、已故或属于其他势力的人物 MUST NOT 单独导致拒绝。

## 2. 范围

### 2.1 In-Scope
1. 新增命令 `scout-faction { type: 'scout-faction'; factionId: string }`。
2. 新增状态 `scoutedRoads: readonly Liubiao196ScoutedRoad[]` 与 `source:'scouted'`。
3. v23→v24 迁移、加载校验、存档往返。
4. 模拟侧预览 helper（供 UI 派生展示）。
5. 最小 UI：势力详情面板「谍报探听」按钮、可探听势力列表、探听后城市报告来源标签与道路列表。
6. 模拟/UI 测试与文档联动。

### 2.2 Out-of-Scope
- 间谍身份、离间、煽动、伪报、秘密破坏、暗杀、虚假情报。
- 探听非接壤势力、跨多跳势力、势力金钱粮草/人物关系/未公开命令。
- NPC 主动使用谍报（NPC 仍只使用被动视野与既有情报消费者）。
- 战斗/外交/任命/移动/资源系统的任何规则改动。
- 新通知 kind、新人物记忆 eventType、暂停判定。

## 3. 数据结构

```ts
export type Liubiao196ScoutedRoad = Readonly<{
  observerFactionId: string;
  scoutedFactionId: string;
  fromCityId: string; // 字典序较小者
  toCityId: string;   // 字典序较大者
  days: number;
  observedDate: Liubiao196Date;
}>;
```

- `Liubiao196State.version` 从 `23` 改为 `24`。
- `Liubiao196IntelligenceReport.source` 联合新增 `'scouted'`。
- `Liubiao196State` 新增 `scoutedRoads`。
- 初始状态 `scoutedRoads: []`。
- 反序列化：接受版本 4–24；`saveVersion < 24` 时 `parsed.version = 24` 且 `scoutedRoads = []`；版本 24 必须提供合法数组。
- 校验：`observerFactionId`/`scoutedFactionId` 引用现存势力；`fromCityId`/`toCityId` 引用现存城市且 `fromCityId < toCityId`；`days` 必须与 `liubiao196Roads` 中对应道路一致且为正整数；`observedDate` 合法且不晚于当前日期；键 `(observerFactionId, fromCityId, toCityId)` 唯一；按观察者、from、to 字典序排序。
- 情报报告来源白名单扩展为 `['own-city','adjacent-city','person-location','scouted']`；其余校验不变。

## 4. 功能需求（FR）

- **FR-1 命令登记**：`Liubiao196Command` 新增 `scout-faction`，经既有 `applyLiubiao196Command` 包装与分派；命令字段缺失/类型错误/势力不存在时 `fail` 拒绝。
- **FR-2 权限与接壤**：权限固定以 `playerFactionId` 为准；`command.factionId` 必须是存在、与玩家势力接壤且非玩家自身的目标势力，否则原子拒绝。命令资格 MUST NOT 依赖兼容 `playerPersonId` 所指人物的存活状态、所属势力或浪人状态。
- **FR-3 城市情报写入**：对被探听势力所有当前不可见城市写 `source:'scouted'` 报告；若城市当前可见，刷新逻辑按 `R-MAP-004` 维持 own/adjacent 来源，不被 scouted 覆盖；报告数值为当时真实状态。
- **FR-4 道路写入**：对玩家势力城市与被探听势力城市集合内所有道路写/覆盖 `scoutedRoads`；键存在时只更新 `days`（按权威道路表）与 `observedDate`；同观察者同键唯一。
- **FR-5 时效**：城市报告时效由 `getLiubiao196IntelligenceForObserver` 既有 30/90 判定处理；新增 `getLiubiao196ScoutedRoadsForObserver(state, observerFactionId)` 返回 current/recent/expired，超过 90 日不返回天数。
- **FR-6 原子/不变量**：成功仅改 `intelligenceReports`、`scoutedRoads`、`log`；失败深度不变；不改 date/rng/resources/cities/persons/factions/campaigns/notifications/pause/战报结构；同输入确定性。
- **FR-7 预览**：新增 `getLiubiao196ScoutPreview(state, factionId)`，派生是否可探听、将揭示城市 ID 列表、道路列表及天数；UI 不得复制公式或硬编码数值。
- **FR-8 UI**：势力详情面板中出现「谍报探听」按钮与预览；点击后 dispatch `scout-faction`；城市情报来源标签支持「谍报探听」；地图与势力面板显示已探听道路与天数；无新顶层菜单。
- **FR-9 日志**：成功追加一条 log，包含目标势力名、揭示城市数与道路数；无通知。
- **FR-10 文档**：新增 `R-MAP-005`、`A-INT-002`、`UI-INT-001` 追踪行；`03_data_contract.md` 登记 v24 字段与迁移；`04_actions.md` 明确旧 Non-Goal 被用户新指令覆盖；`01_vision.md`/`02_ui.md`/`05_flows.md` 做一致性登记。
- **FR-11 测试**：覆盖迁移、成功、拒绝、报告/道路、时效、v23/v24 往返、UI 与确定性。

## 5. 验收标准（AC）

- **AC-1**：`scout-faction` 命令存在且仅按 FR-2 条件成功；合法目标不因兼容 `playerPersonId` 指向浪人、已故或属于其他势力的人物而被拒绝。
- **AC-2**：接壤势力判定与 `liubiao196Roads` 一致；非接壤/自身/不存在的目标原子拒绝，人物指针的存活、所属或浪人状态不改变玩家势力权限。
- **AC-3**：成功揭示目标势力全部非可见城市的真实报告，`source='scouted'`，30/90 时效正确。
- **AC-4**：成功写入/覆盖已知道路，天数与道路表一致，超过 90 日隐藏天数。
- **AC-5**：v23 存档可加载为 v24 且 `scoutedRoads=[]`；v24 往返深度相等；非法报告/道路被拒绝。
- **AC-6**：成功仅改情报/道路/log；失败深度不变；不耗天/RNG；确定性。
- **AC-7**：UI 可见谍报按钮、预览、来源标签与道路列表，预览来自模拟 helper，测试不用 `exact`。
- **AC-8**：四门禁 Exit 0，`npm test` 不低于当前 317✓/0✗，E2E 35 passed 或新增稳定用例。
- **AC-9**：文档追踪更新且不误标其它缺口完成。

## 6. 测试用例（TC）

- **TC-1** 成功探听接壤势力：给定玩家势力与目标势力接壤且目标有非可见城市；提交命令；断言报告字段、source、log、城市数。
- **TC-2** 接壤判定：合法接壤目标在兼容 `playerPersonId` 分别指向浪人、已故或其他势力人物时均按固定 `playerFactionId` 成功；非接壤势力、自身势力及不存在势力均原子拒绝。
- **TC-3** 当前可见城市不被 scouted 覆盖：目标接壤城市中当前可见者仍保持 own/adjacent 来源。
- **TC-4** 道路写入：揭示的道路端点、天数、排序、重复探听只更新观测日期。
- **TC-5** 时效：第 30/31/90/91 日城市与道路状态变化正确。
- **TC-6** v23→v24 迁移：旧档加载后 version=24、scoutedRoads=[]、既有 reports 保留。
- **TC-7** v24 存档往返与非法数据拒绝：非法 source、道路天数、端点、重复键、未来日期。
- **TC-8** 原子/确定性/只读：失败深度不变，不耗 RNG/date；重复执行同输入深度相等；渲染不改状态。
- **TC-9** UI：势力面板按钮/预览/来源标签/道路列表，权限不足禁用，无 `exact`。
- **TC-10** 与被动视野互不破坏：普通推进仍按 `R-MAP-004` 刷新 own/adjacent 报告。

## 7. 验证命令

仅使用项目既有脚本：`npm run typecheck`、`npm test`、`npm run build`、`npm run test:e2e`（或带新 `--output` 目录的 Playwright）。项目无 `lint`/`spec-check`。当前基线：typecheck/build Exit 0、`npm test` 317✓/0✗、E2E 35 passed。

## 8. 完成边界

本切片完成仅表示主动谍报基础能力完成；不得宣称 21.11 世界内容、21.13 身份、21.19 完整动作候选、21.21/21.22 核验或其它未完成缺口完成。`01_vision.md` 的多剧本/完整人物身份形态仍未实现。
