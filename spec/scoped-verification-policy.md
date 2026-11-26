# Scoped Verification Policy for Repository Guidance

**Status:** Approved (v1) — explicitly approved by the Orchestrator on 2026-11-26.

**Source requirement:** User-confirmed outcome: “只跑相关验证” — make the repository's directly affected guidance consistent so default verification covers changed behavior and its direct dependencies, rather than running every suite for every task. Full validation remains justified by impact/risk, failed targeted checks, shared contracts, or explicit acceptance criteria. Preserve high-risk coverage, game-rule authority, the role chain and approval gates, actual independent Simulator execution, and independent Reviewer reasoning with raw verification. A concise shared evidence index and raw artifacts are allowed; do not rerun redundant full suites against unchanged fresh state. This is documentation/process work only: no production, game, or test edits and no commits. Preserve pre-existing dirty edits.

## Scope and authority

Update task-specific agent and repository guidance so verification is proportionate, explainable, and evidenced. The approved plan limits guidance changes to:

- `.github/copilot-instructions.md`
- `.github/agents/orchestrator.agent.md`
- `.github/agents/designer.agent.md`
- `.github/agents/developer.agent.md`
- `.github/agents/simulator.agent.md`
- `.github/agents/reviewer.agent.md`
- `.github/authorization-scope.md`
- `docs/README.md`
- `docs/tasks/00_task_template.md`
- `spec/README.md`

This specification itself is the only file to create or revise for this task: `spec/scoped-verification-policy.md`. Do not change Planner guidance, tests, production/game files, package scripts or dependencies, `docs/rules/`, other specifications, or unrelated files. Preserve every pre-existing edit, including unrelated changes in the files above; do not commit.

The root instructions remain the canonical policy. Role instructions, authorization guidance, task template, and documentation entry points MUST express or point to the same policy without weakening role boundaries. `docs/rules/` remains authoritative for game behavior; this process policy MUST NOT define or alter gameplay. In a conflict with game rules, report it and keep this specification Draft. Do not rewrite or reopen the existing Approved `autonomous-orchestrator-intake` or `closed-loop-agent-workflow` specifications or their historical task-specific validation requirements.

## Requirements

### R1 — Select verification by changed behavior and direct dependencies

The root guidance MUST state that default verification covers the changed behavior and its direct dependencies. For each task, the Orchestrator MUST select gates from the approved specification's acceptance criteria, changed behavior, direct dependencies, shared-contract impact, and risk. It MUST record the applicable gates and the reason for any material omitted gate.

The selection MUST retain validation needed for high-risk behavior and shared contracts. A failed targeted check MUST be diagnosed and the verification scope expanded where the failure's cause or impact warrants it; broader suites MUST NOT be run blindly to mask a targeted failure. Full validation MUST be selected when justified by impact/risk, a failed targeted check requiring wider diagnosis, shared-contract exposure not adequately covered by focused checks, or an explicit acceptance criterion.

### R2 — Keep verification statuses and evidence truthful

The guidance MUST distinguish `PASS`, `FAILED`, `BLOCKED`, and `NOT-RUN` gate/scenario outcomes. `NOT-RUN` or unavailable execution MUST NOT count as a pass. Reports MUST give a reason for each required gate that was omitted, unavailable, or not run, and MUST distinguish an observed failure from a pre-existing baseline failure or an environment/tool limitation.

Developer-reported results MUST remain context, not Simulator evidence. Simulator MUST independently derive and actually execute the normal and rejection/boundary scenarios required by the approved specification and selected for the task; it MUST preserve raw artifacts and required freshness data. Reviewer MUST independently reason over the requirement, specification, changed files, and Simulator artifacts, and MUST verify raw results and evidence freshness. Neither a shared summary nor a tabletop scenario may substitute for execution evidence. A concise shared evidence index MAY link to raw artifacts; it MUST NOT replace them.

The existing role chain, explicit approval gate, authority of `docs/rules/`, Simulator independence and execution, Reviewer independence and verdict protocol, and correction-cycle limit MUST remain intact. Evidence already complete and fresh for an unchanged state MUST NOT trigger redundant full-suite reruns absent a changed dependency, stale evidence, risk, or explicit acceptance criterion.

### R3 — Keep authorization narrow and permit scoped read-only checks

