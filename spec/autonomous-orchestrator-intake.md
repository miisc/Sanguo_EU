# Autonomous Orchestrator Intake and Internal Specification Approval

**Status:** Approved.

**Source requirement:** User request: “请改造项目的 AI 工作流，使我日常只需说明期望结果；Orchestrator 应能自行分析、创建并内部批准任务规格，再协调实现、验证和审查。只有遇到真实阻断或关键决策无法判断时才询问我。请按项目现有职责和验证流程完成。” User clarification: routine task-spec review and per-task user approval are not wanted; task breakdown, files, tests, and role selection are agent decisions; ask only about genuine blockers or a critical undecidable choice.

## Scope and authority

Specify the user-facing intake and internal task-spec approval behavior of the existing agent workflow. Preserve the existing role chain, role permissions, game-rule authority, evidence protocol, and two-correction-cycle limit in `.github/copilot-instructions.md` and the Approved `spec/closed-loop-agent-workflow.md`.

The existing Approved workflow specification remains unchanged and is not reopened by this task. This specification is a separate task contract; it does not amend the gameplay slice appended to that file. `docs/rules/` remains authoritative for game behavior. Any conflict with an authoritative rule or the user requirement MUST be reported and resolved before implementation; such a conflict does not change this specification's Approved status.

**Minimum expected implementation/test touchpoints:** `.github/copilot-instructions.md`, `.github/agents/orchestrator.agent.md`, `.github/agents/designer.agent.md`, and the existing contract guard in `tests/agent-contract.ts` / `tests/agent-contract.test.ts`. Other files are out of scope unless the approved implementation demonstrates a necessary, narrowly scoped dependency and obtains a revised spec and renewed approval. Do not edit the existing Approved workflow spec, game code/rules, package scripts, dependencies, or unrelated agent contracts.

## Requirements

### R1 — Outcome-first intake

The Orchestrator MUST treat the user's requested outcome as sufficient task intent and independently determine the analysis needed, task scope/breakdown, affected files, tests, and roles. It MUST NOT ask the user to perform routine planning, select files/tests/agents, or approve each task specification.

The Orchestrator MAY use the Planner only when repository analysis or replanning is needed. It MUST use the Designer for every new or changed specification; unchanged Approved specifications may be used without redesign.

### R2 — Internal specification approval

For each new or changed task specification, the Designer MUST create or revise it as `Draft`. The Orchestrator MUST review the requirement, specification, and applicable authoritative project documents, resolve issues it can decide from those sources, and make the approval decision internally. If approved, it MUST explicitly instruct the Designer to record `Approved`; it MUST NOT seek routine user confirmation. If not approvable, it MUST keep the specification Draft and either revise/replan through the existing roles or identify the actual blocker.

The existing Developer gate remains mandatory: implementation MUST NOT start until the exact specification version is explicitly marked `Approved` by the Designer on Orchestrator instruction. Internal approval MUST NOT bypass the gate, change Designer's spec-only permission, or allow the Orchestrator to edit files.

### R3 — Ask only for genuine blockers or critical undecidable choices

The Orchestrator MUST ask the user only when at least one of the following prevents safe progress:

1. Essential information is missing and cannot be inferred from the request or applicable project documents.
2. Applicable requirements or authoritative sources conflict and the conflict cannot be resolved within their authority order.
3. Multiple materially different choices remain after analysis, no applicable source settles them, and choosing one would change a critical outcome or scope.

Tool/role unavailability that prevents a required workflow step MUST be reported as `BLOCKED`; it is not permission to pretend the step occurred. Ask the user only if their decision can resolve that blocker. A question MUST state the missing decision, why it blocks progress, and concise options when available. Non-blocking ambiguity MUST be resolved using the requirement and existing project conventions, or recorded as an assumption/edge case without a user interruption.

### R4 — Preserve the existing workflow contract

