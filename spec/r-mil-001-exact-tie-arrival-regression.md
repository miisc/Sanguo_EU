# R-MIL-001 exact tie at battle arrival regression

- **Status:** Approved
- **Source request:** Continue the narrowly scoped, test-only regression for the exact `attackPower == defensePower` tie on real battle arrival through `applyLiubiao196Command` and `advance-day`. Assert the equality in the battle report, `won: true`, target ownership, and survivor consequences. Synchronize the direct rule map and the existing `21.21` audit record, then perform a cross-document consistency check. Do not change production code unless the test demonstrates a conflict; if it does, stop and report rather than fix it.
- **Authority and target:** `docs/rules/04_military.md` §§3, 5, 7; currently unverified under AC-MIL-001 in `spec/rule-coverage-audit-21-21.md` §4 and `docs/tasks/21_remaining_gaps.md` §7.

## Scope

Add a regression test in `tests/liubiao196.test.ts` that sends a legal campaign through the public `applyLiubiao196Command` path and resolves the actual final-day arrival through `advance-day`. Use stable scenario ID `R-MIL-001-TIE-ARRIVAL-01`. The scenario must produce exact equality in the report and leave both attacking survivors and defending survivors to verify their respective post-battle consequences. The checklist names each assertion separately. C-07 is limited to this exact-tie arrival scenario and applies the §5.2 evacuation branches; this revision removes a discovered over-broad conflict and does not expand the exact-tie scope.

Update only the direct R-MIL-001 test-coverage note in `docs/implementation/02_rule_map.md` if the test passes; keep the rule's overall coverage status and all remaining unverified scope unchanged. Add the corresponding R-MIL-001 audit record to `docs/tasks/21_remaining_gaps.md` §7 without creating a new tracker. Perform a consistency check across those records and `docs/tasks/16_campaign_composition_snapshot.md`; change the latter only if a contradiction is found.

If the test demonstrates behavior conflicting with the cited rules, stop and report the evidence; do not modify production behavior or weaken the test.

## Out of scope

Production changes; route or map behavior; casualty-allocation rules beyond observing the survivors needed for this tie scenario; eligibility and rejection matrices; UI/E2E; save schema or migration; rule changes; and other R-MIL-001 coverage.

## Key decisions and conflicts

- This is a regression test for one boundary case, not a claim that R-MIL-001 is fully verified; the C-07 wording revision removes a discovered conflict with the authoritative evacuation rule and does not change that rule or expand coverage beyond exact-tie arrival.
- The target ownership and troop outcomes are checked only as required consequences of the tied battle's winning result.
- The rule map and `21.21` audit record must continue to say `R-MIL-001` is `待实现` and the whole rule remains unverified; this slice records only the exact-tie evidence.
- No new tracker is created. `docs/tasks/16_campaign_composition_snapshot.md` is not changed unless the consistency check finds a contradiction.
- The prior C-07 phrase “不得转移到任何其他城市” was an over-broad conflict with `docs/rules/04_military.md` §5.2. This revision removes that conflict, does not change the rule, and does not expand the exact-tie-only scope. If actual behavior conflicts with the cited rules, the stop-and-report instruction above applies.

## Acceptance matrix

| Checklist item | Acceptance result |
|---|---|
| C-08 | The direct `R-MIL-001` row in `docs/implementation/02_rule_map.md` names the regression and only this exact-tie slice, while its status stays `待实现` and broader unverified scope stays recorded. |
| C-09 | `docs/tasks/21_remaining_gaps.md` §7 records the exact-tie audit evidence under the existing `R-MIL-001` audit, while the whole rule remains unverified and no new tracker is introduced. |
| C-10 | The rule map, §7 audit record, and `docs/tasks/16_campaign_composition_snapshot.md` are checked for consistency; no contradiction causes a change to task 16, and the statuses remain `待实现` / whole rule unverified. |
