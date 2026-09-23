import { normalizeSeed, nextRandom } from './rng';

export type SimulationClock = {
  readonly day: number;
  readonly stepCount: number;
};

export type SimulationState = {
  readonly seed: number;
  readonly rngState: number;
  readonly clock: SimulationClock;
  readonly smokeValue: number;
};

export function createInitialState(seed: number): SimulationState {
  const normalizedSeed = normalizeSeed(seed);

  return {
    seed: normalizedSeed,
    rngState: normalizedSeed,
    clock: {
      day: 0,
      stepCount: 0
    },
    smokeValue: normalizedSeed % 100
  };
}

export function advanceSimulationStep(state: SimulationState): SimulationState {
  const rng = nextRandom(state.rngState);
  const smokeDelta = rng.state % 7;

  return {
    seed: state.seed,
    rngState: rng.state,
    clock: {
      day: state.clock.day + 1,
      stepCount: state.clock.stepCount + 1
    },
    smokeValue: (state.smokeValue + smokeDelta) % 1000
  };
}
