import assert from 'node:assert/strict';
import {
  applyMvpCommand,
  createMvpState,
  deserializeMvpState,
  getFactionStatus,
  getGameOutcome,
  getCityIncome,
  getLegalMoves,
  resolveBattle,
  serializeMvpState,
  type MvpState
} from '../src/simulation/mvp';
import {
  PHASE7_BENCHMARK_MONTHS,
  PHASE7_BENCHMARK_THRESHOLD_MS,
  runPhase7Scenario,
  runStandard196Benchmark,
  type Phase7ScenarioId
} from '../src/simulation/phase7';
import { test } from './test-harness';

function assertFiniteNonNegativeState(state: MvpState) {
  const visit = (value: unknown, path: string): void => {
    if (typeof value === 'number') {
      assert.ok(Number.isFinite(value) && value >= 0, `${path} must be finite and non-negative`);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => visit(item, `${path}[${index}]`));
      return;
    }
    if (value && typeof value === 'object') {
      Object.entries(value).forEach(([key, item]) => visit(item, `${path}.${key}`));
    }
  };
  visit(state, 'state');
}

function relationBetween(state: MvpState, a: string, b: string): number {
  const found = state.relations.find((item) => (item.a === a && item.b === b) || (item.a === b && item.b === a));
  return found ? found.value : 50;
}

test('historical 196 start validates the bounded factions and map', () => {
  const state = createMvpState(7);
  assert.deepEqual(state.date, { year: 196, month: 1 });
  assert.deepEqual(state.factions.map((faction) => faction.id), ['liu-biao', 'yuan-shu', 'sun-ce', 'liu-yao', 'wang-lang']);
  assert.equal(state.factions.some((faction) => faction.id === 'cao-cao'), false);
  assert.ok(state.provenance.length > 0);
  assert.ok(state.map.cities.length >= 10);
  assert.ok(state.map.roads.every((road) => state.map.cities.some((city) => city.id === road.from) && state.map.cities.some((city) => city.id === road.to)));
});

test('non-player factions take deterministic strategic actions each month', () => {
  const state = createMvpState(7);
  const advanced = applyMvpCommand(state, { type: 'advance-month' });
  const repeated = applyMvpCommand(createMvpState(7), { type: 'advance-month' });

  assert.deepEqual(advanced, repeated);
  assert.ok(advanced.wars.length > 0);
  assert.ok(advanced.armies.length > state.armies.length);
  assert.ok(advanced.log.some((entry) => entry.includes('War declared')));
  assert.ok(advanced.log.some((entry) => entry.includes('moved to') || entry.includes('captured')));
  assert.ok(advanced.log.some((entry) => entry.includes('governance') || entry.includes('accepted')));
});

test('starts Liu Biao with a full officer roster in Xiangyang', () => {
  const state = createMvpState(7);
  const xiangyangOfficers = state.persons.filter((person) => person.factionId === 'liu-biao' && person.cityId === 'xiangyang');

  assert.ok(xiangyangOfficers.length >= 10);
  assert.ok(xiangyangOfficers.some((person) => person.name === '蔡瑁'));
  assert.ok(xiangyangOfficers.some((person) => person.name === '马良'));
});

test('moves a Liu Biao officer between friendly cities', () => {
  const state = createMvpState(7);
  const moved = applyMvpCommand(state, { type: 'move-officer', factionId: 'liu-biao', officerId: 'kuai-yue', toCityId: 'jiangling' });

  assert.equal(moved.persons.find((person) => person.id === 'kuai-yue')?.cityId, 'jiangling');
  assert.ok(moved.log.some((entry) => entry.includes('蒯越 调任至江陵')));
  assert.throws(() => applyMvpCommand(state, { type: 'move-officer', factionId: 'liu-biao', officerId: 'kuai-yue', toCityId: 'shouchun' }), /not owned/);
});

test('movement enforces ownership, graph connectivity, land/water type, and supply', () => {
  const state = createMvpState(7);
  const legal = getLegalMoves(state, 'liu-biao-army');
  assert.ok(legal.some((move) => move.to === 'jiangling'));
  assert.throws(() => applyMvpCommand(state, { type: 'move-army', armyId: 'liu-biao-army', toCityId: 'shouchun' }), /not connected|not owned|water/);
  const starving = { ...state, armies: state.armies.map((army) => army.id === 'liu-biao-army' ? { ...army, food: 0 } : army) };
  const advanced = applyMvpCommand(starving, { type: 'advance-month' });
  assert.ok(advanced.armies.find((army) => army.id === 'liu-biao-army')!.strength < 100);
});

test('diplomacy reports success and explicit failure', () => {
  const state = createMvpState(7);
  const allied = applyMvpCommand(state, { type: 'diplomacy', factionId: 'liu-biao', targetFactionId: 'yuan-shu', action: 'truce' });
  assert.ok(allied.diplomacy.some((item) => item.from === 'liu-biao' && item.to === 'yuan-shu' && item.kind === 'truce'));
  assert.throws(() => applyMvpCommand(state, { type: 'diplomacy', factionId: 'liu-biao', targetFactionId: 'sun-ce', action: 'alliance' }), /legitimacy|already at war|insufficient/);
});

