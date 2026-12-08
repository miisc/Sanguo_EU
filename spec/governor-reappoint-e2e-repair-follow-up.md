# Governor reappointment and E2E repair follow-up

**Status: Approved**

## Request

Original request: “现任太守不能再次被任命为同城太守。 再次尝试修复7失败， 记录具体的错误信息”

## Scope

- Resolve the same-city incumbent governor reappointment rule in favor of rejection, atomically and without changing state; retain valid appointment of a different eligible person.
- Repair and verify the six currently failing E2E cases, retain the exact baseline failures recorded below, and investigate and confirm each root cause independently. Preserve each test's semantic behavior and assertions except where an assertion contradicts an authoritative rule. Recheck the previously fixed seventh case and run the complete E2E suite directly.
- Sync the authoritative rule, linked design and implementation tracking documents. Audit all applicable `R-NPC-003` requirements before changing its completion status.

## Out of scope

- Any behavior change beyond the explicit reappointment decision and repairs needed for the recorded E2E failures.
- Changes to content data, save schema, migration behavior, `R-NPC-004` / `21.20`, or `R-IDN-002` / `21.14`.
- Production behavior that makes speed selection resume manually paused time; tests must explicitly resume with Space.
- Editing the historical `spec/npc-offices-person-actions-21-14-20.checklist.json`.

## Key decisions and conflict

- The user explicitly resolves the conflict: an incumbent governor cannot be reappointed governor of the same city. Mark the new rule `[状态: 已确认][来源: 用户明确确认]` in `docs/rules/06_npc.md` §3.1 and use MUST / MUST NOT wording; align it with §8.1 item 2, which already rejects reappointment atomically. No unresolved rule question remains.
- `docs/rules/01_time.md` §7.1 requires a `pause:false` notification to appear in 天下动态, not a blocking event dialog. Correct that contradictory assertion in the first E2E test; this is an assertion correction to the rule, not a weakened requirement. After confirming the blocking event, no event-notice dialog remains; time resumes only if manual pause is not set, and remains paused if it is.
- Under `docs/rules/01_time.md` §3 and §7.3, selecting 1×/3× changes speed but does not resume a manual pause. The affected timer/date tests must explicitly press Space to resume before asserting progression, and must preserve manual pause when set. Do not change production speed-selection behavior to auto-resume.
- Preserve test semantics and all original assertions except a specific assertion that contradicts an authoritative rule. Investigate and confirm each E2E root cause independently; do not assume a shared cause.
- E2E baseline: `npx playwright test --reporter=list` had 42 tests, 36 passed, and these six failures:
  1. `runs at 1x by default, pauses only for event windows, and preserves manual time controls`: expected `第二条事件` in the event notification dialog; the dialog was not found; 5000 ms timeout (`e2e/mvp.spec.ts`, around line 118).
  2. `live 1× and 3× timers advance in a 1:3 ratio and ignore the old 2 key`: the 1× button expected `aria-pressed="true"` but received `false`; 5000 ms timeout (around line 208).
  3. `live 3× matches 1× through monthly governor development and exposes only focus controls`: expected date text `196年 2月 1日`, actual `建安 196年 1月 31日`; 5000 ms timeout (around line 286).
  4. `recruits in Xiangyang and captures adjacent Wancheng through the map workflow`: expected event dialog text `宛城已被刘表攻占。`; no dialog was found; 5000 ms timeout (around line 822).
  5. `saves and restores three independent local slots`: expected the date to differ from `建安 196年 1月 1日`, but it remained unchanged; 5000 ms timeout (around line 911).
  6. `commerce and agriculture upgrades preview immediately, settle next month, and retain cooldown after save/load`: `settled.date` expected `{year:196,month:2,day:1}`, received `{year:196,month:1,day:31}` (around line 1149).
- The prior seventh failure, `centers city action dialogs and pauses until closed without losing speed or manual pause`, was fixed by checking `.action-dialog` rather than `city.locator('form').toHaveCount(0)` (which found 8); its focused run passed. Recheck it in the full suite.

## Required document sync

Follow `docs/README.md` §6: synchronize `docs/rules/06_npc.md` §3.1 and §8.1, `docs/design/04_actions.md` §24, `docs/design/05_flows.md` §21, `docs/implementation/01_architecture.md`, both `R-NPC-003` rows in `docs/implementation/02_rule_map.md` §§1–2, and `docs/tasks/21_remaining_gaps.md` §3 / 21.19. Complete the `R-NPC-003` status change only after verifying every applicable §8 requirement. Preserve `R-NPC-004` / `21.20` as complete, `R-IDN-002` / `21.14` as partial, and the historical checklist unchanged.
