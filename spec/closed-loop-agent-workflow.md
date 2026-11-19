# Closed-loop agent workflow and regression guard

**Status:** Approved — renewed explicit Orchestrator approval recorded 2026-11-19.

**Source requirement:** User request of 2026-11-19: overhaul the workflow and actually execute its roles; introduce Simulator, evidence-based Reviewer, and a bounded closed loop without changing the game or adding a framework. Approved plan, including correction: Developer alone implements all workflow, agent, root-instruction, and test changes; Orchestrator does not edit. Selected tiny behavior gap: no executable guard against agent-contract regression.

**Revision rationale:** The initial independent review found (1) AC3/R4 rejection coverage only mutated JSON protocol blocks, so incorrect on-disk frontmatter role identities and tool permissions were accepted, and (2) AC2 required `npm test` exit 0 and did not account for independently reproduced pre-existing UI-test and typecheck failures. This revision tightens the existing contract-guard scope and permits only a narrowly evidenced baseline-equivalence exception for those whole-suite commands; it does not authorize unrelated UI/game fixes. The initial review reported `npm test` exit 1 with 11 UI failures and `npm run typecheck` exit 2 with seven TS2769 diagnostics in `tests/liubiao196-ui.test.tsx` lines 73–84. An independent Simulator reproduced the same failures from an isolated `git archive` of HEAD; the Reviewer verified the 97-file snapshot against that archive, raw artifact hashes, and freshness. Initial raw evidence is in `C:\Users\jine\.copilot\session-state\fa76cb1d-bb0d-460d-b184-d9805d0f640c\files\workflow-simulation-initial`. These are reported baseline observations, not a claim that either command passes.

**Correction-cycle status:** The upcoming implementation correction, simulation, and review is correction cycle 1 of the maximum 2. Replanning does not reset this count.

## Scope and authority

- Prefer updating `.github/agents/{orchestrator,developer,reviewer,planner,designer}.agent.md`; add `.github/agents/simulator.agent.md`; synchronize `.github/copilot-instructions.md`. Add small contract tests through `tests/run-tests.ts` and the existing `tests/test-harness.ts`, with a minimal test-side helper only if needed. Change `spec/README.md` only if necessary to keep the approval contract consistent.
- Designer owns this task spec and any revision; only Designer records `Approved` after explicit Orchestrator instruction. Developer owns every implementation edit listed above, including agent/root documentation and tests. Planner, Simulator, and Reviewer do not edit task implementation; Orchestrator edits no files.
- No production/game changes, gameplay behavior, new framework/dependencies, redundant harness, new npm scripts, unrelated cleanup, additional task markdown, or workflow content in `docs/rules/`.
- Sources read: `.github/copilot-instructions.md`, all five existing agent files, `spec/README.md`, `docs/README.md` §2/§6, `docs/design/01_vision.md`, `package.json`, and the existing test runner/harness. This is a task contract, not a game rule or a `docs/tasks/` work item; it introduces no game-document synchronization obligation under §6. `docs/rules/` remains authoritative for game behavior; any conflict MUST be reported to Orchestrator, with the spec left Draft pending resolution.

## Requirements

### R1 — Role execution and gates

- The core execution chain MUST be **Orchestrator → Developer → Simulator → Reviewer → Orchestrator**, using actual role invocations and returned outputs, not role names attached to one agent's self-review.
- Planner is used only when analysis/replanning is needed. Designer is required for every new/changed specification; both may be skipped when an existing Approved spec already fits unchanged scope. Developer MUST read the entire Approved spec and original requirement before implementing; Draft, missing approval, or unresolved authority conflicts block implementation.
- Orchestrator hands off the original requirement, approved spec/version, scope, decisions, and relevant outputs. Developer returns changed files, exact validation results, limitations, and next handoff; these are context, not Simulator evidence. Simulator independently reads the spec and derives scenarios. Reviewer independently reads requirement, spec, changed files, tests, and Simulator artifacts.
- Update role descriptions, instructions, and declared tools consistently: Simulator/Reviewer may read/search/execute but MUST NOT edit implementation or delegate work; Reviewer MUST NOT retain the current blanket prohibition on running tests. Orchestrator MUST NOT retain edit permission. Planner stays read-only; Designer stays spec-only; Developer implements within approved scope and requests Designer/reapproval for scope changes.
- When a tool's static role enum lacks Simulator, Orchestrator MUST invoke an explicitly named general-purpose agent, supply/load the **entire** `simulator.agent.md`, require that agent to perform the role itself without delegation, and record the fallback as session-only. Do not claim that adding a file registers an external agent. If neither native invocation nor that fallback is available, report BLOCKED rather than impersonating successful execution.

