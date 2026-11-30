import { describe, expect, it } from "vitest";
import { resolveBattle, type BattleInput, type MonsterInstance } from "../src/sim";

function monster(
  instanceId: string,
  cardId: string,
  attack: number,
  health: number,
  extra: Partial<MonsterInstance> = {},
): MonsterInstance {
  return {
    instanceId,
    cardId,
    attack,
    health,
    trainCount: 0,
    fusionGeneration: 0,
    ...extra,
  };
}

function side(
  slots: (MonsterInstance | null)[],
  extra: Partial<BattleInput> = {},
): BattleInput {
  const walk: (MonsterInstance | null)[] = [null, null, null, null];
  slots.forEach((entry, index) => {
    walk[index] = entry;
  });
  return { walk, graveyard: [], ...extra };
}

describe("resolveBattle", () => {
  it("returns an identical log for the same inputs and seed", () => {
    const a = side([monster("a", "alley_moth", 2, 3), monster("b", "drainpipe_hound", 3, 4)]);
    const b = side([monster("c", "night_stench", 3, 2), monster("d", "bin_cat", 2, 3)]);
    const first = resolveBattle(a, b, 42);
    const second = resolveBattle(a, b, 42);
    expect(second).toEqual(first);
    expect(JSON.parse(JSON.stringify(first.log))).toEqual(first.log);
    expect(a.walk[0]?.health).toBe(3);
  });

  it("a dead Front deals no damage in the same exchange", () => {
    const outcome = resolveBattle(
      side([monster("a", "alley_moth", 5, 5)]),
      side([monster("b", "bin_cat", 5, 5)]),
      1,
    );
    const hits = outcome.log.filter((event) => event.type === "hit" && event.exchange === 1);
    expect(hits).toEqual([expect.objectContaining({ sourceId: "a", damage: 5, remainingHealth: 0 })]);
    expect(outcome.sideA.walk[0]?.health).toBe(5);
    expect(outcome.sideB.graveyard.map((entry) => entry.instanceId)).toEqual(["b"]);
    expect(outcome.result).toBe("A");
  });

  it("a 0-attack Front deals 0", () => {
    const outcome = resolveBattle(
      side([monster("brick", "soft_brick", 0, 7)]),
      side([monster("moth", "alley_moth", 2, 3)]),
      4,
    );
    const fromBrick = outcome.log.filter((event) => event.type === "hit" && event.sourceId === "brick");
    expect(fromBrick).toEqual([]);
    expect(outcome.log.some((event) => event.type === "clash" && event.atkA === 0)).toBe(true);
    const mothHits = outcome.log.filter((event) => event.type === "hit" && event.sourceId === "moth");
    expect(mothHits.every((event) => event.type === "hit" && event.damage === 2)).toBe(true);
  });

  it("a 0-attack creature with an attack buff deals the buffed amount", () => {
    const outcome = resolveBattle(
      side([monster("shift", "missed_shift", 0, 8)], {
        graveyard: [
          monster("g1", "alley_moth", 1, 1),
          monster("g2", "alley_moth", 1, 1),
          monster("g3", "alley_moth", 1, 1),
        ],
      }),
      side([monster("wall", "soft_brick", 0, 40)]),
      9,
    );
    const hit = outcome.log.find((event) => event.type === "hit" && event.sourceId === "shift");
    expect(hit).toMatchObject({ damage: 2 });
    expect(outcome.log.some((event) => event.type === "hit" && event.sourceId === "wall" && event.damage > 0)).toBe(false);
  });

  it("swaps Soft Brick to the Front before the clash", () => {
    const outcome = resolveBattle(
      side([monster("moth", "alley_moth", 2, 3), null, monster("brick", "soft_brick", 0, 7)]),
      side([monster("cat", "bin_cat", 1, 6)]),
      1,
    );
    const swap = outcome.log.find((event) => event.type === "swap");
    const clash = outcome.log.find((event) => event.type === "clash");
    expect(swap).toEqual({ type: "swap", side: "A", fromSlot: 1, toSlot: 0 });
    expect(outcome.log.indexOf(swap!)).toBeLessThan(outcome.log.indexOf(clash!));
    expect(clash).toMatchObject({ atkA: 0 });
  });

  it("strikes twice the first time Drainpipe Hound becomes Front", () => {
    const outcome = resolveBattle(
      side([monster("hound", "drainpipe_hound", 3, 10)]),
      side([monster("wall", "soft_brick", 0, 20)]),
      3,
    );
    const hits = outcome.log.filter(
      (event) => event.type === "hit" && event.exchange === 1 && event.sourceId === "hound",
    );
    expect(hits).toEqual([
      expect.objectContaining({ damage: 3, remainingHealth: 17 }),
      expect.objectContaining({ damage: 3, remainingHealth: 14 }),
    ]);
    const later = outcome.log.filter(
      (event) => event.type === "hit" && event.exchange === 2 && event.sourceId === "hound",
    );
    expect(later).toHaveLength(1);
  });

  it("makes both Fronts deal 0 on the Lights Out exchange", () => {
    const outcome = resolveBattle(
      side([monster("a", "alley_moth", 4, 8)], { trickCardId: "lights_out" }),
      side([monster("b", "bin_cat", 4, 8)]),
      5,
    );
    const first = outcome.log.find((event) => event.type === "clash" && event.exchange === 1);
    const second = outcome.log.find((event) => event.type === "clash" && event.exchange === 2);
    expect(first).toMatchObject({ atkA: 0, atkB: 0, skipA: true, skipB: true });
    expect(second).toMatchObject({ atkA: 4, atkB: 4, skipA: false, skipB: false });
  });

  it("revives Lost-and-Found once, then sends the second faint to the Graveyard", () => {
    const outcome = resolveBattle(
      side([monster("laf", "lost_and_found", 1, 5)]),
      side([monster("hammer", "stamp_fiend", 5, 30)]),
      8,
    );
    const revives = outcome.log.filter((event) => event.type === "revive" && event.instanceId === "laf");
    const buried = outcome.log.filter((event) => event.type === "sentToGraveyard" && event.instanceId === "laf");
    expect(revives).toHaveLength(1);
    expect(revives[0]).toMatchObject({ health: 2 });
    expect(buried).toHaveLength(1);
    expect(outcome.sideA.graveyard.map((entry) => entry.instanceId)).toEqual(["laf"]);
  });

  it("ends in a draw when two exchanges deal nothing", () => {
    const outcome = resolveBattle(
      side([monster("a", "soft_brick", 0, 7)]),
      side([monster("b", "soft_brick", 0, 7)]),
      2,
    );
    expect(outcome.result).toBe("draw");
    const stalls = outcome.log.filter((event) => event.type === "stall");
    expect(stalls.map((event) => (event.type === "stall" ? event.exchange : 0))).toEqual([1, 2]);
    expect(outcome.log.at(-1)).toMatchObject({ type: "end", result: "draw", exchanges: 2 });
  });

  it("caps Gutter Choir grow at +3", () => {
    const choir = monster("choir", "gutter_choir", 2, 10);
    const wall = monster("wall", "soft_brick", 0, 40);
    const piled = Array.from({ length: 5 }, (_, index) => monster(`g${index}`, "alley_moth", 1, 1));
    const crowded = resolveBattle(side([choir], { graveyard: piled }), side([wall]), 1);
    const thin = resolveBattle(
      side([choir], { graveyard: piled.slice(0, 2) }),
      side([monster("wall2", "soft_brick", 0, 40)]),
      1,
    );
    const crowdedHit = crowded.log.find((event) => event.type === "hit" && event.sourceId === "choir");
    const thinHit = thin.log.find((event) => event.type === "hit" && event.sourceId === "choir");
    expect(crowdedHit).toMatchObject({ damage: 5 });
    expect(thinHit).toMatchObject({ damage: 4 });
  });

  it("keeps Graveyard order with the newest card on top", () => {
    const outcome = resolveBattle(
      side([
        monster("first", "alley_moth", 1, 1),
        monster("second", "bin_cat", 1, 1),
        monster("third", "filing_imp", 1, 1),
      ]),
      side([monster("hammer", "stamp_fiend", 6, 20)]),
      4,
    );
    expect(outcome.sideA.graveyard.map((entry) => entry.instanceId)).toEqual(["first", "second", "third"]);
    expect(outcome.sideA.graveyard.at(-1)?.instanceId).toBe("third");
  });

  it("consumes the top of the enemy Graveyard when Paper Louse faints", () => {
    const outcome = resolveBattle(
      side([monster("louse", "paper_louse", 2, 1)]),
      side([monster("front", "alley_moth", 5, 10)], {
        graveyard: [monster("old", "bin_cat", 1, 1), monster("top", "filing_imp", 1, 1)],
      }),
      6,
    );
    expect(outcome.sideB.graveyard.map((entry) => entry.instanceId)).toEqual(["old"]);
    expect(outcome.sideB.released.map((entry) => entry.instanceId)).toEqual(["top"]);
    expect(outcome.log.some((event) => event.type === "consumeGraveyard" && event.consumedCardId === "filing_imp")).toBe(
      true,
    );
  });

  it("gives Tooth Jar health when an ally enters the Graveyard and steps Bin Cat forward", () => {
    const outcome = resolveBattle(
      side([
        monster("fodder", "alley_moth", 1, 1),
        monster("jar", "tooth_jar", 2, 3),
        monster("cat", "bin_cat", 2, 4),
      ]),
      side([monster("hammer", "stamp_fiend", 4, 12)]),
      7,
    );
    const jarChange = outcome.log.find(
      (event) => event.type === "statChange" && event.instanceId === "jar" && event.health === 4,
    );
    expect(jarChange).toMatchObject({ maxHealth: 4 });
    expect(outcome.log).toContainEqual({ type: "swap", side: "A", fromSlot: 2, toSlot: 1 });
  });
});
