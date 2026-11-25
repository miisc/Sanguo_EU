# 浪人婚配与被俘家庭资格 · Gap 21.17 最小可验证切片任务规格

- **状态：`Approved`**。依据用户 2026-11-24「全部连续推进」授权，由本次自主开发循环 Orchestrator 授权 Designer 直接产出 Approved 规格（与 `spec/rise-in-arms-21-15.md`、`spec/identity-based-pause-events-21-16.md` 的批准口径一致）。本批准仅表示本规格可作为 Developer 实现与 Simulator / Reviewer 验收的依据；**不表示代码已实现、已运行或已验收通过**；亦**不代表 `21.17` 整条闭合或 `R-CHA-003` / `R-CHA-004` 整条完成**（见 §9）。
- **来源需求：**`docs/tasks/21_remaining_gaps.md:45` 的 `21.17`：「浪人婚配、被俘家庭资格与死亡/继承/接替边界」，追踪 `R-CHA-003` / `R-CHA-004`，依赖 `21.13`（身份推导）与 `21.06`（被俘字段 / 死亡清理）；主动立嗣仍归 `docs/tasks/17_designated_heir_candidates.md`。
- **任务性质：**本规格**不创设、不改写游戏规则**；游戏行为唯一权威为 `docs/rules/08_character.md` §5 / §7 / §9 / §12 与 `docs/rules/10_identity.md` §1 / §3 / §5 正文。规则与现有实现一致处只做回归固化；规则与实现分叉处按规则裁定。
- **Designer 工具边界：**本轮只创建/编辑本文件；**不修改** `docs/`、`src/`、`tests/`、`e2e/`、`package.json`、其它 `spec/` 或任何状态文件；不实现代码或测试、不运行 npm 命令、不委派。
- **基线前提（用户确认背景，本轮未重复调研）：**HEAD `5b842e7…`（checkpoint）；`npm test` 442✓/0✗、`npm run typecheck` 与 `npm run build` Exit 0；批次 A 与批次 B（身份推导 / 仕官下野 / 起兵自立 / 身份暂停事件）已完成。当前存档版本为 **v24**（`Liubiao196State.version: 24`，`src/simulation/liubiao196.ts:138`、`:901`）；本切片**零 schema、零 version、零迁移、零加载校验结构变化**，log / 人物记忆结构不变。

---

## 1. 切片边界裁定

### 1.1 In-Scope（本规格唯一授权范围）

| 编号 | 范围 |
|---|---|
| S-1 | `marry-person` 的势力资格按权威口径显式表达为「双方同城 且（（同势力 且 `factionId !== null`）或（双方 `factionId === null`，即均为浪人））」；其余资格（存活、≥18 岁、非重病、性别不同、未婚、未在途、目标对执行者好感 ≥60）保持。经实证该口径**现已被 `!==` 比较行为等价满足**，本项为显式化 + 回归固化，非行为变更（见 U1 / FR-1）。 |
| S-2 | `marry-person` 资格链补 `actor.captive === null && target.captive === null`；`take-concubine` 资格链补 `target.captive === null`（妾室候选未被俘）。拒绝发生在任何写入之前，规范状态深度不变（FR-2 / FR-3）。 |
| S-3 | `take-concubine` 补「执行者非浪人」守卫（`actor.factionId === null` 拒绝），依据 `docs/rules/10_identity.md` §3 权限表「纳妾：浪人否」。现有 `actor.factionId !== target.factionId` 在双方均 null 时为 false，**未隐含该限制**，属真实缺口（FR-4 / U3）。 |
| S-4 | UI 候选与按钮资格同步：`marriageCandidates` / `concubineCandidates` 过滤被俘目标；纳妾入口对浪人玩家不可用；婚配入口对浪人玩家与同城浪人对象保持可见（FR-5）。 |
| S-5 | 零新增字段 / 命令参数 / eventType / 通知 kind / 家庭履历结构；成功仍写互记配偶、家庭履历、`eventType:'marriage'` 记忆与一条 log；不误标整条 `21.17` / `R-CHA-003` / `R-CHA-004` 完成（FR-6 / FR-7 / §9）。 |

### 1.2 Out-of-Scope（登记落点，不在本切片改动）

