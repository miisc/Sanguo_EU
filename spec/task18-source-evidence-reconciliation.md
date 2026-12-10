# Task 18 source-evidence reconciliation

**Status: Approved**

## Request

Original instruction: “你知道怎么做，就去做”. Following the recommendation to audit source evidence first, correct Task 18's ledger without inventing gameplay values.

## Scope

Documentation-only reconciliation of Task 18 §8.2's four `来源阻断` families (#6, #7, #15, #25) and its `待审计` s196 initialization family (#2). Correct evidence mappings, retain unresolved authority decisions explicitly, and synchronize directly linked current count/status facts.

## Out of scope

No code or test changes, numerical/code migration, rules/content value or status changes, save/schema/version changes, new docs outside this spec and checklist, or changes to unrelated Task 18 families. Preserve existing dirty-worktree changes.

## Key decisions

- Preserve the approved inventory method and Task 18 §8.1: an authority clause with no explicit status metadata remains `待确认`; under `docs/README.md` §1.2 it cannot authorize implementation. Thus #15 remains `来源阻断`; its blocker is missing authority-status metadata, not a missing value/source.
- Record historical-event facts already sourced by `content/02_events.md` §1.1, while leaving exact per-bloc support redistribution unresolved. Do not copy runtime deltas into authority documents.
- Document all seven runtime random-event eligibility condition classes as lacking a matching criterion in rules/content; do not alter or adjudicate runtime behavior.
- Separate sourced general/family relation initialization from the unsupported virtual self-relation behavior.
- Map s196 initialization evidence by field and confidence. Keep court rank and initial political-bloc support unresolved, correct the data-contract trace, and keep broader missing entity coverage in family #1.
- Keep current accounting at 25 outstanding families: 20 `待迁移`, 4 `来源阻断`, 1 `待审计`. The 26-family figure is the historical baseline before #22 migrated; architecture §6.3 must distinguish that history from current 25 remaining and correct its stale current-inventory wording. README §3 is already current; rule map §2 must be corrected from its stale count.
- Report the exact unresolved decisions to the user. No rules/request conflict is identified; unsupported decisions remain open rather than being inferred.
