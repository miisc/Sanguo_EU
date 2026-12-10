# Reconcile scenario backlog and migrate fortification parameters

**Status: Approved**

## Request

Original request: “先处理的文档冲突，再推进 P1 数值来源迁移。”

The Orchestrator's scope decision is that the current product opens only with fixed `s196`; scenario selection is not offered, and `s200` / `s208` are reference-only. Reconcile backlog and downstream discrepancy statements with that target, then define the first bounded, non-gameplay-changing vertical slice for P1 numeric-source migration.

`21.12` is the `docs/tasks/21_remaining_gaps.md` backlog item titled “多剧本、多人物开局及存读档”; under the approved fixed-`s196` product scope it is deferred, not a feature claim that `s200` or `s208` is playable.

## Scope

- Reword the active `21.12` backlog entry as deferred/out of current scope and update only explicit active prerequisite references to it. Preserve and annotate historical audit text; do not alter unrelated identity, event, or ambition gaps.
- Before migration implementation, extend authorization handling to support an exact repository-root `package.json` rule while preserving existing `*` and directory-prefix behavior. Update `.github/authorization-scope.md` to grant the Developer task-scoped write access to `scripts/` and only the exact root `package.json`, and add regression coverage for allowed and denied matching paths. This permission change is authorized by the user's follow-ups; no other permission scope is expanded.
- After that reconciliation, migrate only the fortification parameter family from its existing authoritative clauses in `docs/rules/03_economy.md` §8 to typed generated data used by the current simulation and UI.
- Extend the existing `scripts/generate-domestic-development-params.ts` generation path, `src/simulation/generated/domesticDevelopmentParams.ts` module, and their existing tests; do not add a second fortification-specific generator script or npm script.
- Treat this as a source-only migration: no gameplay, save, UI behavior, rule, content, or design changes. Run existing fortification regression coverage rather than adding new gameplay scenarios.
- Synchronize only task and implementation records required by `docs/README.md` §6.

## Out of scope

- Changing `docs/rules/`, `docs/design/`, or `docs/content/`; adding scenario selection or implementing `s200` / `s208`.
- Migrating any other parameter family, changing rule values or gameplay, changing save format/migrations, adding new fortification gameplay assertions, or claiming all of task 18 is complete.
- Adding external tooling, a separate tooling framework, a second fortification-specific generator script, a new npm script, or a general-purpose formula evaluator.
- Editing `.github/authorization-scope.md` before this revised specification is approved; the authorized permission change is a prerequisite checklist item, not permission for the Designer to modify that file now.

## Key decisions and conflicts

- Follow the Orchestrator's fixed-`s196` scope decision; the discrepancy is between the backlog's active `21.12` framing and the authoritative current product target, not a request to change gameplay rules.
- Complete the documentation reconciliation before any fortification migration work.
- The user's explicit permission authorization is limited to adding Developer write access for `scripts/` and exact root `package.json` in `.github/authorization-scope.md`; record and complete this permission change before C-04–C-08 implementation.
- Authorization matching must distinguish exact-file rules from directory-prefix rules: Developer write to root `package.json` is allowed, but `package.json.lock` and nested lookalike paths are denied; existing `scripts/` prefix access remains directory-scoped. Add the regression to the existing authorization test suite.
- A bounded, exact-clause reader is feasible without editing rules: use the existing repository generation path, read only the authoritative fortification clauses in `docs/rules/03_economy.md` §8, extract their integer parameters with fixed clause patterns, and emit typed generated data. Require each clause exactly once and check repeated values within a clause for agreement; missing, duplicate, malformed, or ambiguous matches fail explicitly. Do not evaluate formulas or accept fallback literals.
- The user has explicitly authorized a task-scoped Developer permission update for `scripts/` and the exact repository-root `package.json` in `.github/authorization-scope.md`; include both paths in that authorization even if no `package.json` edit is ultimately needed. Prefer the existing generation entrypoint and add no npm script.
- Generated output is not edited by hand. Prove the existing simulation and UI consumers use the generated object, then run one focused existing fortification regression command covering current TC-1–TC-10 and the existing UI assertions.
- Do not change fortification behavior, save state, or rule/content/design authority. Record only this narrow slice; task 18 remains open.
- No unresolved scope or authority conflict is identified under the supplied Orchestrator decision.