### R2 — Independent Simulator and evidence protocol

- Simulator MUST execute actual commands covering the normal repository contract and boundary/rejection cases, independently of Developer's reported checks. It MUST NOT use Developer's summary as its own evidence, edit production/implementation, or delegate execution. UI execution is required only for UI tasks; none is involved here.
- Each simulation report MUST identify the original gap, Approved spec path/status and content hash, AC and scenario IDs, inputs/setup, exact command and working directory, expected and actual outcome, numeric exit code (or explicit unavailable reason), observed state/invariants, and result. Use distinct `PASS`, `FAILED`, `BLOCKED`, and `NOT-RUN` scenario states; unavailable execution is never a pass or an observed failure.
- Evidence MUST include actual role invocation identity (including fallback), execution time, HEAD, dirty-file inventory, and a reproducible dirty-diff content hash with its hashing method. Cover staged/unstaged changes and relevant untracked file contents, not merely `git status` or HEAD. Record fingerprints before/after execution and explain any changes.
- Preserve raw stdout/stderr and supporting command output as addressable artifacts; reports MUST reference their locations. Use session/external artifacts, not extra tracked markdown. Artifact writes are evidence collection, not implementation edits. Redact secrets without substituting a summary for test output. If capture/tools are unavailable, state the missing evidence and BLOCKED status.
- Validator execution MUST leave repository files and fixture inputs unchanged. Existing npm lifecycle hooks may regenerate `src` data: capture and distinguish these effects from validator behavior; do not silently discard or misattribute them. Report failures and environmental limits honestly.

### R3 — Evidence-based review and bounded orchestration

- Reviewer MUST return exactly one overall verdict: `PASS`, `FAIL`, or `BLOCKED`, with **gap → AC → scenario → evidence** mapping, verified requirement/spec compliance, and actionable next owner for every unresolved item.
- Reviewer MUST check evidence freshness against current HEAD, dirty content fingerprint, and Approved spec hash, plus normal/rejection coverage, raw output, exits, state/invariants, and independence. Missing, stale, inaccessible, or insufficient evidence prevents PASS and yields BLOCKED unless independently established noncompliance warrants FAIL. Reviewer may run additional checks without editing; fresh independently captured evidence can replace insufficient evidence.
- FAIL findings MUST identify the concrete mismatch, affected file/line where applicable, impact, required correction, and Developer or Designer/Orchestrator owner. PASS requires all AC satisfied, not merely passing contract tests or trusting Developer.
- Orchestrator MUST choose and record one disposition: close (only after PASS and complete evidence), improve (Developer correction), re-simulate (missing/stale evidence), replan (scope/spec issue via optional Planner and mandatory Designer/reapproval), or blocked. Every changed implementation MUST return through Simulator and Reviewer.
- Allow at most **two correction cycles after the initial simulation/review** for this task, including evidence-only retries; after two unsuccessful cycles return BLOCKED with owner, reason, and next action, not an infinite retry or a reset count on replanning. Ask the user only for genuine blockers; do not ask about decisions already settled by the requirement/plan.

### R4 — Small executable contract guard

