# Gameplay Rebaseline — battle and supply rules/content

Status: Approved

## Request
Implement approved R5 CAP-11, CAP-12, and CAP-13 (FR-13–FR-15 as applicable; AC-15–AC-17), using D-21–D-28.

## Scope
Before code, specify deterministic encounter and siege resolution, battle modifiers, supply and starvation; author and fact-check terrain categories/assignments in the proper content layer; retain D-21–D-28 provenance and `[状态: 推断]` where values are inferred. Synchronize rule tests, action/flow design, rule map, data contract, and architecture as required by `docs/README.md` §6.

## Out of scope
Siege engines, manual battle control, random battle outcomes, active battle skills/skill trees, non-R5 battle expansion, and all §11 exclusions.

## Key decisions
Rules define calculations and reject conditions; content owns terrain assignments; design owns visible battle information; implementation docs own fields/migrations. Historical terrain claims require a checkable source; otherwise mark `[待确认]` and block that content-dependent slice. All D-21–D-28 values remain inferred with their provenance/reason; do not copy existing rule numbers into new rules when a reference suffices.

## Dependencies
After baseline/document alignment. This is the first rule/content slice; world rules/content follows it, then growth rules/content. All three rule/content slices must be approved before battle implementation begins.

## Conflicts
The approved R5 §12/D-36 list is narrower than the exact clauses subsequently authorized by the user. The explicit authorization covers only `docs/rules/04_military.md` §§1, 1.1 and §5.1 single-duel inference, and `docs/rules/03_economy.md` §6. Do not expand beyond those clauses except minimum linked updates required by `docs/README.md` §6; preserve each original conflict source and reason. See the world-rules C-28 authorization record for the other exact authorized clauses.
