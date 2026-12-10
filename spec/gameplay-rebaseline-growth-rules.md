# Gameplay Rebaseline — leader growth and faction/city systems

Status: Approved

## Request
Implement approved R5 CAP-14–CAP-18 (FR-16–FR-20; AC-18–AC-22), using D-29–D-33.

## Scope
Before code, define personalities, at-most-one specialties and growth; the bounded technology catalog; faction reputation/stability; facilities, specialty-city assignments; and loyalty/defection. Add the personality/specialty assignments, specialty cities, and facility catalog to the appropriate content files. Verify historical claims; otherwise label `[待确认]`. Sync all linked rule/content/design/implementation documents under `docs/README.md` §6.

## Out of scope
Technology trees, active battle skills, tribute, unrelated character systems, and all §11 exclusions.

## Key decisions
Technology is limited to the two lines and three levels specified by D-30; it is not a tech tree. Keep existing attribute formula structure. New D-29–D-33 values remain `[状态: 推断]` with provenance/reason; content attribution without reliable historical evidence remains `[待确认]`.

## Dependencies
After baseline, battle rules/content, and world rules/content. Battle rules supply D-29 modifier interfaces; world rules supply the revolt contract that stability extends. Growth/city implementation follows completed battle and world implementation.

## Conflicts
No additional existing-rule conflict is resolved by this draft. Before an edit, check its target clause against the exact user-authorized clauses recorded in the world-rules C-28 decision and the authoritative current rules; do not broaden that authorization.