- Add a maintainable validator/test module to the existing test architecture, discovered by `npm test`; reuse `test`, `assert`, and `runRegisteredTests`. No second runner/framework. Provide documented exact commands in handoff output to run the normal and rejection groups independently using the existing tooling.
- Validate the actual on-disk role/root contract on the normal path. At minimum enforce all six role identities, the ordered core chain, explicit approval gate and game-rule authority, Developer-only implementation/Orchestrator no-edit ownership, optional Planner/conditional Designer, Simulator independence/evidence/fallback protocol, Reviewer three verdicts/evidence freshness and BLOCKED protocol, and two-cycle bound.
- Validate the relevant agent-file frontmatter as well as the structured protocol: role identity MUST match its agent file, and declared tools MUST respect role permissions. At minimum, reject Orchestrator `edit`, Simulator `agent` or `edit`, and Reviewer `agent` or `edit`; require Reviewer `execute` so it can run permitted independent checks. Preserve Developer implementation permission, Planner read-only access, and Designer spec-only editing.
- Use bounded stable anchors or a small structured protocol co-located with the relevant instructions, not whole-document snapshots or exact prose matching. Check required fields/values, role/file association and cross-file consistency; unrelated narrative mentions MUST NOT satisfy a missing protocol. Keep human instructions consistent with the checked protocol. The guard checks repository contracts, not actual external registration or runtime agent honesty.
- Run rejection cases against isolated in-memory fixtures/mutations of a valid contract, never by editing live agent files. Return deterministic, precise diagnostics identifying the affected path/role and failed contract key/reason. Tests MUST assert exact diagnostic identifiers and relevant fields, not just “throws” or failure count. Repeated validation MUST give the same result and not mutate input.

## UI, state, and edge cases

- **UI: Not applicable** — workflow/test-only task; no browser, screenshots, accessibility or E2E scenario required.
- **Game data/state: Not applicable** — no game commands, state, save format, or rule changes.
- **Workflow state:** Draft → explicit approval → implementation → independent simulation → review → recorded disposition; revised specs require renewed approval. Runtime evidence is bound to the exact spec and worktree contents.
- Important boundaries: missing/unsupported Simulator invocation, Draft spec, missing role/protocol field, benign wording changes, stale evidence after a dirty-file edit without HEAD change, unavailable tools/artifacts, command failure versus unexecuted command, and exhaustion of the correction budget.

## Acceptance criteria and concrete tests

| AC | Measurable acceptance / scenario |
|---|---|
| AC1 | All scoped agent/root instructions consistently implement R1–R3, with correct permissions. In the actual handoff trace, Developer implements, Simulator runs independently, Reviewer returns a mapped verdict, and Orchestrator records disposition. A draft/missing approval blocks Developer; a changed spec routes to Designer and reapproval. |
| AC2 | The normal group loads the actual on-disk role/root contract and returns no diagnostics; the rejection group passes its required cases. A benign narrative/whitespace mutation outside protocol anchors remains valid. The focused normal and rejection commands and `npm run build` MUST exit 0. `npm test` and `npm run typecheck` MUST both be run and their actual numeric exits and raw outputs recorded; neither may be reported green unless it exits 0. A nonzero result may be accepted for task closure only under the baseline-equivalence exception below, verified by the Reviewer. |
| AC3 | Rejection cases use isolated in-memory mutations, one at a time, and assert exact diagnostic identifiers plus relevant path/role/key/expected/actual fields. Cover missing Simulator role/file; missing approval gate; missing Reviewer BLOCKED/evidence protocol; wrong core ordering; missing freshness; incorrect cycle bound; Reviewer frontmatter identity changed to `Developer`; Orchestrator `tools` including `edit`; Simulator `tools` including `agent` and, separately, `edit`; and Reviewer `tools` with `execute` removed. Frontmatter cases MUST report respectively `FRONTMATTER_ROLE_MISMATCH`, `FRONTMATTER_TOOL_FORBIDDEN`, and `FRONTMATTER_TOOL_REQUIRED`, including the affected file/role, `name` or `tools` key, and expected versus actual identity/tool. Fixture and repository content remain unchanged before/after direct validator execution. Frontmatter identity and permission violations MUST NOT return an empty diagnostic list. |
| AC4 | Actual Simulator report covers AC2/AC3 with expected/actual, commands, exits, state/invariants, artifact links and reproducible HEAD/dirty/spec fingerprints. Trace shows native Simulator or recorded session-only full-file fallback; inability to invoke is BLOCKED. No claim that passing static checks proves runtime role execution. |
| AC5 | Review mapping covers every AC. Exercise tabletop review inputs with (a) fresh complete passing evidence → PASS; (b) observed precise contract violation → FAIL/Developer; (c) missing output, NOT-RUN command, or changed dirty content at unchanged HEAD → BLOCKED/re-simulate. Label these tabletop inputs, not actual execution evidence or automated external-agent tests. Reviewer independently verifies the real report. |
| AC6 | Tabletop orchestration covers PASS → close, implementation defect → improve then re-simulate/review, scope change → replan/Designer/reapprove, and unsuccessful second correction → BLOCKED with owner. Actual task closure requires a real PASS, not a tabletop success. No out-of-scope file changes. |

