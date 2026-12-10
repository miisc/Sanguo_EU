# Numeric-source migration inventory

**Status: Approved**

## Request

Original request: “制作迁移清单” (make a migration checklist). The user agreed to two phases: first inventory current numeric sources against authoritative documents; then migrate only values whose source/status is supported. Code values are observations, never authoritative proof. The inventory must support a defensible count of remaining bounded migration slices.

## Scope

Documentation-only audit and inventory in the existing `docs/tasks/18_document_numeric_sources.md`. Audit current runtime, UI, content initializers, and event-catalog consumers against the authority hierarchy in `docs/README.md` §1 and §4, plus current Task 18, implementation tracking, and relevant design references. Cross-check every active-consumer category and known path in Task 18 §4 against the current source tree, and include newly found current files. Use design only to identify intended UI/consumer references, never as numeric authority. For every numeric-source family, record its authoritative document location and authority status (`已确认` / `推断` / `待确认`) per parameter when statuses differ within the family, a conservative family-level authority-readiness summary, migration status (`已迁移` / `待迁移` / `来源阻断` / `待审计`), current code consumers, dependencies, and any save/schema/migration effect or explicit none. For every outstanding scalar parameter, also record the observed current code value and code location as an implementation observation, then compare it with its rules/content authority or record the discrepancy/unresolved mapping. For large entity/content datasets, inventory the parameter fields/data blocks and record discrepancies/exceptions without duplicating entire datasets.

Verify, rather than assume exhaustive, the families already named by Task 18 and implementation tracking: world/scenario initial data; event catalog; health/disease parameters; non-civic economic parameters and civic/welfare parameters; ambition parameters/rewards; training parameters; the rule-governed dynamic-notice display duration; recall loss; and UI-repeated domain formulas. Split event month, weight, and effect into separate inventory rows/count units when their authoritative source domains are independent; likewise split distinct economic source domains discovered by audit into separate rows/count units. Record any additional current family found in the audit. Preserve domestic commerce/agriculture, diplomacy, identity-action parameters, and fortification as migrated and exclude them from the remaining-slice count.

## Out of scope

- No runtime implementation, numerical migration, gameplay change, save migration, or rule/content value change.
- No new `docs/` file. Do not claim Task 18 complete.
- Do not use code values to establish authority, change an authority status, or backfill rules/content. Do not label inferred values confirmed.
- Do not expand into unrelated rule-coverage or UI work. Record only direct tracking synchronization required by `docs/README.md` §6.

## Key decisions

- Keep authority status separate from migration status: an inferred value can be migrated as an inference without becoming confirmed; a pending/unsupported source remains blocked rather than being filled from code.
- Use `已迁移` only when the runtime consumes authoritative document-backed/generated data; use `待迁移` when the source/status supports planning a migration; use `来源阻断` when an unresolved authority status/source prevents it; and use `待审计` when the active consumers, family boundary, or authority mapping is not yet established.
- The count unit is one independently migratable numeric-source family with a coherent authoritative-source domain and consumer/generation contract, not one scalar parameter. Split independently owned source domains; do not double-count aliases, shared player/NPC consumers, or UI duplicate formulas (record those under their owning family). When parameters within a family have mixed authority statuses, record status per parameter and summarize family-level authority readiness conservatively: any `待确认` parameter makes the summary `待确认`; otherwise any `推断` parameter makes it `推断`; only an all-`已确认` family summarizes as `已确认`. Keep this authority summary separate from migration status. Count each outstanding, source-blocked, or audit-needed family once; exclude migrated families, historical/non-runtime code, pure layout/format/algorithm constants, and non-domain presentation dimensions. Rule-governed behavior/display durations remain in scope. Report the total and status subtotals with the family names and grouping rationale so the sum is reproducible.
- Treat save effects as an audit field, not authorization to change schemas. When the audit cannot establish an authority location or status, document the gap and dependency conservatively.
- Update Task 18 as the inventory ledger. Synchronize implementation tracking only where the audit changes a directly linked current-fact/status/consumer record under `docs/README.md` §6; do not update the README index as if a migration slice had landed.

## Conflicts and open questions

No conflict with the rules authority is identified. Scope ambiguity: exact family boundaries and the final remaining-slice count are not established by existing tracking alone; the conservative grouping rule above resolves this during the audit. No gameplay decision is requested.
