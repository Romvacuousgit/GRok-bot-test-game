import { describe, expect, it } from "vitest";
import { createRng, normalizeSeed } from "../src/sim";

describe("createRng", () => {
  it("repeats the same sequence for the same seed", () => {
    const first = createRng(42);
    const second = createRng(42);
    const draws = Array.from({ length: 8 }, () => first.next());
    expect(draws).toEqual(Array.from({ length: 8 }, () => second.next()));
  });

  it("locks the mulberry32 sequence for seed 1", () => {
    const rng = createRng(1);
    expect(rng.next()).toBe(0.6270739405881613);
    expect(rng.next()).toBe(0.002735721180215478);
    expect(rng.next()).toBe(0.5274470399599522);
    expect(rng.nextInt(0, 4)).toBe(3);
  });

  it("normalizes non-integer seeds to a uint32", () => {
    expect(normalizeSeed(1.9)).toBe(1);
    expect(normalizeSeed(-1)).toBe(4294967295);
    expect(createRng(1.9).next()).toBe(createRng(1).next());
  });

  it("rejects a non-finite seed", () => {
    expect(() => createRng(Number.NaN)).toThrow(/finite/);
  });

  it("keeps nextInt inside the requested span", () => {
    const rng = createRng(7);
    for (let i = 0; i < 50; i += 1) {
      const value = rng.nextInt(2, 5);
      expect(value).toBeGreaterThanOrEqual(2);
      expect(value).toBeLessThan(5);
    }
  });
});
