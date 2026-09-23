import assert from 'node:assert/strict';
import {
  advanceGameMonth,
  createInitialGameState,
  deserializeGameState,
  queueCommand,
  serializeGameState,
  type GameCommand
} from '../src/simulation/gameState';
import { test } from './test-harness';

test('creates the fixed 196-01 MVP state with minimal entities and finite resources', () => {
  const state = createInitialGameState(196);

  assert.deepEqual(state.date, { year: 196, month: 1 });
  assert.equal(state.factions.length, 1);
  assert.equal(state.cities.length, 1);
  assert.equal(state.persons.length, 1);
  assert.equal(state.commandQueue.length, 0);
  assert.ok(state.factions.every((faction) => Number.isFinite(faction.resources.gold)));
  assert.ok(state.factions.every((faction) => faction.resources.gold >= 0));
});

test('advances one month and applies income, upkeep, governance, and recruitment capacity deterministically', () => {
  const state = createInitialGameState(196);
  const queued = queueCommand(state, {
    type: 'recruit',
    factionId: 'cao',
    cityId: 'xuchang',
    amount: 10
  });

  const next = advanceGameMonth(queued);

  assert.deepEqual(next.date, { year: 196, month: 2 });
  assert.equal(next.factions[0].resources.gold, 118);
  assert.equal(next.factions[0].resources.food, 118);
  assert.equal(next.factions[0].resources.manpower, 90);
  assert.equal(next.factions[0].resources.troops, 10);
  assert.equal(next.factions[0].resources.recruitmentCapacity, 20);
  assert.equal(next.commandQueue.length, 0);
});

test('monthly rules clamp finite resources and never produce negative or NaN values', () => {
  const state = createInitialGameState(196);
  const depleted = {
    ...state,
    factions: state.factions.map((faction) => ({
      ...faction,
      resources: { ...faction.resources, gold: 0, food: 0, manpower: 0, troops: 0 }
    }))
  };

  const next = advanceGameMonth(depleted);
  const resources = next.factions[0].resources;

  assert.deepEqual(
    [resources.gold, resources.food, resources.manpower, resources.troops],
    [18, 18, 0, 0]
  );
  assert.ok(Object.values(resources).every((value) => Number.isFinite(value) && value >= 0));
});

test('governance commands change the next month income and recruitment capacity', () => {
  const state = queueCommand(createInitialGameState(196), {
    type: 'set-governance',
    cityId: 'xuchang',
    value: 50
  });
  const next = advanceGameMonth(state);

  assert.equal(next.factions[0].resources.gold, 108);
  assert.equal(next.factions[0].resources.food, 108);
  assert.equal(next.factions[0].resources.recruitmentCapacity, 10);
});

test('recruitment is capped by city capacity and available manpower without negative resources', () => {
  const capacityLimited = queueCommand(createInitialGameState(196), {
    type: 'recruit',
    factionId: 'cao',
    cityId: 'xuchang',
    amount: 999
  });
  const capacityLimitedNext = advanceGameMonth(capacityLimited);

  assert.equal(capacityLimitedNext.factions[0].resources.troops, 20);
  assert.equal(capacityLimitedNext.factions[0].resources.manpower, 80);

  const limitedManpowerState = {
    ...createInitialGameState(196),
    factions: createInitialGameState(196).factions.map((faction) => ({
      ...faction,
      resources: { ...faction.resources, manpower: 5 }
    }))
  };
  const manpowerLimited = queueCommand(limitedManpowerState, {
    type: 'recruit',
    factionId: 'cao',
    cityId: 'xuchang',
    amount: 20
  });
  const manpowerLimitedNext = advanceGameMonth(manpowerLimited);

  assert.equal(manpowerLimitedNext.factions[0].resources.troops, 5);
  assert.equal(manpowerLimitedNext.factions[0].resources.manpower, 0);
});

test('date advancement rolls December into January of the next year', () => {
  let state = createInitialGameState(196);
  for (let month = 1; month < 12; month += 1) state = advanceGameMonth(state);

  assert.deepEqual(state.date, { year: 196, month: 12 });
  assert.deepEqual(advanceGameMonth(state).date, { year: 197, month: 1 });
});

test('rejects invalid commands with precise validation errors', () => {
  assert.throws(
    () => queueCommand(createInitialGameState(196), { type: 'recruit', factionId: 'missing', cityId: 'xuchang', amount: 1 }),
    /Invalid command: factionId "missing" does not exist/
  );
  assert.throws(
    () => queueCommand(createInitialGameState(196), { type: 'recruit', factionId: 'cao', cityId: 'xuchang', amount: 0 }),
    /Invalid command: amount must be a positive integer/
  );
  assert.throws(
    () => queueCommand(createInitialGameState(196), { type: 'set-governance', cityId: 'xuchang', value: 101 }),
    /Invalid command: governance value must be an integer from 0 to 100/
  );
  assert.throws(
    () => queueCommand(createInitialGameState(196), { type: 'unknown' } as never),
    /Invalid command: unknown type "unknown"/
  );
});

test('serialization restores an identical continuation', () => {
  const state = queueCommand(createInitialGameState(196), {
    type: 'recruit',
    factionId: 'cao',
    cityId: 'xuchang',
    amount: 10
  });

  const restored = deserializeGameState(serializeGameState(state));
  assert.deepEqual(advanceGameMonth(restored), advanceGameMonth(state));
});

test('rejects malformed save states without silent defaults', () => {
  assert.throws(
    () => deserializeGameState('{"version":1}'),
    /Invalid save state: missing seed/
  );
  assert.throws(
    () => deserializeGameState(JSON.stringify({ ...createInitialGameState(196), date: { year: 195, month: 1 } })),
    /Invalid save state: date must be 196-01 or later/
  );
});
