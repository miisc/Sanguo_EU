# Gameplay Rebaseline — objectives, NPC/world diplomacy, and revolt implementation

Status: Approved

## Request
Implement approved R5 CAP-02–CAP-10 and CAP-19 after the world rules/content slice is approved.

## Scope
Implement victory and stage-goal progression; NPC proposals and intelligence-bounded strategy; war records, peace and vassal terms; ally participation; revolt event execution; complete visible entries/feedback; save/migration coverage; and §6 document synchronization.

## Out of scope
Behavior whose rule conflicts remain unauthorized; battle foundations before their task; tribute, NPC espionage, tutorial, annual summary, map theme view, and other §11 exclusions.

## Key decisions
Use the fixed player faction, existing pause/notice/world-log conventions, deterministic NPC decisions, existing treaty/cooldown and save contracts, and complete-app UI entry points. Invalid player submissions leave canonical state unchanged; terminal states remain saveable/loadable and non-advancing.

## Dependencies
Requires baseline, all approved rule/content slices, and completed battle implementation. It is the second implementation slice; growth implementation follows it.

## Conflicts
No authorization blocker remains for the exact clauses listed in the world-rules C-28 record. Do not modify any other clause in `docs/rules/05_diplomacy.md`, `docs/rules/06_npc.md`, or any other document beyond the enumerated user authorization.