`.github/authorization-scope.md` MUST permit a task's declared, scoped, read-only direct checks within its selected verification gates, without requiring additional tools or dependency installation. Authorization MUST remain derived from the task and existing role permissions; it MUST NOT silently authorize edits, installs, broader commands, or commits. The authorization table and examples MUST distinguish such direct checks from the project's npm scripts.

### R4 — Keep task templates usable for documentation/process-only work

`docs/tasks/00_task_template.md` MUST no longer represent `npm run typecheck`, `npm test`, or all suites as universally mandatory for every task. Its gate-selection guidance MUST map the changed behavior, direct dependencies, acceptance criteria, shared-contract impact, and risk to applicable checks; require a recorded justification for omitted or escalated gates; and retain truthful baseline-failure reporting and the four outcome labels.

When gameplay traceability IDs do not apply to a documentation/process-only task, the template MUST allow `N/A` with a reason instead of requiring fabricated gameplay IDs. The template MUST NOT imply that gameplay rule maps need updating for process-only work.

### R5 — Keep specifications and validation instructions applicable

`spec/README.md` and the Designer guidance MUST allow a documentation/process-only specification to state that gameplay categories and irrelevant npm scripts are `Not applicable`, with reasons, and to define directly relevant checks. Package-script validation requirements MUST apply when relevant to the task, not force unrelated full suites.

The Simulator guidance MUST make the existing workflow-specific paragraph that mandates broad npm commands explicitly historical-task-specific; it MUST NOT automatically reactivate those commands for unrelated work. For a current task, normal and rejection/boundary checks MUST be selected from its approved specification and change impact.

The project guidance MUST refer only to validation commands and entrypoints that actually exist. It MUST identify actual `package.json` scripts accurately and MUST NOT invent npm scripts, tools, or dependencies.

### R6 — Synchronize guidance without turning process work into game documentation

The root instructions MUST remain the canonical source, with affected role and supporting documents synchronized consistently. `docs/README.md` §6 MUST add a process-policy synchronization row covering the relevant guidance/template/spec index as applicable, and §9 MUST direct readers to task-appropriate gate selection. The §6 row and related guidance MUST avoid requiring gameplay rule maps or other gameplay documents for a process-only change.

The user request and approved plan define this as documentation/process-only work. No implementation details for this task may be written into `docs/rules/`; no production, game, or test file may be edited.

## UI, state, and edge cases

- **Game UI: Not applicable** — the scope changes repository and agent guidance, not the browser game.
- **Game data/state: Not applicable** — no game state, save data, gameplay command, or rule changes.
- **Workflow/evidence state: Applicable.** Gate selection follows the approved specification and task impact. Each selected gate has an explicit status; raw Simulator evidence and independent Reviewer reasoning remain separately attributable. Fresh evidence for unchanged state may be reused, while changed relevant files or stale evidence require appropriate revalidation.
- **Edge cases:** documentation-only work with no applicable gameplay IDs; a focused guard failure that warrants expanding validation; unrelated baseline failures; missing tools or inaccessible artifacts; changed dirty content at unchanged HEAD; shared-contract changes; an explicit broad acceptance criterion; unchanged fresh evidence; and an existing task-specific Approved specification with its own validation contract. These cases MUST be handled without fabricating IDs, claiming unrun checks passed, weakening high-risk coverage, or retroactively changing unrelated Approved specifications.

## Acceptance criteria and concrete verification cases