| 项 | 理由与落点 |
|---|---|
| O-A 死亡 / 继承 / 接替边界的既有实现 | `docs/rules/08_character.md` §5:89 死亡清 captive 已在 `src/simulation/liubiao196.ts:2782`；§7 玩家接替已在 `:3450`–`:3481`；配偶死亡清 `spouseId` 在 `:2786`、妾室清 `concubineIds` 在 `:2787`、家庭履历 `endedDate` 在 `:2802`–`:2805`；接替候选不含配偶状态条件（`:2794`）符合 §7。**已覆盖，本切片只加断言（TC-10），不改既有继承 / 接替逻辑**（U5）。 |
| O-B 纳妾执行者自身的被俘状态 | §9:141 只要求执行者存活 / 未在途 / 非重病；§9:147 只要求妾室候选未被俘；`docs/design/04_actions.md` §43 同样只列目标未被俘。规则未明文要求执行者未被俘，**不自行创设规则**，不纳入（U4）；若后续需收紧须先改 `docs/rules/`。 |
| O-C 主动立嗣（§6 / `A-GOV-002`） | `docs/tasks/21_remaining_gaps.md:45` 明示仍由 `docs/tasks/17_designated_heir_candidates.md` 承接；代码中 `:3588`–`:3591` 仍为 MVP 拒绝，不在本切片放开。 |
| O-D 生育 / 子女教育 / 收养（§10 / §11 / `R-CHA-005`） | 属 §9 以外的家庭规则，既有家庭切片已完成；本切片只在 TC-12 断言其不被婚配 / 纳妾误改。 |
| O-E 外交联姻条约对人物配偶的影响（§12 用例 3） | §21.08 已实现「只新增外交婚姻条约、不改人物配偶」，本切片只做区分性断言，不改外交链。 |
| O-F 其他身份权限表项（出征 / 内政 / 外交 / 登用等） | 归 `21.13` 完整权限表切片；本切片只触及 §3 表中「正式婚配 / 纳妾」两行。 |
| O-G NPC 主动发起婚配 / 纳妾 | 当前仅玩家发起（`marry-person` / `take-concubine` 由 `state.playerPersonId` 取执行者）；规则未要求 NPC 行动，不新增。 |
| O-H `docs/` 改动（规则 / 设计 / 任务追踪表） | 权威规则与动作卡的口径已正确，无需改规则；追踪表状态联动由 Orchestrator 在实现与验收后统一处理（§7）。 |

---

## 2. 规则锚点（仅引用，不改写）

| 锚点 | 本切片对应要求 |
|---|---|
| `docs/rules/08_character.md` §9:139 | 至多一名在世正妻 / 丈夫；双方存活、≥18 岁、性别不同、**未被俘**、非重病、无在世配偶 → FR-1 / FR-2。 |
| `08_character.md` §9:140 | 玩家发起时双方同城且同势力，**或双方均为浪人**；目标好感 ≥60；成功互记，失败状态不变 → FR-1 / FR-6。 |
| `08_character.md` §9:141 | 提交婚配 / 纳妾时双方未在途、执行者存活非重病 → FR-1 / FR-4（保持既有判定）。 |
| `08_character.md` §9:142 | 正妻 / 丈夫死亡后存活方可再婚；关系起止写家庭履历、不覆盖历史、不改子女生父母 → FR-7 / TC-10。 |
| `08_character.md` §9:147–148 | 已有正妻的男性至多三妾；妾室候选 ≥18、存活、未婚、**未被俘**、非重病、女性、同城同势力；妾不得成正妻；同一女性不得同时为两人正妻或妾 → FR-3 / FR-4 / TC-7 / TC-8 / TC-9。 |
| `08_character.md` §5:89、§7:106–115 | 死亡清 captive；玩家接替候选与资格；接替不改势力 / 城市 / 资源 → O-A、TC-10。 |
| `08_character.md` §12 用例 1（:174）、用例 2（:175）、用例 3（:176）、用例 11（:184） | 好感 60/59；三妾上限；联姻条约不改人物；死亡后再婚新增履历 → TC-1 / TC-2 / TC-9 / TC-10 / TC-12。 |
| `docs/rules/10_identity.md` §1:10–16 | 身份即时推导：浪人 ⇔ `factionId === null`；不另存组合身份字段 → FR-1 / FR-4 直接复用既有判定，不新增字段。 |
| `10_identity.md` §3:27–50 | 权限表：正式婚配 君主 / 武将 / 浪人 皆是；**纳妾 君主 / 武将 是、浪人 否**；权限不足命令失败且状态不变 → FR-4。 |
| `10_identity.md` §5:72–74 | 个人行动执行者须存活、未在途、非重病 → FR-1 / FR-4 既有判定保持不变。 |
| `docs/design/04_actions.md` §42（:681–692）`A-PER-010` | 正式婚配前置条件含「未被俘」「同属一势力或双方均为浪人」；无资源 / 天数成本 → FR-1 / FR-2 / FR-6。 |
| `04_actions.md` §43（:694–705）`A-PER-011` | 纳妾前置条件含「目标未被俘」、无资源 / 天数成本；执行者「已有在世正妻的成年男性」 → FR-3 / FR-4。 |
| `docs/design/02_ui.md` §9.3（:453–457）、§6 `UI-PER-004`（:306） | 家庭入口展示关系身份与后果，不可用项以禁用态显示并标注阻碍 → FR-5 / TC-13。 |
| `docs/tasks/21_remaining_gaps.md:45` | 切片依赖与完成条件；「接替者资格与新身份 / 野望一致」→ O-A / TC-10 / TC-12。 |