## Validation and decisions

- Required after implementation: independently runnable normal and rejection commands supplied by Developer and rerun by Simulator; `npm test`; `npm run typecheck`; and `npm run build`. Use the existing `tsx` installation and harness; no package script additions. Record exact commands, outputs, numeric exits, and artifact paths. The focused commands are `npx tsx tests/agent-contract.test.ts normal` and `npx tsx tests/agent-contract.test.ts rejection`.
- **Baseline-equivalence exception (only for `npm test` and/or `npm run typecheck`):** A nonzero exit is not a pass. It may be accepted for task closure only when fresh, independent evidence from an isolated snapshot of the exact implementation-base HEAD reproduces the identical failing test identities and/or identical typecheck diagnostics, with no additional failure or diagnostic in the task worktree. The focused normal and rejection groups and `npm run build` MUST pass; there MUST be no production/UI/game-file changes; raw outputs and content hashes for both candidate and isolated-baseline runs MUST be accessible and independently verified by Reviewer. Report the commands' actual nonzero exits and the reproduced baseline failures explicitly as deferred risk; MUST NOT claim full-suite tests or typecheck are green. Any new, changed, unmatched, or additional failure requires `FAIL` and correction; inaccessible or inconclusive baseline evidence is `BLOCKED`, not a waiver. This exception does not authorize fixing unrelated UI failures.
- `npm run test:e2e` exists but is not required because no UI/game behavior changes. No lint script exists. Account for `pretest`, `pretypecheck`, and `prebuild` parameter-generation hooks in state evidence.
- The pre-overhaul instructions mandated Planner/Designer on every request, omitted Simulator, prohibited Reviewer execution, and allowed unbounded retry. These were the approved overhaul targets, not game-rule conflicts; revised role instructions now express the intended workflow. No game-rule/design conflict identified.
- Unresolved questions: none requiring user decision. External invocation/tool availability is checked at runtime and may block execution; it MUST NOT be invented. This revised specification is `Approved` by the Orchestrator on 2026-11-19; approval does not claim implementation success or validation success.

---

## 独立窄化补充：玩家通知暂停与单日恢复（gameplay-slice-v1）

**Status: Approved — Orchestrator 明确批准 gameplay-slice-v1，时间：本会话 2026-11-19。** 批准范围仅为 G0–G5 / G-AC1–G-AC4 / G-S1–G-S3：仅允许在 `tests/liubiao196.test.ts` 回归测试玩家通知暂停/恢复；不授权 production、workflow 或 harness 修改。此批准不代表历史 workflow 任务重新开启或本 slice 已实现、运行或验收通过。

