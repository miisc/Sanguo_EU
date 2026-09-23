const UINT32_MAX = 0x100000000;

export type SeededRng = {
  readonly state: number;
};

export function normalizeSeed(seed: number): number {
  const normalized = seed >>> 0;
  return normalized === 0 ? 0x6d2b79f5 : normalized;
}

export function nextRandom(state: number): SeededRng {
  let x = state >>> 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  return { state: x >>> 0 || 0x6d2b79f5 };
}

export function randomInt(state: number, maxExclusive: number): [number, SeededRng] {
  if (maxExclusive <= 0) {
    throw new Error('maxExclusive must be greater than 0');
  }

  const next = nextRandom(state);
  return [Math.floor((next.state / UINT32_MAX) * maxExclusive), next];
}