---

## 3. 关键代码事实（只读核对，Developer 以当前源码为准）

> 行号为 Designer 起草时只读观察值；若漂移 MUST 按语义定位，MUST NOT 按数字盲改。

- `src/simulation/liubiao196.ts:3483`–`:3509` `marry-person`：拒绝链在 `:3486`–`:3492`，含 `actor.factionId !== target.factionId`（`:3489`）；**无 `captive` 检查**。成功后互记 `spouseId`（`:3501`–`:3502`）、`familyHistory` `kind:'spouse'`（`:3503`–`:3505`）、`eventType:'marriage'` 记忆（`:3496`–`:3498`）、一条 log（`:3507`）。
- `:3510`–`:3537` `take-concubine`：拒绝链在 `:3514`–`:3521`，`actor.factionId !== target.factionId`（`:3518`）在双方均 null 时为 false，**不阻止浪人纳妾**；**无 `captive` 检查**。成功后写 `concubineIds`、`familyHistory.kind:'concubine'`、`eventType:'marriage'` 记忆与一条 log。
- 浪人表示：`getLiubiao196PersonIdentity:1899`–`:1904` 以 `factionId === null` 判为 `ronin`；浪人仍保留 `cityId`，故「双方同城 + 双方 null」可构造（`:1085`、`:1114`、`:2374` 为既有转浪人路径）。
- 好感方向：`getLiubiaoPersonRelation(state, target.id, actor.id).favor`，即**目标 → 执行者**的有向好感；测试夹具 `tests/liubiao196.test.ts:190` `createMarriageReadyState(favor)`、`:200` `createConcubineReadyState()` 可直接复用；`:6865` `makeRoninPlayerState()` 提供通过 v24 校验的浪人玩家夹具。
- 被俘夹具合法性：v24 加载校验（`:4551`–`:4557`）要求 `captive` 显式存在（null 或对象）且 `captive.cityId === person.cityId`；合成被俘夹具 MUST 满足该不变量，MUST NOT 造非法存档。
- UI：`src/Liubiao196.tsx:482`–`:492` 的 `marriageCandidates` / `concubineCandidates` 过滤均**未检查 `captive`**；`:484` / `:489` 的 `person.factionId === playerCharacter.factionId` 在双方均 null 时成立，故浪人候选已可见；`:1468`–`:1495` 为按钮与表单，禁用时只显示「暂无符合条件的…」文本。
- 死亡收尾：`:2782` 清 captive、`:2786` 清配偶 `spouseId`、`:2787` 清 `concubineIds`、`:2802`–`:2805` 写家庭履历 `endedDate`；`:2794` 接替候选只按存活 / 未被俘 / ≥16 / 非重病过滤，与配偶状态无关（符合 §7）。
- 统一包装：`applyLiubiao196Command:3966`–`:3970` 只做日志裁剪与情报刷新，不再做身份 / 婚配资格校验；资格 MUST 在命令分支内判定。

---

## 4. 功能需求（FR-1..FR-7）

**FR-1（S-1，U1）婚配势力资格的显式口径。**
`marry-person` 的资格判定 MUST 表达为：「`actor.cityId === target.cityId` 且（（`actor.factionId !== null` 且 `actor.factionId === target.factionId`）或（`actor.factionId === null` 且 `target.factionId === null`））」。其余资格（存活、≥18 岁、非重病、性别不同、双方 `spouseId === null`、双方未在途、目标 → 执行者好感 ≥60）MUST 保持。`actor.id === target.id` 仍拒绝。Developer 可用显式布尔表达式替换现有 `!==` 写法；**该替换必须行为等价**，MUST NOT 借机放宽为「一方浪人、一方有势力」或跨势力婚配。理由：现有 `null !== null` 为 false，双方浪人已可通过；本 FR 的目的是固化口径并防回归。

