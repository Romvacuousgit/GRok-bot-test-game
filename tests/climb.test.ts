import { describe, expect, it } from "vitest";
import {
  applyRest,
  hpOf,
  resolveClimbFight,
  shopOffers,
  startClimb,
  takeDraft,
  treasureReward,
} from "../src/flow/climb";
import { createNewSave } from "../src/flow/play";
import {
  CARD_PRICE,
  CLIMB_TOP,
  ELITE_GOLD,
  FIGHT_GOLD,
  STARTING_GOLD,
  generateClimb,
  parseSave,
  type MapNode,
} from "../src/sim";

describe("generateClimb", () => {
  it("is identical for one seed", () => {
    expect(generateClimb(4)).toEqual(generateClimb(4));
    const shapes = new Set<string>();
    for (let seed = 1; seed <= 8; seed += 1) {
      shapes.add(JSON.stringify(generateClimb(seed).nodes.map((node) => [node.id, node.type])));
    }
    expect(shapes.size).toBeGreaterThan(1);
  });

  it("builds a connected climb with the required rooms", () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const map = generateClimb(seed);
      const floors = new Map<number, MapNode[]>();
      for (const node of map.nodes) {
        floors.set(node.col, [...(floors.get(node.col) ?? []), node]);
      }
      expect(floors.size).toBe(CLIMB_TOP + 1);
      expect(floors.get(0)?.map((node) => node.type)).toEqual(["start"]);
      expect(floors.get(CLIMB_TOP)?.map((node) => node.type)).toEqual(["boss"]);
      expect(floors.get(13)?.every((node) => node.type === "rest")).toBe(true);
      expect(map.nodes.some((node) => node.type === "elite" && node.col > 1)).toBe(true);
      expect(map.nodes.some((node) => node.col === 1 && node.type === "elite")).toBe(false);
      expect(map.nodes.some((node) => node.type === "shop")).toBe(true);
      expect(map.nodes.some((node) => node.type === "event")).toBe(true);
      expect(map.nodes.some((node) => node.type === "treasure")).toBe(true);
      expect(map.nodes.some((node) => node.type === "fight")).toBe(true);
      for (const node of map.nodes) {
        if (node.col < CLIMB_TOP) {
          expect(map.edges.some((edge) => edge.from === node.id)).toBe(true);
        }
        if (node.col > 0) {
          expect(map.edges.some((edge) => edge.to === node.id)).toBe(true);
        }
      }
      const seen = new Set(["f0r1"]);
      const queue = ["f0r1"];
      while (queue.length > 0) {
        const id = queue.shift();
        for (const edge of map.edges) {
          if (edge.from === id && !seen.has(edge.to)) {
            seen.add(edge.to);
            queue.push(edge.to);
          }
        }
      }
      expect(seen.has("f14r1")).toBe(true);
    }
  });
});

describe("climb rewards", () => {
  it("pays gold, offers 3 cards, and can skip the card", () => {
    const fresh = createNewSave();
    const ids = fresh.collection.slice(0, 4).map((monster) => monster.instanceId);
    let save = startClimb(fresh, {
      seed: 3,
      bagIds: ids,
      walk: [ids[0] ?? null, ids[1] ?? null, ids[2] ?? null, null],
      trickId: null,
    });
    const fight = save.run?.map.nodes.find((node) => node.type === "fight");
    expect(fight).toBeTruthy();
    save = {
      ...save,
      run: save.run ? { ...save.run, currentNodeId: fight?.id ?? "" } : null,
    };
    const before = save.run?.bag.length ?? 0;
    const settled = resolveClimbFight(save, fight?.id ?? "");
    if (settled.outcome.result === "A" && settled.draft) {
      expect(settled.save.run?.gold).toBe(STARTING_GOLD + FIGHT_GOLD);
      expect(settled.draft).toHaveLength(3);
      const skipped = takeDraft(settled.save, fight?.id ?? "", null);
      expect(skipped.run?.bag).toHaveLength(before);
      const again = resolveClimbFight(save, fight?.id ?? "");
      expect(again.draft).toEqual(settled.draft);
    } else {
      expect(settled.save.run?.status).toBe("lost");
    }
  });

  it("gives an elite relic and a priced shop list from the seed", () => {
    const fresh = createNewSave();
    const ids = fresh.collection.slice(0, 4).map((monster) => monster.instanceId);
    const save = startClimb(fresh, { seed: 8, bagIds: ids, walk: [ids[0] ?? null, null, null, null], trickId: null });
    const elite = save.run?.map.nodes.find((node) => node.type === "elite");
    expect(elite).toBeTruthy();
    const standing = { ...save, run: save.run ? { ...save.run, currentNodeId: elite?.id ?? "" } : null };
    const first = resolveClimbFight(standing, elite?.id ?? "");
    const second = resolveClimbFight(standing, elite?.id ?? "");
    expect(second.draft).toEqual(first.draft);
    expect(second.relic).toBe(first.relic);
    if (first.outcome.result === "A") {
      expect(first.save.run?.gold).toBe(STARTING_GOLD + ELITE_GOLD);
      expect(first.relic).toBeTruthy();
    }
    const shop = save.run?.map.nodes.find((node) => node.type === "shop");
    expect(shop).toBeTruthy();
    const offers = shopOffers(save, shop?.id ?? "");
    expect(offers.map((offer) => offer.price)).toContain(CARD_PRICE);
    expect(shopOffers(save, shop?.id ?? "")).toEqual(offers);
    const treasure = save.run?.map.nodes.find((node) => node.type === "treasure");
    expect(treasureReward(save, treasure?.id ?? "")).toEqual(treasureReward(save, treasure?.id ?? ""));
  });

  it("keeps damage between fights and heals it at camp", () => {
    const fresh = createNewSave();
    const monster = fresh.collection[0];
    expect(monster).toBeTruthy();
    let save = startClimb(fresh, {
      seed: 1,
      bagIds: [monster?.instanceId ?? ""],
      walk: [monster?.instanceId ?? null, null, null, null],
      trickId: null,
    });
    const hurt = save.run?.bag[0];
    expect(hurt).toBeTruthy();
    save = {
      ...save,
      run: save.run
        ? { ...save.run, bag: [{ ...hurt!, currentHealth: 1 }] }
        : null,
    };
    expect(hpOf(save.run?.bag[0]!, save.items)).toBe(1);
    const rest = save.run?.map.nodes.find((node) => node.type === "rest" && node.col === 13);
    expect(rest).toBeTruthy();
    save = applyRest(save, rest?.id ?? "", "heal");
    expect(hpOf(save.run?.bag[0]!, save.items)).toBeGreaterThan(1);
  });
});

describe("save version", () => {
  it("rejects a version 1 save so the game can start fresh", () => {
    const modern = createNewSave();
    expect(parseSave({ ...modern, version: 1 })).toBeNull();
    expect(parseSave(modern)?.version).toBe(2);
  });
});
