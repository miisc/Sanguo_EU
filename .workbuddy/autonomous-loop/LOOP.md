# LOOP — 自主开发循环运行记录

用户指令（2026-11-19）：Identify Gap → Build → Simulate → Evaluate → Improve → Repeat，最多 5 个 iteration。

## 角色调用方式（session-only fallback，符合 R1）

- **Orchestrator**：主代理，负责 Gap 判定、increment 定义、处置决策、状态与报告；不编辑实现文件。
- **Developer**：实现阶段，按 Orchestrator 定义的单一 increment 编辑文件并自报检查（自报仅为上下文，**不是** Simulator 证据）。
- **Simulator**：显式命名的 general-purpose 子代理，载入完整 `.github/agents/simulator.agent.md`，自主从 Goal / Hypothesis 推导场景、独立实跑、保存原始工件；禁止编辑与委派。
- **Reviewer**：显式命名的 general-purpose 子代理，载入完整 `.github/agents/reviewer.agent.md`，独立读取需求、规格、变更文件与 Simulator 工件，给出且只给一个总体结论 `PASS` / `FAIL` / `BLOCKED`；禁止编辑与委派。

## Iteration 0 — Identify Gap（已完成）

- 读取：PRODUCT_GOAL/CURRENT_STATE/ASSUMPTIONS 等价物、当前代码、已有功能、existing tests、previous evidence（仓库内无历史 evidence 目录；`spec/closed-loop-agent-workflow.md` 引用的 `C:\Users\jine\.copilot\session-state\...` 属另一台机器，本机不可访问，按 A1 记为不可用而非伪造）。
- 实跑基线：`npm test` Exit 1 / 11 失败；`npm run typecheck` Exit 2 / 7 诊断；`npm run build` Exit 0。
- **CURRENT_BIGGEST_GAP = G1「可执行验证基线失效」**：产品距总体目标最重要的可操作差距，不是马上补大型功能，而是当前连「产品是否按设计可运行」都无法被可信验证——11 个 UI 失败 + 7 个类型诊断被长期豁免，掩盖了「玩家核心路径在当前 UI 下是否真的可操作」这一直接关系 `01_vision.md` §1「界面…提供可读与可操作的内容」与 §3.5「同样种子、同样操作可完整复现；界面结论可追溯」的问题；且每个后续 increment 的 Evidence 都需依赖「基线例外」才能解释。**先恢复可信判据，再谈功能推进**。
- Planner / Designer：**不需要**（A5）。直接交 Developer。
- 大型新功能：本轮不做。

## Iteration 1 — G1 / Increment-1（已完成，Reviewer PASS）

- **Gap**：G1（不变）。**Planner/Designer**：不需要。**Increment-1**：仅改 `tests/liubiao196-ui.test.tsx` —— 删 7 处 `getByRole` 非法 `exact: true`；把「点襄阳」查询收窄到地图 region 以消除 `panel-target-list` 同名按钮歧义；修复 `offers recruitment under military rather than internal commands and city menus`。不改 `src/`、不降断言。
- **AC**：AC1 typecheck Exit2/7×TS2769 → Exit0/0；AC2 目标用例转 ✓、失败 11→10、无新失败标题；AC3 断言强度不降、`src/e2e/package.json` 零改动；AC4 Simulator 独立实跑且证据新鲜、build Exit 0；AC5 H1 有实跑证据。
- **Developer**：`agent-49b13251`（general-purpose）。实际 diff 单 hunk 8+/7−，删除 7 处非法 `exact`、新增 1 行 `const map = within(...)`，断言 5→5。
- **Simulator**：`agent-a3a22280`，独立实跑 13:04:20Z–13:20:59Z，44 个工件于 `evidence/iter-1/`。结论：S1.1 typecheck Exit 0 / 0 诊断；S1.2 build Exit 0；S2.1 npm test Exit 1 / ✓182 ✗10 / 目标用例在 ✓；S3.1 新失败 0；S3.2 断言未弱化；S3.3 `src/` 零 diff；S3.4c 独立渲染真实 UI 得 `dialog=襄阳军事 slider aria-label=步军 button=确认征兵 disabled=false`（**不依赖被改测试**，H1 实跑支持）；S4 生成文件 SHA 恒定、9 组前后指纹一致。`S3.4a` 模板命令缺 `installDom()` 被如实记 `BLOCKED`，由 S3.4b/S3.4c 替代；`npm run test:e2e` 记 `NOT-RUN`（本轮范围外，未冒充通过）。
- **Reviewer**：`agent-3dabb2f7`，独立复核（含自跑 `tsc --noEmit` Exit 0、全量 53 行哈希校验 OK、HEAD/脏指纹/状态文件哈希逐字吻合），总体结论 **`PASS`**；明确「npm test 仍 Exit 1 / 10 个既有失败」未被夸大为全仓绿灯。
- **Orchestrator 处置**：`close`（Increment-1）。按用户「不要在完成一个 Increment 后停止」，**继续改进 G1**（未闭合）；无需 Planner/Designer、无需 re-simulate、无需 replan。A8 计数：G1 连续无改善轮数 = **0**。
- **新事实（只读分析 `agent-14df8cfa`）**：剩余 10 个失败全部为「征兵从内政搬到军事」等旧 UI 契约，**无产品功能缺失，`src/` 无需改动**；并发现 `e2e/mvp.spec.ts` 另有 8 处同样旧路径（历史 6 项 E2E 失败的可能同源），登记为后续候选 Gap。

## Iteration 2 — G1 / Increment-2（已完成，Reviewer PASS）

- **结果**：Developer `agent-ee9a6217` 仅改 `tests/liubiao196-ui.test.tsx` 的 4 个用例（各 2 行 `内政`→`军事` 字面替换），Simulator `agent-39e3572a-b944` 独立实跑（`evidence/iter-2/`，18 工件）确认 `npm test` Exit 1 / ✓186 ✗6（失败 10→6、4 个目标用例转 ✓、**新失败 0**），`npm run typecheck` Exit 0 / 0 诊断，`npm run build` Exit 0，断言数 399→399、`src/e2e/package.json` 零 diff、HEAD 与 8 组指纹恒定。Reviewer `agent-33a41f6c` 总体 **`PASS`**，独立复跑 `tsc --noEmit` Exit 0、26/26 哈希 OK、指纹逐字吻合；判定会话身份变量缺失已由可校验锚点充分替代、不阻断；`npm test` Exit 1 / 6 失败如实报告。
- **Orchestrator 处置**：`close`（Increment-2），**继续改进 G1**（未闭合）。A8 无改善计数 = **0**。

## Iteration 3 — G1 / Increment-3（已完成，Reviewer PASS）

- **结果**：Developer `agent-cfb411d9` 仅改 `tests/liubiao196-ui.test.tsx` 的 4 个用例（7 处 Edit）。Simulator `agent-4b2bd8f6` 独立实跑（`evidence/iter-3/`，18 工件）确认 `npm test` Exit 1 / ✓190 ✗2（失败 6→2、4 个目标用例转 ✓、**新失败 0**），typecheck/build Exit 0，断言数 399→399、`src/e2e/package.json` 零 diff、HEAD 与 8 组指纹恒定；并交叉印证两条边界风险（非己方禁用断言非恒真、option 不混入主将副将）。Reviewer `agent-07107092` 总体 **`PASS`**，独立复跑 `tsc --noEmit` Exit 0、17/17 哈希 OK、四状态文件与 approved-spec 哈希吻合，四个 AC3 专项 4/4 独立确认。
- **Orchestrator 处置**：`close`（Increment-3），**继续改进 G1**（未闭合，剩 2 个失败）。A8 无改善计数 = **0**。

## Iteration 4 — G1 / Increment-4（已完成，Reviewer PASS，G1 闭合）

- **Gap**：G1（继续）。**Planner/Designer**：不需要（A5）。
- **CURRENT_INCREMENT-4**：修复最后 **2 个**失败用例，目标 `npm test` **Exit 0 / 0 失败（全仓测试首次全绿）**：
  1. `opens standalone commands and switches owned cities without opening their details` —— 常驻指令栏改走 `军事` + 显式 `征兵` → `襄阳军事` / `江陵军事`；再切回 `内政` + `任命太守` 以保留「切动作后 `确认征兵` 消失」的判别力；`取消指令`→`进行中`、`人物`→城市详情等断言不变。
  2. `supports keyboard shortcuts, right-click step-back, hover previews, and explicit feedback` —— 保留 `q` / `.` 的内政快捷键验证，随后按 `w` 切军事并显式选 `征兵`，在 `襄阳军事` 内完成 `步军` slider / 禁用原因 / `aria-describedby` / `确认征兵` / `+600 兵` 漂浮反馈 / 资源 delta / 日志断言；再显式选 `出征` 以出现 `编组并选择地图目标`，hover 宛城与三次右键回退链保持不变。
- **AC**：AC1 2 个用例出现在 `✓`；AC2 `npm test` **Exit 0 / 0 失败 / 192 ✓**，无新失败；AC3 断言强度不降、`src/**` 零改动；AC4 typecheck / build 保持 Exit 0；AC5 Simulator 独立实跑并保存 `evidence/iter-4/`，Reviewer 基于 Evidence 给出单一结论。
- **收口**：Reviewer（前台 `agent-376dcb39…`，`2026-11-20T06:45:10Z`）总体 **`PASS`**——逐 AC 复跑复现（typecheck/build/test 均 Exit 0、192✓/0✗），断言 399→400(+1)、queryByRole 47→47、src/ 零改、HEAD 与脏指纹前后恒定、测试集合与基线逐名 192 一致、maxCorrectionCycles=2 尊重。Orchestrator 处置 `close`，**G1 闭合**。
- **Iteration 4 附加发现（Gap 切换依据）**：E2E 浏览器可用（chromium-1243 已装）。Orchestrator 摸底 `npx playwright test --output=test-results-probe-iter5`（规避 safe-delete 对历史 test-results 504 文件的 bulk 拦截）实测 **6 failed / 26 passed**，6 个失败全部为旧 UI 契约（征兵从内政迁军事、三步确认移除、`.recruit-preview` 元素变更、城市菜单路径），与 G1 同源。

## 新一轮自主开发（2026-11-20 17:55，用户 "next simple version" 指令）

> 用户新指令："Continue autonomous development. Review the current goal, state and latest evidence. Find the highest-value gap and start the next iteration. Maximum autonomous iterations: 5. Only interrupt me for a genuine product-direction decision."（`next prompts.txt:74-83`）。相比上一轮，本轮**不再限定"不开发大型新功能"**，但仍沿用 Identify Gap → Build → Simulate → Evaluate → Improve 循环与 5 轮上限；只在真正产品方向决策时打断。
> 复核：G1+G2 双层验证基线全绿（`npm test` 192✓/0✗、`test:e2e` 32 passed、typecheck/build Exit 0），HEAD `42d9470…` 未变，最新证据 `evidence/iter-5/`（Reviewer PASS）。

- **CURRENT_BIGGEST_GAP = G3「核心人物动作缺失：在途撤军/召回（21.04）」**。判定依据（Explore `agent-8ed42e29` 带行号报告）：
  - 双层验证基线已闭合，最高价值 Gap 从"验证可信度"转向"产品功能向目标形态的差距"。`01_vision.md` 核心是"人物一生/身份流变/战争参与"，在途部队的召回应答是军事人物动作闭环的一环。
  - 候选对比：21.04 召回（规则 `04_military.md` §1.2 完备、含精确验收用例16、零前置依赖 `21_remaining_gaps.md:32`、无 schema/迁移改动）vs 21.13 身份推导（解锁最多但需 v22→v23 迁移、范围大）vs 21.05/21.02/21.07-10（有依赖或已有 Approved spec 但范围大）。选 21.04 为最小、可验证、最高价值的第一步。
  - **Planner**：不需要（规则已定、代码落点已由 Explore 澄清、无需重新规划）。**Designer**：需要——按 `spec/README.md:9,22` 与 Designer workflow-contract，新规格必须由 Designer 产出并经 Orchestrator 显式批准；规则已由 `docs/rules/` 定稿，Designer 仅做规则→任务规格整理，不创设玩法，故**不构成需打断用户的产品方向决策**。
  - **流程**：Designer 出 Draft → Orchestrator 审阅批准为 Approved → Developer 实现 → Simulator 独立实跑 → Reviewer 基于证据评价 → Orchestrator 处置 → 继续下一 Gap。

## Iteration 6 — G3 / Increment-6（进行中）

- **CURRENT_INCREMENT-6**：按 Approved 召回规格实现 `recall-campaign` 命令 + 处理分支 + UI 入口 + 测试；最小、可验证、无 schema 变更。
- **规格流程已完成**：Designer `agent-86848834…` 产出 `spec/recall-campaign-21-04.md` Draft（10 FR / 12 AC / 11 TC / 10 边界），提出 U1/U2/U3 未决问题。Orchestrator 逐条裁定并显式批准为 **Approved**（2026-11-20）：
  - U1 战报形态 → 采用「仅追加 log、不新增 notifications、不扩 BattleReport」（沿用 `spec/training-degree-implementation.md` §13#12 对同型措辞的已批准先例，登记 `[状态: 推断]`）。
  - U2 权限 → 授权来自君主身份（`rulerPersonId === playerPersonId`，与 launch-campaign 一致），君主挂帅可召回，非君主失败。
  - U3 到达边界 → `remainingDays===1` 未推进可召回，推进至 0 结算后失败。
  - 裁定均为规则落地解释，不改 docs/rules 正文、不创设玩法，非产品方向决策，未打断用户。