**Source requirement / 执行计划：** 用户 2026-11-19 本次补充要求：保留上一轮成果；自行选择有 `docs/rules/` 权威和现有纯模拟测试的最小已有游戏行为，补足关键边界回归或真实运行证据；只追加本文件，不新建 Markdown，不扩 harness、脚本或依赖，不做复杂 UI 或新玩法。批准后的执行顺序为 Developer 最少修改一个相关现有测试文件，再实际经过 Simulator → Reviewer，由 Orchestrator 处置。本次用户给定窄化计划与上文历史 approved plan 分域适用，不声称存在另一个已批准的 gameplay 规格。

### G0 — 作用域、历史隔离与预算

- 本次唯一行为是 **s196 刘表玩家仍有待确认的玩家相关通知时，日推进不改变规范状态；确认全部通知后，下一次日推进只前进一天**。不验收 UI 自动恢复、手动暂停意愿、速度档位或完整每日结算顺序。
- 本次只以 G0–G5、G-AC1–G-AC4 和 G-S1–G-S3 作为 scope、AC、gates；以上历史 AC1–AC6、R4 contract guard、tabletop、全套 test/typecheck、历史快照导出及基线复现要求 MUST NOT 因追加本 slice 而重启。历史 `no gameplay behavior`、`Game data/state: Not applicable`、不运行游戏命令等限制只约束历史 workflow 实现任务；本 slice 明确执行已有游戏命令并观察游戏状态，但不修改 production 或游戏规则。
- 历史 Approved 正文与成果 MUST 原样保留。MUST NOT 修改或测试 workflow contract，MUST NOT 修改 `.github/`、`tests/agent-contract*`、runner/harness、`package.json`、依赖、production、UI 或 `docs/`。Designer 本次仅追加规格；批准后 Developer 的实现编辑限于 `tests/liubiao196.test.ts`，至少增加或加强一处与本 slice 直接相关的可执行回归断言。不得仅重跑旧测试、改注释或伪造证据代替测试修改。
- 这是用户明确要求的独立补充任务：本 slice 预算为 **初始 Developer→Simulator→Reviewer + 最多 2 次修正循环**，含仅补证据的修正；以 `gameplay-slice-v1 / initial / correction-1 / correction-2` 分开记账。历史 workflow 已有 initial、correction-1、correction-2 的计数与结果不重置、不重开、不消耗本 slice 预算，也不得借本预算继续历史修正。第二次修正仍未解决则本 slice BLOCKED，记录责任人、原因和下一步。重规划、规格修订不重置本 slice 计数。
- 每次规格变更均须 Designer 修订并得到 Orchestrator 对确切版本的重新明确批准；执行中发现 production bug 或权威冲突 MUST 报告并停止相应路径，Developer 不得修 production、放宽断言或改规则来得到绿灯。

### G1 — 选定行为、Gap 与权威依据

**Gap：** `tests/liubiao196.test.ts` 已有开局单日推进、随机事件结果未确认时推进保持不变等纯模拟测试（如 `R-TIME-001 default opening day advances one day without changing player resources` 及包含 `applyLiubiao196Command(resolved, { type: 'advance-day' })` 深度相等的事件测试）。尚缺本 slice 专门串联的“两个待确认通知 → 重复推进冻结 → 只确认一个仍冻结 → 全部确认后恰好恢复一天”边界回归与对应独立运行证据。本说明只依据已读测试定位覆盖缺口，不声称既有实现失败或新测试已运行。

**权威规则：**

- `docs/rules/01_time.md` §3：每次推进只前进一天，暂停不得回退、跳过或重放结算。
- `docs/rules/01_time.md` §7.1、§7.3：玩家相关通知暂停；全部暂停通知处理完且无其他阻断、此前非手动暂停时恢复。本 slice 只验证其中规范状态层的通知阻断门禁，不据此宣称验证了 UI/控制器的恢复条件。
- `docs/rules/01_time.md` §8、§9 用例 1：相同种子及操作序列结果一致；196-01-01 到 196-01-02 玩家钱粮不变。
- `docs/rules/07_events.md` §4、§5 用例 11：结果未确认前不得推进，确认只关闭结果通知而不重复施加效果；本 slice 不重新验收事件抽取、选项效果或概率。