**FR-2（S-2，U2）婚配未被俘资格。**
`marry-person` 拒绝链 MUST 包含 `actor.captive !== null || target.captive !== null → 拒绝`。判定 MUST 在 `recordPersonMemory` 与任何 `familyHistory` / `spouseId` 写入之前完成；拒绝时规范状态深度不变（MUST NOT 写 log、记忆、履历，MUST NOT 消耗 RNG 或改日期）。既有 `fail('marriage requirements are not met')` 原因文本保持不变，MUST NOT 新增 eventType / 通知 kind / 命令参数。

**FR-3（S-2，U2）妾室候选未被俘资格。**
`take-concubine` 拒绝链 MUST 包含 `target.captive !== null → 拒绝`，位置同在现有资格 `if` 内、所有写入之前；拒绝原子不变，原因文本沿用 `fail('concubine requirements are not met')`。执行者自身被俘状态不在本切片处理（O-B / U4）。

**FR-4（S-3，U3）纳妾浪人禁止。**
`take-concubine` 拒绝链 MUST 包含 `actor.factionId === null → 拒绝`，依据 `docs/rules/10_identity.md` §3「纳妾：浪人否」。该项为真实行为变更：现状下双方均 null 会通过 `actor.factionId !== target.factionId` 判定，从而在满足其余条件（男性、已有在世正妻、妾数 <3、目标为同城同 null 势力女性且未婚、好感 ≥60）时错误地允许浪人纳妾。拒绝原子不变、无 log / 记忆 / 履历副作用。MUST NOT 把该限制扩展到正式婚配（§3 明确浪人可正式婚配，FR-1 保持）。

**FR-5（S-4）UI 资格与原因同步。**
- `marriageCandidates` MUST 新增 `person.captive === null`，并保持 `selectedCity.id === playerCharacter.cityId` 与 `person.factionId === playerCharacter.factionId`（后者在双方均 null 时天然成立，不得改为「必须非空势力」）；执行者自身 `captive !== null` 时入口按 §9:139 不展示可用候选。
- `concubineCandidates` MUST 新增 `person.captive === null`，且当玩家人物为浪人（`playerCharacter.factionId === null`）时不展示纳妾表单 / 按钮，或展示为禁用态并写明「浪人不可纳妾」。
- 既有的「暂无符合条件的婚配对象 / 纳妾对象」文案形态保持；MUST NOT 新增顶层菜单品类、MUST NOT 在 UI 复制规则数值（门槛仍由模拟侧判定）。

**FR-6（S-5）数据 / 不变量保持。**
成功路径 MUST 保持：双方互记 `spouseId`（婚配）或追加 `concubineIds`（纳妾）；家庭履历按 `kind` + 双方 ID 字典序 + 成立日期生成唯一 ID 且**只追加不覆盖**；记忆 `eventType` 保持 `'marriage'`；log 恰好一条。MUST NOT 改 `Liubiao196State.version`（保持 24）、MUST NOT 新增字段 / 命令参数 / 通知 kind / 事件类型；MUST NOT 改日期、RNG、资源、城市、势力、在途集合、收养 / 子女生父母关系。v24 存档序列化 → 反序列化 MUST 深度相等。

**FR-7（S-5，O-A，U5）死亡后再婚边界（验证性，不改既有继承）。**
正妻 / 丈夫死亡后，存活方 `spouseId` 由既有死亡收尾清空、原家庭履历写入 `endedDate` = 死亡日期；其后正式婚配 MUST 能成功并**新增**一条家庭履历记录，MUST NOT 覆盖前一段、MUST NOT 改子女生父母。接替候选资格 MUST 继续与配偶状态无关。Developer MUST NOT 为此改写 `:2782`–`:2805` 的死亡 / 继承 / 接替逻辑；只在测试中加断言（TC-10）。

### UI / 数据与边界归类

- **UI 行为：适用**（FR-5 / TC-13）；仅现有「人物详情 → 家庭」入口的候选过滤与按钮可用性，不新增页面或菜单品类。
- **数据 / 状态行为：适用**（FR-2 / FR-3 / FR-4 / FR-6 / FR-7）；零 schema / version / migration 变化是硬边界。
- **边界情形：**与自身婚配 / 纳妾、好感 59、重病、未成年、在途、已有配偶 / 三妾上限、混合身份、跨势力、被俘方、浪人纳妾、死亡后再婚、重复同日提交（履历 ID 冲突拒绝）均由 TC 覆盖。