This task MUST NOT change the required chain **Orchestrator → Developer → Simulator → Reviewer → Orchestrator**, actual role invocation and handoff requirements, role tool permissions, `docs/rules/` authority, Approved-only implementation gate, Simulator evidence requirements, Reviewer verdict/evidence requirements, dispositions, or the maximum of two correction cycles. Existing roles MUST continue to own their respective work; the Orchestrator coordinates but does not edit.

## UI, state, and edge cases

- **UI: Not applicable** — this changes agent instructions and their contract checks, not the game browser interface.
- **Game data/state: Not applicable** — no game state, save data, commands, or gameplay rules are changed.
- **Workflow state: Applicable.** New/changed specification follows Draft → Orchestrator's internal explicit approval → Designer records Approved → existing implementation, simulation, review, and disposition chain. Revisions require renewed explicit Orchestrator approval before implementation resumes.
- Edge cases: an unchanged Approved spec versus any changed spec; an inferable ambiguity versus a genuinely blocking one; conflicting authority; a materially different critical choice with no source; unavailable required role/tool; and an attempted Developer start while a spec is Draft or unapproved. None permits routine user approval requests or bypass of existing gates.

## Acceptance criteria and concrete test cases

| AC | Acceptance condition / test case |
|---|---|
| AC1 | Root and Orchestrator instructions consistently state that the user supplies the desired outcome and the Orchestrator independently determines breakdown, files, tests, and role use. **Normal case:** provide an outcome with enough information; Orchestrator proceeds without asking the user for any of those routine decisions. |
| AC2 | Designer instructions require Draft for each new/revised spec and leave the approval decision to the Orchestrator; Orchestrator's internal explicit approval is the only trigger for Designer to mark it Approved. **Cases:** a new Draft gets reviewed and internally approved without user confirmation; an unchanged Approved spec is reused; a revision receives renewed approval; Developer remains blocked on Draft. |
| AC3 | Instructions prohibit routine user approval and define the R3 question threshold. **Cases:** ask when a critical choice has unresolved, materially different outcomes; do not ask for a project-convention-resolvable detail or non-blocking ambiguity; a source conflict or essential missing input is reported as blocking rather than guessed. |
| AC4 | Existing chain, permissions, authority, evidence, and cycle-bound contracts remain intact. **Cases:** validate the actual repository contract normally; isolated rejection fixtures detect missing internal-approval/no-routine-confirmation or blocker criteria; existing role-chain, permission, authority, evidence, and cycle-bound rejection checks continue to pass. Fixtures MUST NOT edit live files, and diagnostics MUST be deterministic and identify the failed contract field. |
| AC5 | In actual workflow use, Orchestrator invokes the existing roles and records their returned results and one existing disposition. It asks the user only for a R3 blocker; unavailable mandatory execution is reported honestly as BLOCKED. No claim of successful execution may substitute for Simulator evidence or the Reviewer verdict. |

## Affected modules and dependencies

- Agent/root instructions and structured workflow-contract blocks in the three touchpoints listed above.
- Existing `tests/agent-contract.ts` validator and `tests/agent-contract.test.ts` registered tests; reuse the current harness and in-memory mutation pattern. No new framework, dependency, runner, or npm script.
- No production modules or game-rule documents are in scope.

## Validation expectations

- `npm test` — run the existing registered suite, including agent contract normal and rejection cases.
- `npm run typecheck` — validate TypeScript changes to the existing guard/tests.
- `npm run build` — run only if implementation changes build-consumed files or a build-specific concern requires it; no build-system change is in scope.
- `npm run test:e2e` — Not applicable: no browser UI or gameplay behavior changes.
- Report actual command results and any existing lifecycle-generated file changes; do not claim an unrun command passed. No lint script is configured.

## Unresolved questions or conflicts

None identified from the reviewed workflow instructions and project document hierarchy. Internal approval is compatible with the existing explicit `Approved` implementation gate; it changes who is asked to confirm (Orchestrator internally rather than the user), not the status gate or role permissions. Any conflict discovered during approval must be reported and resolved before implementation; it does not change this specification's Approved status.
