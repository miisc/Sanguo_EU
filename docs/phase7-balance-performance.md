# Phase 7 balance and performance baseline

This baseline deliberately stays inside the existing 196 MVP: Jingzhou and
Yangzhou, the existing five internal factions, Cao Cao as the existing
external power, and save version 2. It adds deterministic scenario fixtures
and measurements, not a new region, faction, victory route, or gameplay
system. The executable support is in
[`src/simulation/phase7.ts`](../src/simulation/phase7.ts), and the assertions
are integrated into [`tests/mvp.test.ts`](../tests/mvp.test.ts).

## Fixed scenarios and balance interpretation

All scenarios use seed `701` and begin from `createMvpState`:

| Scenario | Exercise | Meaningful assertion |
| --- | --- | --- |
| `economy-governance` | Govern Xiangyang, then advance six months | Liu Biao's gold increases, demonstrating governance affects income |
| `supply-attrition` | Start Liu Biao's army with no food, then advance three months | Strength decreases while all numeric values remain finite and non-negative |
| `war-siege` | Declare war, move through the existing road graph, resolve a battle, and siege Shouchun | Liu Biao captures Shouchun after the existing fort threshold |
| `internal-diplomacy` | Liu Biao negotiates a truce with Yuan Shu | The relation is recorded in the existing diplomacy collection |
| `cao-cao-diplomacy` | Liu Biao sends tribute to Cao Cao | Cao Cao's existing external stance becomes `truce` |

The test also compares the economy and attrition outcomes to ensure the
fixtures do not collapse to one homogeneous result. These are directional
balance checks, not claims that the values are historically calibrated. They
are intended to catch regressions such as governance no longer affecting
income, supply no longer causing attrition, or diplomacy/war commands becoming
no-ops.

## Benchmark method and threshold

`runStandard196Benchmark(701, 240)` advances the standard 196-01 scenario for
exactly 240 monthly steps, serializes and deserializes the version-2 MVP state
after every step, and returns the final state and timing. Timing uses
`process.hrtime.bigint()` and reports milliseconds. The test fails directly if
the observed value exceeds the recorded threshold; it does not skip or soften
the performance assertion.

- Required duration: at most **1500 ms**
- Required round trips: **240**
- Required final date: **216-01**
- Required save version: **2**
- Fixed seed: **701**
- Observed local result: **41.987 ms**, 240 round trips, final date 216-01

The threshold is intentionally pragmatic for ordinary developer hardware and
includes JSON save validation on every iteration. It is not a cross-machine
benchmark ranking: CPU load, Node.js version, filesystem state, and background
work can change the observed time. A failure is still actionable because the
test includes both the threshold and measured duration in its assertion.

## Determinism, compatibility, and limitations

The long replay test runs the same 240-month, save-round-tripped sequence
twice with seed `702` and requires deep state equality. Existing version-2
serialization/deserialization remains the compatibility boundary; no version
or public MVP command API changed.

The scenarios cover the current MVP's economy/governance, supply/attrition,
war/siege, internal diplomacy, and Cao Cao external diplomacy. They do not
prove global balance, historical accuracy, player fun, or performance at
future map sizes. Expansion regions, victory routes, and broader systems
remain intentionally outside this Phase 7 baseline.