---

## 5. 关键裁定（U1..U7，推荐 + 理由）

| ID | 议题 | 裁定（推荐） | 理由 |
|---|---|---|---|
| **U1** | Orchestrator 背景称 `marry-person` 的 `actor.factionId !== target.factionId` 硬拒绝「排除了双方浪人」。 | **判为 false positive：行为上已满足 §9:140。** 现有 `null !== null === false`，双方浪人不会被该子句拒绝；UI `person.factionId === playerCharacter.factionId` 同理（null === null）。FR-1 要求用显式谓词固化口径并加 TC-3 / TC-4 回归，**不把该项当作行为 bug 修**；若 Developer 发现浪人另有非 null 哨兵值，MUST 停止并报告 Orchestrator，不得自行改规则。 | JS 相等语义明确；「同势力非 null ∨ 双方 null」与现有 `!==` 真值表完全一致（同势力 pass、双方 null pass、跨势力 reject、混合 reject）。避免虚构缺口导致无谓行为改动。 |
| **U2** | `captive` 检查加在哪个环节。 | 加在 `marry-person`（`:3486`–`:3492`）与 `take-concubine`（`:3514`–`:3521`）**既有资格 `if` 拒绝链内**，位于 `recordPersonMemory` / `familyHistory` / `spouseId` 写入之前（FR-2 / FR-3）。不新增 helper、不新增原因码枚举。 | 最小改动；一次 `fail` 保证原子不变；不触碰记忆 / 履历结构，天然满足零 schema 与确定性。 |
| **U3** | 纳妾「浪人否」是否已隐含。 | **否，属真实缺口，纳入 S-3 / FR-4。** 现有同势力比较在双方均 null 时通过，且无身份权限守卫；UI 也未禁用。命令与 UI 同时补守卫（TC-8 / TC-13）。 | §3 权限表明文「纳妾：浪人否」；既有仕官 / 下野等切片已建立「权限不足命令失败且状态不变」的既有模式，直接沿用而非创设新机制。 |
| **U4** | 纳妾执行者自身的被俘状态。 | **不纳入**（O-B）：规则只要求妾室候选未被俘、执行者存活 / 未在途 / 非重病。若后续要收紧，须先改 `docs/rules/08_character.md` §9:141 / §9:147 与 `04_actions.md` §43，再另立切片。 | Designer MUST NOT 自创规则；本切片坚持规则权威，不把「合理推断」写成新 MUST。 |
| **U5** | 死亡 / 继承 / 接替边界归属。 | **登记 O-A：既有实现已覆盖，本切片只加断言不改逻辑。** `spouseId` 清理由 `:2786`、履历结束 `:2802`–`:2805`、清 captive `:2782`、接替 `:2794`/`:3450` 均已在案；TC-10 验证 §9:142 / §12 用例 11。接替候选不含配偶条件符合 §7，不需「补齐」。 | 用户背景倾向「只补必要断言、不改既有继承」；实证支持该倾向，避免重写已通过 442 用例的死亡链。Orchestrator 开放项见 §9 O-A。 |
| **U6** | 记忆 `eventType` 与家庭履历。 | **保持现状**：婚配与纳妾成功仍写 `eventType:'marriage'`、履历按 ID 排序且只追加、不覆盖历史。FR-6 / TC-1 / TC-10 固化。 | 现有行为已符合 §9:142 与 `06_npc.md` §9 既有记录；改 eventType 会破坏 21.20 记忆覆盖与存档兼容，且无规则依据。 |
| **U7** | 措辞 / 文档联动 / 完成标记。 | 使用 **v24** 措辞（当前 `version: 24`）；**不修改 `docs/`**（规则与动作卡口径已正确）；实现与验收后由 Orchestrator 同步 `21_remaining_gaps.md:45` 局部状态与 `02_rule_map.md` 映射；本规格与后续报告 MUST NOT 标整条 `21.17` / `R-CHA-003` / `R-CHA-004` 完成（§9）。 | 遵循 `docs/README.md` §6 联动表与 `spec/README.md` 权威边界：任务规格不改写规则；本切片仅覆盖两处资格分叉与一处权限缺口。 |

---

## 6. 验收标准与测试用例（TC-1..TC-14）

