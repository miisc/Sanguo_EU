# 被俘期间全面资格联动（命令守卫 + 野望暂停）· Gap 21.05 / 21.06 任务实现规格

- **状态：`Approved`**（用户 2026-11-28「继续推进 21.05 和 21.06」指令下，按既有 Designer→Developer→Simulator→Reviewer 自主循环授权产出；本文只转写权威规则，不改规则正文）。
- **来源需求：**`docs/tasks/21_remaining_gaps.md` §3 `21.05` / `21.06` 均保留「全面资格联动（21.13/21.17/21.18）」作为最后剩余缺口；规则 `docs/rules/04_military.md` §5.3:137 明文「被俘期间该人物 MUST NOT 执行任何命令、MUST NOT 被任命、MUST NOT 提供建议、MUST NOT 成为君主继承人或玩家接替候选，其野望 MUST NOT 推进」；`docs/rules/09_ambition.md` §5:57 明文「持有者处于被俘状态时，其野望 MUST NOT 推进、MUST NOT 判定达成或失效；处置结束其被俘状态后从次日起恢复判定」。此前 G10–G12/G17/NPC 俘玩家已覆盖被俘判定、释放、届满、四类处置、暂停与最小 guard（太守/继承人/接替/顾问候选点），但 reducer 缺少统一命令守卫，`settleDailyAmbitions` 亦未按被俘态跳过。
- **任务性质：**把已确定的规则转写为可测任务规格；本规格**不创设、不改写游戏规则**，不新增状态字段、通知 kind、eventType 或玩法数值。
- **追踪 ID：**`R-MIL-004`、`R-MIL-006`、`R-AMB-002`；复用既有 `UI-MIL-004`、`A-MIL-004`、`A-MIL-005`、`F-PRI-001`、`F-MIL-001`、`F-AMB-001`。
- **版本口径：**当前存档版本为 **27**（读档 4–27）。本切片零 schema / version / 迁移 / 加载校验结构变化；结果必须通过现行整档校验。
- **Designer 工具边界：**本轮 Designer 只创建/编辑本文件；不修改 `docs/`、`src/`、`tests/`、`e2e/`、`package.json`、其它 `spec/` 或状态文件；不委派、不实现代码或测试、不运行 npm 门禁、不 git checkout/reset/clean。

---

## 1. 权威来源与当前边界

| 规则锚点 | 本切片要求 |
|---|---|
| `docs/rules/04_military.md` §5.3:137 | 被俘期间不得执行任何命令、不得被任命、不得提供建议、不得成为继承/接替候选，野望不推进。 |
| §5.3:138–147 | 处置四选一、30 日届满、NPC 俘玩家专门分支已由先前规格实现；本切片 MUST NOT 改变其语义或例外边界。 |
| `docs/rules/09_ambition.md` §5:57 | 被俘持有者野望不推进、不判定达成/失效；处置结束后从次日起恢复判定。 |
| `docs/rules/01_time.md` §4 第 12 步 / §7 | 野望判定位于每日结算第 12 步；玩家暂停通知阻断时间推进。 |
| `docs/rules/10_identity.md` §3:48–50 | 权限不足的命令 MUST 失败且 MUST NOT 改变状态；身份改变时权限同一步改变。 |
| `docs/tasks/21_remaining_gaps.md` §3 `21.05`/`21.06` | 本切片只闭合「被俘期间全面资格联动」中的命令守卫与野望暂停；**不**宣称整条 `21.05`、`21.06`、`R-MIL-004`、`R-MIL-006` 完成。 |

### 1.1 关键代码事实（只读定位，实现以源码为准）

- `applyLiubiao196CommandCore`（`src/simulation/liubiao196.ts:3773`）是命令分派核心；`applyLiubiao196Command`（`:4313`）统一包装日志裁剪与情报刷新。现有资格 helper `getLiubiao196CommonPersonalEligibility`（`:2054`）仅被仕官/下野等个人动作消费，非全命令入口。
- `getLiubiao196CityActionPersons`（`:2526`）过滤存活/年龄/健康/在途，但**未**过滤 `captive`；任命目标在 `:3950` 另有单一 guard，顾问候选在 `:2735`、`:2751` 有最小 guard，继承/接替候选在 `:2902`、`:2911`、`:2931` 有最小 guard。
- `settleDailyAmbitions`（`:876`）按持有者逐条判定达成/失效，当前仅过滤不存在/已故；未读 `captive`。`advanceDay`（`:3699`）在日期推进前调用 `releaseExpiredCaptives`，在 `:3722` 再次调用；野望判定在 `:3753` / `:3770`。
- 命令中显式人物字段：`personId`（`select-player-character`/`choose-successor`/`designate-heir`/`appoint`/`move-person`/三类俘虏处置）、`targetPersonId`（婚配/纳妾/收养/教育）、`officerId`（征募/训练/发展/城防/调兵）、`commanderId`+`deputyId`（出征）。其余玩家面向命令的执行者由 `state.playerPersonId` 派生。
- 三类俘虏处置命令的 `personId` 是**被俘目标**，不是执行者；`pay-ransom` 无参且执行者就是被俘玩家本人；`advance-day` 是系统日历命令。

