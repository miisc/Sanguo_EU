import { advanceSimulationStep, createInitialState } from '../src/simulation/core';
import { FixedStepController } from '../src/simulation/timeController';
import { assert, test } from './test-harness';

test('does not advance while paused', () => {
  let steps = 0;
  const controller = new FixedStepController({
    stepMs: 250,
    onStep: () => {
      steps += 1;
    }
  });

  controller.advance(1000);

  assert.equal(steps, 0);
});

test('advances only on fixed steps after resume', () => {
  let steps = 0;
  const controller = new FixedStepController({
    stepMs: 250,
    onStep: () => {
      steps += 1;
    }
  });

  controller.resume();
  const processed = controller.advance(1000);

  assert.equal(processed, 4);
  assert.equal(steps, 4);
});

test('keeps simulation results deterministic across speeds', () => {
  const run = (speed: 1 | 3, deltaMs: number) => {
    let state = createInitialState(196);
    const controller = new FixedStepController({
      stepMs: 250,
      speed,
      onStep: () => {
        state = advanceSimulationStep(state);
      }
    });

    controller.resume();
    controller.advance(deltaMs);
    return state;
  };

  const oneX = run(1, 1000);
  const threeX = run(3, 1000 / 3);

  assert.deepEqual(oneX, threeX);
  assert.equal(oneX.clock.stepCount, 4);
});