> 所有 TC 均用真实公开入口 `applyLiubiao196Command` / `serializeLiubiao196State` / `deserializeLiubiao196State` / `getLiubiao196PersonIdentity` 执行；夹具可复用 §3 所列现有 helper 并派生等价合法 v24 状态。每个拒绝场景 MUST 断言执行前后 `serializeLiubiao196State` 深度相等（含 log / 记忆 / 履历 / RNG / 日期 / 通知）。TC 标题 MUST 含 `21.17` 与 TC 编号，便于原始输出定位。

| TC | Given / When / Then |
|---|---|
| **TC-1** §12 用例 1 好感 60 成功 | Given `createMarriageReadyState(60)`（刘表 ↔ 蔡氏，同城、成年、健康、未婚、异性、同势力）。When `applyLiubiao196Command(state, {type:'marry-person', targetPersonId:'cai-lady'})`。Then 双方 `spouseId` 互记；`familyHistory` +1 且 `kind:'spouse'`、`personAId:'cai-lady'`、`personBId:'liu-biao'`、`formedDate === state.date`；存在 `observerPersonId:'liu-biao'`、`eventType:'marriage'` 的 witnessed 记忆与 `wen-pin` 的 visible 记忆；log +1；v24 序列化往返深度相等。（既有行为回归） |
| **TC-2** §12 用例 1 好感 59 拒绝 | Given `createMarriageReadyState(59)` 及 §`tests/liubiao196.test.ts:375`–`:380` 各非法变体（未成年 / 重病 / 同性 / 已有配偶）。When 同命令。Then 抛 `/marriage requirements/` 或等价拒绝；各输入完整序列化不变、无 log / 履历 / 记忆增量。（既有行为回归） |
| **TC-3** 浪人双方同城婚配成功 | Given 合法 v24 状态：玩家与目标均 `factionId === null`（`getLiubiao196PersonIdentity` 均为 `'ronin'`）、`cityId` 相同、≥18、存活、健康、未婚、异性、均未在途、`captive === null`，`getLiubiaoPersonRelation(target→actor).favor = 60`。When `marry-person`。Then 同 TC-1 的互记 / 履历 / 记忆 / log 结果；`factionId` 仍均 null、`playerPersonId` 不变、身份仍为浪人。（FR-1 / U1 回归探针；当前代码即应通过） |
| **TC-4** 混合身份与跨势力拒绝 | Given 两组：①玩家浪人、目标属势力（或反向）；②两者各有不同非 null `factionId`；其余条件全部满足、`favor = 60`。When `marry-person`。Then 两组均原子拒绝，状态深度相等、无配偶 / 履历 / 记忆 / log 变化。（FR-1 口径边界） |
| **TC-5** 被俘方婚配拒绝 | Given `createMarriageReadyState(60)`，分别把 `actor` 或 `target` 的 `captive` 设为合法对象（`byFactionId` 为现存势力、`cityId === person.cityId`、`sinceDate = state.date`）。When `marry-person`。Then 两种情形均原子拒绝，断言完整状态深度相等。（FR-2） |
| **TC-6** 被俘妾室候选拒绝 | Given `createConcubineReadyState()`，把 `test-concubine.captive` 设为合法对象（同 TC-5 不变量）。When `take-concubine`。Then 原子拒绝，`concubineIds` / 履历 / 记忆 / log 不变。（FR-3） |
| **TC-7** 浪人纳妾拒绝 | Given 玩家为浪人且已有在世正妻、妾数 <3、目标为同城浪人女性且未婚 / 健康 / 成年 / 好感 60 / 未被俘（其余全满足）。When `take-concubine`。Then 原子拒绝且可定位到 FR-4 守卫（原因文本沿用 `concubine requirements`）；`concubineIds` 不增；UI 中浪人玩家不出现可用纳妾表单 / 按钮。（FR-4 / U3；本 TC 在修复前 MUST FAILED，修复后 PASS） |
| **TC-8** 纳妾成功与三妾上限 / 好感 59 | Given `createConcubineReadyState()`；另建妾数 =3 与 `favor = 59` 变体。When `take-concubine`。Then 正常例建立一条 `kind:'concubine'` 履历、`concubineIds` +1、正妻 `spouseId` 不变、目标 `spouseId` 仍 null、记忆 `eventType:'marriage'`、v24 往返相等；两变体原子拒绝。（§12 用例 2 回归；FR-3 / FR-4 不误伤既有路径） |
| **TC-9** 死亡后再婚不覆盖历史 | Given 由 TC-1 得到的已婚状态；经既有死亡收尾使配偶死亡（或直接构造满足不变量的已故配偶状态）。Then 先断言存活方 `spouseId === null`、原履历 `endedDate === 死亡日期`；再 When 存活方与另一合格对象 `marry-person`。Then 新增第二条 `kind:'spouse'` 履历且不改第一条 `endedDate` / ID；子女生父母 ID 不变；记忆与 log 只追加；v24 往返相等。（FR-7 / §9:142 / §12 用例 11） |
| **TC-10** 原子性与确定性 | Given 任一拒绝场景 TC-2/4/5/6/7 的输入快照。When 重复执行同一非法命令两次、再执行合法命令两次（分别用同种子独立状态）。Then 拒绝前后完整序列化深度相等且两次一致；合法两次的完整终态深度相等；日期 / RNG / 资源 / 通知 / 在途集合在两类命令中均不被婚配 / 纳妾本身改变。（FR-2 / FR-3 / FR-6） |
| **TC-11** 身份区分：婚配三身份皆可、纳妾仅君主 / 武将 | Given 由 `makeRoninPlayerState()` / `makeOfficerPlayerState()` / 默认君主状态派生的三组合格夹具（各自满足同城、成年、健康、未婚 / 已有正妻、好感 60、未被俘）。When/Then 正式婚配三组均成功；纳妾仅君主 / 武将成功、浪人拒绝（与 TC-7 一致）。MUST NOT 通过改 `playerPersonId` 或势力归属绕过权限。（§3 权限表 / FR-1 / FR-4） |
| **TC-12** 与既有家庭 / 联姻条约 / 21.13 权限区分 | Given 存在外交联姻条约、子女记录、收养记录与既有家庭履历的已婚状态。When 执行一次合法 `marry-person`（对另一合格对象，需先满足未婚前提）或 `take-concubine`。Then 联姻条约仍只存在于外交结构、不改人物配偶；子女生父母 / 收养关系 / 教育重点不变；既有家庭履历不被覆盖；非婚配 / 纳妾的身份权限项（出征 / 内政 / 外交）未被本切片放开。（§12 用例 3 / O-D / O-E / O-F） |
| **TC-13** UI 候选与按钮同步 | Given `tests/liubiao196-ui.test.tsx` 现有「人物详情 → 家庭」场景夹具。When 渲染含被俘合格对象、浪人玩家、以及浪人玩家 + 同城浪人对象的状态。Then 「正式婚配对象」下拉不含被俘目标且浪人 + 同城浪人对象可见；浪人玩家无可用「纳为妾室」按钮（或禁用并写明原因）；按钮点击仍经统一 dispatched 命令；UI 不硬编码门槛数值。（FR-5；新增断言 MUST 避开历史 `exact` 类型问题，见 §8） |
| **TC-14** v24 存档 / 零 schema | Given 任一成功与任一拒绝场景。When `serializeLiubiao196State` → `deserializeLiubiao196State`。Then `version === 24`、完整状态深度相等、无新增字段 / 命令参数 / eventType / 通知 kind；拒绝场景不产生任何可持久化差分。（FR-6 / U7） |