---

## 2. 范围

### 2.1 In-Scope（本切片 MUST 完成）

1. **集中式被俘命令守卫**：经 `applyLiubiao196Command` 入口对尚无专用 captive 守卫的玩家面向命令做统一前置检查；命令关联人物（默认玩家执行者、被移动者、主副将、城市行动官）任一处于 `captive !== null` 时 MUST 整笔原子拒绝、状态深度不变。已有专用守卫与稳定原因码的命令（婚配/纳妾/收养/教育、仕官/下野/起兵/自立/任命、三类俘虏处置、接替/继承/占位命令）保留既有失败契约，不得被统一消息覆盖，但行为仍为原子拒绝；三类俘虏处置的专用守卫须显式检查玩家执行者 `captive`，目标豁免不因此放宽。
2. **例外边界**：`advance-day` 作为系统日历推进、`acknowledge-notification` 作为通知确认不受人物守卫拦截（时间阻断继续由既有 pause 通知/UI 门禁承担）；`pay-ransom` 是唯一被俘玩家本人可执行的例外；`ransom-captive` / `draft-captive` / `execute-captive` 的 `personId` 作为被俘目标豁免，玩家执行者由既有专用守卫显式检查 `actor.captive !== null` 约束。
3. **野望暂停**：`settleDailyAmbitions` 对当日开始即被俘的持有者跳过达成与失效判定；不写历史、不发奖励、不生成新野望、不改 RNG。若该持有者在当日结算中被释放，仍按规则「从次日起恢复判定」跳过当日；若其在 `advance-day` 之前已由命令释放且当日开始非被俘，则正常判定。
4. **原子与确定性**：拒绝路径完整序列化状态深度相等；成功路径只产生既有命令行为，本守卫自身不写 log/通知/记忆、不耗天/RNG。
5. **测试覆盖**：模拟测试覆盖至少六类命令入口（人物动作、城市行动、军事、外交、通知确认、俘虏处置目标）、三类例外、野望两种分支、原子性、确定性、存档往返；UI/E2E 不新增（纯 reducer 与日结算守卫）。
6. **文档联动**：`21.05`/`21.06`/`R-MIL-004`/`R-MIL-006`/`R-AMB-002` 按切片口径补记；MUST NOT 标整条完成。

### 2.2 Out-of-Scope / 硬边界

- 不实现 `21.13` 全身份权限表、`21.14` 个人动作/`21.17` 家庭/`21.18` 野望身份转换、`21.20` 俘虏事件记忆、`21.12` 多剧本。
- 不改 UI 禁用原因或动作卡；UI 层对全部命令的统一禁用提示属 `21.13` / `tasks/20`，本切片只在模拟侧杜绝非法执行。
- 不改 `ransom-captive` / `draft-captive` / `execute-captive` / `pay-ransom` 对外语义、金额、通知、记忆或暂停行为。
- 不改 `getLiubiao196PersonIdentity` / `getLiubiao196PlayerFactionId` 的推导定义；不引入组合身份字段、状态机或 EventBus。
- 不修 `05_diplomacy.md:129` 日期笔误、`21.10` 切片 B、既有 E2E Jiangling 瞬态或非相关基线。
- 不宣称整条 `21.05`、`21.06`、`R-MIL-004`、`R-MIL-006`、`R-AMB-002` 或 `09_ambition.md` 完成。

---

## 3. 数据 / 状态行为

- **零 state schema / version / migration / 加载校验变化**；不新增字段、枚举值或通知 kind。
- 守卫为纯前置校验：拒绝时 MUST NOT 修改 `log`、`notifications`、`personMemories`、`personRelations`、`rngState`、`date`、资源、城市、人物、提议、停战、冷却等任何字段。
- 野望跳过为日结算内过滤：被俘持有者的 `ambition` / `rulerAmbitions` / `ambitionHistory`、势力资源、人物名望、关系、通知与 RNG MUST 与「未执行该持有者判定」一致；其余持有者判定不受影响。
- 「当日开始被俘态」取 `advanceDay` 任何释放/日期推进之前的快照；由命令在 `advance-day` 之前完成的释放不属于该快照。

