/**
 * Mulberry32. The sequence is a pure function of the seed and the number of draws.
 * FNV-1a via hashSeed derives child seeds. Do not replace either with an unseeded source.
 *
 *   state = (state + 0x6D2B79F5) | 0
 *   t = imul(state ^ (state >>> 15), 1 | state)
 *   t = (t + imul(t ^ (t >>> 7), 61 | t)) ^ t
 *   unit = ((t ^ (t >>> 14)) >>> 0) / 2^32
 */
export type Rng = () => number;

export function normalizeSeed(seed: number): number {
  if (!Number.isFinite(seed)) {
    throw new Error("Seed must be a finite number.");
  }
  return seed >>> 0;
}

export function mulberry32(seed: number): Rng {
  let state = normalizeSeed(seed);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Float in [0, 1). */
export function nextFloat(rng: Rng): number {
  return rng();
}

/** Integer in 0..n-1. n must be a positive integer. */
export function nextInt(rng: Rng, n: number): number {
  if (!Number.isInteger(n) || n <= 0) {
    throw new Error("nextInt requires a positive integer.");
  }
  return Math.floor(rng() * n);
}

export function pick<T>(rng: Rng, arr: readonly T[]): T {
  if (arr.length === 0) {
    throw new Error("pick requires a non-empty list.");
  }
  const index = nextInt(rng, arr.length);
  const value = arr[index];
  if (value === undefined) {
    throw new Error("pick missed its list.");
  }
  return value;
}

/** Fisher–Yates shuffle of a copy, then the first n entries. */
export function pickN<T>(rng: Rng, arr: readonly T[], n: number): T[] {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error("pickN requires a non-negative integer.");
  }
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = nextInt(rng, i + 1);
    const current = copy[i];
    const swap = copy[j];
    if (current === undefined || swap === undefined) {
      throw new Error("pickN missed its list.");
    }
    copy[i] = swap;
    copy[j] = current;
  }
  return copy.slice(0, Math.min(n, copy.length));
}

/**
 * Unsigned 32-bit FNV-1a of the parts joined by "|".
 * Example: hashSeed(runSeed, "battle", nodeId).
 */
export function hashSeed(...parts: (string | number)[]): number {
  const text = parts.map((part) => String(part)).join("|");
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