### 验收汇总（AC）

- **AC-1** FR-1..FR-7 全部由 TC-1..TC-14 中对应场景证明；TC-7 在代码修复前 MUST 可观察为失败，修复后 MUST PASS。
- **AC-2** 拒绝类场景（TC-2 / TC-4 / TC-5 / TC-6 / TC-7）每个都记录完整序列化前后相等，不以「看起来没变」代替断言。
- **AC-3** TC-9 / TC-10 / TC-14 证明既有家庭、死亡收尾、确定性与 v24 存档未被破坏。
- **AC-4** Simulator 证据满足 `.github/copilot-instructions.md` 的证据协议（规格哈希、AC / 场景映射、输入 / 命令 / cwd、预期 / 实际、数值退出码、状态 / 不变量、原始输出工件、调用身份、时间、HEAD、脏文件清单与指纹）；`NOT-RUN` 不得冒充通过。
- **AC-5** Reviewer 按 gap → AC → scenario → evidence 映射，只返回一个总体 `PASS` / `FAIL` / `BLOCKED`；未标整条完成（§9）。

---

## 7. 文档联动（由 Orchestrator 在实现与验收后执行，非本 Designer 改动）

- `docs/rules/08_character.md` §9 / §12 与 `docs/rules/10_identity.md` §3 的口径**已正确且权威**，本切片只按规则实现；MUST NOT 为对齐实现而改规则。
- 实现与验收通过后，按 `docs/README.md` §6 联动表局部更新：`docs/tasks/21_remaining_gaps.md:45` 的本切片状态（仅记录已覆盖分支，保持整行「待执行」直至全部完成）；`docs/implementation/02_rule_map.md` 中 `R-CHA-003` / `R-CHA-004` 的测试入口与局部状态。`docs/implementation/03_data_contract.md` **无需字段变更**（零 schema / version / migration）。`design/04_actions.md` §42 / §43 与 `design/02_ui.md` §9.3 的口径已与规则一致，无需同步。
- 本 Designer 本轮**只写本文件**；上述联动项均为 Orchestrator 后续处置，不在本规格授权内。