- **Developer `agent-2901739e…` 已完成实现**（耗时 34m）。改动 13 文件：`src/simulation/liubiao196.ts`（命令 type :189、分派 :2261，复用 `allocateBattleLosses`/`addGarrison`）、`src/Liubiao196.tsx`（召回按钮 + recallAvailability 禁用原因）、`tests/liubiao196.test.ts`（+10 模拟用例）、`tests/liubiao196-ui.test.tsx`（+2 UI 用例，无 exact）、`e2e/mvp.spec.ts`（+1 E2E），及 8 份文档联动（02_rule_map R-MIL-005、21_remaining_gaps 21.04、03_data_contract S-CAMPAIGN-LIFE、01_architecture、design 02/04/05、tasks/18 `[状态: 推断]` 知悉项）。U1/U2/U3 按裁定落实。**Orchestrator 独立复核**：`npm test` Exit 0 / **204✓** / 0✗（192→204，+12 召回用例）、typecheck Exit 0；核心分支源码正确（损失 min(total−1,ceil(total×10/100))、权限 rulerPersonId===playerPersonId、U1 仅 log 不写 notifications/resources/persons、写入前 fail 原子拒绝）。工作树 e2e/ui 测试文件含上一轮 Iteration 5 既有改动，本切片仅追加新用例（已告知 Simulator/Reviewer 区分）。
- **Simulator `agent-e6a38c50…` 已完成独立实跑**（`evidence/iter-6/`，8 场景全 PASS）：typecheck/build/test 均 Exit 0（test **204✓/0✗**）、E2E Exit 0（**33 passed**，召回用例 #33 ok）；另写 `s3-probe.ts`/`s4-probe.ts` 直接调用 `applyLiubiao196Command` 独立取真实数值（1000→返900/损100、1兵→返1/损0、11/10/9→返9/9/9、出发城易主/到达日/重复召回全拒、仅 log+1 无通知），不依赖测试断言。规格 SHA `c0dfbf05…`、HEAD 恒 `42d9470…`、before/after 指纹恒 `c8b894ab…`。
  - **外部删除异常（如实记录）**：5 个 tracked 文件（`EU4_Province.png`/`EU4_UI.png`/`EU4_country.png`/`keda-600499-20261105.html`/`keda-600499-dcf-20261105.html`）在 Simulator 初始 status(18:39:47) 与 before 指纹(18:40:07) 之间被外部/并发进程删除，与召回实现无关；指纹从同一基线起算故恒定。未擅自恢复（可能是用户有意），已在 Reviewer 指令中要求判定是否影响证据。
- **Reviewer `agent-7fac3f5d…` 总体 `PASS`**（2026-11-20 18:57+0800）：独立复跑 typecheck/build/test(204✓)/E2E(33 passed) 全 Exit 0，自写探针 `reviewer-probe.ts` 直调运行链 **85/85 PASS**，逐 AC 映射 12/12 满足；明确判定 5 个外部删除文件「不构成 FAIL 也不构成 BLOCKED」（与召回无关、指纹恒定、结果可复现）；two-correction-cycle 未突破。
  - **Orchestrator 处置**：`close`，**G3 闭合**（21.04 召回完成；R-MIL-005 已更新）。这是本轮 iteration 1/5（用户 new-loop 指令）。按"不要在完成一个 Increment 后停止"，继续下一 Gap。
  - **外部删除后续**：5 个 tracked 文件（3 PNG + 2 HTML）仍处 `D` 状态；非本循环所为、与产品功能无关，未擅自恢复，将在最终报告如实告知用户。

## Iteration 7 — G4 / Increment-7（进行中，iteration 2/5）

- **CURRENT_BIGGEST_GAP = G4「人物战死生命周期缺失（21.05 §5.1）」**。判定依据（Orchestrator 只读核实）：
  - 现有 `resolveCampaigns`（`liubiao196.ts:960-1035`）只处理城市归属/守军/战报/主副将 cityId，**完全未实现** §5 战死/撤离/被俘的人物生命周期——是"人物一生"（vision §3.2「人物会…战死」）核心体验的真实缺口。
  - 最小切片边界：仅 §5.1「攻方全军覆没→主将战死、副将无兵返回、有幸存不战死」（用例9/10 精确），**无需 schema 变更、不涉及被俘/浪人、场景自洽**（攻方战败时城市不易主，无悬挂状态）。§5.2 撤离（含转浪人需 factionId:null）、§5.3 被俘（21.06）、攻方获胜时守方人物处置均留后续切片。
  - 实现先例充足：死亡处理 `:1393`/`:1618`、战斗结算 `attackerSurvivors`。
  - **Planner**：不需要（规则明确、落点已核）。**Designer**：需要（无 Approved spec，`spec/README.md:9,22`；规则已定，仅做规则→规格整理与 Out-of-Scope 边界划分，非产品方向决策）。
- Designer `agent-51fc6f2b…` 已产出 `spec/battle-death-21-05.md` Draft（9 FR / 10 AC / 11 TC / 12 边界），提出 U1–U4 未决问题；Orchestrator 已逐条裁定并显式批准为 **Approved**（2026-11-20）：
  - **U1**（战报承载）→ 采用 log-only：不扩 `Liubiao196BattleReport`、不改反序列化/version/迁移、不新增 notifications；同一步追加明确战死日志，战死与战报靠既有 `commanderId` + `won:false` + `casualties`（结算后存活 0）关联，登记 `[状态: 推断]`。
  - **U2**（出发城已易主时副将）→ 本切片仅覆盖攻方战败、目标城不易主；副将保持 `cityId=fromCityId`；§5.2 撤离/浪人留后续，不引入 `factionId:null`。
  - **U3**（死亡处理深度）→ 采用复用 `resolvePersonDeaths` 完整收尾：战死分支先写 `deathDate=结算当日` 再同一步调用该函数；调用前出征须已从 `campaigns` 移除，避免 `campaigns.map` 触发副将升任；不改 pause 计算与 `isLiubiao196PlayerNotification`。
  - **U4**（用例 9「1,000 兵」）→ 规则内题设张力，测试以可真实归零的小股兵力经真实 `resolveCampaigns` 为主路径，不改规则数值、不写成产品缺陷。
  - 规格第 3 行与 §11 为权威 Approved 状态；§12 第 296 行仍保留 Designer 提交时的历史 `Draft` 措辞，已在 Developer 指令中说明，不改规格。
- Developer `dev-battle-death`（后台 `agent-68292d8f…`，25m04s）已完成实现：实际编辑 12 文件。`src/simulation/liubiao196.ts:1038-1054` 新增 §5.1 战死分支——仅当 `!won && liubiao196TroopsTotal(attackerSurvivors)===0` 且主将 `status==='alive'` 时，先写 `deathDate={...next.date}`，再调用 `resolvePersonDeaths` 完成 §5 收尾，最后追加战死日志；出征在 `:964` 已移除，故 `resolvePersonDeaths` 的副将升任分支不会命中。测试 +12 用例（模拟 10 / UI 1 / E2E 1）、+73 断言（模拟 57 / UI 10 / E2E 6），UI 用例未用 `exact`。8 份文档按 §8 联动，`R-MIL-004`/`21.05` 均按部分完成处理；未改 `docs/rules/**`、`spec/`、`package.json`、version/迁移/反序列化。
  - Developer 自报门禁：typecheck Exit 0、`npm test` Exit 0 / 215✓ / 0✗（204→215）、build Exit 0、`npx playwright test --output=test-results-battle-death-21-05` Exit 0 / **34 passed**（33→34）。自报仅作上下文。
  - **Orchestrator 独立复核**：`npm test` Exit 0 / **215✓ / 0✗**（`/tmp/orch-bd-test.log`），源码分支与 U1/U2/U3 约束逐行核对一致；新增 `test-results-battle-death-21-05/` 为 E2E 证据目录，5 个外部删除 tracked 文件未触碰。
  - Developer 如实披露：RNG 判定本身不消耗，但**君主主将战死经继承→野望重生成间接多耗一次 RNG**，属 U3 复用 `resolvePersonDeaths` 的既有后果，非本切片新增；§5.2 撤离、§5.3 被俘均未实现。
- Simulator `sim-battle-death`（后台 `agent-ce5080df…`，9m47s）已完成独立实跑，session-only fallback 已如实记录；证据 `.workbuddy/autonomous-loop/evidence/iter-7/`（40 条目）。规格 SHA 重算一致 `bb869d66…`；HEAD 恒 `42d9470…`；before/after 指纹 `bb11d243…4ca28` 恒定（pre* 钩子重生成 `domesticDevelopmentParams.ts` 但哈希恒 `d580c9bc…`）。四门禁全 Exit 0：typecheck 无诊断、`npm test` 215✓/0✗（11 战死用例逐名 ✓）、build 成功、E2E **34 passed**（`--output` 新目录规避 safe-delete）。`HASHES.md` **38/38 OK**（`sha256sum -c`，`verify-HASHES.stdout.txt`）。
  - 独立探针 `s3-probe.ts`/`s4-probe.ts` 直调 `applyLiubiao196Command(advance-day)`：1 兵全灭→刘表 `alive/administrator/null`→`deceased/none/{196,1,2}`、survivors 0、出征 1→0、战死日志 1；副将蔡瑁存活/`deathDate=null`/`cityId=xiangyang`、出发城守军 delta (0,0,0)；10 兵 1 幸存与 11 兵伤亡 90.9% 均不战死且战死日志 0；无副将不建人；战前已死 `deathDate={195,6,1}` 不重写；攻方胜（5000 兵）守方张绣/贾诩/胡车儿五字段全等；玩家 pause=true / NPC pause=false、战报 17 字段未扩；同批两出征 A 战死 B 存活且战报独立；确定性 deepEqual=true；version 22→22、无 `commanderDied`/`captive`/`factionId:null`、存档往返相等。
  - **RNG 归因**：非君主主将战死 vs 不战死 rngState 相等（判定本身不耗 RNG）；君主刘表战死 rngState 不同，归因 U3 复用 `resolvePersonDeaths` 后新君主野望重生成的既有后果，Simulator 未记 FAIL。已要求 Reviewer 独立判定是否接受。
  - 异常如实记录：E2E `--output` 替代（环境 safe-delete）、5 个外部删除 tracked 文件与本切片无关、TC7 首轮 400 兵因 `reinforceNpcCampaignTargets:1818` 临战征募未获胜而改 5000 兵（探针构造修正，非产品缺陷）。Simulator 未编辑实现/测试/夹具。
- Reviewer `review-battle-death`（后台 `agent-6d9dba7a…`，4m54s）总体结论 **`PASS`**：完整载入 reviewer 角色文件、session-only fallback 如实记录、未编辑实现/测试/夹具（仅写 `evidence/iter-7/review/`）。自跑 typecheck/test（215✓/0✗）/build/E2E（34 passed）全 Exit 0；自写 `reviewer-probe.ts` **43 PASS / 0 FAIL**；重算 spec SHA、HEAD、指纹与 HASHES 38/38 OK；逐 AC-1~AC-10 建立 gap→AC→scenario→证据映射。特别裁定：
  - R7 整对象差异 `nextMemorySequence` 1→3 来自既有 `recordPersonMemories`（`:1160`，不在切片 diff），规格 FR-8/TC-7 限定的守方五字段逐项相等，不计 FAIL。
  - 证据时间新鲜（19:34–19:39+0800）。唯一指纹差异为 LOOP.md（Simulator 采指纹后由 Orchestrator 追加本段运行日志），不影响行为证据。
  - 5 个外部删除 tracked 文件不构成 FAIL/BLOCKED；E2E `--output` 属合理环境规避；two-correction-cycle 本轮 0 次纠正、未突破上限。
  - **RNG nuance 判定**：接受归因，不违反 FR-9。非君主主将战死判定本身不耗 RNG（D2/R11 rngState 相等）；君主战死的 rng 差异来自 U3 复用 `resolvePersonDeaths` 触发 §6 继承后 `ensureRulerAmbitions`（`:796/:630-663`）为新的君主重生成野望，属既有继承后果；确定性 D1 保持。
- **Orchestrator 处置**：`close`，**G4 的 §5.1 切片闭合**（21.05 仍为部分完成，§5.2 撤离、§5.3 被俘未实现）。本轮 iteration 2/5 完成；按「不要在完成一个 Increment 后停止」继续识别下一 Gap。

## Iteration 8 — G5 / Increment-8（进行中，iteration 3/5）