test('battle, siege, retreat and peace are deterministic', () => {
  const state = applyMvpCommand(applyMvpCommand(createMvpState(7), { type: 'declare-war', factionId: 'liu-biao', targetFactionId: 'yuan-shu' }), { type: 'move-army', armyId: 'liu-biao-army', toCityId: 'xinye' });
  const battle = resolveBattle(state, 'liu-biao-army', 'yuan-shu-army');
  assert.deepEqual(battle, resolveBattle(state, 'liu-biao-army', 'yuan-shu-army'));
  assert.ok(battle.log.some((entry) => /battle|retreat|siege/i.test(entry)));
  const war = applyMvpCommand(battle, { type: 'peace', factionId: 'liu-biao', targetFactionId: 'yuan-shu' });
  assert.ok(war.wars.every((item) => !(item.a === 'liu-biao' && item.b === 'yuan-shu')));
});

test('events support trigger, skip, and alternative outcomes', () => {
  const state = createMvpState(7);
  const triggered = applyMvpCommand(state, { type: 'advance-month' });
  assert.ok(triggered.events.some((event) => event.id === 'jingzhou-tension'));
  const skipped = applyMvpCommand({ ...state, flags: { 'skip-jingzhou-tension': true } }, { type: 'advance-month' });
  assert.equal(skipped.events.some((event) => event.id === 'jingzhou-tension'), false);
  const alternative = applyMvpCommand({ ...state, flags: { 'alternate-jingzhou-tension': true } }, { type: 'advance-month' });
  assert.ok(alternative.log.some((entry) => /alternate/i.test(entry)));
});

