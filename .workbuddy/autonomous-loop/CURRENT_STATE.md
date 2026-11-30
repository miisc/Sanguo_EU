# CURRENT_STATE — 实测状态（非文档推断）

## Iteration 0 基线实测（2026-11-19T12:42Z，cwd `C:\Dev\Sanguo_EU`）

| 命令 | 数值 Exit | 实测结果 | 原始工件 |
|---|---|---|---|
| `npm test` | **1** | 192 项注册，181 `✓` / **11 `✗`**，末尾 `Error: 11 test(s) failed` | `evidence/iter0-baseline-npm-test.log` |
| `npm run typecheck` | **2** | **7 处 `TS2769`**，全部在 `tests/liubiao196-ui.test.tsx:73,74,79,81,82,83,84`，均为 `getByRole` 的 `ByRoleOptions` 不接受 `exact` | `evidence/iter0-baseline-typecheck.log` |
| `npm run build` | **0** | Vite 6.4.3，32 modules，`dist/assets/index-NzjuNKPN.js 360.56 kB` | `evidence/iter0-baseline-build.log` |

工件 SHA-256：npm-test `481d6cd0efc0c5d8d050db45f72f83fbcd1f9886974820de8a54bc1ba5e792c3`；typecheck `632eaf9d362cfc4b9b5a2390535dcaa2e2ae595bc00dde8db198c72881bf33e7`；build `ce8e61918061661d92a59231b1f192817c0892e57669f7c3792db4838687b0de`。

### 11 个 UI 失败的准确标题与首条诊断

1. `offers recruitment under military rather than internal commands and city menus` — `Found multiple elements with the role "button" and name "襄阳"`（地图城市按钮 + 军事指令「目标城市列表」按钮）
2. `opens standalone commands and switches owned cities without opening their details` — 找不到 `确认征兵`
3. `requires explicit target confirmation for standalone military commands and cancels drafts safely` — 找不到 `确认征兵`
4. `supports keyboard shortcuts, right-click step-back, hover previews, and explicit feedback` — 找不到 `slider` `步军`
5. `opens city-bound two-level menus and carries the selected city and action into commands` — 找不到 `button` `征兵`
6. `shows the internal, military, and diplomacy menus` — 找不到 `前往内政征募`
7. `city forms only offer local officers and block commands when a city has none` — 找不到 `button` `征兵`
8. `caps single-city recruitment sliders at the shared budget and preserves the other troop count` — 找不到 `slider` `步军`
9. `provides time controls, recruitment, campaign targeting, and three save slots` — 找不到 `确认征兵`
10. `displays a marching army and updates its map position as days advance` — 找不到 `确认征兵`
11. `moves troops through friendly roads to a selected friendly city` — 找不到 `确认征兵`

### 根因判读（Iteration 0 分析，待 Simulator 独立复核）

- 7 个类型错误：测试把 `getByText` 的 `exact` 误用在 `getByRole`（`ByRoleOptions` 无该键）。纯测试写法错误。
- 11 个运行时失败：测试写于**旧 UI 契约**（「内政 → 征兵」「前往内政征募」「三步确认」「选择友军目的地/编组并选择地图目标」）。当前 `src/Liubiao196.tsx` 已把征兵归入 `襄阳军事` 对话框（`:864–901`，含 `步军` slider 与 `确认征兵`），出征/调兵改为 `返回编组` + 目标列表（`:853–861`），出征表单空态按钮为 `前往征兵`（`:1025`）。`e2e/mvp.spec.ts` 使用的是新路径（`:303–304`、`:580–585`、`:708`）。结论：**产品功能存在，单元测试与当前 UI 脱节**，不是生产缺陷（假设 A3，须由 Simulator 实跑验证）。

## 实际可运行功能（README，非空谈）

单剧本「刘表 196」MVP：九洲战略地图、日推进/速度档、城市详情内政·军事·外交、征兵/训练守军/发展商业农业、出征编组与自动战斗、外交提议、25 随机事件 + 5 历史事件、战后/外交通知、地图缩放拖拽、3 个本地存档槽、确定性模拟核心与存档校验。**尚不是** `01_vision.md` 的多剧本 / 人物身份 / 野望链 / 关系记忆形态。

## 工作树（Iteration 0 结束时）

- HEAD `42d9470d4561925248f5a7d07e8b29ddb26fb185`，branch `main`。
- 未跟踪：`.workbuddy/`（含 memory 与本循环目录）、`spec/campaign-garrison-by-troop.md`、`spec/training-degree-implementation.md`、`spec/training-parameter-source-audit.md`。
- `M src/simulation/generated/domesticDevelopmentParams.ts`：**内容未变**（工作副本与 HEAD 的 SHA-256 均为 `d580c9bcf60ce6b3726f6b75ceef1549563d33d5b76729c79b87ca7e05c19404`），仅 Windows CRLF/LF 导致 `git status` 显示修改，属 `pretest/pretypecheck/prebuild` 重写副作用，非实现变更。

## Iteration 1 结束后实测（2026-11-19T13:20Z，Simulator 独立实跑，Reviewer PASS）

| 命令 | 数值 Exit | 实测结果 | 变化 |
|---|---|---|---|
| `npm run typecheck` | **0** | 0 个 `TS2769`、0 个 TS 诊断 | 7 → **0** ✅ |
| `npm test` | **1** | 192 项，182 `✓` / **10 `✗`** | 11 → **10** ✅ |
| `npm run build` | **0** | vite 6.4.3 / 32 modules | 保持 ✅ |

- `offers recruitment under military rather than internal commands and city menus` 已转 `✓`；剩余 10 个失败标题与基线 11 个之差集恰好为该 1 个，**新失败 0**。
- `tests/liubiao196-ui.test.tsx` 唯一改动：单 hunk 8+/7−，删 7 处非法 `exact`，加 1 行地图 region 限定；断言 5→5，无 skip/反向期望/降级。
- `src/`、`e2e/`、`package.json` 零 diff；`npm run test:e2e` 本轮 `NOT-RUN`。
- 证据：`evidence/iter-1/`（44 工件 + `SIMULATION.md` + `HASHES.md`），全量哈希 53 行 OK，HEAD `42d9470…`、unstaged 指纹 `3cc00624…` 前后一致。
- **G1 尚未闭合**：`npm test` 仍 Exit 1、10 个既有失败；不宣称全仓绿灯。

## Iteration 2 结束后实测（2026-11-19T14:15Z，Simulator 独立实跑，Reviewer PASS）