- **CURRENT_BIGGEST_GAP = G5「城市工程链缺口：修筑城防未实现（21.01 剩余切片）」**。只读调研（Explore `agent-1c4a1914…`）对候选逐项比较后的结论：
  - `21.01` 修筑城防：`docs/rules/03_economy.md` §8:92/:116-122 规则精确（+5、150 金/100 粮、30 日冷却、上限 100、只写 log、易主随城保留），`lastFortifyDate` 已在 v22 类型/加载校验（`:19`/`:2893-2898`）与数据契约登记，**零 schema/version/迁移**，依赖全具备，2–3 文件 + 8–10 模拟用例可交付；并通过 `liubiao196CityDefense`（`:412`）直接影响守方防御，关联战争参与。
  - 对比：`21.05 §5.2` 撤离虽价值更高，但需 `factionId:null` v23 迁移且与外交 v23 captive 迁移重叠；`21.02` 民生需 `welfare` 新字段并改写已验证治安公式；`21.07`–`21.10` 是多 increment 合集且需 v23；`21.13` 需无所属人物表达/迁移；`21.21`/`21.22` 核验零产品增量。故选 21.01 为本轮最小可验证切片。
  - **Planner**：不需要（规则明确、落点已核）。**Designer**：需要（无 Approved spec，`spec/README.md`；规则已定，仅转写规则与边界，非产品方向决策）。
  - 待裁定 U1：城防参数不在 generated 表（规则正文 150/100/+5/30 日），是否按 training/recall 先例登记手写常量 `[状态: 推断]`，还是扩展生成器（代价大）。裁定属规则落地解释，不打断用户。
- Designer `designer-fortify`（后台 `agent-2a3f0ffc…`，7m16s）已产出 `spec/fortify-city-21-01.md` Draft（9 FR / 10 AC / 11 TC / 12 边界 / 6 未决问题），未改其它文件。
- Orchestrator 已审阅规格并显式批准为 **Approved**（2026-11-20），逐条裁定 U1–U6：
  - **U1 参数来源** → 采用单一带类型手写常量（`liubiao196FortifyParams`，150 金/100 粮/+5/30 日，模拟与 UI 共用）+ 在 `docs/tasks/18` 登记 `[状态: 推断]` 知悉项（知悉项对象是「有规则明文但无生成入口」的落地差异，不是数值出处）；不改规则/生成器/generated 模块/hooks，不宣称差异已消除。
  - **U2 易主冷却** → 确认随城保留（`§8:121`，存于 `City.cityWorks`），TC-8 断言易主/读档前后深度相等、新 owner 不重置。
  - **U3 文案** → 复用 `developmentBlockReason` 结构并照抄原文排除项（含「未被俘」），不改资格判定。
  - **U4 命令名** → 定为 `fortify-city`（与规格 slug 一致）。
  - **U5 情报刷新** → 确认 `applyLiubiao196Command` 成功后刷新 `intelligenceReports[].fort` 属既有包装行为，不算本切片新后果；Developer 不得改包装函数，测试硬断言 log-only（仅追加一条 log、notifications 不变、无 pause、无战报）。
  - **U6 完成判定** → `21.01` 可记为三项切片完成、`R-ECO-006` 备注写明城防已实现；**MUST NOT** 顺带把整条 `R-ECO-006` 标 `已实现` 或闭合 `21.21`。
  - 批准后规格 SHA-256：`edc0bd9370117c0f8a3d3fcb43ed3607a1b987eababcf5f0f3d458e941b0696d`（Designer Draft 时为 `152b2e3c…`）。
- Developer `dev-fortify`（后台 `agent-477f1916…`，30m35s）已完成实现：改动 13 文件。`src/simulation/liubiao196.ts:158` 单一常量 `liubiao196FortifyParams`（150 金/100 粮/+5/30 日/max 100）、`:193` 命令联合、`:450` 冷却 helper、`:2393-2419` 主分支（玩家权限→城/势力→复用 §1.1 资格 helper→上限→冷却→资源，成功只写 fort/冷却/资源 + 1 条 log）；`src/Liubiao196.tsx:168/:371-388/:734/:873/:960-973/:1286/:1477/:1519` UI 入口与预览/禁用原因；测试 +13 用例（模拟 10 / UI 2 / E2E 1）、+94 源码断言（66/16/12）；8 份文档按 U1/U6 联动，`R-ECO-006` 整行仍 `待实现`。
  - Developer 自报门禁：typecheck Exit 0、`npm test` Exit 0 / 227✓ / 0✗（215→227）、build Exit 0、`npx playwright test --output=test-results-fortify-full` Exit 0 / **35 passed**（34→35）；单跑 `--grep "修筑城防 21.01"` 1 passed。自报仅作上下文。
  - **Orchestrator 独立复核**：`npm test` Exit 0 / **227✓ / 0✗**（`/tmp/orch-fort-test.log`）；核心分支逐行符合 U1–U6，generated 模块 `git diff --stat` 为空（仅 pre-hook 行尾幻影）；未恢复外部删除文件、未清理历史 test-results。
- Simulator `sim-fortify`（后台 `agent-7856dcf9…`，27m01s）已完成独立实跑，session-only fallback 如实记录，未编辑实现/测试/夹具；证据 `.workbuddy/autonomous-loop/evidence/iter-8/`。规格 SHA 重算一致 `edc0bd93…`；HEAD 恒 `42d9470…`。四门禁全 Exit 0：typecheck 无诊断、`npm test` **227✓/0✗**、build 32 modules、E2E **35 passed**（#35 真实浏览器路径，新 `pw-output-sim` 规避 safe-delete）。独立探针 **116 PASS / 0 FAIL**：`s3-probe.ts` 86/86（+5/98→100/100 拒、资源扣除、真实 advance-day 29/30 日与跨月跨年、资格过滤、易主/读档、防御 510→525、拒绝原子/RNG/确定性、log-only 与既有情报 `[70,70,70]→[75,75,75]`）、`s4-ui-probe.tsx` 14/14、`s5-ui-disable-probe.tsx` 16/16（禁用原因含「未被俘」、无 exact）。AC-1~AC-10/TC-1~TC-11/B1~B12 全 PASS；`HASHES.md` **40/40 OK**；前后指纹逐字相同、generated SHA 恒 `d580c9bc…`。范围检查：`docs/rules/`、`spec/`、`package.json`、generated 零 diff，version 22 无迁移，8 文档联动，`R-ECO-006` 整行仍待实现、`21.01` 三项切片完成未闭合 `21.21`，无 skip/only/断言弱化。S4 初版 U3 夹具受前序块干扰致 16 项假失败，经定位拆为独立进程 S5 全通过（探针夹具问题，非产品缺陷）。
- Reviewer `review-fortify`（后台 `agent-35f342d3…`，4m17s）总体结论 **`PASS`**：完整载入 reviewer 角色、session-only fallback 如实记录，未编辑实现/测试/夹具/规格（仅写 `evidence/iter-8/review/`）。自跑 typecheck/test（227✓/0✗）/build/E2E（35 passed，#35）全 Exit 0；自写 `reviewer-probe.ts` **98 OK / 0 BAD**；重跑 Simulator S3/S4/S5 探针 86/0、14/0、16/0；spec SHA、HEAD、unstaged diff hash（`230a6185…`）、HASHES 40/40 全部吻合。逐 AC-1~AC-10 建立 gap→AC→scenario→证据映射。
  - 异常判定：E2E `--output` safe-delete 规避、5 个外部删除 tracked 文件、S4 初版夹具假失败（重跑 S4 exit 0 / 14 PASS）均不构成 FAIL/BLOCKED；`s4-ui-probe.exit` 早于最终 tsx/stdout 的陈旧退出码瑕疵由新鲜重跑取代；LOOP.md 指纹差异是 Simulator 采 after 后 Orchestrator 追加日志所致，非行为变更。two-correction-cycle 本轮 0 次纠正。断言 917→1085（增），4 条删除断言行属 G1/G2 历史征兵重构、非本切片弱化。
- **Orchestrator 处置**：`close`，**G5 闭合**（21.01 三项城市工程切片完成；整条 `R-ECO-006` 与 `21.21` 仍待核验）。本轮 iteration 3/5 完成，继续识别下一 Gap。

## Iteration 9 — G6 / Increment-9（进行中，iteration 4/5）

- **CURRENT_BIGGEST_GAP = G6「现有三类外交提议的回应判定缺陷：联姻恒拒（21.08 严格子集）」**。只读调研（Explore `agent-5e024272…`）结论：
  - `docs/rules/05_diplomacy.md` §3:28-31 第 7 日/剩余 24/恰好一次/无存活人物跳过/读档与速度无关，§4:35-39 共同拒绝优先、**联姻无冲突 MUST 接受且不受方针限制**；规则精确。
  - 真实代码 `src/simulation/liubiao196.ts:1497-1498` 布尔式 `peace || alliance && doctrine!=='badao'` 因优先级使 `marriage` 恒拒；时点逻辑 `:1484-1485`、跳过 `:1488`、拒绝优先 `:1489-1496`、条约与通知 `:1502-1520` 均已实现，唯一缺陷是接受判定。
  - `tests/liubiao196.test.ts:2140-2151` 用例标题「an NPC rejects marriage proposals while marriage eligibility is out of scope」把恒拒当预期，是与权威规则冲突的**过期测试契约**（同 G1/G2 类型），须按规则改写期望、不得删断言/skip/降强度；`respond-diplomacy` 仍按 `no NPC diplomacy offers arrive...`（`:2153-2164`）保持拒绝，不改。
  - 零 schema/version/迁移、零 UI 改动；已有类型与状态齐备（`:75-78`、`:117-118`），`docs/tasks/21_remaining_gaps.md:36` 明写现有类型修正不必等 21.07；Approved `spec/diplomacy-remaining-gaps-21-07-to-21-10.md:21/:51/:100-101` 已覆盖本切片（联姻不得沿用恒拒、第 7 日恰好一次），**不需要新 Designer 规格**。
  - 暂缓 `21.05 §5.2` 撤离：必须 `factionId:null` v23 迁移，与已 Approved 外交 v23（`:88-92`）正面冲突；单独做会抢占版本号并制造文档冲突，规模 6+ 文件/15+ 用例，超出单次可交付。`21.02`/`21.13` 同样需迁移或为其下游。
  - **Planner/Designer**：不需要（Approved spec 已覆盖、规则与代码落点明确）。变更仅涉及现有类型判定，不构成产品方向决策，不打断用户。
- **CURRENT_INCREMENT-9**：修复 `marriage` 接受判定，新增/改写精确测试（联姻无冲突接受且不受霸道方针限制、在途进攻/同类条约共同拒绝优先、第 7 日恰好一次、读档/推进速度不改变回应日、无存活接受方跳过直至作废、联姻只登记势力条约不改人物配偶/妾室/家庭/子女）；`respond-diplomacy` 保持既有拒绝。不改 v23/六类型/停战/赠礼/劝降/借兵/断交/参数生成器/UI。
- Developer `dev-marriage`（后台 `agent-76839fc7…`）已完成实现（后台完成通知丢失，Orchestrator 通过源码/测试/文档实态与门禁独立确认）：`src/simulation/liubiao196.ts:1497-1502` 抽出 `noCommonRejection` 并分派 `peace || marriage || (alliance && doctrine!=='badao')`，修复优先级导致的联姻恒拒；`tests/liubiao196.test.ts` 将过期用例改写为 `an NPC accepts a marriage proposal on the seventh day and does not respond twice`（:2143）并新增 5 个用例（badao 对照、共同拒绝、无存活跳过、存读档确定性、家庭字段不变）；文档 `02_rule_map.md:42/:78`、`21_remaining_gaps.md:36` 按部分完成更新，`respond-diplomacy` 既有拒绝语义、`docs/rules/**`、`spec/`、schema/version/UI 零改动。
  - **Orchestrator 独立复核**：`npm test` Exit 0 / **232✓ / 0✗**（227→232，5 个新增联姻用例逐名 ✓）；核心分派逐行符合规则 §4。
  - **测试产物清理（用户授权，无需确认）**：仓库根 `test-results` 与 11 个 `test-results-*` 目录（约 1.5 万文件，含 G6 运行输出）已全部删除，`ls -d test-results*` 返回 `NO_TEST_RESULT_DIRS`；正式证据 `.workbuddy/autonomous-loop/evidence/**` 保留。后续 E2E 输出写入各自证据目录。
  - `next prompts.txt` 在 Developer 期间被外部修改，与实现无关，已要求 Simulator 如实记录、不触碰。
