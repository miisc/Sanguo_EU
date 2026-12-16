# Campaign pacing and siege reports

Status: Approved
Product: `spec/campaign-pacing-siege-report.product.md`, approved revision R2

## Request
The 2026-12-14 request asks to reduce excessive NPC campaigns using plausible limits, simplify siege-result reports, and let the ruler decide whether to continue a siege or withdraw. The approved R2 product expands this into faction campaign limits, supply/reserve/morale constraints, winter costs, city fatigue, concise reports, player key-node choices, and deterministic NPC withdrawal. The user-approved product marker binds the unchanged R2 content.

## Scope
Decompose AC-01–AC-16 into checkable logic, save, UI, and document work. Synchronize rule authority first, then the affected design and implementation documents, typed numeric generation, simulation, complete-app entry points, save migration/validation, and regression tests. Keep simulation pure and use existing architecture and command boundaries. No new city, person, road, terrain, or event catalog data is in scope.

## Out of scope
Hard campaign cooldowns; changes to targeting, victory estimates, diplomacy, base combat/casualty/occupation rules, roads or non-campaign travel; manual encounter retreat; optional report-copy and detailed NPC-withdrawal-reason proposals; unrelated content or numeric migrations.

## Key decisions
- For FR-11, ordinary siege days add **no continue/withdraw decision pause**; the existing player-related siege report acknowledgement pause remains. They do not require a choice.
- Winter adjustments apply equally to player and NPC campaigns; no month-based campaign cooldown is added. Existing per-city monthly and active-action limits remain.
- Keep A-02–A-10 as inferred defaults with their rule-source provenance; R2 approval does not convert them to user-confirmed values.
- Apply the Orchestrator-approved interpretations as within R2: sample origin-city fatigue before this launch's increase, and add +10 only after a committed launch; apply personality adjustments to base departure morale before fatigue and enforce the R2 floor of 40. R2 A-09 daily campaign food means the attacking force's carried/resupply consumption: while in transit, use winter status locked at campaign launch; while besieging, use the siege-entry winter snapshot for attacker siege-day supply. Do not invent defender city food stock or consumption. Defender starvation remains the existing deterministic siege-day rule in `docs/rules/03_economy.md` §6.1 and is not changed by the seasonal multiplier. Lock campaign march-day and initial-food snapshots to launch date; do not recalculate snapshots on season crossing or apply a multiplier outside winter.
- Combine all key-node reasons reached in one daily siege resolution into one choice for that siege; same-round reasons merge only within that siege. R2 does not cap multiple simultaneous player sieges: store one pending decision per siege per resolved round, allow multiple sieges to have pending decisions at once, and surface each through the existing notification/report interaction so every choice is handled before advancing the next day. Do not aggregate unrelated siege choices or silently discard them. Existing ordinary battle-report acknowledgements remain separate pause blockers. Persist consumed keys so the exact round cannot prompt again after load. A setback may trigger in a later distinct round; morale/loss triggers are edge-triggered at the product-defined boundaries; day-10 is one-time. Breach, siege end/relief, or game terminal supersedes and discards a new choice.
- Apply `docs/README.md` §6's synchronization matrix as the audit obligation, not as an audit log. Record actual changed rule→code→test mappings and affected/non-applicable document decisions in `docs/implementation/02_rule_map.md` and C-14 implementation/evidence fields after those changes and evidence exist; do not create a new documentation file.
- Migration invents no prior history: fatigue and recovery progress start at zero; existing campaigns/sieges receive nonwinter snapshots without retroactive costs or delay, an empty consumed-key set, and no pending choice. If NPC withdrawal needs original strength, initialize its evaluation baseline from troops actually present at migration and document it as a new baseline, not historical launch strength.
- Do not change approved product prose. The R2 approval marker is appended separately; its content hash is verified without removing or rewriting existing bytes.

## Conflicts and remaining work
- The original `docs/rules/02_map.md` §3 seasonal-travel conflict was limited by R2 authorization to the winter-launched campaign exception. Existing C-03 Verifier evidence records the synchronized exception; retain its provenance and do not alter roads or other travel.
- The workflow helper's original heading parser did not accept the product's numbered `## 1. Vision` / `## 9. Acceptance criteria` headings. C-01 independently verifies the fix for the exact approved mission and acceptance IDs; the product prose remains unchanged.
- The checklist now contains the original 80 items and 16 appended gap items. Its unchanged executable `ProductPlan` binds the exact R2 mission to ordered M-01–M-06 milestones, work/dependencies, architecture/interface/integration/test decisions, implementation paths, and eight required check IDs across four applicable evidence categories. Durable state is already initialized; the former bootstrap-only restriction is historical, not the current handoff.
- The unchanged R2 approval-record prose still says the hash binding has not been written; this historical sentence was not edited. The appended marker supplies the machine-readable binding.

## Orchestrator task approval

On 2026-12-14, the Orchestrator explicitly approved the Draft task specification and the 90-item checklist: all original C-01–C-80 items and the in-scope C-81–C-90 gap additions. Approval is limited to the currently Approved product revision R2 and does not change the product specification or make a mission-approval decision.

For FR-11, ordinary siege days do not add a continue/withdraw decision pause; the existing player-related battle-report acknowledgement pause remains. At that initial approval boundary, initialization and gameplay were deferred pending C-01. The current resume authorization below supersedes that historical stage restriction without changing the product or checklist semantics.

## Current resume handoff — 2026-12-14

- Orchestrator explicitly confirms C-94–C-96 as approved in-scope omissions under R2 AC-12/AC-13/AC-14. Preserve all 96 items and their semantics: the current checklist records 93 verified and only C-94/C-95/C-96 as gaps.
- Record interrupted RUNNING invocation 3 as a session pause, then explicitly resume through the helper with a new process budget of 24. The new host allowance is at most three Designer→Developer→Verifier→Orchestrator cycles; cycle 1 starts with this handoff. This allowance is separate from process attempts and lifetime history.
- Developer first inspects/preserves the interrupted-work edits and existing named C-94/C-95/C-96 tests, finishes the visible save/load roundtrip, ongoing-siege target exclusion, and step-1 fatigue recovery ordering, then repairs task-caused fixture/type/load-contract regressions using targeted checks. Last recorded full outcomes remain typecheck exit 2, unit/UI exit 1 with 92 failures, and E2E timeout at the helper limit; no reruns are authorized at this Designer boundary.
- After repairs and independent scoped Verifier review, Designer runs each of the existing eight required check IDs once through `run-check`, using direct tool entry points, not npm lifecycle wrappers. No unchanged failed attempt may be repeated. Verifier must then supply all sixteen fresh criterion findings and independent product attestation against final implementation; milestone/action completion and defect resolution require returned evidence. Historical passes and partial findings are not current acceptance.
- Reconcile stale C-05/C-26/C-60/C-75/C-76 defect notes only from their existing direct Verifier evidence. Preserve partial acceptance records without refreshing their fingerprints. No new semantic verification, product approval, checklist edit, or SUCCESS claim is made here; all four evidence categories apply, with no exclusions.