| 命令 | 数值 Exit | 实测结果 | 变化 |
|---|---|---|---|
| `npm test` | **1** | 192 项，186 `✓` / **6 `✗`** | 10 → **6** ✅ |
| `npm run typecheck` | **0** | 0 诊断 | 保持 ✅ |
| `npm run build` | **0** | 32 modules | 保持 ✅ |

- 4 个「纯两行替换」用例（slider 预算、时间控制、行军标记、友军调兵）转 `✓`，其数值断言（1200/200、`消耗：黄金 1,200`、行军 3 日、粮草 1800/600、战报）**一字未改**仍成立，交叉印证「产品行为未变、仅测试契约过期」。
- 剩余 6 个失败：`opens standalone commands…`、`requires explicit target confirmation…`、`supports keyboard shortcuts…`、`opens city-bound two-level menus…`、`shows the internal, military, and diplomacy menus`、`city forms only offer local officers…`。新失败 0。
- 增量 diff 仅 4 hunk 字面替换；全文件 `assert.` 399→399、`queryByRole` 47→47；`src/e2e/package.json` 零 diff。
- 证据：`evidence/iter-2/`（18 工件 + `SIMULATION.md` + `HASHES.md`），26/26 哈希 OK，HEAD `42d9470…`、unstaged 指纹 `5fdd0f86…` 前后恒定。
- **G1 仍未闭合**：`npm test` Exit 1 / 6 失败；不宣称全仓绿灯。

## Iteration 3 结束后实测（2026-11-19T14:43Z，Simulator 独立实跑，Reviewer PASS）

| 命令 | 数值 Exit | 实测结果 | 变化 |
|---|---|---|---|
| `npm test` | **1** | 192 项，190 `✓` / **2 `✗`** | 6 → **2** ✅ |
| `npm run typecheck` | **0** | 0 诊断 | 保持 ✅ |
| `npm run build` | **0** | 32 modules | 保持 ✅ |

- 4 个用例（城市菜单非己方禁用、`前往征兵` 同框切换、常驻栏两步确认、本地武将过滤）转 `✓`；新失败 0。剩余 2 个：`opens standalone commands and switches owned cities without opening their details`、`supports keyboard shortcuts, right-click step-back, hover previews, and explicit feedback`。
- 断言 399→399、`queryByRole` 47→47、数值期望 47→47；4 个 AC3 专项（非恒真、同框迁移、补充操作、option 不混入）经 Reviewer 独立确认。`src/e2e/package.json` 零 diff。
- 证据：`evidence/iter-3/`（18 工件 + `SIMULATION.md` + `HASHES.md`），17/17 哈希 OK，HEAD `42d9470…`、unstaged 指纹 `7ce50823…` 前后恒定。
- **G1 仍未闭合**：`npm test` Exit 1 / 2 失败；不宣称全仓绿灯。

## Iteration 5 结束后实测（2026-11-20T09:53Z，G2 闭合，Reviewer PASS）

| 命令 | 数值 Exit | 实测结果 | 变化 |
|---|---|---|---|
| `npm run test:e2e`（直接，无 --output） | **0** | **32 passed / 0 failed** | 6 → **0** ✅（G2 闭合）；safe-delete 本轮未触发 |
| `npm test` | **0** | 192 ✓ / 0 ✗ | 保持 ✅ |
| `npm run typecheck` | **0** | 0 TS 诊断 | 保持 ✅ |
| `npm run build` | **0** | 32 modules | 保持 ✅ |

- **G2「端到端验证基线失效」闭合**：Iteration 5 仅改 `e2e/mvp.spec.ts`（+24/−18）对齐当前 UI 契约（征兵入口 `内政`→`军事`、`X内政`→`X军事` 对话框、`军事动作` group、`.recruit-preview` 父容器、FV 夹具补 `trainingAtLaunch: 50`），`src/**` 零改动；断言 285→285、test 22→22、无 skip/only。6 个原失败 E2E 用例全部转 ✓（ok#17/18/19/22/23/24）。
- 证据：`evidence/iter-5/`（23 原始工件 + `HASHES.md` 29/29 OK + `SIMULATION.md`）；before/after 六组指纹恒定（HEAD `42d9470…`、fingerprint `a2d0c96c…`、gen-sha `d580…`、src-diff `0`、tracked-diff `a105653d…`）；Reviewer 独立复跑全绿并判 `PASS`，明确「Orchestrator 补齐机械汇总不损害证据独立性」。
- 至此 **G1（单元验证基线）+ G2（E2E 验证基线）双层均恢复可信全绿**；`21.22` 门禁获得实证。

## 当前实际可运行状态（本轮结束时）

`npm test` 192✓ / 0✗、`npm run test:e2e` 32 passed、`npm run typecheck` 0 诊断、`npm run build` Exit 0——四项全绿。产品仍是单剧本「刘表 196」MVP；多剧本/人物身份/野望链/完整外交等（`21.11`–`21.20`）为待执行大型功能，未在本轮（5 轮上限、不做大型新功能）范围内。

## Iteration 6 结束后实测（2026-11-20，G3 召回，Reviewer PASS）

- 证据：`evidence/iter-6/`；四门禁 Exit 0：typecheck 0、`npm test` 204✓/0✗、build Exit 0、E2E 33 passed；HASHES/指纹一致。
- `21.04` 召回切片闭合：`recall-campaign` 仅己方在途出征可召回，君主身份授权、返兵与 10% 损失、原子拒绝、log-only；整条 `R-MIL-005` 不由本切片闭合。

## Iteration 7 结束后实测（2026-11-20，G4 战死 §5.1，Reviewer PASS）

- 证据：`evidence/iter-7/`；四门禁 Exit 0：typecheck 0、`npm test` 215✓/0✗、build Exit 0、E2E 34 passed；独立探针 43 PASS；38/38 哈希 OK。
- `21.05 §5.1` 闭合：全军覆没主将同一步战死（status/deathDate/office）、副将返出发城不带兵、已死主将不重写 deathDate、不耗 RNG/不延迟月度/不写被俘、战报 log-only；`R-MIL-004` 与 `21.05` 整条仍待，§5.2/§5.3 未实现。

## Iteration 8 结束后实测（2026-11-20，G5 修筑城防，Reviewer PASS）

- 证据：`evidence/iter-8/`；四门禁 Exit 0：typecheck 0、`npm test` **227✓/0✗**、build Exit 0、E2E 35 passed；独立探针 116 PASS；40/40 哈希 OK。
- `21.01` 三项城市工程切片完成：城防 `min(100,+5)`、150 金/100 粮、30 日独立冷却、易主随城保留、log-only；U1 手写常量 + `[状态: 推断]` 差异登记；整条 `R-ECO-006`、`21.21` 仍待核验。