| AC | Acceptance condition and concrete case |
|---|---|
| AC1 | Root guidance defines changed-behavior/direct-dependency verification as the default and states the evidence-based triggers for broader suites. **Case:** a focused change with fresh targeted coverage selects only those checks; a shared-contract or explicit-AC case selects the broader relevant gate and records why. |
| AC2 | Root and affected role guidance consistently preserve the core role chain, explicit approval, game-rule authority, actual independent Simulator execution, independent Reviewer reasoning, raw artifacts, and truthful status distinctions. **Cases:** Developer's results alone do not satisfy Simulator evidence; a `NOT-RUN` required scenario is not green; stale evidence triggers revalidation; fresh unchanged evidence does not cause a redundant full-suite rerun. |
| AC3 | Authorization guidance permits declared scoped read-only direct checks without silently granting extra tools, installs, writes, or commits. **Case:** an in-scope direct guard command is permitted; an undeclared broad command, install, edit, or commit remains outside the declaration. |
| AC4 | The task template supports applicable-gate selection, omitted-gate rationale, baseline reporting, and `N/A` plus a reason for inapplicable gameplay IDs. **Cases:** a process-only task records gameplay IDs as `N/A` with reasons and does not fabricate identifiers or update gameplay maps; an explicit AC or relevant failure requires the corresponding gate or documented escalation. |
| AC5 | Designer/spec guidance permits appropriate direct checks and `Not applicable` categories for process-only tasks; Simulator's old broad workflow command list is explicitly limited to its historical task. **Cases:** the historical task retains its own Approved requirements; an unrelated new process task does not inherit them automatically; no nonexistent npm script is prescribed. |
| AC6 | `docs/README.md` §6 includes process-policy synchronization and §9 points to task-appropriate gates without asserting gameplay-map synchronization for process-only work. All scoped guidance is mutually consistent and respects `docs/rules/` as gameplay authority. **Case:** cross-check all linked local paths and policy references in the changed guidance; any unresolved policy contradiction is reported and leaves this spec Draft. |
| AC7 | Focused existing normal and rejection contract checks execute against the actual repository and isolated in-memory rejection fixtures, preserve inputs, and produce deterministic outcomes. **Normal case:** the current on-disk workflow contract passes and benign narrative-only variation is accepted. **Rejection cases:** existing fixtures identify missing role/approval protocol, wrong chain order, missing freshness, incorrect correction-cycle bound, and forbidden role permissions; repeated validation is deterministic and does not mutate supplied fixtures or repository files. These checks do not claim to prove runtime role honesty or external agent registration. |
| AC8 | No files outside the approved guidance scope and this specification are changed; pre-existing dirty edits remain preserved; no commits occur. |

## Affected modules and dependencies

- Canonical policy: `.github/copilot-instructions.md`.
- Role-specific expression: the Orchestrator, Designer, Developer, Simulator, and Reviewer agent instructions listed in Scope. Planner guidance is deliberately unchanged because the approved plan keeps it focused on analysis and targeted validation planning.
- Supporting policy: `.github/authorization-scope.md`, `docs/README.md`, `docs/tasks/00_task_template.md`, and `spec/README.md`.
- Read-only validation dependency: existing direct normal/rejection CLI in `tests/agent-contract.test.ts`, using the existing `tsx` development dependency and in-memory fixtures. Do not change tests or add dependencies/scripts.
- No gameplay, production, UI, data, or test modules are in scope.

## Validation expectations

The repository's actual `package.json` scripts are `npm test`, `npm run typecheck`, `npm run build`, and `npm run test:e2e`, plus development/preview and data generation scripts. `pretest`, `pretypecheck`, `prebuild`, and `pretest:e2e` invoke `generate:domestic-development-params`; this task MUST NOT run them by default because it does not change application code or data. No lint script exists.

For this documentation/process-only task, the required focused executable checks are the existing direct CLI entrypoints (not npm scripts):

- `npx tsx tests/agent-contract.test.ts normal`
- `npx tsx tests/agent-contract.test.ts rejection`

These commands bypass npm lifecycle hooks. Execute both against the resulting repository. The normal case checks the actual on-disk workflow contract; the rejection group uses in-memory fixtures and checks deterministic diagnostics and unchanged inputs. Also perform a targeted consistency and local-link check across the scoped guidance: verify the policy is consistent with the root source, all referenced local paths resolve, and §6/§9 and the task/spec templates agree with the role instructions. Report actual results; a read-only document inspection is not execution evidence for the CLI checks.

Do not run `npm test`, `npm run typecheck`, `npm run build`, or `npm run test:e2e` for this docs-only scope by default. Escalate to an existing package script only if an explicit acceptance criterion requires it, a focused check fails and its diagnosis warrants the broader gate, a direct dependency is implicated, or impact/risk/shared-contract analysis justifies it; record the reason and the script's actual exit/result. Do not add a script or describe an unrun command as passed. This task specifies expected validation; no commands are executed while creating this Draft.

## Unresolved questions or conflicts

None identified in the requirement and approved plan. The currently broad default requirements in shared guidance are the intended subject of this policy change. The old workflow-specific broad-validation paragraph belongs to the historical Approved workflow task and MUST be labeled accordingly, not treated as an unresolved conflict or used to reopen that task's specification. No applicable game-rule or design document defines a validation-gate policy; game-rule authority remains unchanged.