---

## 4. 功能需求（FR-*）

### FR-1 统一命令守卫（U1/U2/U3/U4）

- MUST 在公开 `applyLiubiao196Command` 包装内、`applyLiubiao196CommandCore` 分派之前完成检查；NPC/系统内部结算改经内部包装调用 Core，MUST NOT 把玩家被俘态误加为 NPC 执行资格。
- 默认执行者 MUST 为 `state.playerPersonId`；若该人物 `captive !== null`，在无专用守卫的命令上 MUST 原子拒绝；已有专用守卫的命令按其既有原因码拒绝。
- 命令显式人物字段 MUST 按下表检查；任一引用人物 `captive !== null` 时拒绝。

| 命令 | 额外检查人物 |
|---|---|
| `marry-person` / `take-concubine` / `adopt-child` / `set-education-focus` | 已有专用守卫，保留原原因码 |
| `designate-heir` / `select-player-character` / `choose-successor` | 已有专用守卫/占位拒绝，保留原原因码 |
| `appoint` | 已有专用守卫，保留原原因码 |
| `move-person` | `personId`（被移动者） |
| `recruit` / `train-troops` / `develop-commerce` / `develop-agriculture` / `fortify-city` / `move-garrison` | `officerId` |
| `launch-campaign` | `commanderId`、`deputyId`（非空时） |
| `ransom-captive` / `draft-captive` / `execute-captive` | `personId` 豁免（被俘目标），玩家执行者由专用守卫显式检查 `actor.captive !== null` |
| `pay-ransom` | 无（唯一被俘玩家执行者例外） |
| `advance-day` / `acknowledge-notification` | 无（系统日历 / 通知确认例外） |

- 不存在的人物 ID 由既有分支按原语义处理；本守卫 MUST NOT 把未知 ID 误判为被俘，也 MUST NOT 改写既有失败原因码。

### FR-2 野望暂停与恢复（U5）

- MUST 在 `advanceDay` 起始处记录所有 `captive !== null` 的野望持有者 ID（玩家野望与 `rulerAmbitions`）；该集合传入 `settleDailyAmbitions`。
- 集合中的持有者 MUST 完全跳过第 12 步判定（含达成、失效、奖励、历史记录、新野望生成）。
- 非集合中持有者行为 MUST 与当前实现逐字段一致；相同种子与相同输入 MUST 确定性一致。
- 解除被俘的命令发生在 `advance-day` 之前时，当日开始快照不含该人物，正常判定；在 `advance-day` 内部释放时仍跳过当日。

### FR-3 原子 / 不变量 / 存档

- 失败路径 MUST 完整深度不变；成功路径 MUST 不因守卫增加 log/通知/记忆/资源/日期/RNG 差异。
- 守卫后产生或通过 `advance-day` 产生的状态 MUST 通过现行 v27 整档校验与序列化往返。

### FR-4 测试覆盖

- 具名测试 MUST 覆盖：被俘玩家执行 `propose-diplomacy`、`recruit`、`acknowledge-notification`、`move-person`、`launch-campaign`（含副将）被拒；被俘目标被 `appoint` 被拒；`pay-ransom` 仍可用；`ransom-captive` 对合法被俘目标仍可用；被俘野望持有者不判定、当日释放仍跳过、次日恢复；失败深度不变；相同输入确定性；存档往返。
- 不得通过降低既有断言或跳过测试达成；新增 UI/E2E 不适用，须在交接矩阵说明。

### FR-5 文档联动

- `docs/tasks/21_remaining_gaps.md` 的 `21.05`/`21.06` 行补记本切片；`docs/implementation/02_rule_map.md` 的 `R-MIL-004`/`R-MIL-006`/`R-AMB-002` 补记；MUST NOT 标整条完成。
- `docs/implementation/01_architecture.md` 命令链补记统一守卫；`docs/implementation/03_data_contract.md` 只登记零 schema 变化，不改版本表结构。

---

## 5. 边界用例