**相关实现/设计文档（非规则来源）：** `docs/design/01_vision.md` §1、§3.4–§3.5；`docs/implementation/01_architecture.md` §1.2、§2.1–§2.2、§3.1；`docs/implementation/03_data_contract.md` §0–§1。日推进门禁与状态属于现行 `Liubiao196State` 运行链路，不选择历史原型 `gameState.ts` 或 Phase 0 `core.ts`。本次仅补任务验收，不更改规则、字段、命令、界面或规则映射，不触发 `docs/README.md` §6 的这些变更联动。

### G2 — 现有文件、状态与不变量

- 只读依赖：`src/simulation/liubiao196.ts` 的 `createLiubiao196State`、`applyLiubiao196Command`、`isLiubiao196PlayerNotification`、`serializeLiubiao196State` 及现有类型；复用 `tests/test-harness.ts` 的 `test`、`assert`、`runRegisteredTests`。既有 `tests/run-tests.ts` 已导入 `tests/liubiao196.test.ts`，MUST NOT 扩 runner/harness 或新增测试框架/入口文件。
- **UI：Not applicable。** 本 slice 是纯模拟边界回归；不启动浏览器，不修改组件，不运行 UI/E2E，不证明点击、对话框、计时器或手动暂停恢复体验。
- **数据/状态：适用。** 固定使用 `createLiubiao196State(8101)` 的 s196 开局规范状态 B，日期为 196-01-01。建立本地合成通知夹具 N1/N2，使用现有 `Liubiao196Notification` 类型的普通可确认玩家通知（例如 `kind: 'diplomacy'`、唯一 `id: 'gameplay-slice-notice-1' / 'gameplay-slice-notice-2'`、测试标题、`pause: true`，无 `eventChoices`、无继承选择、无战报）。两条均须由现有 `isLiubiao196PlayerNotification` 判定为 true。
- 合成通知仅模拟“已结算、待确认”的玩家相关通知队列，不增添历史事件、外交交易或随机事件效果，不修改 B 的其他字段；测试须说明这是门禁夹具，不是合法游戏命令生成通知的端到端证据。不引入新存档格式或 production fixture。B 应无其他阻断通知，测试 MUST 显式断言此前提，而非静默清除未知通知掩盖问题。
- 冻结状态 P = B 加入 N1/N2。每次被阻断的 `advance-day` 返回值 MUST 与输入完整深度相等，输入亦 MUST 与预先独立保存的快照深度相等；不要求对象引用相等。覆盖日期、钱粮、城市/人物/在途集合、冷却、RNG、日志、通知、野望、情报以及其余所有规范字段，MUST NOT 只比较日期或资源。
- `acknowledge-notification` 每次只移除指定通知：输出 MUST 深度等于“输入的其他字段不变，notifications 仅过滤指定 id”的预期；原输入不变。确认不推进日期、不消耗 RNG、不重复扣费/发奖、不改日志或其他状态。
- 恢复后的允许差分是既有一次正常 `advance-day` 的结果，不要求推进后整个状态不变：日期只到 196-01-02，玩家金钱和粮草不变，完整终态须与从独立同种子 B 直接推进一次的控制组深度相等。以此包含 RNG、日志、情报等既有日结算结果，不在规格中新造 RNG 次数/数值或忽略派生字段。

### G3 — 三个具体场景与验收标准

新/加强的测试名 MUST 包含 `gameplay-slice-v1` 和对应 G-S 编号，便于从原始 runner 输出定位。可在同一现有文件内复用最小局部夹具，但 MUST NOT 写另一套 runner 或 production helper。