## Iteration 9 结束后实测（2026-11-20，G6 联姻恒拒修复，Reviewer PASS）

- 证据：`evidence/iter-9/`；四门禁 Exit 0：typecheck 0、`npm test` **232✓/0✗**、build Exit 0、E2E 35 passed；独立探针 15 PASS；25/25 哈希 OK。
- `21.08` 现有三类回应判定的联姻分支修复：第 7 日剩余 24 恰好一次、联姻不受霸道限制且无冲突必接受、共同拒绝优先、无存活接受方跳过至作废、家庭字段不变；过期测试契约按规则迁移且断言不降；整条 `R-DIP-002`/`21.08`/外交规格全集仍待。

## Iteration 10 结束后实测（2026-11-20 ~ 21，G7 顾问时效风险，Reviewer PASS）

- 证据：`evidence/iter-10/`；typecheck/测试/构建 Exit 0，`npm test` **243✓/0✗**（232→243，+11）；E2E 35 passed 由 Simulator 作回归，本切片按 U4 标 Not applicable；Simulator 探针 16 PASS、Reviewer 探针 11 PASS；39/39 哈希 OK（Reviewer 因 LOOP.md 日志追加复算为 38 OK / 1 非行为差异）。
- `21.19` 时效/风险最小切片闭合：`observedDate` 取建议实际依赖的最旧观测、风险三档 30/31/90/91、过期依据与情报不足措辞区分、只读确定性、玩法结果不变；完整动作候选扩展与整条 `21.19`/`R-NPC-003` 仍待。

## 当前实际可运行状态（iteration 10 结束时）

`npm test` 243✓ / 0✗、`npm run test:e2e` 35 passed、`npm run typecheck` 0 诊断、`npm run build` Exit 0——四项全绿。产品仍是单剧本「刘表 196」MVP；本轮上限已由用户扩展到 **10** 个 iteration，当前已完成 **5/10**。

## Iteration 11–15 结束后实测（2026-11-21 ~ 22，最终状态）

| 轮次 | Gap / 增量 | Reviewer | `npm test` | E2E | 证据 |
|---|---|---|---|---|---|
| 11 | G8 v23 数据契约（captive/factionId:null、迁移、整档校验） | PASS | 249✓/0✗ | 35 passed | `evidence/iter-11/` |
| 12 | G9 21.05 §5.2 战斗占领>0 撤离（含出发城易主副将） | PASS | 265✓/0✗ | 35 passed | `evidence/iter-12/` |
| 13 | G10 21.06 被俘判定 + 释放 + 30 日届满 | PASS | 283✓/0✗ | 35 passed | `evidence/iter-13/` |
| 14 | G11 21.06 索赎单一处置命令 | PASS | 298✓/0✗ | 35 passed | `evidence/iter-14/` |
| 15 | G12 21.06 登用单一处置命令 | PASS | **317✓/0✗** | 35 passed | `evidence/iter-15/` |

- **最终基线**：`npm test` **317✓ / 0✗**、`npm run test:e2e` **35 passed**、`npm run typecheck` 0 诊断、`npm run build` Exit 0（vite 32 modules）。
- 10/10 轮上限已到，12 个 Gap（G1–G12）全部闭合，Reviewer 每轮结论均为 PASS；无 FAIL/BLOCKED、无实现纠正周期突破、无需用户产品方向决策。
- 仍待（未被误标完成）：21.06 处斩 / NPC 俘玩家专门分支 / 全面资格联动 / 21.20 俘虏事件记忆；21.13 身份推导与 21.14 个人动作；21.07–21.10 剩余外交（需 v24 结构）；21.02 民生；21.19 完整动作候选；21.21/21.22 形式核验。整条 `R-MIL-004`/`21.05`、`R-MIL-006`/`21.06` 均保持部分完成。
- 用户授权的仓库根临时 E2E 输出 `test-results-*` 已全部删除；`.workbuddy/autonomous-loop/evidence/**` 正式证据保留。

## G13 / Increment-16 结束后实测（2026-11-24，Simulator + Reviewer PASS，G13 闭合）

| 命令 | 数值 Exit | 实测结果 | 变化 |
|---|---|---|---|
| `npm test` | **0** | **327✓ / 0✗** | 317 → **327**（+10）✅ |
| `npm run typecheck` | **0** | 0 诊断 | 保持 ✅ |
| `npm run build` | **0** | 32 modules | 保持 ✅ |
| `npm run test:e2e` | **1** | 34 passed / 1 failed（`mvp.spec.ts:22` `page.goto` 30s 超时，与谍报无关） | 环境归因，未刷新基线 |

- **G13「主动谍报」闭合**：新增 `scout-faction` 命令、v24 状态 `scoutedRoads` 与 `source:'scouted'`、探听接壤势力非可见城市真实情报 + 道路天数（沿用 30/90 日时效）、最小 UI（势力面板按钮/预览、来源标签、道路列表）；零虚假情报、零资源/日期/RNG/通知改动。`src/**` 实现已在 commit `09c9c08…` 入库；规格 `spec/active-scouting.md` Approved（SHA `1bdc234f…`），新增 `R-MAP-005`/`A-INT-002`/`UI-INT-001`；`docs/rules/02_map.md` §9 仅 +12 行零删除。
- 证据：`evidence/iter-16/`（SIMULATION.md + HASHES.md 34/34 OK + 36 原始工件 + scout-probe.ts 9/9 PASS + Reviewer REVIEW.md）。HEAD 由 `42d9470…`→`09c9c08…` 系内容 unstaged→committed，7/7 文件哈希一致，证据新鲜未阻断。
- 仍待、未误标完成：21.06 处斩 / NPC 俘玩家专门分支 / 全面资格联动 / 21.20 俘虏事件记忆；21.13/21.14 身份推导与个人动作；21.07–21.10 剩余外交；21.02 民生；21.19 完整动作候选；21.21/21.22 形式核验。E2E 35 passed 基线需在稳定环境补跑刷新（本轮不宣称）。

## Increment-17 结束后实测（2026-11-24，21.06 处斩，Reviewer PASS）

| 命令 | 数值 Exit | 实测结果 | 变化 |
|---|---|---|---|
| `npm test` | **0** | **346✓ / 0✗** | 327 → **346**（+19）✅ |
| `npm run typecheck` | **0** | 0 诊断 | 保持 ✅ |
| `npm run build` | **0** | 32 modules | 保持 ✅ |
| `npm run test:e2e` | — | NOT-RUN（本轮 Not applicable，FR-12） | 基线仍 35 passed（iter-15） |