| 编号 | 边界 | MUST / MUST NOT |
|---|---|---|
| B1 | 被俘玩家提交任意玩家面向命令 | 原子拒绝；无 log/通知/资源/日期/RNG 变化 |
| B2 | 被俘玩家提交 `advance-day` | 守卫不拦截；仍按既有 pause 门禁/日结算语义 |
| B3 | 被俘玩家提交 `pay-ransom` | 按既有规格成功（若款项足够、未届满） |
| B4 | 合法俘获方玩家提交 `ransom-captive` / `draft-captive` / `execute-captive` | 目标被俘不得因本守卫被拒；既有命令守卫不变 |
| B5 | 被俘者作为 `appoint` 目标、`move-person` 执行者、出征主/副将 | 拒绝；状态深度不变 |
| B6 | 被俘野望持有者在届满日被自动释放 | 当日第 12 步仍跳过判定；次日恢复 |
| B7 | 被俘野望持有者在 `advance-day` 前由命令释放 | 当日开始快照不含，正常判定 |
| B8 | 非被俘持有者达成/失效 | 与现有行为一致，无回归 |
| B9 | 相同初始状态 + 相同命令 / 日期 | 深度相等；不耗 RNG |
| B10 | 成功后存档往返 | 通过 v27 整档校验，零字段变化 |

---

## 6. 验收标准（AC-*）

| AC | 验收项 |
|---|---|
| AC-1 | 所有玩家面向命令经统一守卫，被俘执行者/关联人物被拒且原子 |
| AC-2 | `advance-day`、`pay-ransom`、三类俘虏处置目标例外正确，旧语义不回归 |
| AC-3 | 被俘野望持有者不判定达成/失效、不写历史/奖励/新野望/RNG |
| AC-4 | 当日内部释放仍跳过、次日恢复；命令提前释放当日正常判定 |
| AC-5 | 非被俘持有者与其它命令行为零回归 |
| AC-6 | 失败深度不变、成功确定性、v27 存读往返 |
| AC-7 | 文档联动且未误标整条完成；UI/E2E 不适用如实说明 |

---

## 7. 验证命令

- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run test:e2e`（本切片 AC 不含 UI/E2E，可如实标 Not applicable；若运行须记录真实退出码与瞬态归因）

`pre*` 钩子重写 `src/simulation/generated/domesticDevelopmentParams.ts`，其 SHA-256 恒为 `d580c9bc…c19404`，属已知幻影差异，不归因于本切片。项目无 `lint` 脚本，`spec-check` 尚未实现，不声称通过。

---

## 8. 裁定 U1–U5

- **U1 守卫层级**：在公开 `applyLiubiao196Command` 入口统一执行，而非逐命令分散；已有专用 captive 守卫的命令保留原原因码，避免破坏既有测试契约与用户可见错误信息。理由：规则 §5.3:137 是全局禁止，但各命令的资格拒绝原因码属既有稳定接口。
- **U2 `advance-day` / `acknowledge-notification` 例外**：系统日历推进与通知确认不被人物守卫拦截；玩家被俘时的时间暂停继续由 pause 通知与 UI 门禁承担。理由：若 reducer 也拒绝 `advance-day`，`pay-ransom` 前的时间语义会被二次改写；通知确认属 UI 状态维护，不是人物 gameplay 动作。
- **U3 `pay-ransom` 例外**：唯一允许被俘玩家本人执行的命令，严格按 `spec/player-captive-ransom-21-06.md` U1/A-MIL-005「输入参数：无」。
- **U4 俘虏处置目标豁免**：`ransom-captive`/`draft-captive`/`execute-captive` 的 `personId` 是被处置的被俘者，必须豁免；玩家执行者由既有专用守卫显式检查 `actor.captive !== null` 约束，不得让被俘玩家反过来处置他人。该检查不改变既有失败原因码与目标豁免语义。
- **U5 野望跳过时点**：以 `advanceDay` 起始快照为准，确保「处置结束后从次日起恢复判定」；死亡终止（§5:56）仍照常处理，不被被俘跳过遮蔽。
- **U6 NPC/系统内部调用**：内部结算经 `applyLiubiao196CommandInternal(..., { playerGuard: false })` 复用 Core，只检查显式 NPC 人物字段，不把 `state.playerPersonId` 的被俘态误加到 NPC 动作。理由：玩家被俘不能成为 NPC 停止施政/出征的理由。

---

## 9. Designer 交付摘要

- 本规格覆盖 FR-1–FR-5、AC-1–AC-7、B1–B10、U1–U6；未修改任何规则正文或其它文件。
- U4 实现细则（Simulator 发现偏差后由 Orchestrator 授权澄清）：三类俘虏处置的专用守卫在幂等的存活/所属校验后显式检查 `state.playerPersonId` 对应人物的 `captive`，被俘执行者以统一原因码原子拒绝；被俘目标豁免与既有原因码均不变。
- 本切片完成后，21.05/21.06 的「被俘期间全面资格联动」在命令与野望维度闭合；仍待 `21.13`/`21.17`/`21.18` 的剩余身份动作、`21.20` 俘虏事件记忆及整条规则验收，MUST NOT 宣称整条任务完成。
