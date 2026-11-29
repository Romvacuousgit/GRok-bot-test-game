/**
 * Mulberry32, a tiny seeded generator.
 * The sequence is a pure function of the seed and how many times it is advanced.
 * Do not swap this for an unseeded generator. A future authoritative server has to
 * implement this same step if it wants byte-identical battle logs.
 *
 *   state = (state + 0x6D2B79F5) | 0
 *   t = imul(state ^ (state >>> 15), 1 | state)
 *   t = (t + imul(t ^ (t >>> 7), 61 | t)) ^ t
 *   result = (t ^ (t >>> 14)) >>> 0
 *   unit = result / 2^32
 */
export type Rng = {
  readonly seed: number;
  /** Next float in [0, 1). */
  next(): number;
  /** Integer in [min, maxExclusive). */
  nextInt(min: number, maxExclusive: number): number;
};

export function normalizeSeed(seed: number): number {
  if (!Number.isFinite(seed)) {
    throw new Error("Seed must be a finite number.");
  }
  return seed >>> 0;
}

export function createRng(seed: number): Rng {
  const normalized = normalizeSeed(seed);
  let state = normalized;

  const rng: Rng = {
    seed: normalized,
    next(): number {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    nextInt(min: number, maxExclusive: number): number {
      if (!Number.isInteger(min) || !Number.isInteger(maxExclusive)) {
        throw new Error("nextInt bounds must be integers.");
      }
      if (maxExclusive <= min) {
        throw new Error("nextInt requires maxExclusive to be greater than min.");
      }
      const span = maxExclusive - min;
      return min + Math.floor(rng.next() * span);
    },
  };

  return rng;
}
