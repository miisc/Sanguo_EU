# Infer blocked numeric families

**Status: Approved**

## Request

Latest instruction: “根据常识和参照游戏推断，不要问我。” Continue Task 18's P1 numeric-source migration for only families #15 and #25.

## Scope

Mark the already rule-sourced emergency recruitment cap and relation defaults as `[状态: 推断]` with their independent grounds; define virtual self-relation as the scale maximum while preserving its virtual, non-persisted nature. Migrate only these families into typed generated data and make runtime consume it. Update Task 18, README §3, and linked implementation tracking; inspect action/flow references and synchronize only as required. Preserve all unrelated dirty-worktree changes.

## Out of scope

Do not change existing sourced values or formulas, any other Task 18 family, runtime behavior beyond sourcing these values, UI flow, save/schema/version, or unrelated document. Keep #6 per-bloc historical support, #7 undocumented event conditions, and #2 s196 court rank/initial bloc support `待确认`; do not ask the user or infer them. Do not reintroduce the identity-action generator, generated module, or package hook contractually absent under C-78.

## Key decisions and conflicts

- #15's existing rule formula remains unchanged; its inferred status is grounded in `rules/06_npc.md` §§2, 5, the authority/inference hierarchy in `docs/README.md` §§1–1.2, and the request.
- #25's general default is inferred as the neutral midpoint of its rule-defined scale. Family/adoption/birth defaults are inferred from the family-bond semantics in `rules/08_character.md` §§9–10 and the qualitative project reference in `docs/design/01_vision.md` §§3.2–3.3; no reference game is claimed as the exact numeric source. Virtual self-relation is inferred from the scale maximum and identity semantics and remains virtual/non-persisted.
- Migrate only #15 and #25. Expected outstanding inventory: 23 = 20 `待迁移` + 2 `来源阻断` (#6, #7) + 1 `待审计` (#2); #22 stays migrated.
- No conflict with an authoritative rule is identified: sourced values/formula remain unchanged, and the self relation is newly documented as an inference rather than as an implementation observation.
