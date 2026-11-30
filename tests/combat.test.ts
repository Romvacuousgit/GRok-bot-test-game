import { describe, expect, it } from "vitest";
import { applyCombat, intentFor, openCombat, outgoingDamage, type CombatCard, type Fighter } from "../src/sim/combat";

function ally(id: string, cardId: string, hp: number, attack = 2): Fighter {
  return { id, side: "A", cardId, name: id, hp, maxHp: hp, block: 0, strength: 0, weak: 0, vulnerable: 0, poison: 0, attack };
}

function enemy(id: string, cardId: string, hp: number, attack: number): Fighter {
  return { id, side: "B", cardId, name: id, hp, maxHp: hp, block: 0, strength: 0, weak: 0, vulnerable: 0, poison: 0, attack };
}

function card(instanceId: string, defId: string, ownerId: string | null): CombatCard {
  return { instanceId, defId, ownerId, upgrade: false };
}

describe("combat", () => {
  it("shuffles the same deck the same way for one seed", () => {
    const cards = ["scratch", "hiss", "bite", "guard", "flutter", "dust"].map((id, index) => card(`c${index}`, id, "a"));
    const first = openCombat({ seed: 7, allies: [ally("a", "bin_cat", 10)], enemies: [enemy("e", "soft_brick", 8, 0)], cards });
    const second = openCombat({ seed: 7, allies: [ally("a", "bin_cat", 10)], enemies: [enemy("e", "soft_brick", 8, 0)], cards });
    expect(second.hand.map((entry) => entry.instanceId)).toEqual(first.hand.map((entry) => entry.instanceId));
    expect(second.draw.map((entry) => entry.instanceId)).toEqual(first.draw.map((entry) => entry.instanceId));
    expect(openCombat({ seed: 8, allies: [ally("a", "bin_cat", 10)], enemies: [enemy("e", "soft_brick", 8, 0)], cards }).hand).not.toEqual(first.hand);
  });

  it("spends damage through block", () => {
    const opened = openCombat({
      seed: 1,
      allies: [ally("a", "bin_cat", 12)],
      enemies: [{ ...enemy("e", "filing_imp", 10, 1), block: 4 }],
      cards: [card("a:scratch", "scratch", "a")],
    });
    const played = applyCombat(opened, { type: "play", cardId: "a:scratch", targetId: "e" });
    expect(played.enemies[0]?.hp).toBe(8);
    expect(played.enemies[0]?.block).toBe(0);
    expect(played.energy).toBe(2);
  });

  it("a 0-damage action and a dead fighter deal nothing", () => {
    const brick = openCombat({
      seed: 2,
      allies: [ally("a", "soft_brick", 10, 0)],
      enemies: [enemy("e", "filing_imp", 9, 1)],
      cards: [card("a:sit", "sit", "a")],
    });
    const sat = applyCombat(brick, { type: "play", cardId: "a:sit", targetId: null });
    expect(sat.enemies[0]?.hp).toBe(9);
    expect(sat.allies[0]?.block).toBe(5);
    const dead = ally("a", "bin_cat", 0);
    const idle = applyCombat(
      { ...brick, allies: [dead], hand: [card("a:scratch", "scratch", "a")], draw: [], discard: [], energy: 3 },
      { type: "play", cardId: "a:scratch", targetId: "e" },
    );
    expect(idle.enemies[0]?.hp).toBe(9);
    expect(outgoingDamage(dead, enemy("e", "filing_imp", 9, 1), 8)).toBe(0);
    expect(outgoingDamage({ ...ally("a", "bin_cat", 10), strength: 2 }, enemy("e", "filing_imp", 9, 1), 0)).toBe(0);
    expect(outgoingDamage({ ...ally("a", "bin_cat", 10), strength: 2 }, enemy("e", "filing_imp", 9, 1), 4)).toBe(6);
  });

  it("does not let a dead enemy or a 0-attack enemy deal damage", () => {
    const state = openCombat({
      seed: 3,
      allies: [ally("a", "bin_cat", 20)],
      enemies: [enemy("dead", "stamp_fiend", 0, 4), enemy("brick", "soft_brick", 8, 0)],
      cards: [],
    });
    const ended = applyCombat(state, { type: "end" });
    expect(ended.allies[0]?.hp).toBe(20);
    expect(ended.result).toBe("ongoing");
    expect(intentFor(enemy("brick", "soft_brick", 8, 0), 1, 3)).toEqual({ kind: "block", value: 8, label: "Block 8" });
    const boss = intentFor(enemy("boss", "supervisor", 9, 4), 1, 3);
    const again = intentFor(enemy("boss", "supervisor", 9, 4), 1, 3);
    expect(again).toEqual(boss);
    expect(boss.kind).toBe("attack");
  });
});