- Simulator `sim-marriage`（后台 `agent-bf00829f…`，36m06s）已完成独立实跑，session-only fallback 如实记录、未编辑实现/测试/夹具/规格/文档；证据 `.workbuddy/autonomous-loop/evidence/iter-9/`。8/8 场景 PASS：第 7 日剩余 25→24 恰好一次接受（formedDate 196-01-08、通知 pause:true、日志恰 1、01-09 不重复）、读档/不同推进批次深度相等、张绣 badao 联姻接受而结盟拒绝、在途进攻/同类条约共同拒绝优先、无存活接受方 01-08 仍 pending 至 02-01 expired、家庭字段逐项相等、确定性/respond-diplomacy 拒绝语义不变、过期契约迁移断言 1145 不降且无 skip/only、范围零改动。四门禁全 Exit 0（typecheck 无诊断、test 232✓/0✗、build 成功、E2E 35 passed，输出 `pw-output-iter9/`）；独立探针 15 PASS/0 FAIL；规格 SHA `03e912cf…`、规则 SHA `fc8be330…`、HEAD 恒 `42d9470…`、脏指纹聚合恒 `fd365552…`、generated SHA 恒 `d580c9bc…`；`HASHES.md` **25/25 OK**。异常归因：S1.6 首轮夹具起点错误（01-14）留存原始输出后重跑全过、E2E `--output` 环境规避、5 个外部删除 tracked 文件与 `next prompts.txt` 外部修改未触碰、pre* 钩子行尾幻影。仓库实现/测试/夹具未变。
- Reviewer `review-marriage`（后台 `agent-47345aac…`，5m12s）总体结论 **`PASS`**：完整载入角色文件、session-only fallback 如实记录、未编辑实现/测试/夹具/规格/文档（仅写 review 目录）。重跑 spec/rule SHA、HEAD、指纹、HASHES 25/25 OK、探针 15 PASS/0 FAIL、typecheck/test 232✓/0✗；逐条映射规则/规格→场景→证据，确认过期契约迁移无断言弱化（1145）、范围未越界、Simulator 独立性成立。非阻断瑕疵：`s4-*`/verify-HASHES 缺独立 `.exit`，由核心门禁 exit 与独立重跑替代；边界观察「第 7 日跳过、第 8 日恢复君主会在剩余 23 回应」属既有未触及逻辑且真实命令流不可达，不作 FAIL/BLOCKED；唯一指纹差异为 Simulator 采 after 后 Orchestrator 追加 LOOP.md。two-correction-cycle 本轮 0 次纠正。
- **Orchestrator 处置**：`close`，**G6 闭合**（仅 `21.08` 现有三类回应判定的联姻分支；整条 `R-DIP-002`/`21.08`/Approved 外交规格全集仍待后续）。本轮 iteration 4/10 完成，继续识别下一 Gap。

## Iteration 10 — G7 / Increment-10（进行中，iteration 5/10）

- **CURRENT_BIGGEST_GAP = G7「顾问建议的观测时效/风险失真（21.19 最小切片）」**。只读调研（Explore `agent-778f0505…`）结论：
  - `docs/rules/06_npc.md:110` 明文风险按建议所依赖的**最旧观测**判定（全当前=低、31–90 日=中、关键事实未知或 >90 日=高），`§8.1:120` 给出 30/31/91 边界，`02_map.md:71-72` 定义 `observedDate`/来源/30/90 日衰减；`01_vision.md:83-85` 承诺建议可追溯来源、时效、可信度。
  - 真实代码 `getLiubiao196AdviserRecommendations`（`liubiao196.ts:1257-1400`）在 `:1397` 只产出 `insufficientInformation ? 'high' : 'low'`，**medium 永不可达**；`observedDate: state.date`（`:1276`、`:1397`）硬编码当天，完全未读 `state.intelligenceReports`（`:133`）真实观测日期；UI `:1403-1406` 已展示 risk/observedDate，故玩家看到的可信度失真。
  - 零 schema/version/迁移、零依赖、纯函数落点、UI 字段已存在；不实现 21.19 的完整动作候选扩展（规则要求 A-ECO-001..007/A-MIL-001..006/A-DIP-001..007，但大量命令尚未实现，需 Designer 另裁「仅推荐已实现动作」），本切片只修时效/风险。
  - 对比：v23 基础设施（Approved 外交 spec `:88-93/:111/:113`，是 21.05 §5.2/21.06/21.13 共同前提）解锁面广但无即时玩家可见增量、类型扩散大，列备选；`21.21/21.22` 核验零产品增量；`21.02` 数值阻塞；`21.05 §5.2`/`21.07-21.10` 依赖 v23 或多 increment。
  - **Designer**：需要（无 Approved spec，`spec/README.md`；规则已定，仅转写时效/风险与观测关联口径，非产品方向决策）。**Planner**：不需要。
- Designer `designer-adviser`（后台 `agent-755cb90e…`，1m59s）已产出 `spec/adviser-observation-risk-21-19.md` Draft（8 FR / 8 AC / 11 TC / 11 边界 / 5 未决问题）。
- Orchestrator 已审阅并显式批准为 **Approved**（2026-11-20），逐条裁定 U1–U5：
  - **U1 依赖集合** → 取该建议实际前置条件所依赖观测中最旧一条；等价当前信息（`observedDate===state.date`/自身数据）视为 0 日 low；各路径按 FR-4；不取最新/平均、不编造日期。
  - **U2 high 统一** → 情报不足与 >90 日共用 high 语义，`rationale` 必须区分「情报不足」与「过期依据（城市与天数）」；`observedDate` 仍取可追溯最旧观测。
  - **U3 兜底** → 无建议/无观测时 `state.date` 兜底且 `rationale` 明示不可追溯，不新增 nullable、不冒充观测来源。
  - **U4 UI** → 纳入 1 个 UI 用例断言「中」与观测日期，不用 `exact`；无新浏览器路径时 `test:e2e` 如实标 Not applicable，不冒充。
  - **U5 合成夹具** → 允许合成「几何可见但报告陈旧」状态验证 30/31/90/91 边界，但 MUST 显式标注测试夹具、不得说成正常游玩保证；保留 TC-1 真实当前可见 low 用例作正常路径对照。
  - 批准后规格 SHA-256：`bd36e1604bec736d3f4c80c1d0b579ec50240339db5fddb6562a3be203ca0981`。
- Developer `dev-adviser`（后台 `agent-dc3f1cd6…`，9m38s）已完成实现：新增只读归因 helper `getAdviserObservationAttribution`（`src/simulation/liubiao196.ts:1260-1317`，按命令城市/主将驻地确定依赖集、取最旧观测、30/31/90/91 三档、过期依据文案、factMissing/traceable），返回层 `:1455-1477` 三分支落实 U2/U3；候选/命令/资格/RNG/玩法结果/schema/version 均未改。测试 +11 用例（模拟 10/71 断言、UI 1/4 断言且无 exact），合成陈旧报告均标注夹具并保留真实 low 对照；文档按 §8 联动且未标整条完成。
  - Developer 自报：typecheck/build Exit 0、`npm test` Exit 0 / 243✓/0✗（232→243）、`test:e2e` **Not applicable**（U4 裁定无新浏览器路径，不冒充）。自报仅作上下文。
  - **Orchestrator 独立复核**：`npm test` Exit 0 / **243✓ / 0✗**；skip/only 扫描无命中；helper 分派与 U1–U5 一致。
- Simulator `sim-adviser`（后台 `agent-a9f88c89…`，6m23s）已完成独立实跑，session-only fallback 如实记录、未编辑实现/测试/夹具/规格/文档；证据 `.workbuddy/autonomous-loop/evidence/iter-10/`。8/8 场景 PASS：正常当前可见 low、30/31/90/91 边界（30 low / 31 medium / 90 medium / 91 high）、多观测取最旧（军事 10/40 日取 40，排除最新与平均）、治理/外交路径、不可见城 800 日与其它观察者 900 日私人报告被忽略、high 兜底措辞、玩法不变、只读确定性（serialize 53430B/rng 3037732576/date/reports/log/notifications 全不变）、UI TC-11 逐名 ✓、范围零改动。四门禁 Exit 0（typecheck、test 243✓/0✗、build、E2E 35 passed 作回归）；独立探针 16 PASS/0 FAIL；规格 SHA `bd36e160…`、HEAD `42d9470…`、脏指纹恒 `c10d91ac…`；`HASHES.md` **39/39 OK**。异常：E2E `--output` 环境规避并按 U4 标 Not applicable；5 个外部删除 tracked 文件与 `next prompts.txt` 外部修改未触碰；pre* 钩子行尾幻影。
- Reviewer `review-adviser`（agent `agent-74701ed6…`）在两次 lead 中断后经 resume 收口，总体结论 **`PASS`**，报告已落盘 `evidence/iter-10/review/REVIEW.md`（11,982 bytes）。未编辑实现/测试/夹具/规格/文档（仅写 review 目录）、未委派；规格 SHA `bd36e160…`、HEAD `42d9470…`、unstaged diff hash `dc60bce6…` 与 Simulator 前后一致；自写探针 **11 PASS / 0 FAIL**（种子 196 独立构造、深冻结只读、等价当前信息、非依赖城/私人情报隔离），原地重跑 Simulator 探针 16 PASS/0 FAIL；typecheck/test（243✓/0✗）/build Exit 0。
  - 证据差异如实归因：`HASHES.md` 本轮 38 OK / 1 FAILED（仅 LOOP.md，Simulator 采指纹后 Orchestrator 追加用户新指令栏），38 个行为相关文件全吻合；`review/gates.exit.txt` 的 `e2e exit=0` 来自被截断首次调用（stdout 仅 3/35），`review/e2e.exit.txt` 的 `e2e exit=1` 来自被 `turn_aborted` 中断的干净重跑，两次均非完整运行、全部作废，不作证据；按 U4/规格 §10 本切片 E2E 为 Not applicable，完整 E2E 证据取 Simulator `s1-e2e.exit=0` + `35 passed`。
  - 8 项 AC/FR 全映射，无 FAIL/BLOCKED；two-correction-cycle 0 次纠正；外部删除/修改、钩子行尾幻影、test-results 清理授权均判定成立。
- **Orchestrator 处置**：`close`，**G7 闭合**（仅 `21.19` 时效/风险最小切片；整条 `21.19` 与 `R-NPC-003` 仍待，完整动作候选扩展未实现）。本轮 iteration 5/10 完成；仓库根 `test-results*` 复查为空，无需再清理。继续识别下一 Gap。

## Iteration 11 — G8 / Increment-11（进行中，iteration 6/10）

- **CURRENT_BIGGEST_GAP = G8「v23 数据契约基础设施缺失（无所属人物/被俘字段）」**。剩余高价值缺口 `21.05 §5.2` 城破撤离、`21.06` 被俘、`21.13` 身份推导、`21.07–21.10` 剩余外交与 `21.15–21.18` 均被同一前提阻塞：当前 `Liubiao196Person.factionId: string`（`src/simulation/liubiao196.ts:32`）、`version: 22`（`:125`/`:863`/`:3393`），无 `captive` 字段；`21.13`（`21_remaining_gaps.md:41`）明确要求先完成无所属人物表达、引用校验与显式迁移。
- **权威规格**：Approved `spec/diplomacy-remaining-gaps-21-07-to-21-10.md:88-93/:111/:113` 已逐字定义本切片：v22→v23 对既存人物显式注入 `captive:null`，v23 原生档缺 `captive`、非法俘虏引用/日期或非法非空 `factionId` 引用必须整档拒绝；合法空 `factionId` 只用于无所属人物；迁移与加载不得改 RNG/日志/通知/情报/资源或既有行为数据。故**不需要新 Designer 规格**；本切片仅实现数据契约子集，不接玩法消费，不构成产品方向决策。
- 代码落点：`deserializeLiubiao196State:2770-2772`（版本白名单/`parsed.version = 22`）、`:2774+` 校验、`serializeLiubiao196State:3393`、`createLiubiao196State:863`、`Liubiao196Person:32`。
- **CURRENT_INCREMENT-11**：v23 数据契约子集——`version` 22→23、Person 增 `captive` 结构、`factionId: string|null`、22→23 显式迁移、v23 加载校验与存档往返；**不实现**撤离/被俘动作/身份权限/六提议/停战/赠礼/劝降/借兵/断交/UI 浪人显示；不改 `docs/rules/**`、不改玩法数值；既有消费者类型安全且行为不变。
- **Developer 收口（2026-11-21，Orchestrator 独立核验）**：后台 dev-v23 会话被中断，未产出最终自报；但改动已完整落盘且经 Orchestrator 独立复核：`version: 23`（`:129`/`:868`/`:3439`）、`Liubiao196Captive` 与 `factionId: string|null`（`:30-36`）、22→23 迁移注入 `captive:null`（`:2940-2946`）、v23 校验（`:3112-3160`，含空所属引用闭包）、测试 `v23 基础设施 TC-1~TC-6`（`tests/liubiao196.test.ts:4424+`）、数据契约 §2.8/§5/§6.4 与相关文档登记。独立门禁 `typecheck=0`、`npm test=0`（**249✓/0✗**，基线 243）、`build=0`；generated 模块无内容 diff、无 skip/only。Task #32 completed、#33 in_progress、#34 pending。
- **Simulator 收口（2026-11-21）**：`sim-v23` 独立实跑，证据 `.workbuddy/autonomous-loop/evidence/iter-11/`（36 工件）。6/6 场景 PASS；四门禁 Exit 0（typecheck 0 诊断、`npm test` 249✓/0✗、build 32 modules、E2E 35 passed）；自包含 `probe-v23.ts` 23 PASS/0 FAIL；`sha256sum -c HASHES.md` 39/39 OK；13/13 整档拒绝、8 项不变量守恒、命令链在迁移档与原生档逐字节相同。前后指纹差异完整归因于 pre* 钩子重写 generated 模块（内容哈希 `d580c9bc…` 未变）与外部并发修改 `next prompts.txt`，实现/测试/夹具 mtime 均早于 Simulator 启动，仓库未被其修改。Task #32/#33 completed、#34 in_progress。
- **Reviewer 收口（2026-11-21）**：总体 **`PASS`**（`.workbuddy/autonomous-loop/evidence/iter-11/review/REVIEW.md`）。Reviewer 自跑 typecheck/test/build 全 Exit 0（249✓/0✗）、自写探针 8/8 PASS、39/39 哈希 OK；规格/HEAD/指纹恒定；无 FAIL/BLOCKED、0 轮纠正。pre* 钩子、外部 `next prompts.txt`、5 个删除文件、test-results* 清理均非行为变更。Developer 会话中断未造成实现缺口。
- **Orchestrator 处置**：`close`，**G8 闭合**（仅 v23 数据契约基础设施；`21.13`/`21.06`/`21.05 §5.2`/剩余外交与 UI 玩法仍待，均未误标）。本轮 iteration 6/10 完成，继续识别下一 Gap。

