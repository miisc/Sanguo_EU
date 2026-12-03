# R-SCALE boundary inventory and Verifier gate review

- **Status:** Approved (revision 2)
- **Source request:** “R-SCALE 哪些边界没验证；有些规则还写着等 Simulator 验证，改成用verifier验证。”
- **Basis:** `.github/copilot-instructions.md`「多 Agent 工作流」；`spec/README.md`「Checklist format」；`docs/README.md` §2、§6；`docs/rules/00_scale.md` §1–§5；`docs/rules/01_time.md` §3、§7；`docs/rules/03_economy.md` §8、§10；`docs/implementation/02_rule_map.md` §0–§1；`docs/tasks/21_remaining_gaps.md` §21.21.

## Scope

- Preserve the R-SCALE boundary inventory from `docs/tasks/21_remaining_gaps.md` §21.21, including its cited consumer rules, evidence and known unverified categories. Keep `R-SCALE-001` coverage status unchanged.
- Keep the active Verifier gates for `R-TIME-002` and `R-ECO-006`. For `R-TIME-002`, limit acceptance to `docs/rules/01_time.md` §3: live 1×/3× controls, the 1:3 cadence, absence of the old 2× option, and comparison of actual results at the same-day endpoint. State exactly which state fields/scenario the existing comparison covers; do not generalize it into proof for every state or scenario.
- Add a documentation-only handoff in the updated §21.21 record for the Verifier’s pause observations: the **prior approved** `C-15` and `C-31`–`C-33` findings concern §7 / `R-TIME-005`, not `R-TIME-002` §3. Record that they remain unverified and may indicate a rule conflict, pending a separate approved task. This task authorizes no code or test-behavior change. Do not update the `R-TIME-005` mapping status.
- Preserve `R-ECO-006` verification scope and all R-SCALE boundary categories. Keep the C-34 citation correction gap in scope.
- Preserve historical workflow records and contemporaneous Simulator references; revise only active gate wording and current follow-up actions for the scoped records. Do not globally replace historical role references.

## Out of scope

- No change to gameplay rules, code, tests, test behavior, save format, migration, or rule status other than an evidence-supported status decision for `R-TIME-002` / `R-ECO-006` under the active Verifier gates.
- No pause, notification, or dialog behavior from §7 is an `R-TIME-002` acceptance criterion. Do not present an out-of-scope observation or an E2E failure as successful completion.
- No change to `R-TIME-005` mapping status, other rule statuses, R-SCALE categories, historical audit conclusions, or agent/workflow policy.

## Key decisions

- `R-SCALE-001` remains “部分实现”; inventory entries must distinguish tested examples from unverified boundaries and must not invent additional boundaries.
- `R-TIME-002` conclusions rely on the current live path and actual §3 assertions, not legacy `timeController.ts`. A date/frequency-only comparison is not full-state equality. The known monthly-development E2E comparison is evidence only for its same-day endpoint and the state object it compares.
- Pause, `pause:false` notification blocking, and dialog pause/restore observations remain findings to hand off as §7 / `R-TIME-005`; they are not passed, resolved, or silently attributed to §3. Whether they conflict with the rules remains open for a separate approved task.
- Keep the existing `R-ECO-006` cases and evidence limits. State migration for either rule depends on the active Verifier evidence, not merely replacing “Simulator” with “Verifier.”
- Preserve the historical 2026-11-25 audit and 2026-11-28 refresh as historical workflow records; update only current gate instructions and the specified 2026-12-03 follow-up.

## Conflicts and open questions

- No conflict between the original request and the scoped §3 acceptance has been identified. Verifier observations suggest a possible implementation/rule conflict under §7; this task neither adjudicates nor changes it. The Orchestrator must approve this revised scope before implementation.
- Open for the separate task: reconcile the §7 manual-pause/speed-selection behavior and the blocking behavior of a `pause:false` event against the authoritative rules. Until then, these remain unverified observations, not passes.