- **21.06 处斩单一处置闭合**：`execute-captive` 命令、俘获方君主权限、死亡+原势力好感各 −10、君主按 §6 继承、execution 记忆、原子拒绝、零 schema 变更、最小 UI。`spec/execute-captive-21-06.md` Approved（SHA `67890eec…`）。Simulator 61 PASS 探针、Reviewer PASS、0 次纠正。
- 三处非阻断措辞裁定：君野望改挂新君主（整档校验要求）、v23→v24 措辞滞后、「恰一条记忆」=恰一事件；均登记 Designer 改进。
- 证据：`evidence/iter-17/`（36 工件 + HASHES 35/35 OK + review/REVIEW.md）。
- 仍待：NPC 俘玩家专门分支、全面资格联动（21.13/17/18）、俘虏事件记忆（21.20）；整条 21.06/R-MIL-006/21.05 未闭合。

## Increment-18 结束后实测（2026-11-24，21.06 NPC俘玩家专门分支，Reviewer PASS）

| 命令 | 数值 Exit | 实测结果 | 变化 |
|---|---|---|---|
| `npm test` | **0** | **368✓ / 0✗** | 346 → **368**（+22）✅ |
| `npm run typecheck` | **0** | 0 诊断 | 保持 ✅ |
| `npm run build` | **0** | 32 modules | 保持 ✅ |
| `npm run test:e2e` | — | NOT-RUN（Not applicable，无稳定浏览器路径） | 基线仍 35 passed（iter-15） |

- **NPC 俘玩家专门分支闭合**：无参 `pay-ransom`（char×20 原势力付、俘获方不入账、暂停恢复）、届满专门分叉（gold≥700 索赎 / <700 处斩）、G11/G17 共享核心抽取、被俘暂停通知、UI 缴纳赎金按钮。`spec/player-captive-ransom-21-06.md` Approved（SHA `e31423f7…`）。Simulator 128 PASS 探针、Reviewer PASS、0 纠正。
- 四点独立裁定：G10/G11/G12/G17 无回归、暂停无死锁、1400/1399/700/699 数值不串用、玩家君主处斩继承闭包正确。3 处非阻断瑕疵已登记。
- 证据：`evidence/iter-18/`（HASHES 98/98 OK + review/REVIEW.md）。
- 仍待：全面资格联动（21.13/17/18）、俘虏事件记忆（21.20）；整条 21.06/R-MIL-006/21.05 未闭合。HEAD `09c9c08…` 未推进，iter-17+18 未提交。
- **当前基线**：`npm test` **368✓/0✗**、typecheck/build Exit 0；E2E 35 passed（iter-15，待刷新）。

## Increment-19 结束后实测（2026-11-24，21.05 U3 事件归属撤离，Reviewer PASS）

| 命令 | 数值 Exit | 实测结果 | 变化 |
|---|---|---|---|
| `npm test` | **0** | **381✓ / 0✗** | 368 → **381**（+13）✅ |
| `npm run typecheck` | **0** | 0 诊断 | 保持 ✅ |
| `npm run build` | **0** | 32 modules | 保持 ✅ |
| `npm run test:e2e` | — | NOT-RUN（本轮 AC 不含） | 基线仍 35 passed（iter-15） |

- **21.05 U3 事件归属撤离闭合**：张绣归附 199 / 孙权取江夏 208 两事件易主时撤离原势力人物，逐字段复用 G9 helper（三 helper 零改动）、U7 互斥（撤离者不再转曹操）、黄祖死亡保持事件固定结果、TC-12 契约迁移判别力不降。`spec/event-city-transfer-evacuation-21-05.md` Approved（SHA `0a71ce7d…`）。Simulator 26 PASS 探针、Reviewer PASS、0 纠正。
- 四点裁定：文案张力为规格授权（非阻断 UX 观察）、G9 无回归、事件易主无战死被俘、契约迁移判别力不降。仍有 44 OK/1 FAILED 指纹时间戳行（非阻断）。
- 证据：`evidence/iter-19/`（HASHES 45 项 + review/REVIEW.md）。
- **批次 A 完成**：21.06 处斩 / NPC俘玩家 / 21.05 事件撤离 3 切片闭合。当前基线 `npm test` **381✓/0✗**、typecheck/build Exit 0。
- 仍待：整条 21.05/21.06/R-MIL-004/R-MIL-006 未闭合；21.20 俘虏记忆（依赖 21.10/21.14）；批次 B–F 全部缺口。

## Increment-20 结束后实测（2026-11-24，21.13+21.14 身份推导与仕官下野，Reviewer PASS）

| 命令 | 数值 Exit | 实测结果 | 变化 |
|---|---|---|---|
| `npm test` | **0** | **404✓ / 0✗** | 381 → **404**（+23）✅ |
| `npm run typecheck` | **0** | 0 诊断 | 保持 ✅ |
| `npm run build` | **0** | 32 modules | 保持 ✅ |
| `npm run test:e2e` | — | NOT-RUN（本轮 AC 不含） | 基线仍 35 passed（iter-15） |

- **21.13+21.14 首切片闭合**：身份推导纯 helper（被仕官/下野真实消费，证明玩法价值）、`serve-faction`（浪人、好感≥50 或名望≥200、忠诚70）、`retire-from-faction`（武将、好感−30、名望−20、引用闭包）、最小 UI。零 schema/version 变更。`spec/identity-derivation-service-retire-21-13-14.md` Approved（SHA `3f82bf39…`）。Simulator 28 PASS 探针、Reviewer PASS、0 纠正。
- 四点裁定：helper 真实消费、资格/阈值/clamp/闭包全通过、TC-14 夹具边界可接受、权限同一步即时翻转。
- 证据：`evidence/iter-20/`（HASHES 47/47 OK + review/REVIEW.md）。
- 仍待：21.13/21.14 整条（完整权限表、拜访/赠礼/个人登用、名望变化表）、21.15 起兵自立、21.16 暂停事件、21.17 婚配资格、21.18 野望身份、21.10 外交、21.20 记忆；批次 C–F。当前基线 `npm test` **404✓/0✗**。

## Increment-21 结束后实测（2026-11-24，21.15 起兵/自立，Reviewer PASS，含 1 次缺陷修正）

