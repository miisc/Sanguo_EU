# R-ECO-006 C-21/C-22 remediation

- **Status:** Approved
- **Source request:** Continue the existing R-ECO-006 review by closing its two open checklist gaps, C-21 and C-22, with focused important-flow tests and accurate documentation updates after independent verification. The earlier request prioritized legacy issues and important flows, excluded exhaustive precision/probability/keyboard-input matrices, and explicitly included C-21/C-22.
- **Authority:** `docs/rules/03_economy.md` §1.1, §8, §10; `docs/rules/01_time.md` §5; `docs/implementation/03_data_contract.md` §2.1, §5, §6.3, §6.6; `docs/design/02_ui.md` §5.1; `docs/design/04_actions.md` §36; `docs/design/05_flows.md` §6; `docs/implementation/01_architecture.md` §2.3; current gaps in `docs/tasks/21_remaining_gaps.md` §21.21 and mapping in `docs/implementation/02_rule_map.md` §1.

## Scope

- C-21: verify that monthly automatic development skips an officially appointed but §1.1-ineligible governor without development side effects, and that an unaffordable earlier-by-city-ID investment is skipped while a later eligible, affordable focused city still invests. Both monthly settlements must complete.
- C-22: from the complete player-visible save-slot load entry, reject a save with invalid `developmentFocus`, show failure feedback, and prove that the entire live canonical state is unchanged using independent before/after player save snapshots.
- Preserve C-06 as the pre-handoff Developer evidence checkpoint: after C-01–C-05 are implemented and their focused tests pass, record Developer evidence and pending independent review in `docs/tasks/21_remaining_gaps.md` §21.21 and `docs/implementation/02_rule_map.md` §1.
- After C-01–C-04 are independently verified, synchronize those same records to include the independent C-21/C-22 pass evidence. Keep R-ECO-006 partial and the numeric-source limitation separately recorded.
- If a focused test proves an implementation mismatch, allow only the smallest code correction required by the cited rules; trace any such correction separately in the checklist.

## Out of scope

Gameplay/rule changes; exhaustive decimal, precision, probability-threshold, combination, or special-keyboard-input matrices; unrelated R-SCALE boundaries; broad refactors; unrelated worktree edits; expanding save migration permutations beyond the invalid-focus rejection path; and completing the separate numeric-source work in `docs/tasks/18_document_numeric_sources.md`.

## Key decisions

- Derive investment costs from the authoritative generated parameters sourced by `docs/rules/03_economy.md` §8; do not hardcode gameplay numbers in tests.
- Keep `spec/r-scale-verifier-gate.md` and its checklist as the historical approved scope; this expanded code/test scope is a new task.
- Keep the Developer checkpoint and post-Verifier documentation acceptance as separate, ordered checkpoints; the latter records independent evidence without widening gameplay scope.
- Use focused named tests during development, then `npx tsc --noEmit` if TypeScript changes and one full direct unit/UI suite via `npx tsx tests/run-tests.ts`. Run build/E2E only if production UI code or an E2E flow changes. Record only validation actually run.
- Do not mark all of R-ECO-006 implemented unless verified evidence and remaining documented conditions support that status. The numeric-source issue may remain separate.

## Conflicts and open questions

- The prior timing conflict between the after-verification request and C-06's pre-handoff checkpoint is resolved by retaining C-06 as the Developer checkpoint and adding a separate post-Verifier acceptance item. No conflict with the cited rules or contracts has been identified; no blocking open question.