## Iteration 12 — G9 / Increment-12（进行中，iteration 7/10）

- **CURRENT_BIGGEST_GAP = G9「21.05 §5.2 城破人物撤离（含出发城易主副将）」**。v23 基础设施闭合后，剩余高价值缺口中这是唯一同时满足「规则逐字精确、schema 零新增、落点集中、玩家可见、命中人物扮演核心」的候选。`docs/rules/04_military.md:121-127` 八条 MUST、`:167-170` 用例 11–14 给出精确期望；`spec/battle-death-21-05.md:67/:69/:276` 明确把 §5.2 与 U2 交后续切片。
- 对比暂缓：`21.13` 身份推导缺 Approved 规格且真正可玩还需 21.14 个人动作/21.12 多剧本；`21.06` 被俘处置规模 ≥2 increment；`21.07–21.10` 剩余外交虽有大规格但需额外 schema（truces/cooldowns/六类动作）与生成器、多 increment；`21.19` 动作候选依赖未实现动作，`21.21/21.22` 核验零产品增量。
- **CURRENT_INCREMENT-12**：仅战斗占领触发的守方撤离（守军结算合计 >0）、原势力无城转浪人、副将出发城易主按 §5.2 撤离；写既有 `factionId/office/cityId`，零 v24、零新字段；不改被俘（§5.3）、事件归属变化触发面、UI 与规则正文。
- **规格审批（2026-11-21）**：Designer 产出 `spec/city-fall-evacuation-21-05.md` Draft（FR 11/AC 12/TC 14/B 14），U1–U10 已由 Orchestrator 逐条裁定并显式批准为 **Approved**，SHA-256 `3d97b4c065d942ac5c4e9454e7ebdc4d2ee472082a916952bdc3f313328473d8`。关键裁定：专用目的地算法（不实际行军）、用例 15 与事件触发面排除、出发城易主副将纳入、log-only 不扩 schema、太守随城迁出保持 `office`、无可达城按浪人（知悉项）、v23 引用最小化清理、同批顺序沿用 `for...of` 只保同输入确定性、已俘人物过滤。§10 陈旧基线已更正为当前 249✓/0✗。Task #35/#36 completed、#37 in_progress、#38/#39 pending。
- **Developer 收口（2026-11-21，Orchestrator 独立核验）**：实现落盘 `src/simulation/liubiao196.ts:985`（Dijkstra 专用目的地）、`:1020`（v23 引用清理）、`:1041`（撤离写入）、`:1158`（>0 触发）、`:1168`（副将出发城易主）；测试 `tests/liubiao196.test.ts:3981-4294`（15 例/79 断言）、`tests/liubiao196-ui.test.tsx:1651`（1 例/5 断言，无 `exact`）；E2E 未新增撤离专用浏览器例，开发者如实说明。独立门禁 `typecheck=0`、`npm test=0`（**265✓/0✗**，基线 249）、`build=0`；Developer 自报 E2E 35 passed（新 `--output`）。**两处待重点核验**：(1) 战死 TC-7（`tests/liubiao196.test.ts:3884`）Given 收窄为守军合计 0 的隔离场景、原 5 条断言值未改，属跨切片规则衔接；(2) `clearFactionlessReferences` 额外移除活动野望持有者（`liubiao196.ts:1035`），Developer 称为保存往返所需，需 Reviewer 裁定是否超出 U8 最小化清理。Task #37 completed、#38 in_progress、#39 pending。
- **Simulator 收口（2026-11-21）**：`sim-evacuation` 独立实跑，证据 `.workbuddy/autonomous-loop/evidence/iter-12/`（含 `probe-evacuation.ts`、`tc7-assertion-audit.txt`、`scope-audit.txt`）。AC-1~AC-12 / TC-1~TC-14 全 PASS；四门禁 Exit 0（265✓/0✗、E2E 35 passed）；自写探针 **17 PASS / 0 FAIL**；`sha256sum -c HASHES.md` **42/42 OK**；三份聚合指纹恒 `499090f4…`，仓库未被修改。两处重点核验独立判定：战死 TC-7 Given 收窄为**规则驱动合法契约迁移**（原 6 字段断言值逐字未改，旧 Given 与新 §5.2 不可共存）；野望持有者清理为 **U8 必要闭包**（反事实浪人持有活动野望会触发整档拒绝，`:3643-3645`）。如实标注覆盖缺口：E2E 未新增撤离专用浏览器用例，AC-11 在 E2E 层覆盖不完整，核心行为由探针 + UI 用例验证，交 Reviewer/Orchestrator 裁定是否补例。Task #38 completed、#39 in_progress。
- **Reviewer 收口（2026-11-21）**：总体 **`PASS`**（`evidence/iter-12/review/REVIEW.md`）。Reviewer 自跑四门禁 Exit 0（265✓/0✗、E2E 35 passed）、自写探针 6/6 PASS、Simulator 探针重跑 17/17、42/42 哈希；两处重点独立判定与 Simulator 一致；E2E 缺口按规格 §9/§10 原文判为**非阻断覆盖缺口**（§10 E2E 门禁实跑 exit 0 无 NOT-RUN，§9 未要求本切片新增浏览器用例，状态断言由模拟 + 23 个直调探针验证）。范围/契约、指纹/新鲜度均合格、0 轮纠正。
- **Orchestrator 处置**：`close`，**G9 闭合**（仅 §5.2 战斗占领 >0 撤离切片，含副将出发城易主；事件分支、用例 15 被俘与整条 `21.05`/`R-MIL-004` 仍待）。E2E 专用浏览器用例作为非阻断覆盖缺口登记，不在本增量补例；后续如新增相关 UI/浏览器路径再一并覆盖。本轮 iteration 7/10 完成，继续识别下一 Gap。

## Iteration 13 — G10 / Increment-13（进行中，iteration 8/10）

- **CURRENT_BIGGEST_GAP = G10「21.06 §5.3 被俘判定 + 释放最小切片」**。G9 已把守军合计 0 的用例 15 整体隔离给 21.06；`docs/rules/04_military.md:129-147`（整段 `[状态: 推断]` 但阈值精确）规定：攻方胜且守军合计 0 → 恰好 1 名守方人物被俘（太守优先，否则人物 ID 字典序最小），其余按 §5.2 撤离；被俘写 `captive={byFactionId,cityId,sinceDate}`、`factionId` 保持原势力、`office` 解除、驻地移俘获城；释放按 §5.2 目标口径迁回，原势力无城转浪人；30 日届满一般自动释放。`Person.captive` 已由 G8 v23 落地，零 schema/version 变更。
- 价值：直接闭合 G9 遗留缺口、命中 `01_vision.md:59/:117`「被俘仍可个人行动/处境恶化非终局」；复用 G9 `evacuatePersons`/`evacuationDestination`，落点集中在 `resolveCampaigns` 与 `advanceDay`。
- 对比暂缓：`21.13` 身份推导的纯 helper 无即时可见消费者，需与 21.14 个人动作一并做才值得；`21.07–21.10` 剩余外交的 v23 迁移口径已被实现超越，需 v24 + 生成器 + 多 increment；`21.19` 候选扩展依赖未实现动作；`21.21/21.22` 为形式核验；`21.20` 依赖 21.06/21.10/21.14。
- **CURRENT_INCREMENT-13**：仅实现 §5.3 判定 + 释放 + 30 日届满一般自动释放；**不实现**登用/处斩/索赎、NPC 俘玩家赎金专门分支、玩家处置命令 UI、继承/家庭/资格全面联动（仅登记边界）。必须按 `[状态: 推断]` 规则先例登记落地差异。
- **规格审批（2026-11-21）**：Designer 产出 `spec/captive-detention-21-06.md` Draft（FR 13/AC 13/TC 17/B 18），U1–U9 已由 Orchestrator 逐条裁定并显式批准为 **Approved**，SHA-256 `add2c6edfdc9a048f56b28ba8bf5bda1c34c35fb8664521c82d843a0853d4148`。关键裁定：推断规则按先例实现并登记知悉项；登用/处斩/索赎/NPC俘玩家专门分支排除；被俘期间仅最小 guard；玩家俘获复用既有 `battle-complete` 暂停、不新通知；届满序数+当天释放、越档在下一 `advance-day` 开头补释放；NPC俘玩家双重条件保持态；君主被俘不触发继承；死亡清 captive；释放不恢复官职（均为推断知悉项）。§10 基线更正为 265✓/0✗。Task #40/#41 completed、#42 in_progress、#43/#44 pending。
- **Developer 收口（2026-11-21，Orchestrator 独立核验）**：实现 `src/simulation/liubiao196.ts:1068`（`releaseExpiredCaptives`）、`:1208-1235`（俘 1 + 其余撤离，与 G9 >0 互斥）、`:2269/:2289`（越档/当日届满）、最小 guard 多点、`:1693`（死亡清 captive）；测试 `tests/liubiao196.test.ts:4883-5237` 17 例 + `tests/liubiao196-ui.test.tsx:1682` 1 例（无 `exact`），共 18 例/97 断言。独立门禁 `typecheck=0`、`npm test=0`（**283✓/0✗**，基线 265）、`build=0`；Developer 自报 E2E 首跑 2 例启动超时、单 worker 重跑 35 passed Exit 0。**三处待重点核验**：(1) `战死 TC-7`/`撤离 TC-11`（`:3884`/`:4214`）由「用例15整体隔离」改写为「俘1撤离2」交接断言，需确认是规格指定交接点契约迁移而非断言弱化；(2) 规格 TC-9 示例把第 30 日写成 01-30，与 U5/FR-6 权威 `addDays=01-31` 差 1 日，实现按权威口径，需确认测试与实现一致；(3) E2E 首跑超时归因与重跑证据。Task #42 completed、#43 in_progress、#44 pending。
- **Simulator 收口（2026-11-21）**：`sim-captive` 独立实跑，证据 `.workbuddy/autonomous-loop/evidence/iter-13/`。AC-1~AC-13 / TC-1~TC-17 / B1~B18 全 PASS；四门禁 Exit 0（283✓/0✗；E2E 单 worker 与默认 workers 各 35 passed）；自写探针 **19 PASS/0 FAIL**；`sha256sum -c HASHES.md` **43/43 OK**；三份指纹恒 `680f9c94…`，仓库未改。三处重点独立判定：两处交接用例改写为**规格指定临时契约的合法迁移**（被移出字段以正确新期望值重新断言，判别力不降）、TC-9 日期笔误由实现/测试**一致采用权威 addDays 口径并注释标注**、E2E 首跑超时为**环境瞬态**（两次独立重跑全绿）。Task #43 completed、#44 in_progress。
- **Reviewer 收口（2026-11-21）**：总体 **`PASS`**（`evidence/iter-13/review/REVIEW.md`）。Reviewer 自跑四门禁 Exit 0（283✓/0✗、E2E 35 passed）、自写探针 12/12 PASS、重跑 Simulator 探针 19/19、43/43 哈希；三处重点独立判定与 Simulator 一致；范围/契约、指纹/新鲜度合格，0 轮纠正。
- **Orchestrator 处置**：`close`，**G10 闭合**（仅 21.06 §5.3 判定 + 释放 + 30 日届满切片；登用/处斩/索赎、NPC 俘玩家专门分支、整条 `21.06`/`R-MIL-006` 仍待）。本轮 iteration 8/10 完成，继续识别下一 Gap。

## Iteration 14 — G11 / Increment-14（进行中，iteration 9/10）

