# Gameplay Rebaseline — objectives, diplomacy, NPC pressure, revolt, and vassals

Status: Approved

## Request
Implement approved R5 CAP-02–CAP-10 and CAP-19 (FR-03–FR-12, FR-21; AC-02–AC-14, AC-23), using D-03, D-08–D-20, and D-34.

## Scope
Specify victory/terminal states, active NPC diplomacy and intelligence-bounded military planning, stage goals, war reasons and peace terms, revolt rules/content, ally participation, and vassal relations. Add revolt event entries to `docs/content/02_events.md`; fact-check any historical framing or mark it `[待确认]`. Sync the relevant rules, content, design, action/flow, implementation, and task-tracking documents under `docs/README.md` §6.

## Out of scope
Battle foundations from the battle slice; leader growth/technology/facilities/loyalty from the growth slice; tribute; NPC espionage; new campaign/scenario selection; all §11 exclusions.

## Key decisions
Reuse existing treaty, cooldown, intelligence, RNG, pause, and terminal-state contracts wherever R5 says to. Stage goals remain faction-level and do not award rewards or replace victory. Vassalage excludes tribute. D-12–D-20 and D-34 remain inferred with provenance/reason; do not duplicate values already authoritative in rules.

## Dependencies
After baseline and battle rules/content; before growth rules/content. This order lets the world clauses refer to the approved battle/war contract and lets growth rules integrate with the revolt/stability contract. All rule/content slices precede every implementation slice.

## Conflicts
R5 §12/D-36 lists a narrower subset than the exact clauses in the original user request. The user's explicit authorization in this task continuation resolves that discrepancy only for the precise clauses recorded in checklist C-28, including NPC-initiated proposals and the specified NPC-strategy clauses. This is not a change to the approved R5 text and grants no authority beyond that exact list; the discrepancy is recorded, not an unresolved blocker.
