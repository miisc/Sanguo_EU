import {
  applyMvpCommand,
  createMvpState,
  deserializeMvpState,
  resolveBattle,
  serializeMvpState,
  type MvpState
} from './mvp';

export const PHASE7_BENCHMARK_MONTHS = 240;
export const PHASE7_BENCHMARK_THRESHOLD_MS = 1500;

export type Phase7ScenarioId =
  | 'economy-governance'
  | 'supply-attrition'
  | 'war-siege'
  | 'internal-diplomacy'
  | 'cao-cao-diplomacy';

export type Phase7ScenarioResult = Readonly<{
  id: Phase7ScenarioId;
  initial: MvpState;
  final: MvpState;
}>;

export type Standard196BenchmarkResult = Readonly<{
  final: MvpState;
  roundTrips: number;
  elapsedMs: number;
}>;

function command(state: MvpState, action: Parameters<typeof applyMvpCommand>[1]): MvpState {
  return applyMvpCommand(state, action);
}

function runWarSiege(seed: number): Phase7ScenarioResult {
  const base = createMvpState(seed);
  const initial = {
    ...base,
    armies: base.armies.map((army) => army.id === 'liu-biao-army'
      ? { ...army, strength: 140, food: 40 }
      : army)
  };
  let state = command(initial, { type: 'declare-war', factionId: 'liu-biao', targetFactionId: 'yuan-shu' });
  state = command(state, { type: 'move-army', armyId: 'liu-biao-army', toCityId: 'xinye' });
  state = command(state, { type: 'move-army', armyId: 'liu-biao-army', toCityId: 'shouchun' });
  state = command(state, { type: 'move-army', armyId: 'yuan-shu-army', toCityId: 'hefei' });
  state = resolveBattle(state, 'liu-biao-army', 'yuan-shu-army');
  for (let index = 0; index < 6; index += 1) {
    state = command(state, { type: 'siege', armyId: 'liu-biao-army', cityId: 'shouchun' });
  }
  return { id: 'war-siege', initial, final: state };
}

export function runPhase7Scenario(id: Phase7ScenarioId, seed: number): Phase7ScenarioResult {
  const initial = createMvpState(seed);
  let state = initial;
  if (id === 'economy-governance') {
    state = command(state, { type: 'govern', factionId: 'liu-biao', cityId: 'xiangyang', amount: 10 });
    for (let index = 0; index < 6; index += 1) state = command(state, { type: 'advance-month' });
  } else if (id === 'supply-attrition') {
    state = { ...state, armies: state.armies.map((army) => army.id === 'liu-biao-army' ? { ...army, food: 0 } : army) };
    for (let index = 0; index < 3; index += 1) state = command(state, { type: 'advance-month' });
  } else if (id === 'war-siege') {
    return runWarSiege(seed);
  } else if (id === 'internal-diplomacy') {
    state = command(state, { type: 'diplomacy', factionId: 'liu-biao', targetFactionId: 'yuan-shu', action: 'truce' });
  } else {
    state = command(state, { type: 'external-diplomacy', factionId: 'liu-biao', externalId: 'cao-cao', action: 'tribute' });
  }
  return { id, initial, final: state };
}

export function runStandard196Benchmark(seed: number, months: number): Standard196BenchmarkResult {
  if (!Number.isInteger(months) || months < 1) throw new Error('Phase 7 benchmark months must be a positive integer');
  const started = process.hrtime.bigint();
  let state = createMvpState(seed);
  let roundTrips = 0;
  for (let index = 0; index < months; index += 1) {
    state = command(state, { type: 'advance-month' });
    state = deserializeMvpState(serializeMvpState(state));
    roundTrips += 1;
  }
  const elapsedMs = Number(process.hrtime.bigint() - started) / 1_000_000;
  return { final: state, roundTrips, elapsedMs };
}
