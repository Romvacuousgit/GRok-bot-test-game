import { describe, expect, it } from "vitest";
import { createNewSave } from "../src/flow/play";
import { POUND_SPOTS, beginFromSearch, planPound } from "../src/flow/search";

describe("planPound", () => {
  it("is the same plan for the same seed", () => {
    expect(planPound(4)).toEqual(planPound(4));
    expect(planPound(4)).not.toEqual(planPound(9));
  });

  it("puts at least four creatures in every set of six searches", () => {
    for (const seed of [1, 4, 9, 42, 99]) {
      const spots = planPound(seed);
      expect(spots).toHaveLength(POUND_SPOTS);
      const monsters = spots.filter((spot) => spot.kind === "monster");
      expect(monsters.length).toBeGreaterThanOrEqual(6);
      const choices = spots.filter((spot) => spot.choice);
      expect(choices.length).toBe(2);
      expect(choices.every((spot) => spot.kind !== "monster")).toBe(true);
    }
  });
});

describe("beginFromSearch", () => {
  it("opens a climb with the creatures that were kept", () => {
    const save = beginFromSearch(createNewSave(), {
      seed: 4,
      monsters: ["drainpipe_hound", "bin_cat", "night_stench", "alley_moth"],
      items: ["paper_collar"],
      tricks: ["lights_out"],
      walk: [0, 1, 2, 3],
      attachments: [{ monsterIndex: 0, itemIndex: 0 }],
    });
    expect(save.run?.status).toBe("active");
    expect(save.run?.bag.map((monster) => monster.cardId)).toEqual([
      "drainpipe_hound",
      "bin_cat",
      "night_stench",
      "alley_moth",
    ]);
    expect(save.run?.walk).toEqual(save.run?.bag.map((monster) => monster.instanceId));
    expect(save.run?.bag[0]?.attachedItemId).toBeTruthy();
    expect(save.run?.equippedTrickId).toBeTruthy();
  });
});
