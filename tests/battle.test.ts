import { afterEach, describe, expect, it, vi } from "vitest";
import { createCardInstance, MAX_BATTLE_ROUNDS, resolveBattle, type CardInstance, type Lineup } from "../src/sim";

function card(instanceId: string, attack: number, health: number): CardInstance {
  return createCardInstance({
    instanceId,
    definitionId: instanceId,
    name: instanceId,
    attack,
    health,
  });
}

function lineup(...cards: CardInstance[]): Lineup {
  return { cards };
}

describe("resolveBattle", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns an identical log for the same seed and inputs", () => {
    const sideA = lineup(card("a1", 3, 6), card("a2", 4, 3), card("a3", 2, 4), card("a4", 1, 2));
    const sideB = lineup(card("b1", 2, 7), card("b2", 5, 3), card("b3", 3, 6), card("b4", 3, 3));

    const first = resolveBattle(sideA, sideB, 42);
    const second = resolveBattle(sideA, sideB, 42);

    expect(second).toEqual(first);
    expect(JSON.parse(JSON.stringify(first))).toEqual(first);
  });

  it("changes the log when the seed changes", () => {
    const sideA = lineup(card("a1", 3, 8), card("a2", 2, 8));
    const sideB = lineup(card("b1", 3, 8), card("b2", 2, 8));
    const logs = new Set<string>();

    for (let seed = 1; seed <= 12; seed += 1) {
      logs.add(JSON.stringify(resolveBattle(sideA, sideB, seed)));
    }

    expect(logs.size).toBeGreaterThan(1);
  });

  it("does not read an unseeded generator or the clock", () => {
    const random = vi.spyOn(Math, "random");
    const now = vi.spyOn(Date, "now");
    resolveBattle(lineup(card("a", 2, 4)), lineup(card("b", 2, 4)), 9);
    expect(random).not.toHaveBeenCalled();
    expect(now).not.toHaveBeenCalled();
  });

  it("does not mutate the caller's cards", () => {
    const sideA = lineup(card("a", 5, 5));
    const sideB = lineup(card("b", 1, 4));
    const beforeA = structuredClone(sideA);
    const beforeB = structuredClone(sideB);

    resolveBattle(sideA, sideB, 3);

    expect(sideA).toEqual(beforeA);
    expect(sideB).toEqual(beforeB);
  });

  it("replays damage events onto the same final health as the log", () => {
    const sideA = lineup(card("a1", 3, 6), card("a2", 4, 3));
    const sideB = lineup(card("b1", 2, 7), card("b2", 5, 3));
    const log = resolveBattle(sideA, sideB, 11);
    const healthA = sideA.cards.map((entry) => entry.health);
    const healthB = sideB.cards.map((entry) => entry.health);

    for (const event of log.events) {
      if (event.type !== "damage") {
        continue;
      }
      const row = event.side === "A" ? healthA : healthB;
      row[event.index] = event.remainingHealth;
    }

    expect(healthA).toEqual(log.finalSideA.map((entry) => entry.health));
    expect(healthB).toEqual(log.finalSideB.map((entry) => entry.health));
    const ending = log.events.at(-1);
    expect(ending?.type).toBe("battleEnd");
    if (ending?.type === "battleEnd") {
      expect(log.winner).toBe(ending.winner);
    }
  });

  it("stops at the round cap when nobody can faint", () => {
    const log = resolveBattle(lineup(card("a", 0, 5)), lineup(card("b", 0, 5)), 1);
    const strikes = log.events.filter((event) => event.type === "strike");
    expect(strikes).toHaveLength(MAX_BATTLE_ROUNDS);
    expect(log.winner).toBe("draw");
    expect(log.events.at(-1)).toEqual({
      type: "battleEnd",
      winner: "draw",
      roundLimitReached: true,
    });
  });

  it("ends immediately when one lineup has no living card", () => {
    const log = resolveBattle(lineup(), lineup(card("b", 2, 3)), 4);
    expect(log.winner).toBe("B");
    expect(log.events.map((event) => event.type)).toEqual(["battleStart", "battleEnd"]);
  });

  it("rejects an oversized lineup and a duplicate instance id", () => {
    const tooMany = lineup(card("a", 1, 1), card("b", 1, 1), card("c", 1, 1), card("d", 1, 1), card("e", 1, 1));
    expect(() => resolveBattle(tooMany, lineup(), 1)).toThrow(/at most 4/);

    const shared = card("same", 1, 1);
    const copy = { ...shared };
    expect(() => resolveBattle(lineup(shared), lineup(copy), 1)).toThrow(/Duplicate/);
  });
});