- **CURRENT_BIGGEST_GAP = G11「21.06 索赎单一处置命令」**。G10 已明确把登用/处斩/索赎/NPC 俘玩家专门分支划为后续；其中 `docs/rules/04_military.md:142` 的索赎阈值最精确、最小：`俘获方 MUST 获得 被俘者魅力 × 10 金钱，人物按“释放”口径回到原势力`；`Faction.resources`、`Person.charisma`、G10 `releaseExpiredCaptives` 与 `captive` 字段均已就绪，**零 schema/version/迁移**。直接命中 `01_vision.md:59/:94` 被俘非终局与人物视角。
- 对比暂缓：登用（:140）需清继承/太守引用且「原君主」歧义；处斩（:141/:148）连带继承多增量；NPC 俘玩家（:144-145）需赎金/届满 NPC 处置/21.20 记忆；21.13 纯 helper 无可见消费者、需 21.14；21.07–21.10 需 v24 与新结构；21.02 需新字段；21.21/22 纯核验。
- **CURRENT_INCREMENT-14**：新增玩家势力俘获方发起的索赎处置命令（仅四种处置中的索赎），成功时俘获方增 `charisma×10` 金、被俘者按 G10 释放口径回原势力（无城转浪人/不恢复官职）、清 `captive`；拒绝路径原子、不耗天/RNG；最小 UI 入口；不改规则正文/被俘期间限制/其它处置/NPC 专门分支。
- **规格审批（2026-11-22）**：Designer 产出 `spec/ransom-captive-21-06.md` Draft（FR 12/AC 13/TC 16/B 21），U1–U9 已由 Orchestrator 逐条裁定并显式批准为 **Approved**，SHA-256 `27b03c425158755d3937dd933a108584b6b85cee8e0ee568330575ed121a69cb`。关键裁定：命令 `ransom-captive{factionId,personId}`；`charisma×10` 从原势力扣款、俘获方入账、不足/无支付方原子拒绝（推断知悉项）；仅俘获方君主可操作；届满先自动释放后命令拒绝；写一条 log + 复用 `release` 记忆、不新 eventType；最小 UI、E2E 不稳定可 Not applicable；不触碰 pause/battle-complete 通知。§10 基线更正为 283✓/0✗。Task #45/#46 completed、#47 in_progress、#48/#49 pending。
- **Developer 收口（2026-11-22，Orchestrator 独立核验）**：实现 `src/simulation/liubiao196.ts:203`（命令联合）、`:1073`（抽出 `releaseCaptiveCore` 并由 `:1097` `releaseExpiredCaptives` 复用）、`:1127`/`:1134`（金额与预览唯一公式源）、`:1164`/`:2927`（命令处理与分派）；UI `src/Liubiao196.tsx:1293-1303`（驻守人物列表索赎按钮/预览/禁用原因）；测试 `tests/liubiao196.test.ts:5239+` 14 例、`tests/liubiao196-ui.test.tsx:1873+` 1 例（无 `exact`），共 15 例/63 断言；E2E 未加新浏览器例（路径无法稳定构造）并如实标 Not applicable，基线 35 passed。独立门禁 `typecheck=0`、`npm test=0`（**298✓/0✗**，基线 283）、`build=0`。**待重点核验**：抽出共享 `releaseCaptiveCore` 后 G10 届满释放逐字段同构（不得改变 G10 行为）、`cityId:null` 记忆观察者最小化是否为合理推断、索赎与 `×20` 分支严格区分。Task #47 completed、#48 in_progress、#49 pending。
- **Simulator 收口（2026-11-22）**：`sim-ransom` 独立实跑，证据 `.workbuddy/autonomous-loop/evidence/iter-14/`（42 工件）。AC-1~AC-13 / TC-1~TC-16 / B1~B21 全 PASS；四门禁 Exit 0（298✓/0✗、E2E 35 passed，G11 新浏览器用例按 U6 Not applicable）；自写探针 **14 PASS/0 FAIL**；`sha256sum -c HASHES.md` **41/41 OK**；before/after/final 指纹逐字恒 `c8e103c0…37f`。三项重点独立判定：共享 `releaseCaptiveCore` 使 G10/G11 放人结果除资源/log/记忆外逐字段同构且 G10 行为未变；`cityId:null` 记忆只写君主+被释放者属最小增量、无不可接受信息损失；`charisma×10` 与用例18 `×20` 严格区分。Task #48 completed、#49 in_progress。
- **Reviewer 收口（2026-11-22）**：总体 **`PASS`**（`evidence/iter-14/review/REVIEW.md`）。Reviewer 自跑四门禁 Exit 0（298✓/0✗、E2E 35 passed）、自写探针 8/8 PASS、41/41 哈希；三项重点独立判定与 Simulator 一致；范围/契约、指纹/新鲜度合格，0 轮纠正。
- **Orchestrator 处置**：`close`，**G11 闭合**（仅 21.06 索赎单一命令；登用/处斩/NPC 俘玩家专门分支、整条 21.06/R-MIL-006 仍待）。本轮 iteration 9/10 完成，进入最后一轮 iteration 10/10。

## Iteration 15 — G12 / Increment-15（进行中，iteration 10/10）

- **CURRENT_BIGGEST_GAP = G12「21.06 登用单一处置」**。`docs/rules/04_military.md:140` 明文：登用后所属势力 MUST 改为俘获方、忠诚 MUST 设为 60、官职为无、驻地保持俘获城、原君主对俘获方君主好感 MUST 减 40；`:138` 处置只选一次、`:143` 30 日届满、`:146` 同一步原子且不改城数值、`:148` 被俘不触发继承。零 schema/version；复用 G11 索赎命令模板、`adjustPersonRelation`（`liubiao196.ts:367-375`）、G9 `clearFactionlessReferences`（`:1022-1041`）。
- 对比暂缓：处斩（`:141/:148`）连带 §6 继承与玩家接替；NPC 俘玩家专门分支（`:144-145` + 用例18）需赎金×20/暂停/届满 NPC 处置/21.20 记忆，多增量；21.13 需 21.14 才有可见消费者；21.07–10 需 v24；21.02 需新字段；21.21/22 纯核验。
- **CURRENT_INCREMENT-15**：新增单一 `draft-captive` 命令（字段 `{factionId, personId}`）、仅俘获方君主可操作；成功后被俘者改属俘获方、`loyalty=60`、`office='none'`、`cityId` 保持俘获城、`captive=null`，原君主对俘获方君主好感 `−40`（clamp 0–100），必要引用清理满足 v23；最小 UI 按钮与预览；不改处斩/NPC 分支、继承、规则正文。
- **规格审批（2026-11-22）**：Designer 产出 `spec/draft-captive-21-06.md` Draft（FR 13/AC 13/TC 19/B 22），U1–U8 已由 Orchestrator 逐条裁定并显式批准为 **Approved**，SHA-256 `3e8fb9f049d14a4db69437ddfb6d59a1bf40607fb6e26079ce6b43239e80da69`。关键裁定：`draft-captive{factionId,personId}`；所属改俘获方/loyalty=60/office=none/留俘获城/captive=null；原君主=登用前原势力 ruler（非被登用者），好感−40 走 `adjustPersonRelation`、trust 不变；本人即原君主→置 null 跳过−40 不继承，无君主→跳过；显式清旧势力君主/继承人/顶层继承人/在途/野望引用、出征 stop-and-report；记忆复用 `recruitment`；最小 UI/E2E 可不适用；推断知悉项 §2.4.14。§10 基线更正为 298✓/0✗。Task #50/#51 completed、#52 in_progress、#53/#54 pending。
- **Developer 收口（2026-11-22，Orchestrator 独立核验）**：实现 `src/simulation/liubiao196.ts:205`（命令联合）、`:1211`（规则数值单一来源）、`:1219`（原君主取法）、`:1226`（预览）、`:1264`（登用核心）、`:3041`（分派）；UI `src/Liubiao196.tsx:1307-1316`；测试 `tests/liubiao196.test.ts:5455-5717` 18 例、`tests/liubiao196-ui.test.tsx:1916-1958` 1 例（无 `exact`），共 19 例/101 断言；E2E 未新增浏览器例（路径不稳定）如实标 Not applicable，回归 35 passed。独立门禁 `typecheck=0`、`npm test=0`（**317✓/0✗**，基线 298）、`build=0`；无 skip/only。**待 Simulator/Reviewer 重点核验**：U2/U3/U4 原君主与好感跳过、U5 引用闭包与出征 throw 原子、登用不迁城、recruitment 记忆最小化、E2E Not applicable 属实。Task #52 completed、#53 in_progress、#54 pending。
- **Simulator 收口（2026-11-22）**：`sim-draft` 独立实跑，证据 `.workbuddy/autonomous-loop/evidence/iter-15/`。AC-1~AC-13 / TC-1~TC-18 / B1~B22 全 PASS；TC-19 E2E Not applicable 属实；四门禁 Exit 0（317✓/0✗、E2E 35 passed）；自写探针 **20 PASS/0 FAIL**；`sha256sum -c HASHES.md` **32/32 OK**；before/after/final 指纹逐字恒 `8d5c829c…3e3e`。六项重点（好感三分支、引用闭包/出征 throw、不迁城、recruitment 记忆最小化、E2E Not applicable、预览与结算一致）均 PASS；范围/契约合格、仓库未被修改。Task #53 completed、#54 in_progress。
- **Reviewer 收口（2026-11-22）**：总体 **`PASS`**（`.workbuddy/autonomous-loop/evidence/iter-15/review/REVIEW.md`）。规格/规则/G10/G11 哈希重算一致，32/32 哈希 OK；自跑 typecheck/test/build Exit 0（317✓/0✗），自写探针 9/9 PASS；E2E 两次重跑遇预览服务器 `page.goto` 瞬态超时，Simulator 原始 35-passed 证据完整新鲜且 TC-19 本就 Not applicable，判非阻断环境归因。六项重点、范围/契约、指纹一致性均 PASS，0 次实现纠正。
- **Orchestrator 处置**：`close`，**G12 闭合**（仅 21.06 登用单一处置；处斩、NPC 俘玩家专门分支、全面资格联动、21.20 俘虏事件记忆、整条 21.06/R-MIL-006 仍待）。**10/10 轮上限已到，自主循环终止**。已完成 G1–G12 全部 12 个 Gap 且每轮 Reviewer 结论均为 PASS，无 FAIL/BLOCKED、未突破 two-correction-cycle、未打断用户做产品方向决策。用户授权的两个仓库根临时 E2E 目录 `test-results-g11-ransom/`、`test-results-g12-draft/` 已删除；正式证据 `evidence/**` 全部保留。最终基线 `npm test` **317✓/0✗**、`npm run test:e2e` **35 passed**、`npm run typecheck`/`npm run build` Exit 0。Task #50–#54 completed。

## 新需求 — G13 / Increment-16（进行中，用户 2026-11-22 追加）

- **用户新指令**：「增加谍报功能，可以探听周围势力的情况，包括城市，道路等」。该指令显式覆盖此前 `docs/design/04_actions.md:627`、`docs/tasks/15_city_intelligence_fog.md:21` 将间谍/独立侦察列为 Non-Goal 的旧边界；Orchestrator 按用户新方向立项，不需再次打断。
- 调研结论：现有 `R-MAP-004` 只支持被动一跳视野；`intelligenceReports` 无道路维度、source 白名单三值；主动探听必然触发 **v23→v24** 迁移。
- **CURRENT_INCREMENT-16**：新增 `scout-faction` 命令、v24 状态 `scoutedRoads` 与 `source:'scouted'`；探听接壤势力（其城市与任一己方城市道路直连）的非可见城市真实情报，并写入双方城市集合内道路与天数；沿用 30/90 日时效；最小 UI（势力面板按钮/预览、来源标签、道路列表）；零虚假情报、零资源/日期/RNG/通知改动。
- **Approved 规格**：`spec/active-scouting.md`，SHA-256 `1bdc234f5b92b07f6e0796bc036312ee74117f54f6619c002535e5b0464c8858`；新增 `R-MAP-005`/`A-INT-002`/`UI-INT-001`，旧 Non-Goal 被用户新指令覆盖已登记。Task #55/#56 completed、#57 in_progress、#58 pending。
- **Developer 收口（2026-11-22，Orchestrator 独立核验）**：实现落盘 `src/simulation/liubiao196.ts:138/:147/:222/:884/:908`（v24 状态/命令/初值）、`:3055`（分派）、`:3223`/`:3263`/`:3276`（预览/道路时效/命令核心）、`:3332/:4161`（迁移/校验）；UI `src/Liubiao196.tsx:334/:1421-1426`（势力面板谍报按钮/预览/道路列表）；8 文档联动含 `rules/02_map.md` §9、`03_data_contract.md` v24 变更。独立门禁 `typecheck=0`、`npm test=0`（**327✓/0✗**，基线 317，+10）、`build=0`；Developer 留下的 `test-results-g13*/` 为临时产物，Simulator/Reviewer 阶段用新目录。Task #57 completed、#58 in_progress。
- **Simulator 收口（2026-11-22）**：独立实跑，证据 `.workbuddy/autonomous-loop/evidence/iter-16/`（SIMULATION.md + HASHES.md 34/34 OK + 36 原始工件 + scout-probe.ts 9/9 PASS）。门禁 typecheck=0 / `npm test`=0（**327✓/0✗**，基线 317+10）/ build=0；E2E Exit 1（**34 passed / 1 failed**，`mvp.spec.ts:22` `page.goto` 30s 超时，与谍报无关），如实记为非阻断环境归因、不宣称 35 passed。探针 TC-1~TC-8/TC-10 全 PASS。Task #58 in_progress。
- **Reviewer 收口（2026-11-24）**：总体 **`PASS`**（`evidence/iter-16/review/REVIEW.md`）。三项核心裁定：① HEAD 由 Simulator 的 `42d9470…` 前进到 `09c9c08…`（"self loop is working"，把 G13 内容从 unstaged 变 committed），7/7 文件哈希逐字节一致、`sha256sum -c` 34/34 OK、git status 干净，**证据新鲜度不阻断**；② E2E 单条超时与 iter-15 先例同签名、与谍报无因果，独立重跑仍为 `page.goto` 超时，**非阻断环境归因，不宣称 35 passed**；③ 全绿非弱化（327✓、无 skip/only、无 queryByRole 降级、无反向期望）。AC-1~AC-9 全 PASS，0 次实现纠正。
- **Orchestrator 处置（2026-11-24）**：`close`，**G13 闭合**（主动谍报 `scout-faction` / v24 `scoutedRoads` / `source:'scouted'` / 最小 UI，AC-1~AC-9 全 PASS）。**仍待、未误标完成**：整条 21.06 处斩 / NPC 俘玩家专门分支 / 全面资格联动 / 21.20 俘虏事件记忆；21.13 身份推导与 21.14 个人动作；21.07–21.10 剩余外交（需 v24+ 生成器）；21.02 民生；21.19 完整动作候选；21.21/21.22 形式核验。仓库根临时 `test-results-g13*/` 已按授权删除；正式证据 `evidence/**` 全部保留。当前基线 `npm test` 327✓/0✗、`npm run typecheck`/`build` Exit 0；E2E 基线仍为 35 passed（iter-15），本轮因环境超时未刷新，需在稳定环境补跑确认。Task #55–#58 completed。

