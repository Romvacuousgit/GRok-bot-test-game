import { describe, expect, it } from "vitest";
import { createNewSave } from "../src/flow/play";
import { startClimb } from "../src/flow/climb";
import { applyDebug } from "../src/flow/debug";
import { applyCombat, openCombat, type Fighter } from "../src/sim/combat";

describe("applyDebug", () => {
  it("adds gold without touching anything else random", () => {
    const fresh = createNewSave();
    const id = fresh.collection[0]?.instanceId ?? "";
    const save = startClimb(fresh, { seed: 4, bagIds: [id], walk: [id, null, null, null], trickId: null });
    const next = applyDebug(save, null, { type: "gainGold", amount: 50 });
    expect(next.save.run?.gold).toBe((save.run?.gold ?? 0) + 50);
    expect(next.save.run?.seed).toBe(4);
    expect(next.combat).toBeNull();
  });

  it("god mode stops damage to your side", () => {
    const ally: Fighter = {
      id: "a",
      side: "A",
      cardId: "bin_cat",
      name: "Bin Cat",
      hp: 6,
      maxHp: 6,
      block: 0,
      strength: 0,
      weak: 0,
      vulnerable: 0,
      poison: 0,
      attack: 2,
    };
    const enemy: Fighter = {
      id: "boss",
      side: "B",
      cardId: "supervisor",
      name: "Street Supervisor",
      hp: 9,
      maxHp: 9,
      block: 0,
      strength: 0,
      weak: 0,
      vulnerable: 0,
      poison: 0,
      attack: 4,
    };
    const opened = openCombat({ seed: 1, allies: [ally], enemies: [enemy], cards: [] });
    const shielded = applyDebug(createNewSave(), opened, { type: "godMode", on: true }).combat;
    expect(shielded?.godMode).toBe(true);
    const ended = applyCombat(shielded ?? opened, { type: "end" });
    expect(ended.allies[0]?.hp).toBe(6);
  });
});
