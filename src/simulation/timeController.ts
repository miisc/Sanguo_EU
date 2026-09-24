export type SimulationSpeed = 1 | 2 | 3;

type FixedStepControllerOptions = {
  readonly stepMs: number;
  readonly speed?: SimulationSpeed;
  readonly onStep: () => void;
};

export class FixedStepController {
  private accumulatorMs = 0;
  private running = false;
  private speed: SimulationSpeed;

  constructor(private readonly options: FixedStepControllerOptions) {
    if (options.stepMs <= 0) {
      throw new Error('stepMs must be greater than 0');
    }

    this.speed = options.speed ?? 1;
  }

  pause() {
    this.running = false;
  }

  resume() {
    this.running = true;
  }

  setSpeed(speed: SimulationSpeed) {
    this.speed = speed;
  }

  advance(deltaMs: number): number {
    if (!this.running || deltaMs <= 0) {
      return 0;
    }

    this.accumulatorMs += deltaMs * this.speed;
    let steps = 0;

    while (this.accumulatorMs >= this.options.stepMs) {
      this.accumulatorMs -= this.options.stepMs;
      this.options.onStep();
      steps += 1;
    }

    return steps;
  }

  get isRunning() {
    return this.running;
  }

  get currentSpeed() {
    return this.speed;
  }
}
