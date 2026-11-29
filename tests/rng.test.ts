import { describe, expect, it } from "vitest";
import { hashSeed, mulberry32, nextInt, pickN } from "../src/sim";

describe("mulberry32", () => {
  it("locks the sequence for seed 1", () => {
    const rng = mulberry32(1);
    expect(rng()).toBe(0.6270739405881613);
    expect(rng()).toBe(0.002735721180215478);
    expect(rng()).toBe(0.5274470399599522);
    expect(nextInt(rng, 4)).toBe(3);
  });

  it("repeats for the same seed and hashes parts with FNV-1a", () => {
    const first = Array.from({ length: 4 }, () => mulberry32(9)());
    const second = [mulberry32(9)(), mulberry32(9)(), mulberry32(9)(), mulberry32(9)()];
    expect(first[0]).toBe(second[0]);
    expect(hashSeed(1, "battle", "c1n0")).toBe(hashSeed(1, "battle", "c1n0"));
    expect(hashSeed(1, "battle", "c1n0")).not.toBe(hashSeed(1, "reward", "c1n0"));
    expect(hashSeed(1, "battle", "c1n0")).toBe(3540287560);
    const rng = mulberry32(9);
    expect([rng(), rng(), rng()]).toEqual([
      mulberry32(9)(),
      (() => {
        const again = mulberry32(9);
        again();
        return again();
      })(),
      (() => {
        const again = mulberry32(9);
        again();
        again();
        return again();
      })(),
    ]);
    const shuffled = pickN(mulberry32(2), ["a", "b", "c"], 2);
    expect(shuffled).toEqual(pickN(mulberry32(2), ["a", "b", "c"], 2));
    expect(shuffled).toHaveLength(2);
  });
});