| 命令 | 数值 Exit | 实测结果 | 变化 |
|---|---|---|---|
| `npm test` | **0** | **429✓ / 0✗** | 404 → **429**（+25）✅ |
| `npm run typecheck` | **0** | 0 诊断 | 保持 ✅ |
| `npm run build` | **0** | 32 modules | 保持 ✅ |
| `npm run test:e2e` | — | NOT-RUN（本轮 AC 不含） | 基线仍 35 passed（iter-15） |

- **21.15 起兵/自立闭合**：两无参命令、起兵（名望300/治安≤50/rebel-{id}/守军名望×2/金粮名望）、自立（太守/≥2城/守军保留/500/1000/无条约）、§5.2 撤离排除执行者、好感−50、身份即时变化、occupation 记忆、最小 UI、零 schema。`spec/rise-in-arms-21-15.md` Approved。
- **C2 缺陷闭环**：首次实现 legacy earn-merit 野心组合产出非法档（FAILED）；1 次聚焦修正新增 `ambition-mirror-conflict` 软失败原因码，实测原子拒绝、输出往返合法，Reviewer 独立探针 19/19+8/8 确认。two-correction-cycle 1/2 未突破。
- 证据：`evidence/iter-21/` + `evidence/iter-21-fix/`（review/REVIEW.md）。仍待：21.15/R-IDN-003 整条、21.16/21.17/21.18、批次 C–F。当前基线 **429✓/0✗**。

## Increment-22 结束后实测（2026-11-24，21.16 按身份判定暂停与随机事件，Reviewer PASS）

| 命令 | 数值 Exit | 实测结果 | 变化 |
|---|---|---|---|
| `npm test` | **0** | **442✓ / 0✗** | 429 → **442**（+13）✅ |
| `npm run typecheck` | **0** | 0 诊断 | 保持 ✅ |
| `npm run build` | **0** | 32 modules | 保持 ✅ |
| `npm run test:e2e` | — | NOT-RUN（规格 §8 明示无 E2E） | 基线仍 35 passed（iter-15） |

- **21.16 最小切片闭合**：4 处硬编码玩家相关性判定改身份 helper、浪人随机事件候选空集（30% RNG 恰一次）、战斗通知与 pause 同谓词、第12步暂停不截断/不重放。`spec/identity-based-pause-events-21-16.md` Approved（SHA `6e342de3…`）。Simulator 29 PASS 探针、Reviewer PASS、0 纠正。
- 四点裁定：浪人空集不崩溃、一致性、不改点非回归（54 处保留）、时间不变量成立。非阻断：`:3078` 非空断言健壮性改进。
- 证据：`evidence/iter-22/`（HASHES 50/50 + review/REVIEW.md）。仍待：21.16 整条、21.17/21.18、批次 C–F。当前基线 **442✓/0✗**。

## Checkpoint 提交（2026-11-24，用户授权）

- 用户选择「先提交当前进度」。HEAD `09c9c08…` → **`5b842e76624f6f0b89039a56f71b8c4d754d7a09`**。
- 提交 `feat: 身份链与俘虏链 6 增量（21.05 U3 / 21.06 处斩+俘玩家 / 21.13-21.16）`：18 文件，5607+/61−；含 12 个实现/测试/文档改动 + 6 个 Approved spec。`.workbuddy/` 证据目录按 gitignore 未入库。
- 提交后复跑 `npm test` Exit 0 / **442✓**，工作树干净。后续增量以 HEAD `5b842e7…` 为新基准。

## Increment-23 结束后实测（2026-11-25，21.17 浪人婚配/被俘家庭资格，Reviewer PASS）

| 命令 | 数值 Exit | 实测结果 | 变化 |
|---|---|---|---|
| `npm test` | **0** | **456✓ / 0✗** | 442 → **456**（+14 = 13 模拟 TC + 1 UI TC）✅ |
| `npm run typecheck` | **0** | 0 诊断 | 保持 ✅ |
| `npm run build` | **0** | 32 modules / vite | 保持 ✅ |
| `npm run test:e2e` | **0** | **35 passed / 0 failed** | 刷新基线（原基准 iter-15 的 35 passed）✅ |

- **21.17 最小切片闭合**：`marry-person` 显式势力口径（同势力非 null ∨ 双方 null，与 `!==` 行为等价回归）+ 婚配双方 `captive === null`；`take-concubine` 妾室候选 `captive === null` + 执行者非浪人守卫（FR-4 真实行为变更，TC-7 修复前 FAILED / 修复后 PASS，反事实 A/B 实证 HEAD 成功 vs CURRENT 原子拒绝）；UI 候选过滤被俘目标、浪人玩家纳妾禁用态「浪人不可纳妾」、婚配入口对浪人 + 同城浪人对象保持可见。零 schema/version（24）/migration/eventType/通知 kind 变化；死亡/继承/接替代码 `:2782`–`:2805` 零改动（只加断言）。`spec/ronin-marriage-captive-family-21-17.md` Approved（SHA `49301988…`）。Orchestrator 裁定 O-A 只加断言不改继承、O-B 不纳入、O-C 相等语义复核通过（`null !== null === false`，无哨兵值）。
- **批次 B 已闭合 5 个最小切片**：身份推导/仕官下野（21.13/21.14）、起兵自立（21.15）、身份暂停事件（21.16）、浪人婚配被俘资格（21.17）。**批次 B 尚未全部完成**：21.18 野望身份转换与 21.06 全面资格联动仍待执行，且二者的「其他剧本初始野望 / 身份转换」部分依赖批次 E 的 21.12 多剧本，当前被依赖阻塞；整条 21.13–21.18 / R-CHA-003/004 未闭合。
- **证据**：`evidence/iter-23/`（S1–S5 全场景 Exit 0、14/14 TC PASS、UI 探针 8/8、指纹 before=after=`006ea0c5…` 恒定、generated SHA `d580c9bc…` 恒定、HASHES 2235 OK/0 FAILED、`review/REVIEW.md` 唯一 PASS、0 次修正循环）。E2E 冷启动瞬态超时首轮经独立 `--output` 复跑 35 passed 后刷新基线。
- **当前基线**：`npm test` **456✓/0✗**、typecheck/build Exit 0、**E2E 35 passed（iter-23 刷新）**。
- **提交（2026-11-25，用户选择「先提交当前进度」）**：HEAD `5674221…` → **`d5f691b49a8e52fb7195b789a994a57473421b63`**，提交 `feat: 21.17 浪人婚配与被俘家庭资格（批次B身份动作链）`，7 文件（660+/12−，含 6 实现/测试/文档改动 + 1 Approved spec）；证据目录按 gitignore 未入库。提交前/后复跑 `npm test` Exit 0 / **456✓**，工作树干净。后续增量以 HEAD `d5f691b…` 为新基准。