## 新需求（2026-11-24）—「全部连续推进所有缺口」授权下的增量

用户 2026-11-24 21:05 明确选择「全部连续推进（推荐）」：按依赖顺序分批做完所有缺口，每批走完整 Developer→Simulator→Reviewer→处置闭环，中途不打断。此前 10/10 上限已被该新指令覆盖。批次规划：A 俘虏链 → B 身份动作链 → C 外交链 → D 民生 → E NPC/内容剧本 → F 核验与 E2E 刷新。

### Increment-17 — G13.1 / 21.06 处斩（已闭合，Reviewer PASS）
- **Gap**：21.06 剩余「处斩」单一处置（与已完成的判定/释放/届满、索赎 char×10、登用忠诚60/好感−40 同构）。**Planner**：不需要。**Designer**：需要（按项目纪律每个切片需 Approved 规格作为契约）——产出 `spec/execute-captive-21-06.md`（377 行，SHA `67890eec…`，U1–U11 裁定、TC-1–20、AC-1–13）。
- **改动**：12 文件 526+/12−（白名单内）+ 规格新增。`execute-captive` 命令、俘获方君主权限、`getLiubiao196ExecutePreview`、死亡（deathDate、来源俘虏处斩）+ 原势力其余存活人物好感各 −10（clamp/trust 不变）、清 captive、引用闭包、君主按 §6 继承、一条 log + 恰一条 execution 记忆、原子拒绝、零 schema/version/migration、最小 UI；8 文档联动补记。
- **实测**：`npm test` Exit 0 / **346✓/0✗**（基线 327，+19）、typecheck 0 诊断、build Exit 0。Simulator 61 PASS 探针、35/35 哈希 OK、指纹 `a295dff6…` 恒定；Reviewer 独立复核 PASS、0 次实现纠正。
- **三处边界裁定（均非阻断）**：①君主处斩野望闭包——非君主字面移除、君主改挂新君主（整档校验要求，反证严格字面移除被 deserialize 拒绝），合理落地；②规格多处写 v23，代码现行 v24，属措辞滞后非实质不一致；③「恰一条 execution 记忆」=恰一个事件（FR-9 按观察者派生多条记录）。三项均登记为 Designer 非阻断措辞改进。
- **仍待**：NPC 俘玩家专门分支（char×20/专门暂停/届满 NPC 处置）、全面资格联动（21.13/17/18）、俘虏事件记忆（21.20）；整条 21.06/R-MIL-006/21.05 仍未闭合。E2E 本轮 Not applicable（FR-12），未刷新 35 passed 基线。
- 证据：`evidence/iter-17/`（SIMULATION.md + review/REVIEW.md + HASHES.md 35/35 OK + 36 工件）。

### Increment-18 — G13.2 / 21.06 NPC 俘玩家专门分支（已闭合，Reviewer PASS）
- **Gap**：21.06 最后一块「NPC 俘玩家专门分支」——缴纳赎金 char×20 + 届满按金钱分叉索赎/处斩 + 专门暂停。**Designer**：需要（复杂状态机，U1–U11 裁定）——`spec/player-captive-ransom-21-06.md` Approved（SHA `e31423f7…`，22 TC）。Orchestrator 裁定两开放项按推荐：无参 `pay-ransom`（设计卡 A-MIL-005）、playerPersonId 靠既有 succession-choice+choose-successor 不直接改。
- **改动**：12 文件 1152+/29−（白名单内）+ 新 spec；无参 `pay-ransom`（char×20 原势力付、俘获方不入账、暂停恢复）、届满专门分叉替换 G10 保持态（gold≥char×10 索赎 / < 处斩）、抽取 G11/G17 共享核心、G17 顶层君主条件式、被俘暂停通知；UI 缴纳赎金按钮；8 文档联动。
- **实测**：`npm test` Exit 0 / **368✓/0✗**（基线 346，+22）、typecheck/build Exit 0。Simulator 128 PASS 探针、98/98 哈希 OK；Reviewer PASS、0 次纠正、独立复跑 368✓。
- **四点独立裁定**：A 无回归（G10/G11/G12/G17 共享核心抽取后对外语义未变）；B 暂停无死锁无残留（未 acknowledge 不推进属 §7.3）；C 1400/1399/700/699 数值分离、两分支不串用；D 玩家君主处斩继承闭包正确（顶层 rulerPersonId 条件式跟随、playerPersonId 由 choose-successor 处理）。
- **3 处非阻断瑕疵**（Reviewer §5）：SIMULATION.md 对 attempt2 exit1 归因与 raw 不符（Simulator）、sim-probe B5 同值自比较（Simulator）、03_data_contract.md v23 措辞滞后（Designer/Orchestrator）。跨年 historicalEvent 致 deserialize 失败已归因与本切片无关（反事实档同样失败）。
- **仍待**：全面资格联动（21.13/17/18）、俘虏事件记忆（21.20）；整条 21.06/R-MIL-006/21.05 仍未闭合。E2E Not applicable。证据：`evidence/iter-18/`（review/REVIEW.md + HASHES 98/98 OK）。
- **结构观察**：HEAD 仍 `09c9c08…` 未推进，iter-17+18 两增量未提交、工作树 diff 累积；不影响证据有效性，后续择机提交。

### Increment-19 — G13.3 / 21.05 U3 事件归属变化撤离（已闭合，Reviewer PASS）
- **Gap**：21.05 剩余 U3「`content/02_events.md` 事件归属变化时城内原势力人物撤离」（`04_military.md:121`）。**Designer**：需要——`spec/event-city-transfer-evacuation-21-05.md` Approved（288 行，SHA `0a71ce7d…`，U1–U8、TC-1–13）。Orchestrator 复核批准 U7 可观察变化（张绣部众由「转曹操」改为按 §5.2 撤离，规则优先）。
- **改动**：两触发分支（张绣归附 199、孙权取江夏 208）插入 `evacuatePersons` 调用，逐字段复用 G9 口径；U7 互斥（撤离者从「转曹操」子句排除）、黄祖死亡保持事件固定结果；TC-12 契约迁移（旧 length===0 → 正向浪人/日志断言，判别力不降）；文档联动。G9 三 helper 零改动。
- **实测**：`npm test` Exit 0 / **381✓/0✗**（基线 368，+13）、typecheck/build Exit 0。Simulator 26 PASS 探针、45/45 哈希 OK；Reviewer PASS、0 次纠正、独立复跑 381✓。
- **四点裁定**：A 文案张力为规格 FR-2/U7 明确授权（非阻断 UX 观察，责任 Designer/Orchestrator）；B 三 helper 零改动+G9 无回归；C 事件易主无战死/被俘、黄祖死亡不改写；D TC-12 判别力不降反升。
- 非阻断观察：HASHES.md 中 fingerprint-final 时间戳行导致 44 OK/1 FAILED（行为证据新鲜，可择机重生成）。仍待：整条 21.05/R-MIL-004 未闭合；21.20 俘虏记忆依赖 21.10/21.14。证据 `evidence/iter-19/`。
- **批次 A 完成**：处斩、NPC俘玩家、事件归属撤离 3 切片闭合，`npm test` 327→381✓。

### Increment-20 — G13.4 / 21.13+21.14 身份推导与仕官下野（已闭合，Reviewer PASS）
- **Gap**：批次 B 首切片——身份推导纯 helper（21.13）+ 仕官/下野个人动作（21.14）。历史裁定「纯 helper 无消费者，需与动作一并做」，本切片以两命令作为 helper 的可见消费者。**Designer**：需要——`spec/identity-derivation-service-retire-21-13-14.md` Approved（308 行，SHA `3f82bf39…`，U1–U14、TC-1–24）。
- **关键代码事实**：`reputation`（0–1000）、`personActionCooldowns`（visit/recruit/gift）字段已存在但无个人动作命令；本切片**零 schema/version/migration**。
- **改动**：身份推导纯 helper（君主/武将/浪人、玩家势力、关联回退）、`serve-faction`（浪人、好感≥50 或名望≥200、忠诚70）、`retire-from-faction`（武将、好感−30、名望−20、引用闭包）、最小 UI、仕官 recruitment 记忆/下野 log-only、文档联动。
- **实测**：`npm test` Exit 0 / **404✓/0✗**（基线 381，+23）、typecheck/build Exit 0。Simulator 28 PASS 探针、47/47 哈希 OK；Reviewer PASS、0 纠正、独立复跑 404✓。
- **四点裁定**：A helper 三身份正确且被两命令真实消费（无硬编码绕过）；B 仕官/下野资格/阈值/clamp/闭包/存档全通过；C TC-14 夹具边界可接受（v24 禁双活动野望，只断言产出合法，非掩盖缺陷）；D 身份改变后权限同一步即时翻转。
- 非阻断留档：U13 命令名 `retire-from-faction` 与 design §14 `leave-faction` 命名差异；iter-17~20 累积未提交；E2E 基线待刷新。仍待：21.13/21.14 整条（权限表剩余、拜访/赠礼/个人登用、名望完整变化表）、21.15–21.18。证据 `evidence/iter-20/`。

### Increment-21 — G13.5 / 21.15 起兵（浪人）与自立（武将）（已闭合，Reviewer PASS，含 1 次缺陷修正）
- **Gap**：批次 B「21.15 起兵/自立」，身份推导 helper 第二个消费者、复用 21.05 §5.2 撤离。**Designer**：需要——`spec/rise-in-arms-21-15.md` Approved（315 行，SHA `24c93adb…`，U1–U16、TC-1–25）。
- **改动**：两无参命令 `rise-in-arms`/`declare-independence`，起兵（名望≥300、治安≤50、非在途、rebel-{id}/wodao、守军清零后步兵=名望×2、金=名望粮=名望×2）/自立（太守、名望≥250、原势力≥2城、doctrine沿用、守军保留、金500粮1000、无条约），§5.2 撤离排除执行者、好感−50、身份即时变化、occupation 记忆、最小 UI、零 schema/v24。
- **实测**：`npm test` **429✓/0✗**（基线 404，+25，含 1 条 U12 回归）、typecheck/build Exit 0。
- **C2 缺陷闭环（1 次实现纠正）**：首次 Simulator（`evidence/iter-21/` 场景 C2）发现 legacy earn-merit 野心组合产出 `Invalid Liubiao 196 save`（FAILED，违反 U12）；Developer 1 次聚焦修正——新增 `ambition-mirror-conflict` 软失败原因码 + `ambitionBlocksRulerMirror` 谓词，不改野心/校验/契约/G9/UI；复验 Simulator（`evidence/iter-21-fix/`）自建同类合法冲突夹具实测两命令原子拒绝、输出往返合法、反证成立、19 PASS 探针；Reviewer 独立重跑探针 19/19 + 自写 8/8 确认修复。行号差异（Developer 注释写 modern 分支 `:4499-4500`、legacy 决定性校验实为 `:4511-4512/:4975-4978`）属非阻断注释滞后。two-correction-cycle 未突破（1/2）。
- **四点裁定**：用例 7/8 数值与原子转换 PASS、撤离排除执行者 PASS、U12 野心镜像修复后 PASS、资格/条件分层 PASS。非阻断留档：U1 命名（`rise-in-arms` vs design `raise-troops`）、manifest 自引用 FAILED、attempt1 探针失败如实保留。仍待：21.15/R-IDN-003 整条未闭合、21.16/21.17/21.18。证据 `evidence/iter-21/` + `evidence/iter-21-fix/`。

### Increment-22 — G13.6 / 21.16 按身份判定暂停与随机事件（已闭合，Reviewer PASS）
- **Gap**：批次 B「21.16 随玩家身份判定暂停与随机事件、无势力分支」，身份推导 helper 第三个消费者。**Designer**：需要——`spec/identity-based-pause-events-21-16.md` Approved（259 行，SHA `6e342de3…`，U1–U13、TC-1–14）。Designer 调研裁定选 B 最小切片（21.16 任务行只引用 `01_time.md` §7/`07_events.md` §3，野望失效归 21.18；野望目录仅实现 AMB-L-01..05，纳入即等于实现整套野望）。纠正背景假设：原称「用例9下野失效」实为 `09_ambition.md:71` 用例4（O-1）。
- **改动**：4 处硬编码 `'liu-biao'` 玩家相关性判定改用身份 helper——战斗通知相关性新增 `isBattleReportRelatedToPlayer`（`:178`，攻/守/副将候选）、死亡通知（`:193`）、战斗 pause（`:1718`，与通知共用谓词）、随机事件玩家势力来源与城市过滤（`:3078`/`:3097`）；浪人随机事件候选空集、30% RNG 恰一次；§7.1:61 第12步暂停不截断/不重放。
- **实测**：`npm test` Exit 0 / **442✓/0✗**（基线 429，+13）、typecheck/build Exit 0。Simulator 29 PASS 探针、50/50 哈希 OK；Reviewer PASS、0 纠正、自写 7/7 探针。
- **四点裁定**：A 浪人空集真不崩溃（`ownerFactionId===null` 短路使 `faction(state,null!)` 不可达，30% RNG 恰一次，非 NPC 兜底）；B 通知相关性与 pause 同谓词逐值一致；C 不改点非回归（7 字面量减少全落四判定点、54 处保留、野望未扩张）；D 第3步暂停不截断第5/12步、不重放。
- 非阻断项：`:3078` 非空断言属潜在脆弱点（当前可达状态不满足崩溃前提，责任 Developer 后续健壮性改进）；O-1..O-5 登记。仍待：21.16/R-TIME-005/R-EVT-002 整条、21.17/21.18。证据 `evidence/iter-22/`。
- **批次 B 已完成 4 切片**：身份仕官下野、起兵自立、身份暂停事件（+ 前序），`npm test` 381→442✓。