| 场景 | 输入、操作 | 必须断言的结果 |
|---|---|---|
| G-S1 正常单日 | 独立创建 B，确认无玩家阻断通知；提交一次 `{ type: 'advance-day' }`，再由独立同种子 B 重复相同操作 | 196-01-01 → 196-01-02；玩家 gold/food 不变；两次完整输出深度相等；两个原输入均不变。保存此正常路径作为 G-S3 的控制组。 |
| G-S2 重复阻断与部分确认 | 独立建立 P；连续提交两次 `advance-day`，使用上一步返回状态作为下一输入；确认 N1；再提交一次 `advance-day` | 前两次输出均完整等于 P 且不变更输入；确认 N1 的唯一状态差分为删除 N1；N2 保留且仍是玩家通知；最后一次推进完整等于仅剩 N2 的输入，日期仍为 196-01-01，所有输入快照不变。此为边界阻断/no-op，不是抛错或合法执行失败。 |
| G-S3 全部确认后只恢复一天 | 独立建立 P，按顺序确认 N1、N2；对无阻断通知的返回状态提交一次 `advance-day` | 每次确认仅删除相应通知，确认后完整状态回到 B；一次推进只到 196-01-02，钱粮不变；完整终态等于 G-S1 独立控制组，无积压补跑或重放，所有原输入不变。 |

| AC | 本 slice 的完成条件 |
|---|---|
| G-AC1 | Developer 实际修改 `tests/liubiao196.test.ts`，新增/加强可执行断言覆盖 G-S1–G-S3，使用真实公开模拟入口与独立快照；遵守 G0 范围，保留历史成果，无 production/contract/harness/脚本/依赖修改。 |
| G-AC2 | Simulator 自行阅读已批准 slice、独立核验输入/预期与上述状态不变量，并实际运行 G4 的聚焦命令，G-S1–G-S3 均有可定位的真实输出且退出 0；Developer 自报不替代独立证据。阻断边界必须运行，不能用正常路径通过代替。 |
| G-AC3 | G5 证据完整、可访问且与本次批准版本/工作树一致；按 G4 明确报告历史非全绿与本次未运行项目，不能将已知 UI/typecheck 问题说成已修复或本次重新复现。 |
| G-AC4 | 批准后实际 Developer → Simulator → Reviewer，Reviewer 只针对本 slice AC 给出一个总体 PASS / FAIL / BLOCKED 及 gap → AC → scenario → evidence 映射，Orchestrator 记录 close / improve / re-simulate / replan / blocked 之一并遵守独立预算；无批准或执行工具不可用不能冒充已完成。 |

### G4 — 最小验证命令与 gates

工作目录固定为 `C:\Users\jine\Downloads\local-dev\Others\Sanguo_EU`。`package.json` 实有 `test: tsx tests/run-tests.ts`、`build: vite build`、`typecheck: tsc --noEmit`、`test:e2e: playwright test`，无 lint 或单文件 npm 脚本。现有 runner 没有过滤参数；MUST NOT 虚构 `npm test -- <file>` 能过滤或新增过滤能力。

**唯一必跑的测试 gate：** 使用已安装的 tsx，只加载相关现有测试模块，并调用同一个现有 harness，运行 `tests/liubiao196.test.ts` 的全部已注册测试；这是一条内联调用命令，不是新增 harness/脚本，也不加载 `tests/run-tests.ts`、UI 或 agent-contract 测试：

```powershell
npx --no-install tsx -e "import('./tests/liubiao196.test.ts').then(() => import('./tests/test-harness.ts')).then(({ runRegisteredTests }) => runRegisteredTests()).catch((error) => { console.error(error); process.exitCode = 1; });"
```