## Increment-24 结束后实测（2026-11-25，21.07 发起侧最小切片，Reviewer PASS）

| 命令 | 数值 Exit | 实测结果 | 变化 |
|---|---|---|---|
| `npm test` | **0** | **469✓ / 0✗** | 456 → **469**（+13）✅ |
| `npm run typecheck` | **0** | 0 诊断 | 保持 ✅ |
| `npm run build` | **0** | 32 modules | 保持 ✅ |
| `npm run test:e2e` | **0** | **35 passed / 0 failed** | 保持（iter-23 刷新基准）✅ |

- **21.07 发起侧最小切片闭合**：`Proposal.action` / `propose-diplomacy` 命令 / 加载白名单扩为权威六类（`peace|alliance|marriage|truce|submission|aid`，`Treaty.kind` 仍三类）；发起前置补劝降目标 ≤1 城、借兵需双方生效盟约（待回应提议不算）；新增只读资格 helper（与 scout preview 同构）驱动两处外交入口六类中文标签与禁用原因，UI 零数值硬编码；新三类第 7 日走既有 `accepted=false` 分支原子 `rejected`（一条通知/日志/`'proposal'` 记忆，零条约/资源/好感/并入），属过渡安全、**非 21.08 回应实现**。`spec/diplomacy-proposal-types-21-07.md` Approved（SHA `7ffbe006…`）。**零 schema/version(24)/migration**。
- **U9 规格补记 + 方向校验修正**：复核发现规格 §3「其余校验维度保持原样」与 FR-3/FR-6「玩家发起的 rejected 终态须可存读往返」张力——原 `deserializeLiubiao196State` 拒绝一切玩家发起的 accepted/rejected 档（既有缺陷）。Developer 最小修正为仅拒绝「两端同为玩家或同为非玩家」的结算记录；Designer 补记 U9 裁定（既有缺陷必要对齐、未放松原有拒绝、未越界 21.08），Orchestrator 重新批准规格（新 SHA `7ffbe006…`）。Reviewer 独立真值表探针 13/13 确认未放松应拒绝档、未改接受判定。
- **批次 C 已启动但未完成**：21.07 发起侧已 close；仍待 21.07 整条（六类回应判定/停战去重/30日限制）、21.08（六类回应）、21.09（停战效力）、21.10（赠礼/劝降并入/借兵结算/断交/冷却）。已知缺口（规则 `:15` 同类未到期协议去重、`:93`/`:105` 30 日重复发起限制）如实声明。整条 21.07/21.08/R-DIP-001 未闭合。
- **证据**：`evidence/iter-24/`（S1–S5 全 PASS、独立探针 33+12+29+4 断言、U9 对照实验、指纹 before/after/final 恒 `61531ffb…`、generated SHA `d580c9bc…` 恒定、HASHES 2152 OK/0 FAILED、`review/REVIEW.md` 唯一 PASS、0 次实现修正循环）。E2E 首轮瞬态超时由 Developer 记录、Simulator 独立复跑 35 passed，基准保持。
- **当前基线**：`npm test` **469✓/0✗**、typecheck/build Exit 0、E2E 35 passed。HEAD `9285afe…`（本切片已提交并推送云端；见下「云端同步」）。

## 云端同步 / 远程推进交接（2026-11-25，用户请求「提交到云端，继续远程推进」）

- 远程：`origin` = `git@codeup.aliyun.com:69a6eeb64a29923eb360ce83/Sanguo_EU.git`（SSH，BatchMode 认证有效；`git ls-remote` Exit 0）。
- 推送前：本地 `main` 领先远程 1 提交（`d5f691b…` 21.17），工作树含 21.07 发起侧 10 改动 + 1 未跟踪规格。
- 提交：HEAD `d5f691b…` → **`9285afeb0d05271a6ba8060a7a292a7ce8ffbdc2`**，提交 `feat: 21.07 外交提议六类发起侧（批次C，零 schema/version）`：11 文件（555+/34−，6 文档联动 + 2 实现 + 2 测试 + 1 Approved spec）。提交前复跑 `npm test` Exit 0 / **469✓/0✗**、typecheck/build Exit 0。
- 推送：`git push origin main` Exit 0（`5674221..9285afe  main -> main`）；`git ls-remote` 复核远程 main = `9285afe…`，本地 `[origin/main]` 同步、工作树干净。
- **编排状态入库（支持远程接手）**：`.gitignore` 增例外，仅纳入 `PRODUCT_GOAL.md` / `CURRENT_STATE.md` / `ASSUMPTIONS.md` / `LOOP.md` 四个编排文件；证据目录 `evidence/**` 与 `memory/**` 仍按 gitignore 不入库（远程可依 `LOOP.md` 摘要了解每轮结论，但无原始工件；如需完整审计证据需另行拷贝）。
- **远程推进说明**：本 agent 会话绑定本地工作区，不能自动迁移到云端机器；但代码与编排状态已在 Codeup，任意环境 clone/pull 后可从此状态继续。当前会话亦可继续本地推进并持续 push。下一待办为 21.08（六类回应判定），承接 21.07 已发起的新三类。

## v25 切片独立交接 + 文档统一（2026-11-27，"retry" 续接，Reviewer PASS 后可关闭）

| 命令 | 数值 Exit | 实测结果 | 来源 |
|---|---|---|---|
| `npm run typecheck` | **0** | 0 诊断（含 pretypecheck 生成参数） | 本会话 Simulator 复用 |
| `npm test` | **0** | **480✓ / 0✗** | 本会话 Simulator 复用 |
| `npm run build` | **0** | 32 modules / vite | 本会话 Simulator 复用 |
| `npm run test:e2e` | 1（两次） | Playwright 瞬态（page.goto 30s 超时 / ERR_ABORTED frame detached / locator 超时 / safe-delete bulk guard），非功能断言失败 | Simulator e2e.exit / e2e-rerun.exit |
| `npm run test:e2e` | **0** | **38 passed**（含本切片相关用例 16/17/18/19/21） | Orchestrator 独立基线 `e2e-orchestrator-baseline.log` |

