# Gameplay Rebaseline — baseline and document alignment

Status: Approved

## Request
Implement the approved R5 mission for CAP-01, CAP-05, and CAP-06, including FR-01, FR-02, FR-06, FR-07, AC-01, AC-07, and AC-08. Original request: “重新审视游戏的策划和玩法”; product scope is `spec/gameplay-rebaseline.product.md` R5.

## Scope
Align `docs/design/01_vision.md` §§3.1, 3.2, 4, and 6 to fixed-faction play, including R5's updated victory/defeat terminal product-shape boundary; retire backlog work that only served removed player-person identity while preserving NPC simulation; synchronize player/developer-facing README facts with authoritative world and design content.

## Out of scope
Mechanics implementation, restoring player-person identity or personal ambitions, unrelated backlog cleanup, and product exclusions in R5 §11.

## Key decisions
Keep fixed s196 player-faction control and NPC person/family/succession simulation. Align vision §§3.1, 3.2, 4, and 6 with the approved R5 product, including victory and defeat terminal outcomes. Follow document boundaries and synchronization in `docs/README.md` §§2, 6; `docs/rules/` remains authoritative. Numeric-source migration remains the separate Task 18 scope (R5 D-06). This slice is a prerequisite to all gameplay rule/content and code slices.

## Conflicts
No game-rule conflict identified for this slice. Do not edit unrelated dirty files or alter R5 product content.
