import { describe, expect, it } from "vitest";
import { createStubBattleInput } from "../src/data";
import { MAX_LINEUP_SIZE, resolveBattle } from "../src/sim";

describe("stub battle content", () => {
  it("builds two full lineups that resolve without throwing", () => {
    const input = createStubBattleInput();
    expect(input.sideA.cards).toHaveLength(MAX_LINEUP_SIZE);
    expect(input.sideB.cards).toHaveLength(MAX_LINEUP_SIZE);

    const log = resolveBattle(input.sideA, input.sideB, input.seed);
    expect(log.seed).toBe(input.seed);
    expect(log.events[0]).toEqual({ type: "battleStart", seed: input.seed });
    expect(log.events.at(-1)).toMatchObject({ type: "battleEnd", winner: log.winner });
  });
});