- **v25 切片（太守城市自动发展方向 / 3× 速度）**：Approved 规格 `spec/governor-auto-development-speed-3x.md`（SHA `804e185f…5fcdd`）；实现在 HEAD `10ec308…` 之前已提交，但缺独立交接。本轮补齐：Simulator（session-only general-purpose fallback）30/30 场景 PASS、探针 `probe-v25.ts` Exit 0；Reviewer 初判 FAIL（文档越界）、回退后复审 **PASS（修正后可关闭）**。AC-1..AC-10 全部有 gap→AC→scenario→evidence 映射，Simulator 独立性成立（未改实现/测试、未委派、未把 Developer 自报或 Orchestrator E2E 基线当自己执行）。0 次实现纠正循环。
- **文档统一（spec/unify-documentation-gaps.md）**：当前工作区 6 个 unstaged 文档文件全部落在 §1.1 允许范围（README.md、docs/design/04_actions.md、docs/implementation/01_architecture.md、docs/implementation/02_rule_map.md、docs/tasks/21_remaining_gaps.md、spec 自身顶部校正注释）；当前存档版本统一为 **25（读档 4–25）**，历史切片口径标「实施时 24」，城防/训练入口描述对齐当前代码，不把最小切片写成整条完成。§1.2 只读的 `docs/implementation/03_data_contract.md` 曾被越界改 1 行，已回退（Reviewer 首轮 FAIL 原因）。
- **证据**：`evidence/iter-25/`（SIMULATION.md、HASHES.md、evidence.sha256、probe-v25.ts/.stdout/.stderr/.exit、门禁原始工件、指纹 before/after/after-revert、e2e-orchestrator-baseline.log）。最终哈希校验 41 OK / 0 FAILED、Exit 0。指纹：回退前 before=after=`d830403e…47fee`（7 文件），回退后 `fp-after-revert` = `0437011a…123b6`（6 文件 / 12 条目）；指纹变化源于单个文档回退，v25 功能输入（src/tests/e2e/spec/generated 模块 SHA `d580c9bc…c19404`）始终未变，Reviewer 裁定不需 re-simulate。
- **当前基线**：`npm test` **480✓/0✗**、typecheck/build Exit 0；E2E 38 passed（Orchestrator 基线，Simulator 自身 E2E NOT-RUN）。未宣称全项目缺口完成：21.21、`21.02` 等既有缺口及 E2E 基线刷新仍按原任务状态继续。

## 21.09 停战切片（2026-11-27，"retry" 续接，Designer→Developer→Simulator→Reviewer 全闭环，Reviewer PASS 可关闭）

| 命令 | 数值 Exit | 实测结果 | 来源 |
|---|---|---|---|
| `npm run typecheck` | **0** | 0 诊断 | Orchestrator 独立复跑（Developer 同） |
| `npm test` | **0** | **492✓ / 0✗**（21.09 具名 13 项全过） | Orchestrator 独立复跑 |
| `npm run build` | **0** | 32 modules / vite | Orchestrator 独立复跑 |
| `npm run test:e2e` | 1 → 1 | 首跑 34/5（2 测试选择器问题 + 3 Jiangling 瞬态）；Developer 修复后重跑 37/2、定向 4/2（仅剩 Jiangling 1024px/1280px 的 `page.goto` ERR_ABORTED/30s 瞬态） | Orchestrator + Developer，非 Simulator 亲自执行 |

- **21.09 停战切片闭合**：Approved 规格 `spec/truce-21-09.md`（SHA `f0aba768…0f75f4`，经 D5 日期冲突修订后重新批准）。实现：顶层 `truces`（有序势力对 + 生效日/失效日/剩余天数）、version **25→26** 迁移（旧档注入 `truces: []`，不推断历史停战）、v26 整档校验与往返、发起去重、第 7 日接受生成停战（60 日、生效 01-08、失效 **196-03-08**）、每日第 1 步递减与失效日志、玩家出征原子拒绝 + 四处 NPC 选敌独立判据、外交文书分组显示剩余天数；永久条约三类与 `Treaty.kind` 不变。AC-1..AC-12 全数有独立证据。
- **Orchestrator 裁定 D1–D5**：D1 回应暂停分层（生效只写日志、不追加第二条通知，回应本身仍暂停）；D2 求和/结盟永久条约阻止玩家出征与规则 §5:53/§12 用例 6 不符——既有差异，本切片不修、如实登记待 21.21；D3 大规格 v22→v23 保留历史口径；D4 并入保留归 21.10；**D5 规则内部矛盾**——§7:64 公式（+60 日，196 闰年 → 196-03-08）与 §12:8 验收示例（196-03-09）差一天，采用规范性公式口径，改规格测试、不改规则正文。
- **独立验证**：Simulator（session-only fallback）3 探针 `probe-1/2/3` 共 **25/25 PASS**、Exit 0，AC-1..AC-12 全覆盖，指纹 before=after=`1f43c397…d5f7` 恒定；Reviewer 独立复算指纹、断言行号、E2E 瞬态归因、文档联动范围，**唯一裁决 PASS**（授权覆盖非越界：spec §6「Orchestrator 后续执行」通道已由 Developer prompt 授权文档联动），0 次产品实现纠正循环，无需 re-simulate。
- **证据**：`evidence/iter-25-09/`（SIMULATION.md、HASHES.md、evidence.sha256、3 探针 .ts + stdout/stderr/exit、指纹 before/after、门禁归档、E2E 归档）；`files/iter-25-09/handoff-matrix.md`（241 行交接矩阵，AC/TC/数值/边界全覆盖）。最终哈希校验 31 OK / 0 FAILED / Exit 0。
- **文档联动**：当前存档版本统一为 **26（读档 4–26）**，历史切片「现行 24/25」标为实施时点；改动文件 README、design/02_ui、design/04_actions、implementation/01/02/03、tasks/18、tasks/21、spec/unify-documentation-gaps、e2e/mvp.spec.ts，均在授权范围；未宣称整条 21.07/21.08/21.10/tasks/18 完成。
- **当前基线**：`npm test` **492✓/0✗**、typecheck/build Exit 0；E2E 环境稳定时 37/2（剩 2 江陵瞬态，非功能）。工作树 dirty 16 文件（含前序文档统一 6 + 本切片实现/测试/文档 + 新 spec），**均未提交**（用户未要求）。外交链下一片：**21.08 六类回应判定**（承接 21.07 发起侧与 21.09 停战），随后 21.10 结算。

## 21.08/21.10 切片 A（劝降 + 借兵，2026-11-27，Designer→Developer→Simulator→Reviewer 全闭环，Reviewer PASS 可关闭）

| 命令 | 数值 Exit | 实测结果 | 来源 |
|---|---|---|---|
| `npm run typecheck` | **0** | 0 诊断 | Orchestrator 独立复跑 |
| `npm test` | **0** | **514✓ / 0✗**（21.08 相关具名测试全过） | Orchestrator 独立复跑 |
| `npm run build` | **0** | 32 modules / vite | Orchestrator 独立复跑 |
| `npm run test:e2e` | **0** | **40 passed**（本轮无 Playwright 瞬态） | Developer（归档） |