- Developer 与 Simulator 分别实际执行上述命令；MUST 记录真实数值退出码、完整 stdout/stderr 和测试名。仅 import 注册测试不算执行；必须核对 G-S1–G-S3 实际出现且没有失败。该模块内任意失败都阻止本 gate 通过，不套用历史 workflow 的 baseline-equivalence exception，也不扩大范围修无关代码。
- 选整份现有纯模拟测试模块是无 runner 过滤能力下的最小现有模块级运行；不为省时新增独立文件、过滤框架或 agent-contract 测试运行。若命令因环境/工具问题无法执行，报告 BLOCKED/NOT-RUN 及原因，不宣称场景 FAILED 或 PASS。
- `npm run build` **按需而非默认必跑**：本 slice 只改测试，不消费 Vite production 构建，默认记 NOT-RUN（test-only scope）。若有具体构建相关疑点，先记明理由再使用这一现有脚本并保留输出、退出码；若运行后失败须报告，不能隐去。不得借按需构建扩 production 修改权限。
- 本次 MUST NOT 重跑 `npm test`、`npm run typecheck`、`npm run test:e2e`、workflow normal/rejection 命令、历史快照导出或全套基线。沿用用户提供背景：历史 build exit 0；全套 test 有 11 个 UI failures；typecheck 有 7 个 TS2769；`workflow-simulation-correction-1/` 与 `workflow-simulation-correction-2/` 已独立基线复现。这些是历史观察，不是本次测量或本次绿灯。本次结论 MUST 明示“仅聚焦 gameplay gate；全仓非全绿，未重跑全套/typecheck”。
- 聚焦命令直接使用 tsx，不触发 npm `pretest`；该测试模块本就导入现有参数生成模块，仍须实测前后内容指纹，不能假定纯读取。若运行按需 build，会触发 `prebuild` 参数生成；MUST 如实归因生成文件差分，不手改/清理夹具或隐藏副作用。意外 production 差分须报告 Orchestrator，不可将其作为本次获准实现提交。

### G5 — 证据、交接与未决项

- 所有新执行证据保存于外部目录 `C:\Users\jine\.copilot\session-state\fa76cb1d-bb0d-460d-b184-d9805d0f640c\files\gameplay-loop-evidence`，按 initial / correction-1 / correction-2 区分。不得覆盖历史 workflow 工件、导出历史会话或新增跟踪 Markdown 报告；本次只记录本 slice 的实际调用与返回。
- Simulator 独立证据 MUST 包含：本 slice 版本/明确批准引用、完整规格文件 SHA-256（历史内容虽保留，整文件哈希将变化，旧证据仍绑定旧版本而非强制重跑）、gap→G-AC→G-S 映射、具体输入和命令序列、cwd、预期/实际、数值退出码、时间、HEAD、实际角色调用身份/返回、原始 stdout/stderr 路径及工件哈希。
- 状态证据至少须有各 G-S 的前提、完整深度相等/输入不变/确认唯一差分断言位置、实际 runner 成功或失败输出，以及能追溯的日期/通知 id/钱粮和 RNG 不变或对照结果。可由现有测试输出记录精简状态摘要，完整状态断言仍保留在测试中；不得以没有断言的人工总结代替实测，也不要求新状态采集框架。
- 执行前后记录 HEAD、完整脏文件清单、staged/unstaged diff 及相关 untracked 内容的可复现指纹和计算方法；区分既有脏内容、本 slice 测试修改、生命周期生成和证据采集。MUST 验证历史 Approved 正文保持不变，不以整文件新哈希否认历史证据或重开历史 gate。Simulator/Reviewer 不编辑仓库或夹具，不委派；证据失鲜时按本 slice 剩余预算重新模拟/审查。
- 每个场景用 PASS / FAILED / BLOCKED / NOT-RUN 区分；Reviewer 缺失/过期/不可访问证据为 BLOCKED，独立确认违规为 FAIL 并给差异、影响、修复和责任人。只有本 slice 全部 G-AC 满足且 Reviewer PASS、证据完整，Orchestrator 才能关闭本 slice；这不声明全仓通过。
- **冲突与问题：** 当前选定的 s196 通知门禁与已读权威规则/现有代码未发现阻断冲突；以 G0 显式消除历史 no-game-state 等条款的跨任务歧义。Orchestrator 对本版本的明确批准已记录；未决事项仅为后续实际工具/证据可用性。Designer 本轮未实现测试、未执行验证、未委派，MUST NOT 将本 Approved slice 当作运行或验收证明。
