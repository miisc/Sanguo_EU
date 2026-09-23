import { advanceSimulationStep, createInitialState } from '../src/simulation/core';
import { assert, test } from './test-harness';

test('creates deterministic initial state from the same seed', () => {
  assert.deepEqual(createInitialState(196), createInitialState(196));
});

test('advances deterministically for the same seed and step sequence', () => {
  const startA = createInitialState(196);
  const startB = createInitialState(196);

  let stateA = startA;
  let stateB = startB;
  for (let index = 0; index < 8; index += 1) {
    stateA = advanceSimulationStep(stateA);
    stateB = advanceSimulationStep(stateB);
  }

  assert.deepEqual(stateA, stateB);
  assert.equal(stateA.clock.stepCount, 8);
  assert.equal(stateA.clock.day, 8);
});

test('changes state when advancing', () => {
  const start = createInitialState(196);
  const next = advanceSimulationStep(start);

  assert.notDeepEqual(next, start);
  assert.notEqual(next.smokeValue, start.smokeValue);
});
