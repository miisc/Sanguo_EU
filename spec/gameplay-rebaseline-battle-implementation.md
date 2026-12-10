# Gameplay Rebaseline — battle foundations implementation

Status: Approved

## Request
Implement approved R5 CAP-11–CAP-13 after the battle rule/content slice is approved.

## Scope
Implement deterministic encounters, daily sieges, battle factors and reports, supply/starvation, new persisted state and migrations, pre-battle previews, battle/siege UI feedback, and required design/implementation document synchronization.

## Out of scope
Any rule/content value not yet authoritative; implementation before rule/content approval; siege engines, manual battle control, random outcomes, and §11 exclusions.

## Key decisions
Keep pure simulation in `src/simulation/`, presentation in `src/`, and saves deterministic. Use existing command/reducer, battle-report, save/load, and full-app UI test boundaries; update architecture, rule map, and data contract for every new state field and migration.

## Dependencies
Requires baseline and all three approved rule/content slices; it is the first implementation slice. World implementation follows this slice; growth implementation follows world implementation.

## Conflicts
Do not implement any value until its rule/content authority is approved. Rule edits are limited to the exact user-authorized clauses recorded in the battle- and world-rules specs; do not expand beyond those clauses.