---

## 8. Agent 流程与验证命令

- 执行链 MUST 为 **Orchestrator → Developer → Simulator → Reviewer → Orchestrator**，并实际调用各角色、传递返回；Developer 必须确认本规格状态为 `Approved` 且无规则冲突后才实现。任何范围变化 MUST 交回 Designer 修订并经 Orchestrator 重新批准。
- Developer 实现边界仅限 FR-1..FR-5 对应的 `src/simulation/liubiao196.ts` 资格链与 `src/Liubiao196.tsx` 候选过滤 / 按钮，以及 `tests/liubiao196.test.ts` / `tests/liubiao196-ui.test.tsx` 的 TC-1..TC-14；MUST NOT 改 `docs/`、`package.json`、其它 spec、runner / harness 或生产数值。
- `package.json` 实有且本切片按需使用的验证命令：`npm test`（`tsx tests/run-tests.ts`）、`npm run typecheck`（`tsc --noEmit`）、`npm run build`（`vite build`）、`npm run test:e2e`（`playwright test`，仅 FR-5 UI 变更时执行）。无 lint 脚本，MUST NOT 假定。`pretest` / `pretypecheck` / `prebuild` / `pretest:e2e` 会重跑参数生成并可能重写 `src/simulation/generated/domesticDevelopmentParams.ts`；Simulator MUST 在证据中如实归因该钩子副作用，不手改或清理夹具。
- 用户提供的当前基线为 `npm test` 442✓/0✗、typecheck / build Exit 0；若实测出现新失败 MUST 报告并阻止 PASS，不得借历史「11 UI 失败 / 7 TS2769」基线掩盖本轮新增问题；既有 UI 测试历史类型问题 MUST NOT 借本切片修复。新增 UI 断言 MUST 使用当前测试文件中已验证可用的查询写法（避免历史 `exact` 参数诊断）。
- 修正预算按全局工作流：初始模拟 / 审查后最多两次修正循环（含仅补证据）；第二次仍未解决则 BLOCKED 并记录责任人、原因与下一步。

---

## 9. 闭合边界与开放项

- **本规格的「完成」仅指 S-1..S-5 / FR-1..FR-7 / TC-1..TC-14 这一最小可验证切片**： Developer 实现 → Simulator 独立运行并留存证据 → Reviewer 给出 PASS → Orchestrator 记录 close。Approved 本身不等于实现或验收通过。
- **MUST NOT 标整条 `21.17`、`R-CHA-003` 或 `R-CHA-004` 完成**。未纳入本切片的分支保持待执行：主动立嗣（O-C）、纳妾执行者被俘规则空缺（O-B）、NPC 主动婚配（O-G）、其余身份权限表项（O-F）、完整家庭 / 记忆覆盖（O-D / 21.20）、野望与多剧本（21.12 / 21.18）。
- **Orchestrator 开放项：**
  - **O-A（死亡 / 继承 / 接替边界归属）**：实证表明 §5:89 清 captive、§7 接替、配偶死亡清 `spouseId` 与履历结束均已实现，且接替候选与配偶状态无关符合 §7。**建议归属：本切片只加断言（TC-9），不改既有继承 / 接替代码；若 Orchestrator 要求把「接替者资格与新身份 / 野望一致」的进一步覆盖（如野望转型）纳入，须另立切片并联动 `21.18`。** 需 Orchestrator 确认该归属。
  - **O-B**：纳妾执行者自身被俘状态在 §9:141 / §9:147 / `04_actions.md` §43 均无明文；本切片不补。需 Orchestrator 决定是否发起规则修订。
  - **O-C（U1）**：Orchestrator 背景将双方浪人婚配记为「硬拒绝缺口」，Designer 实证判为 false positive（`null !== null === false`）。需 Developer 在实现时复核该相等语义；若发现不同哨兵值 MUST 立即报告，不得自行改规则或放宽口径。
- Designer 本轮未实现代码 / 测试、未运行验证、未委派；MUST NOT 将本 Approved 规格当作运行或验收证明。
