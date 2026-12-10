# Gameplay Rebaseline — leader growth and faction/city systems implementation

Status: Approved

## Request
Implement approved R5 CAP-14–CAP-18 after the growth rules/content slice is approved.

## Scope
Implement person traits/specialties/growth, bounded research, faction reputation/stability, facilities/specialties, loyalty and defection; deterministic UI feedback, save/migrations, tests, and §6 document synchronization.

## Out of scope
Any unapproved or `[待确认]` gameplay value; technology trees; tribute; unrelated character systems; all §11 exclusions.

## Key decisions
Keep rules and content authoritative; preserve pure simulation/UI separation and reducer/save contracts. Implement only D-29–D-33 as approved by the rule/content task; technology is a fixed catalog, not a tree.

## Dependencies
Requires baseline, all approved rule/content slices, completed battle implementation, and completed world implementation. It is the final implementation slice.

## Conflicts
Depends on approved growth rules/content. Do not infer new parameters or assign historical claims without evidence; no code may consume D-29–D-33 values before their rule/content authority is approved.
