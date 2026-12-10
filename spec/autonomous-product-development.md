# Autonomous product development workflow

**Status:** Approved.

## Request

Upgrade the existing Orchestrator, Designer, Developer, and Verifier workflow from isolated task completion to an approved-mission-driven Plan → Design → Develop → Test → Verify → Improve → Repeat process. Bind work to an explicitly approved product revision, retain durable progress, enforce bounded budgets, and report truthful `SUCCESS`, `BLOCKED`, or `PAUSED` outcomes. Preserve Discovery and direct task requests. Add no agents, general framework, or game changes.

## Scope

- Synchronize current root/role guidance, authorization, workflow-contract tests, and operational documentation.
- Use a small typed Node-compatible helper under `src/agentFramework` for operational-state validation, load/save, and workflow decisions; provide CLI/checkpoint usage using existing test conventions.
- Persist `spec/<product>.state.json`; only Designer may persist operational state. Orchestrator retains decision ownership and does not write repository files.
- Preserve the task checklist contract and add a distinct, evidence-based product completion gate.
- Test checkpoint/resume, revision and freshness invalidation, false-success rejection, budgets, and persistence failures.

## Out of scope

No new agents, general-purpose scheduler, background continuation, game rules/code/UI/saves/migrations, dependencies, Orchestrator repository writes, or independent role writes to product state.

## Key decisions

- **Current chain:** Use the current four-role core—Orchestrator → Designer → Developer → Verifier → Orchestrator. `docs/tasks/22_orchestrator_framework_simplification.md` §§2–4 explicitly supersedes historical Simulator/Reviewer chains; old Approved specifications remain historical. No agent is added.
- **Approval and planning:** Product work requires the explicitly referenced current Approved product revision. Legacy direct-task/Discovery processing remains available; entering the machine-approved product route from a legacy approval without content binding requires an explicit migration content hash or user-confirmed revision, never an automatically invented historical hash. The Orchestrator owns mission decisions; Designer supplies technical decomposition and architecture/interface/integration/test design; Developer implements and tests; Verifier independently evaluates evidence.
- **Budgets and outcomes:** Keep the existing per-item limit of two unsuccessful corrections. Persist an invocation process-check budget separately from lifetime history; an explicit session/time/resource pause may be checkpointed before that process budget is exhausted, preserving consumed counters. Exhaustion means `PAUSED`; `BLOCKED` is reserved for a fundamental blocker that cannot be resolved without design reassessment. The CLI budget models process checks only, not host-wide resources; guidance gives Orchestrator a finite role-cycle budget, and each process check has a bounded timeout. Never retry an unchanged failed attempt. An explicitly resolved blocker may continue in the same active invocation; paused work resumes in a later invocation. Checkpoint at workflow boundaries; host timeout or crash cannot guarantee a final checkpoint.
- **Persistence and success:** State records per-action progress and planned/pending required checks as well as completed outcomes, plus applicability and reasons for excluded evidence categories; it does not demand fabricated persistence evidence when persistence does not apply. Success requires fresh passing evidence for every individually planned required check, not merely one passing check in each category, and checks cannot run while blocked or against a changed/unapproved product binding. Attestation freshness also changes when substantive plan, applicability, defect, or acceptance-evidence inputs change. Implementation freshness covers e2e, package/lock, and build/test configuration in addition to existing implementation paths. Required acceptance IDs come from the actual approved product specification, not editable state claims. The helper validates and makes technical workflow decisions; it does not attest semantic correctness or run agents.
- **Authorization:** Verifier's existing edit capability is retained; normalized path authorization permits writes under the task-checklist path prefix, while verification-field-only limits remain role guidance rather than a runtime sandbox. The CLI requires an explicit normalized role on state-mutating entry points and denies non-Designer callers as a role policy; that caller identity is self-declared and is not an authenticated sandbox or protection against adversarial shell access. State destinations are limited to canonical repository-relative `spec/<product>.state.json` paths. Host permission refusals are never bypassed.
- **Approved same-task corrections:** Orchestrator confirmed C24 action/check progress and C26 repository-relative state destinations as original requirements. C02, C20, C25, C27 and the additional gate, preflight, freshness, pause, and process-execution gaps are in approved scope; these edits do not add agents, dependencies, game code, or change the legacy task-checklist contract.
- **Documentation and teaching:** Maintain concrete CLI/checkpoint usage in `spec/README.md` and the operational schema in implementation documentation. Include the concise implementation explainer and three-item maintainer self-check below in this task specification; create no extra documentation file.
- **Conflict resolution:** The historical chain conflict is resolved by the current root contract and task 22; no conflict remains. No gameplay-rule conflict applies.

## Implementation explainer

The helper is a technical checkpoint and gatekeeper, not an autonomous agent: it validates state, budgets, revision/freshness bindings, and evidence structure. The Orchestrator makes workflow decisions, roles do their assigned work, and only the independent Verifier can attest semantic product correctness. Durable checkpoints support recovery at boundaries but cannot promise work survives an abrupt host failure before the next checkpoint.

### Maintainer self-check

1. What outcome is recorded when the durable invocation resource budget is exhausted? **PAUSED**, not BLOCKED.
2. Where do required acceptance IDs come from? **The actual approved product specification**, not product-state claims.
3. Does a technically valid helper result prove semantic correctness or execute an agent? **No.**