- **范围决策（用户确认）**：劝降+借兵先行（切片 A），赠礼/断交/30 日冷却及参数生成器留切片 B；授权 v26→v27。规格 `spec/submission-aid-diplomacy-21-08-10.md`（Approved，最终 SHA `3b0f3264…86ff3c4`，演进：初版 `79949ba3…c1656` → D10 修订 `d4fe1227…eac3a` → Reviewer 文档一致性修订 `3b0f3264…`）。
- **设计裁定 D1–D11**：D1 冷却 30 日当日恢复；D2 冷却按 `03_data_contract:181` 占位形状 + 截止日派生；D3 生成器归切片 B；D4 单回应通知承载结果；D5 好感 clamp 0–100；D6 `developmentFocus` 重置 null / `cityWorks`-`civicWorks` 保留；D7 活动无 ID 复用、墓碑 Draft 不并入；**D8** 劝降条件 2 = `defense < floor(相邻可调守军合计/2)`（解除 U8 阻断）；D9 同类条约对两类恒不成立但互攻仍拒绝；**D10**（缺陷修复新增）劝降并入清理涉消亡势力停战；**D11**（确认）劝降成功不写冷却。
- **实现**：v27 顶层 `diplomacyCooldowns`（26→27 迁移注入空、整档校验、往返、读档不重置）；劝降第 7 日 §4 判定 + §9 原子并入全后果（城市字段不变/D6/钱粮/势力消亡/人物忠诚40/永久条约全删/D10 truces 清理/在途解散/情报清理/被俘转浪人）；借兵 §10 公式与门槛 + 双向守恒；发起与只读预览共用冷却判据；UI 最小接入。AC-1..AC-21 全有独立证据。
- **D10 真实缺陷闭环**：Developer 初版按 §9:88 保留全部 truces，导致劝降后含已消亡 ID 的 truce 被 v27 整档校验（`:5205`）拒绝。Orchestrator 裁定 D10（§9:88 以双方存续为前提），Developer 修复 `mergeSubmissionState:3005` 过滤涉消亡势力停战，新增回归 A-TC-23（`:9782`，含整档往返）。**1 次缺陷修复**，未超二次循环。
- **独立验证**：Simulator（fallback）5 探针 **35/35 PASS**、Exit 0，D10 含负向对照（注入悬挂 truce 被拒），指纹归一化前后恒等；Reviewer（fallback）独立复核 21/21 AC、D10/D11/TC-4 落实、文档联动范围，**唯一裁决 PASS**（可关闭，无需 re-simulate）。Reviewer 三条非阻断建议（规格 §13 措辞、truces 表述随 D10 收窄、4 处初版哈希引用）已由 Orchestrator 文档收尾修复。
- **证据**：`evidence/iter-25-08/`（SIMULATION.md、HASHES.md、evidence.sha256、5 探针 .ts + stdout/stderr/exit 含 .first/.second 透明审计、指纹、门禁归档）；`files/iter-25-08/handoff-matrix.md`（100 行，AC-1..21/TC-1..23/D1..D11）。哈希校验 45/45 OK / Exit 0。
- **文档联动**：当前存档版本统一为 **27（读档 4–27）**，历史时点（21.09 的 26/4–26）保留；六份文档均为追加，未宣称整条 21.08/21.10/tasks/18 完成。
- **当前基线**：`npm test` **514✓/0✗**、typecheck/build Exit 0、E2E 40 passed。工作树 dirty 16 文件（未提交）。**整条 21.05–21.10 仍按各自原状态**（本切片闭合的是 21.08/21.10 切片 A，非整条）。待续：切片 B（赠礼/断交/冷却/生成器）、身份链 21.05/06 全面资格联动 + 21.20、待核验 21.21/21.22/21.23。

## 待核验三项处理（2026-11-28，Orchestrator + 独立 Reviewer PASS）

用户指令「按 21.21 → 21.22 → 21.23 顺序处理」。三项均为有界文档核验、零实现代码改动。HEAD 全程 `10ec308`，generated module SHA `d580c9bc…c19404` 恒定。

| 项 | 处理前 → 后 | 结论 | 证据 |
|---|---|---|---|
| 21.21 | 已核验 → 已核验（证据刷新） | 刷新过期计数 442/35 → 当前 514/37；Jiangling 六例参数化等价；历史工件路径不可访问如实登记；九项分类与 rule-map 待实现不变，未写"规则已实现" | `evidence/iter-21-21/`、21_remaining_gaps.md 末尾证据刷新记录 |
| 21.22 | 待核验 → 已核验 | 三处历史失败点（phase0 时钟 / 外国通知分类 / 野望 UI）当前实测全 PASS；野望点瞬态 `ERR_ABORTED` 经串行 `--workers=1` 重跑 Exit 0；断言未降低；属过期历史记录 | `evidence/iter-21-22/`、21_remaining_gaps.md 末尾 21.22 核验记录 |
| 21.23 | 待核验 → 已核验（差异登记） | 菜单层级与设计页面树/参照锚点同构，无当场可改差异；三处差异归属 21.12/21.20/tasks/20 并保持原状态；未改 UI | `evidence/iter-21-23/`、21_remaining_gaps.md 末尾 21.23 核验记录 |

- 同步文档：`docs/tasks/21_remaining_gaps.md`（§3 表 52–54 行、§5 第 67 行、末尾三段记录）、`docs/implementation/02_rule_map.md`（§2 第 103–104 行）。
- 门禁：typecheck/test/build Exit 0（514✓/0✗）；E2E full 37/3（3 个 Jiangling 视口瞬态 `ERR_ABORTED`）、targeted 2/1、ambition 串行 1 passed Exit 0。
- 证据哈希：`.workbuddy/autonomous-loop/evidence/verify-2123.sha256` 17 项全 OK。
- 独立 Reviewer 裁决 **PASS**：三项可关闭、无需 re-verify；明确不得据此宣称九条规则 / R-TIME-002 / R-TIME-005 / R-AMB-002 / R-IDN-001 / 21.12 / 21.20 / tasks/20 完成——它们保持各自原状态。
- 会话临时门禁工件在 `/tmp/wb-verify-2123/`，长期归档副本在三个 evidence 目录。

## 循环记录

见 `LOOP.md`。每轮 Evidence 存于 `evidence/iter-N/`。仓库根 `test-results*` Playwright 临时输出已按用户授权全部删除；正式证据保留。