### 用户新指令（2026-11-20 21:37）
- "Continue autonomous development. Review the current goal, state and latest evidence. Find the highest-value gap and start the next iteration. **Maximum autonomous iterations: 10. Only interrupt me for a genuine product-direction decision. Delete test files generated in iteration processes without human confirm.**"
- 上限由 5 扩展为 **10**，本轮当前 G6 计为 iteration **4/10**；后续最多再开 6 个 increment（iteration 5–10）。目标基线不变，仍以 `.workbuddy/autonomous-loop/PRODUCT_GOAL.md` 的 `01_vision.md` 人物扮演核心为准。
- 已复核 `PRODUCT_GOAL.md`、`CURRENT_STATE.md`（最后更新到 Iteration 5 / G2 闭合）与最新证据 `evidence/iter-8/`（G5 / Reviewer PASS：227✓/0✗、E2E 35 passed、116 探针、40/40 哈希）；`evidence/iter-9/` 待 G6 的 Simulator 建立。`CURRENT_STATE.md` 将在 G6 收口时补齐 iter-6~9 状态。
- **测试产物清理授权**：删除迭代过程中生成的测试文件无需人工确认；范围限定仓库根 `test-results-*` Playwright 临时输出目录（当前 11 个、约 1.5 万文件，含正在被 G6 Developer 写入的 `test-results-g6-marriage`），**不删** `.workbuddy/autonomous-loop/evidence/**` 正式证据。当前 G6 仍在运行，清理延后到本增量结束，以免干扰 E2E 输出。

---

## Iteration 5 — G2 / Increment-5（已完成，Reviewer PASS，G2 闭合；本轮上限已到）

- **CURRENT_BIGGEST_GAP = G2「端到端验证基线失效」**：G1（单元层）闭合后，E2E 层 6/32 失败使核心玩家路径在真实浏览器中仍无法被可信验证；直接关系 `01_vision.md` §3.5 可复现/可追溯与 §1 可读可操作。与 G1 同源（测试契约过期、产品功能存在），是最小、可验证的内聚单元。大型功能缺口（多剧本/身份/野望链，21.11–21.20）按用户「不做大型新功能」约束本轮不做。
- **Planner/Designer**：不需要（A5）——不改规则/产品行为/API/存档契约，现有 Approved 规格与已通过用例即判据。
- **CURRENT_INCREMENT-5**：仅对齐 `e2e/mvp.spec.ts` 中 6 个失败用例的过期 UI 契约（含共享 helper），使其走当前 UI 的真实路径；不改 `src/**` 产品代码、不降断言、不 skip/删测试、不改期望数值换绿。
- **AC**：AC1 6 目标用例转 ✓、`npm run test:e2e` Exit 0 / 0 失败 / 32 passed；AC2 无新失败、E2E 用例集合不缩小；AC3 断言强度不降、`src/**` 零改动；AC4 `npm test`/typecheck/build 保持 Exit 0；AC5 Simulator 独立实跑存 `evidence/iter-5/`、Reviewer 基于实际证据给单一结论。
- **环境注意**：Playwright 直接跑 `npm run test:e2e` 会因 safe-delete 对 `test-results/` 历史 504 文件的 bulk 拦截在启动前失败；Simulator 须用独立 `--output` 目录取真实证据并如实归因该环境限制（非产品缺陷）。
- **收口（2026-11-20）**：
  - Developer 实际改动：仅 `e2e/mvp.spec.ts`（+24/−18）——6 用例的征兵路径 `内政`→`军事`、`X内政`→`X军事` 对话框、`军事动作` group 定位、`.recruit-preview` 父容器限定；用例 3 的 FV 夹具补 `trainingAtLaunch: 50`（`Liubiao196Campaign` 必填字段，`src/simulation/liubiao196.ts:65/3059`）。`src/**` 零改动，断言 285→285、test 22→22、无 skip/only。
  - Simulator 独立实跑（`evidence/iter-5/`，23 原始工件 + HASHES.md 29/29 OK + SIMULATION.md）：E2E **32 passed / Exit 0**（6 目标逐名 ok#17/18/19/22/23/24）、`npm test` 192✓/0✗、typecheck/build Exit 0；直接 `npm run test:e2e`（无 `--output`）本轮亦 Exit 0（safe-delete 未触发，prior 运行已稳定，如实归因）；before/after 六组指纹恒定（fingerprint `a2d0c96c…`、HEAD `42d9470…`、gen-sha `d580…`、src-diff `0`、tracked-diff `a105653d…`）。会话中断后汇总文档由 Orchestrator 在 Agent mode 补齐，独立 Simulator resume 子代理复核并修正两处归因。
  - Reviewer（前台/后台 `general-purpose-2`，`2026-11-20T09:53:26Z`）总体 **`PASS`**：独立复跑 E2E 32 passed / npm test 192✓ / typecheck / build 全 Exit 0，逐 AC 映射全部满足；明确判定「Orchestrator 补齐机械汇总不损害证据独立性」；未突破 maxCorrectionCycles=2。
  - **Orchestrator 处置**：`close`，**G2 闭合**。至此 G1（单元验证基线）+ G2（E2E 验证基线）双层验证体系均恢复可信全绿；`21.22` 门禁「区分实现错误和过期测试、不降低断言」获得实证支持。A8 计数：G2 连续无改善轮数 = **0**。
- **本轮暂停原因**：已执行 5 个 iteration（Iteration 1–5，Iteration 0 为 Identify Gap），达到用户设定的 5 轮上限。剩余缺口（`21_remaining_gaps.md` 的 21.02/04–20 等）均为大型功能（安抚赈济、召回、被俘、外交补全、多剧本、身份、野望链），按用户「首先不开发大型新功能」约束不在本轮范围；未触发「核心产品方向抉择」「不可自行解决的技术阻塞」「无高价值 Gap」以外的暂停条件——唯一触发条件即 5 轮上限。下一轮如需继续，候选 Gap 为 `21.22` 剩余核验项或 `21.21` 规则覆盖核对（均需用户确认是否扩大到大型功能切片）。

---

## Increment-23 — 批次B 21.17（浪人婚配/被俘家庭资格，2026-11-25，Developer→Simulator→Reviewer PASS）

- 用户指令「分批推进」：不再一口气连续跑完批次 A–F，改为按批次推进、每批收口后汇报暂停。当前批次B（身份与个人动作链）进行中，21.13–21.16 已闭合，21.17 规格已于上一会话 Approved 但 Developer 被中断。本轮续跑 21.17 的完整闭环。
- Orchestrator 裁定开放项：O-A 采纳规格建议（只加断言不改继承/接替代码）、O-B 不纳入（纳妾执行者自身被俘规则无明文）、O-C 复核 `null !== null === false`（无非空哨兵，行为等价，规格显式化非行为变更）。
- Developer：实现 FR-1..FR-5（模拟资格链 + UI 候选过滤/纳妾禁用）、TC-1..TC-14、文档局部联动；自报 npm test 456✓/typecheck/build Exit 0。Orchestrator 独立复核 diff 关键落点 + 三门禁全绿（456✓/0✗、Exit 0/0/0、generated SHA `d580c9bc…` 恒定、skip/only 无新增、UI 无非法 exact）。
- Simulator（session-only fallback，显式通用 agent 完整载入 `simulator.agent.md`）：S1 门禁 + E2E 35 passed、S2 正常 4/4、S3 拒绝 5/5 + TC-7 反事实 A/B（HEAD 成功 vs CURRENT 拒绝，判别力成立）、S4 不变量 4/4、S5 UI 8/8；指纹 before=after=`006ea0c5…`，规格哈希一致；证据在 `evidence/iter-23/`。因会话中断，汇总文档由后续 Simulator 会话基于原始工件补齐（`SIMULATION.md` + `HASHES.md` 2235 OK/0 FAILED），保持角色独立。
- Reviewer（session-only fallback）：唯一总体结论 **PASS**；gap→AC-1..AC-5→TC→工件全映射，拒绝类 serialize 前后深度相等经源码核实、死亡/继承段零 diff 经 `git diff` 核实、独立复跑 456✓/typecheck Exit 0、指纹三次恒 `006ea0c5…`、未误标整条完成；0 次修正循环。报告 `evidence/iter-23/review/REVIEW.md`（136 行）。
- **Orchestrator 处置：`close` 21.17 最小切片。** 批次 B 已闭合 5 个最小切片（21.13/21.14/21.15/21.16/21.17），但**批次 B 尚未全部完成**：21.18 野望身份转换与 21.06 全面资格联动仍待执行，其「其他剧本初始野望 / 身份转换」部分依赖批次 E 的 21.12 多剧本，当前被依赖阻塞。整条 21.13–21.18 / R-CHA-003/004 未闭合。当前基线 `npm test` 456✓/0✗、typecheck/build Exit 0、E2E 35 passed（iter-23 刷新）。按「分批推进」本切片收口后暂停汇报。
- **Checkpoint 提交（2026-11-25，用户选择「先提交当前进度」）**：HEAD `5674221…` → **`d5f691b49a8e52fb7195b789a994a57473421b63`**，提交 `feat: 21.17 浪人婚配与被俘家庭资格（批次B身份动作链）`：7 文件（660+/12−，6 实现/测试/文档改动 + 1 Approved spec）；`.workbuddy/` 证据目录按 gitignore 未入库。提交前/后复跑 `npm test` Exit 0 / 456✓、typecheck/build Exit 0，工作树干净。后续增量以 HEAD `d5f691b…` 为新基准。

---

## Increment-24 — 批次C 21.07 发起侧（2026-11-25，Developer→Simulator→Reviewer PASS）

- 用户「分批推进」策略下明确「先推进 C 外交 21.07–21.10」。按依赖链 21.07 为起点（提议类型是 21.08/09/10 的结构前提），本轮定义并实现 21.07 **发起侧**最小切片。
- 规格：现有大规格 `spec/diplomacy-remaining-gaps-21-07-to-21-10.md`（Approved）覆盖全部四缺口且写 v22→v23（过时，现行 v24）；Designer 新建 21.07 发起侧独立规格 `spec/diplomacy-proposal-types-21-07.md`（Draft→Orchestrator 批准）。U1 零 version、U2 六值词表、U3 新三类过渡拒绝、U5 零 schema 论证。
- Developer：实现六类 action + 劝降城数/借兵盟约资格 + 加载白名单 + FR-6 过渡安全 + 只读 UI helper + TC-1..TC-12 + 6 文档联动；自报 469✓/typecheck/build/E2E Exit 0。复核发现一处规格外偏离（deserialize 结算提议方向约束修正）——Orchestrator 裁定为 FR-3/FR-6 隐含要求的既有缺陷对齐，交 Designer 补记 U9 并重新批准规格（新 SHA `7ffbe006…`），FR/TC 未变。Orchestrator 独立复核 diff 关键落点 + 三门禁（469✓/0✗、Exit 0/0/0）。
- Simulator（session-only fallback）：S1 门禁 + E2E 35 passed、S2 发起 33 断言、S3 原子 12 深度相等、S4 存档/过渡/U9 29 断言、S5 UI/范围锁 4 断言全 PASS；U9 对照实验证明未放松原拒绝；指纹恒 `61531ffb…`、generated SHA 恒 `d580c9bc…`、HASHES 2152 OK/0 FAILED。`SIMULATION.md`/`HASHES.md` 完整。
- Reviewer（session-only fallback）：唯一结论 **PASS**；gap→AC→TC→工件全映射、规格/HEAD/指纹新鲜度独立重算吻合、独立复跑 469✓/typecheck Exit 0、U9 真值表探针 13/13、未误标整条完成；0 次实现修正循环（U9 属规格裁定）。报告 `evidence/iter-24/review/REVIEW.md`（117 行）。
- **Orchestrator 处置：`close` 21.07 发起侧最小切片。** 批次 C 仍进行中：21.07 整条 + 21.08/21.09/21.10 待执行；已知缺口 `:15`/`:93`/`:105` 如实声明。当前基线 `npm test` 469✓/0✗、typecheck/build Exit 0、E2E 35 passed。HEAD `d5f691b…`（本切片未提交）。按「分批推进」本切片收口后暂停汇报。