test('save/load and replay preserve deterministic continuation', () => {
  const state = createMvpState(11);
  const commands = [{ type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', amount: 10 } as const, { type: 'advance-month' } as const];
  const played = commands.reduce(applyMvpCommand, state);
  const restored = deserializeMvpState(serializeMvpState(state));
  const replayed = commands.reduce(applyMvpCommand, restored);
  assert.deepEqual(replayed, played);
  assert.deepEqual(deserializeMvpState(serializeMvpState(played)), played);
});

function atWar(seed = 7) {
  return applyMvpCommand(createMvpState(seed), { type: 'declare-war', factionId: 'liu-biao', targetFactionId: 'yuan-shu' });
}

test('governance raises city governance and increases income, supply, and recruitment capacity', () => {
  const state = createMvpState(7);
  const before = state.cities.find((item) => item.id === 'xiangyang')!;
  const governed = applyMvpCommand(state, { type: 'govern', factionId: 'liu-biao', cityId: 'xiangyang', amount: 10 });
  const after = governed.cities.find((item) => item.id === 'xiangyang')!;

  assert.equal(after.governance, before.governance + 10);
  assert.equal(governed.map.cities.find((item) => item.id === 'xiangyang')!.governance, after.governance);
  assert.ok(governed.factions[0].resources.gold < state.factions[0].resources.gold);

  const baseGain = applyMvpCommand(state, { type: 'advance-month' }).factions[0].resources.gold - state.factions[0].resources.gold;
  const governedGain = applyMvpCommand(governed, { type: 'advance-month' }).factions[0].resources.gold - governed.factions[0].resources.gold;
  assert.ok(governedGain > baseGain);
  assert.ok(applyMvpCommand(governed, { type: 'advance-month' }).cities.every((item) => Number.isFinite(item.governance) && item.governance >= 0));
});

test('governance accelerates recovery of a recently captured city', () => {
  const state = createMvpState(7);
  const occupied: MvpState = { ...state, cities: state.cities.map((item) => item.id === 'xiangyang' ? { ...item, occupationMonths: 3 } : item), map: { ...state.map, cities: state.map.cities.map((item) => item.id === 'xiangyang' ? { ...item, occupationMonths: 3 } : item) } };
  const governed = applyMvpCommand(occupied, { type: 'govern', factionId: 'liu-biao', cityId: 'xiangyang', amount: 2 });

  assert.equal(governed.cities.find((item) => item.id === 'xiangyang')!.occupationMonths, 1);
  assert.equal(governed.map.cities.find((item) => item.id === 'xiangyang')!.occupationMonths, 1);
});

test('governance rejects invalid amounts, foreign cities, and out-of-range results', () => {
  const state = createMvpState(7);
  assert.throws(() => applyMvpCommand(state, { type: 'govern', factionId: 'liu-biao', cityId: 'shouchun', amount: 5 }), /not owned by faction/);
  assert.throws(() => applyMvpCommand(state, { type: 'govern', factionId: 'liu-biao', cityId: 'xiangyang', amount: 0 }), /positive integer/);
  assert.throws(() => applyMvpCommand(state, { type: 'govern', factionId: 'liu-biao', cityId: 'xiangyang', amount: 2.5 }), /positive integer/);
  assert.throws(() => applyMvpCommand(state, { type: 'govern', factionId: 'liu-biao', cityId: 'xiangyang', amount: 999 }), /governance cannot exceed 100/);
});

test('develop and cultivate raise commerce/agriculture and their monthly income, with caps and ownership checks', () => {
  const state = createMvpState(7);
  const developed = applyMvpCommand(state, { type: 'develop', factionId: 'liu-biao', cityId: 'xiangyang', amount: 10 });
  assert.equal(developed.cities.find((item) => item.id === 'xiangyang')!.commerce, 60);
  const baseGold = applyMvpCommand(state, { type: 'advance-month' }).factions[0].resources.gold - state.factions[0].resources.gold;
  const devGold = applyMvpCommand(developed, { type: 'advance-month' }).factions[0].resources.gold - developed.factions[0].resources.gold;
  assert.ok(devGold > baseGold);

  const cultivated = applyMvpCommand(state, { type: 'cultivate', factionId: 'liu-biao', cityId: 'xiangyang', amount: 10 });
  assert.equal(cultivated.cities.find((item) => item.id === 'xiangyang')!.agriculture, 60);
  const baseFood = applyMvpCommand(state, { type: 'advance-month' }).factions[0].resources.food - state.factions[0].resources.food;
  const cultFood = applyMvpCommand(cultivated, { type: 'advance-month' }).factions[0].resources.food - cultivated.factions[0].resources.food;
  assert.ok(cultFood > baseFood);

  assert.throws(() => applyMvpCommand(state, { type: 'develop', factionId: 'liu-biao', cityId: 'shouchun', amount: 5 }), /not owned by faction/);
  assert.throws(() => applyMvpCommand(state, { type: 'cultivate', factionId: 'liu-biao', cityId: 'xiangyang', amount: 999 }), /agriculture cannot exceed 100/);
});

test('build-fort raises defence up to the cap and levy trades population and legitimacy for gold', () => {
  const base = createMvpState(7);
  const state: MvpState = { ...base, factions: base.factions.map((item) => item.id === 'liu-biao' ? { ...item, resources: { ...item.resources, gold: 1000 } } : item) };
  const built = applyMvpCommand(state, { type: 'build-fort', factionId: 'liu-biao', cityId: 'xiangyang' });
  assert.equal(built.cities.find((item) => item.id === 'xiangyang')!.fort, 4);
  const capped = applyMvpCommand(built, { type: 'build-fort', factionId: 'liu-biao', cityId: 'xiangyang' });
  assert.throws(() => applyMvpCommand(capped, { type: 'build-fort', factionId: 'liu-biao', cityId: 'xiangyang' }), /fort cannot exceed/);

  const city = state.cities.find((item) => item.id === 'xiangyang')!;
  const levied = applyMvpCommand(state, { type: 'levy', factionId: 'liu-biao', cityId: 'xiangyang' });
  assert.ok(levied.factions[0].resources.gold > state.factions[0].resources.gold);
  assert.ok(levied.cities.find((item) => item.id === 'xiangyang')!.population < city.population);
  assert.ok(levied.factions[0].legitimacy < state.factions[0].legitimacy);
});

test('train raises army training and battle power; resupply moves faction food into the army', () => {
  const state = createMvpState(7);
  const trained = applyMvpCommand(state, { type: 'train', factionId: 'liu-biao', armyId: 'liu-biao-army', amount: 20 });
  assert.equal(trained.armies.find((item) => item.id === 'liu-biao-army')!.training, 70);
  assert.ok(trained.factions[0].resources.gold < state.factions[0].resources.gold);
  assert.throws(() => applyMvpCommand(state, { type: 'train', factionId: 'liu-biao', armyId: 'sun-ce-navy', amount: 5 }), /not owned by faction/);

  const resupplied = applyMvpCommand(state, { type: 'resupply', factionId: 'liu-biao', armyId: 'liu-biao-army', amount: 10 });
  assert.equal(resupplied.armies.find((item) => item.id === 'liu-biao-army')!.food, state.armies.find((item) => item.id === 'liu-biao-army')!.food + 10);
  assert.equal(resupplied.factions[0].resources.food, state.factions[0].resources.food - 10);
});

test('assigning an officer scales internal and military output by ability, and validates ownership', () => {
  const state = createMvpState(7);
  const baseline = applyMvpCommand(state, { type: 'govern', factionId: 'liu-biao', cityId: 'xiangyang', amount: 5 });
  const withOfficer = applyMvpCommand(state, { type: 'govern', factionId: 'liu-biao', cityId: 'xiangyang', amount: 5, officerId: 'kuai-yue' });
  assert.equal(baseline.cities.find((item) => item.id === 'xiangyang')!.governance, 55);
  assert.equal(withOfficer.cities.find((item) => item.id === 'xiangyang')!.governance, 50 + Math.floor(5 * 88 / 50));

  const trained = applyMvpCommand(state, { type: 'train', factionId: 'liu-biao', armyId: 'liu-biao-army', amount: 10, officerId: 'huang-zhong' });
  assert.equal(trained.armies.find((item) => item.id === 'liu-biao-army')!.training, 50 + Math.floor(10 * 88 / 50));

  assert.throws(() => applyMvpCommand(state, { type: 'govern', factionId: 'liu-biao', cityId: 'xiangyang', amount: 5, officerId: 'zhou-yu' }), /does not belong to faction/);
  assert.throws(() => applyMvpCommand(state, { type: 'govern', factionId: 'liu-biao', cityId: 'xiangyang', amount: 5, officerId: 'ghost' }), /does not exist/);
});

test('unit type counter changes the battle winner for otherwise identical armies', () => {
  const base = createMvpState(7);
  const stage = (attackerType: 'infantry' | 'cavalry', defenderType: 'infantry' | 'archer'): MvpState => ({
    ...base,
    wars: [{ a: 'liu-biao', b: 'yuan-shu', scoreA: 0, scoreB: 0 }],
    armies: base.armies.map((item) => {
      if (item.id === 'liu-biao-army') return { ...item, cityId: 'xinye', strength: 100, morale: 80, supply: 100, training: 50, unitType: attackerType };
      if (item.id === 'yuan-shu-army') return { ...item, cityId: 'shouchun', strength: 100, morale: 80, supply: 100, training: 50, unitType: defenderType };
      return item;
    })
  });
  const countered = resolveBattle(stage('cavalry', 'archer'), 'liu-biao-army', 'yuan-shu-army');
  assert.ok(countered.log.some((entry) => /liu-biao-army defeated yuan-shu-army/.test(entry)));
  const disadvantaged = resolveBattle(stage('infantry', 'archer'), 'liu-biao-army', 'yuan-shu-army');
  assert.ok(disadvantaged.log.some((entry) => /yuan-shu-army defeated liu-biao-army/.test(entry)));
});

test('aid and marriage raise relations, and alliance requires sufficient relations', () => {
  const state = createMvpState(7);
  assert.equal(relationBetween(state, 'liu-biao', 'yuan-shu'), 50);
  assert.throws(() => applyMvpCommand(state, { type: 'diplomacy', factionId: 'liu-biao', targetFactionId: 'yuan-shu', action: 'alliance' }), /legitimacy|relations/);

  const aided = applyMvpCommand(state, { type: 'aid', factionId: 'liu-biao', targetFactionId: 'yuan-shu', resource: 'gold', amount: 30 });
  assert.equal(aided.factions.find((item) => item.id === 'yuan-shu')!.resources.gold, state.factions.find((item) => item.id === 'yuan-shu')!.resources.gold + 30);
  assert.ok(relationBetween(aided, 'liu-biao', 'yuan-shu') > 50);

  const married = applyMvpCommand(state, { type: 'marriage', factionId: 'liu-biao', targetFactionId: 'yuan-shu' });
  assert.equal(relationBetween(married, 'liu-biao', 'yuan-shu'), 70);
  assert.throws(() => applyMvpCommand(married, { type: 'marriage', factionId: 'liu-biao', targetFactionId: 'yuan-shu' }), /already exists/);

  // liu-yao has enough legitimacy for an alliance; relations gate blocks it until marriage raises them.
  assert.throws(() => applyMvpCommand(state, { type: 'diplomacy', factionId: 'liu-biao', targetFactionId: 'liu-yao', action: 'alliance' }), /insufficient relations/);
  const betrothed = applyMvpCommand(state, { type: 'marriage', factionId: 'liu-biao', targetFactionId: 'liu-yao' });
  const alliance = applyMvpCommand(betrothed, { type: 'diplomacy', factionId: 'liu-biao', targetFactionId: 'liu-yao', action: 'alliance' });
  assert.ok(alliance.diplomacy.some((item) => item.kind === 'alliance' && item.from === 'liu-biao' && item.to === 'liu-yao'));
});

test('saves created after December 196 load and continue deterministically', () => {
  let state: MvpState = createMvpState(5);
  for (let index = 0; index < 13; index += 1) state = applyMvpCommand(state, { type: 'advance-month' });

  assert.deepEqual(state.date, { year: 197, month: 2 });
  const restored = deserializeMvpState(serializeMvpState(state));
  assert.deepEqual(restored, state);
  assert.deepEqual(applyMvpCommand(restored, { type: 'advance-month' }), applyMvpCommand(state, { type: 'advance-month' }));
  assert.throws(() => deserializeMvpState(JSON.stringify({ ...state, date: { year: 195, month: 12 } })), /date must be 196-01 or later/);
  assert.throws(() => deserializeMvpState(JSON.stringify({ ...state, date: { year: 197, month: 13 } })), /date must be 196-01 or later/);
});

test('city income reflects occupation and recovers after the occupation period', () => {
  const state = createMvpState(7);
  const city = state.cities.find((item) => item.id === 'xiangyang')!;
  const stableIncome = getCityIncome(city);
  const occupiedIncome = getCityIncome({ ...city, occupationMonths: 2 });

  assert.equal(occupiedIncome.gold, Math.floor(stableIncome.gold / 2));
  assert.equal(occupiedIncome.food, Math.floor(stableIncome.food / 2));
  assert.equal(occupiedIncome.manpower, Math.floor(stableIncome.manpower / 2));
  assert.equal(getCityIncome({ ...city, occupationMonths: 0 }).gold, stableIncome.gold);
});

test('legacy saves without occupation fields load with stable cities', () => {
  const state = createMvpState(7);
  const legacy = {
    ...state,
    cities: state.cities.map(({ occupationMonths: _occupationMonths, ...item }) => item),
    map: { ...state.map, cities: state.map.cities.map(({ occupationMonths: _occupationMonths, ...item }) => item) }
  };
  const restored = deserializeMvpState(JSON.stringify(legacy));

  assert.ok(restored.cities.every((item) => item.occupationMonths === 0));
  assert.ok(restored.map.cities.every((item) => item.occupationMonths === 0));
});

test('save validation reports explicit structural and reference errors', () => {
  const state = createMvpState(5);
  const save = (patch: Record<string, unknown>) => JSON.stringify({ ...state, ...patch });

  assert.throws(() => deserializeMvpState('not json'), /save is not valid JSON/);
  assert.throws(() => deserializeMvpState(save({ factions: 'x' })), /factions must be an array/);
  assert.throws(() => deserializeMvpState(save({ map: null })), /map must be an object/);
  assert.throws(() => deserializeMvpState(save({ flags: [] })), /flags must be an object/);
  assert.throws(
    () => deserializeMvpState(save({ cities: state.cities.map((item) => item.id === 'xiangyang' ? { ...item, ownerFactionId: 'ghost' } : item) })),
    /city "xiangyang" references unknown faction "ghost"/
  );
  assert.throws(
    () => deserializeMvpState(save({ armies: state.armies.map((item) => ({ ...item, cityId: 'nowhere' })) })),
    /references unknown city "nowhere"/
  );
  assert.throws(
    () => deserializeMvpState(save({ persons: state.persons.map((item) => ({ ...item, factionId: 'ghost' })) })),
    /references unknown faction "ghost"/
  );
  assert.throws(
    () => deserializeMvpState(save({ map: { ...state.map, roads: [{ id: 'bad', from: 'xiangyang', to: 'nowhere', terrain: 'land', distance: 1 }] } })),
    /road "bad" references unknown city "nowhere"/
  );
  assert.throws(() => deserializeMvpState(save({ wars: [{ a: 'liu-biao', b: 'ghost', scoreA: 0, scoreB: 0 }] })), /war references unknown faction "ghost"/);
  assert.throws(() => deserializeMvpState(save({ diplomacy: [{ from: 'ghost', to: 'liu-biao', kind: 'truce' }] })), /diplomacy references unknown faction "ghost"/);
  assert.throws(
    () => deserializeMvpState(save({ armies: state.armies.map((item) => ({ ...item, strength: -1 })) })),
    /invalid negative or non-finite/
  );
  assert.throws(
    () => deserializeMvpState(save({ factions: state.factions.map((item) => ({ ...item, resources: { ...item.resources, gold: Number.NaN } })) })),
    /invalid negative or non-finite/
  );
});

test('phase 7 fixed scenarios produce non-homogeneous balance outcomes', () => {
  const scenarios: Phase7ScenarioId[] = ['economy-governance', 'supply-attrition', 'war-siege', 'internal-diplomacy', 'cao-cao-diplomacy'];
  const outcomes = scenarios.map((scenario) => runPhase7Scenario(scenario, 701));

  assert.ok(outcomes[0].final.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold
    > outcomes[0].initial.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold);
  assert.ok(outcomes[1].final.armies.find((army) => army.id === 'liu-biao-army')!.strength
    < outcomes[1].initial.armies.find((army) => army.id === 'liu-biao-army')!.strength);
  assert.ok(outcomes[2].final.cities.some((city) => city.ownerFactionId === 'liu-biao' && city.id === 'shouchun'));
  assert.ok(outcomes[3].final.diplomacy.some((relation) => relation.from === 'liu-biao' && relation.to === 'yuan-shu'));
  assert.equal(outcomes[4].final.externalPowers.find((power) => power.id === 'cao-cao')!.stance, 'truce');
  assert.notEqual(outcomes[0].final.factions[0].resources.gold, outcomes[1].final.factions[0].resources.gold);
  for (const outcome of outcomes) {
    assert.ok(outcome.final.factions.every((faction) => Object.values(faction.resources).every((value) => Number.isFinite(value) && value >= 0)));
    assert.ok(outcome.final.armies.every((army) => [army.strength, army.morale, army.food, army.supply, army.siege].every((value) => Number.isFinite(value) && value >= 0)));
  }
});

test('phase 7 benchmark advances 240 months with compatible save round trips', () => {
  const result = runStandard196Benchmark(701, PHASE7_BENCHMARK_MONTHS);

  assert.deepEqual(result.final.date, { year: 216, month: 1 });
  assert.equal(result.final.version, 2);
  assert.equal(result.roundTrips, PHASE7_BENCHMARK_MONTHS);
  assert.ok(result.elapsedMs <= PHASE7_BENCHMARK_THRESHOLD_MS,
    `Phase 7 benchmark exceeded ${PHASE7_BENCHMARK_THRESHOLD_MS}ms: observed ${result.elapsedMs.toFixed(3)}ms`);
  assertFiniteNonNegativeState(result.final);
});

test('phase 7 long replay remains deterministic through save/load', () => {
  const first = runStandard196Benchmark(702, 240).final;
  const second = runStandard196Benchmark(702, 240).final;
  assert.deepEqual(second, first);
  assertFiniteNonNegativeState(first);
});

test('siege accumulates and captures the city at the fort threshold', () => {
  let state = applyMvpCommand(atWar(), { type: 'move-army', armyId: 'liu-biao-army', toCityId: 'xinye' });
  state = applyMvpCommand(state, { type: 'move-army', armyId: 'liu-biao-army', toCityId: 'shouchun' });
  const fort = state.cities.find((item) => item.id === 'shouchun')!.fort;

  assert.throws(() => applyMvpCommand(state, { type: 'siege', armyId: 'liu-biao-army', cityId: 'hefei' }), /siege requires an enemy city/);

  for (let tick = 1; tick < fort * 2; tick += 1) {
    state = applyMvpCommand(state, { type: 'siege', armyId: 'liu-biao-army', cityId: 'shouchun' });
    assert.equal(state.cities.find((item) => item.id === 'shouchun')!.ownerFactionId, 'yuan-shu');
    assert.equal(state.armies.find((item) => item.id === 'liu-biao-army')!.siege, tick);
  }

  const captured = applyMvpCommand(state, { type: 'siege', armyId: 'liu-biao-army', cityId: 'shouchun' });
  assert.equal(captured.cities.find((item) => item.id === 'shouchun')!.ownerFactionId, 'liu-biao');
  assert.equal(captured.map.cities.find((item) => item.id === 'shouchun')!.ownerFactionId, 'liu-biao');
  assert.equal(captured.cities.find((item) => item.id === 'shouchun')!.occupationMonths, 3);
  assert.equal(captured.cities.find((item) => item.id === 'shouchun')!.governance, 30);
  assert.equal(captured.wars[0].scoreA, 25);
  assert.equal(captured.armies.find((item) => item.id === 'liu-biao-army')!.siege, 0);

  const liuBiaoBefore = captured.factions.find((item) => item.id === 'liu-biao')!.resources;
  const yuanShuBefore = captured.factions.find((item) => item.id === 'yuan-shu')!.resources;
  const nextMonth = applyMvpCommand(captured, { type: 'advance-month' });
  const liuBiaoAfter = nextMonth.factions.find((item) => item.id === 'liu-biao')!.resources;
  const yuanShuAfter = nextMonth.factions.find((item) => item.id === 'yuan-shu')!.resources;
  assert.ok(liuBiaoAfter.gold > liuBiaoBefore.gold);
  assert.ok(liuBiaoAfter.food > liuBiaoBefore.food);
  const stableShouchunIncome = getCityIncome({ ...captured.cities.find((item) => item.id === 'shouchun')!, governance: 50, occupationMonths: 0 });
  assert.ok(yuanShuAfter.gold - yuanShuBefore.gold < stableShouchunIncome.gold + getCityIncome(captured.cities.find((item) => item.id === 'hefei')!).gold);
  assert.equal(nextMonth.cities.find((item) => item.id === 'shouchun')!.occupationMonths, 2);
});

test('land armies cannot use water roads and navies cannot use land roads', () => {
  const state = createMvpState(7);
  const landMoves = getLegalMoves(state, 'liu-biao-army');
  assert.ok(landMoves.every((move) => move.terrain === 'land'));
  assert.equal(landMoves.some((move) => move.to === 'jiangxia'), false);
  assert.throws(() => applyMvpCommand(state, { type: 'move-army', armyId: 'liu-biao-army', toCityId: 'jiangxia' }), /illegal for this army type/);

  const navyMoves = getLegalMoves(state, 'sun-ce-navy');
  assert.ok(navyMoves.every((move) => move.terrain === 'water'));
  assert.equal(navyMoves.some((move) => move.to === 'hefei'), false);
  assert.throws(() => applyMvpCommand(state, { type: 'move-army', armyId: 'sun-ce-navy', toCityId: 'hefei' }), /illegal for this army type/);
  assert.equal(applyMvpCommand(state, { type: 'move-army', armyId: 'sun-ce-navy', toCityId: 'jianye' }).armies.find((item) => item.id === 'sun-ce-navy')!.cityId, 'jianye');
});

test('battle retreat sends the loser to a connected city and awards war score before peace', () => {
  const state = applyMvpCommand(atWar(), { type: 'move-army', armyId: 'liu-biao-army', toCityId: 'xinye' });
  const battle = resolveBattle(state, 'liu-biao-army', 'yuan-shu-army');
  const before = state.armies.find((item) => item.id === 'yuan-shu-army')!;
  const loser = battle.armies.find((item) => item.id === 'yuan-shu-army')!;

  assert.notEqual(loser.cityId, before.cityId);
  assert.ok(battle.map.roads.some((road) => (road.from === before.cityId && road.to === loser.cityId) || (road.to === before.cityId && road.from === loser.cityId)));
  assert.ok(loser.strength < before.strength && loser.morale < before.morale);

  const war = battle.wars[0];
  assert.equal(war.scoreA + war.scoreB, 12);

  const peace = applyMvpCommand(battle, { type: 'peace', factionId: 'liu-biao', targetFactionId: 'yuan-shu' });
  assert.equal(peace.wars.length, 0);
  assert.ok(peace.diplomacy.some((item) => item.kind === 'truce' && item.from === 'liu-biao' && item.to === 'yuan-shu'));
  assert.ok(peace.factions.find((item) => item.id === 'liu-biao')!.resources.gold >= battle.factions.find((item) => item.id === 'liu-biao')!.resources.gold);
  assert.throws(() => applyMvpCommand(peace, { type: 'peace', factionId: 'liu-biao', targetFactionId: 'yuan-shu' }), /no war to end/);
});

test('faction status and game outcome follow city ownership', () => {
  const state = createMvpState(7);
  assert.equal(getFactionStatus(state, 'yuan-shu'), 'active');
  assert.equal(getGameOutcome(state), 'playing');

  const defeated = { ...state, cities: state.cities.map((item) => item.ownerFactionId === 'yuan-shu' ? { ...item, ownerFactionId: 'liu-biao' } : item) };
  assert.equal(getFactionStatus(defeated, 'yuan-shu'), 'eliminated');

  const victorious = { ...state, cities: state.cities.map((item) => ({ ...item, ownerFactionId: 'liu-biao' })) };
  assert.equal(getGameOutcome(victorious), 'victory');
  const lost = { ...victorious, cities: victorious.cities.map((item) => ({ ...item, ownerFactionId: 'yuan-shu' })) };
  assert.equal(getGameOutcome(lost), 'defeat');
});

test('declare-war rejects a duplicate war and drops an existing relation between the belligerents', () => {
  const truced = applyMvpCommand(createMvpState(7), { type: 'diplomacy', factionId: 'liu-biao', targetFactionId: 'yuan-shu', action: 'truce' });
  const warred = applyMvpCommand(truced, { type: 'declare-war', factionId: 'liu-biao', targetFactionId: 'yuan-shu' });
  assert.equal(warred.wars.length, 1);
  assert.equal(warred.diplomacy.some((item) => (item.from === 'liu-biao' && item.to === 'yuan-shu') || (item.from === 'yuan-shu' && item.to === 'liu-biao')), false);
  assert.throws(() => applyMvpCommand(warred, { type: 'declare-war', factionId: 'yuan-shu', targetFactionId: 'liu-biao' }), /already at war/);
});

test('diplomacy rejects a duplicate relation of the same kind', () => {
  const truced = applyMvpCommand(createMvpState(7), { type: 'diplomacy', factionId: 'liu-biao', targetFactionId: 'yuan-shu', action: 'truce' });
  assert.throws(() => applyMvpCommand(truced, { type: 'diplomacy', factionId: 'yuan-shu', targetFactionId: 'liu-biao', action: 'truce' }), /already exists/);
});

test('battle retreat routes a navy loser to a terrain-valid, non-winner city', () => {
  const base = createMvpState(7);
  const staged: MvpState = {
    ...base,
    wars: [{ a: 'sun-ce', b: 'yuan-shu', scoreA: 0, scoreB: 0 }],
    armies: base.armies.map((item) => {
      if (item.id === 'sun-ce-navy') return { ...item, cityId: 'lujiang', strength: 10, morale: 30, supply: 50 };
      if (item.id === 'yuan-shu-army') return { ...item, cityId: 'jianye', strength: 200, morale: 100, supply: 100 };
      return item;
    })
  };
  const battle = resolveBattle(staged, 'sun-ce-navy', 'yuan-shu-army');
  const loser = battle.armies.find((item) => item.id === 'sun-ce-navy')!;
  assert.equal(loser.cityId, 'jiangxia');
  assert.notEqual(loser.cityId, 'jianye');
  const road = battle.map.roads.find((item) => (item.from === 'lujiang' && item.to === loser.cityId) || (item.to === 'lujiang' && item.from === loser.cityId));
  assert.ok(road, 'retreat destination must be connected by a road');
  assert.equal(road!.terrain, 'water');
});

function advance(state: MvpState, months: number): MvpState {
  let current = state;
  for (let index = 0; index < months; index += 1) current = applyMvpCommand(current, { type: 'advance-month' });
  return current;
}

test('Cao Cao is a non-playable external neighbour with scenario provenance', () => {
  const state = createMvpState(7);
  const caocao = state.externalPowers.find((item) => item.id === 'cao-cao');

  assert.ok(caocao);
  assert.equal(caocao.external, true);
  assert.equal(state.factions.some((item) => item.id === 'cao-cao'), false);
  assert.equal(state.cities.some((item) => item.ownerFactionId === 'cao-cao'), false);
  assert.equal(state.armies.some((item) => item.factionId === 'cao-cao'), false);
  assert.ok(state.provenance.some((entry) => /Cao Cao/.test(entry)));
  assert.throws(() => applyMvpCommand(state, { type: 'declare-war', factionId: 'cao-cao', targetFactionId: 'liu-biao' }), /faction "cao-cao" does not exist/);
  assert.throws(() => applyMvpCommand(state, { type: 'diplomacy', factionId: 'liu-biao', targetFactionId: 'cao-cao', action: 'truce' }), /faction "cao-cao" does not exist/);
});

test('external pressure rises deterministically and applies a bounded frontier penalty', () => {
  const state = createMvpState(7);
  const start = state.externalPowers[0].pressure;
  const oneMonth = applyMvpCommand(state, { type: 'advance-month' });

  assert.equal(oneMonth.externalPowers[0].pressure, start + 2);
  assert.deepEqual(advance(state, 12).externalPowers, advance(createMvpState(7), 12).externalPowers);

  const pressured = advance(state, 24);
  assert.ok(pressured.externalPowers[0].pressure <= 100);
  assert.ok(pressured.events.some((item) => item.id === 'caocao-pressure'));
  assert.ok(pressured.log.some((entry) => /曹操/.test(entry)));
  assert.ok(pressured.cities.find((item) => item.id === 'xinye')!.governance < state.cities.find((item) => item.id === 'xinye')!.governance);

  const skipped = advance({ ...state, flags: { 'skip-caocao-pressure': true } }, 24);
  assert.equal(skipped.events.some((item) => item.id === 'caocao-pressure'), false);
  assert.ok(advance(state, 240).externalPowers[0].pressure <= 100);
});

test('external diplomacy with Cao Cao succeeds and fails explicitly', () => {
  const state = createMvpState(7);
  const tribute = applyMvpCommand(state, { type: 'external-diplomacy', factionId: 'liu-biao', externalId: 'cao-cao', action: 'tribute' });

  assert.ok(tribute.externalPowers[0].pressure < state.externalPowers[0].pressure);
  assert.ok(tribute.factions.find((item) => item.id === 'liu-biao')!.resources.gold < state.factions.find((item) => item.id === 'liu-biao')!.resources.gold);
  assert.equal(tribute.externalPowers[0].stance, 'truce');
  assert.ok(tribute.log.some((entry) => /tribute/i.test(entry)));

  assert.throws(() => applyMvpCommand(state, { type: 'external-diplomacy', factionId: 'liu-biao', externalId: 'wei', action: 'tribute' }), /external power "wei" does not exist/);
  assert.throws(() => applyMvpCommand(state, { type: 'external-diplomacy', factionId: 'yuan-shu', externalId: 'cao-cao', action: 'truce' }), /insufficient legitimacy/);
  const poor = { ...state, factions: state.factions.map((item) => item.id === 'liu-biao' ? { ...item, resources: { ...item.resources, gold: 1 } } : item) };
  assert.throws(() => applyMvpCommand(poor, { type: 'external-diplomacy', factionId: 'liu-biao', externalId: 'cao-cao', action: 'tribute' }), /insufficient gold/);
});

test('Liu Bei enters Jingzhou only under explicit conditions, with skip and alternate paths', () => {
  const state = createMvpState(7);
  assert.equal(advance(state, 24).persons.some((item) => item.id === 'liu-bei'), false);

  const historical = advance(state, 72);
  const liuBei = historical.persons.find((item) => item.id === 'liu-bei');
  assert.ok(liuBei);
  assert.equal(liuBei.factionId, 'liu-biao');
  assert.equal(historical.factions.some((item) => item.id === 'liu-bei'), false);
  assert.ok(historical.events.some((item) => item.id === 'liu-bei-jingzhou' && item.choice === 'historical'));
  assert.ok(historical.log.some((entry) => /刘备/.test(entry)));

  const skipped = advance({ ...state, flags: { 'skip-liu-bei-jingzhou': true } }, 72);
  assert.equal(skipped.persons.some((item) => item.id === 'liu-bei'), false);

  const alternate = advance({ ...state, flags: { 'alternate-liu-bei-jingzhou': true } }, 72);
  assert.ok(alternate.events.some((item) => item.id === 'liu-bei-jingzhou' && item.choice === 'alternate'));
  assert.equal(alternate.persons.some((item) => item.id === 'liu-bei'), false);
  assert.ok(alternate.log.some((entry) => /Alternate/.test(entry)));

  const lostFrontier = advance({ ...state, cities: state.cities.map((item) => item.id === 'xinye' ? { ...item, ownerFactionId: 'yuan-shu' } : item) }, 72);
  assert.equal(lostFrontier.persons.some((item) => item.id === 'liu-bei'), false);
});

test('Sun Ce death promotes Sun Quan inside the existing faction, with skip and alternate paths', () => {
  const state = createMvpState(7);
  assert.ok(advance(state, 12).persons.some((item) => item.id === 'sun-ce-person'));

  const historical = advance(state, 60);
  assert.equal(historical.persons.some((item) => item.id === 'sun-ce-person'), false);
  const sunQuan = historical.persons.find((item) => item.id === 'sun-quan-person');
  assert.ok(sunQuan);
  assert.equal(sunQuan.factionId, 'sun-ce');
  assert.equal(sunQuan.role, 'ruler');
  assert.equal(historical.factions.some((item) => item.id === 'sun-quan'), false);
  assert.ok(historical.factions.find((item) => item.id === 'sun-ce')!.name.includes('孙权'));
  assert.ok(historical.events.some((item) => item.id === 'sun-ce-succession' && item.choice === 'historical'));

  const skipped = advance({ ...state, flags: { 'skip-sun-ce-succession': true } }, 60);
  assert.ok(skipped.persons.some((item) => item.id === 'sun-ce-person'));
  assert.equal(skipped.persons.some((item) => item.id === 'sun-quan-person'), false);

  const alternate = advance({ ...state, flags: { 'alternate-sun-ce-succession': true } }, 60);
  assert.ok(alternate.persons.some((item) => item.id === 'sun-ce-person'));
  assert.ok(alternate.events.some((item) => item.id === 'sun-ce-succession' && item.choice === 'alternate'));
  assert.ok(alternate.log.some((entry) => /Alternate/.test(entry)));
});

test('Liu Bei and Sun Quan are never simultaneous static starting factions', () => {
  const start = createMvpState(7);
  assert.equal(start.factions.some((item) => item.id === 'liu-bei' || item.id === 'sun-quan'), false);
  assert.equal(start.persons.some((item) => item.id === 'liu-bei' || item.id === 'sun-quan-person'), false);

  const late = advance(start, 72);
  assert.deepEqual(late.factions.map((item) => item.id), ['liu-biao', 'yuan-shu', 'sun-ce', 'liu-yao', 'wang-lang']);
});

test('runs a fixed-seed 20-year scenario without exceptions and stays deterministic', () => {
  const started = Date.now();
  const state = createMvpState(196);
  const finished = advance(state, 240);

  assert.deepEqual(finished.date, { year: 216, month: 1 });
  for (const faction of finished.factions) {
    for (const value of Object.values(faction.resources)) assert.ok(Number.isFinite(value) && value >= 0, `faction ${faction.id} resource invalid`);
    assert.ok(Number.isFinite(faction.legitimacy) && faction.legitimacy >= 0);
  }
  for (const item of finished.cities) assert.ok(Number.isFinite(item.governance) && item.governance >= 0 && item.governance <= 100);
  for (const unit of finished.armies) {
    for (const value of [unit.strength, unit.morale, unit.food, unit.supply, unit.siege]) assert.ok(Number.isFinite(value) && value >= 0, `army ${unit.id} invalid`);
  }
  for (const power of finished.externalPowers) assert.ok(Number.isFinite(power.pressure) && power.pressure >= 0 && power.pressure <= 100);

  assert.deepEqual(advance(createMvpState(196), 240), finished);
  const restored = deserializeMvpState(serializeMvpState(advance(state, 120)));
  assert.deepEqual(advance(restored, 120), finished);
  assert.deepEqual(deserializeMvpState(serializeMvpState(finished)), finished);
  assert.ok(Date.now() - started < 10000, '20-year scenario must stay performant');
});

test('save validation covers external powers and rejects malformed entries', () => {
  const state = createMvpState(5);
  const save = (patch: Record<string, unknown>) => JSON.stringify({ ...state, ...patch });

  assert.deepEqual(deserializeMvpState(serializeMvpState(state)).externalPowers, state.externalPowers);
  assert.throws(() => deserializeMvpState(save({ externalPowers: 'x' })), /externalPowers must be an array/);
  assert.throws(() => deserializeMvpState(save({ externalPowers: [{ ...state.externalPowers[0], pressure: -1 }] })), /invalid negative or non-finite/);
  assert.throws(() => deserializeMvpState(save({ externalPowers: [{ ...state.externalPowers[0], pressure: 140 }] })), /pressure must be between 0 and 100/);
  assert.throws(() => deserializeMvpState(save({ externalPowers: [{ ...state.externalPowers[0], stance: 'friendly' }] })), /stance must be neutral, hostile, or truce/);
  assert.throws(() => deserializeMvpState(save({ externalPowers: [{ ...state.externalPowers[0], id: '' }] })), /non-empty string id/);
});
