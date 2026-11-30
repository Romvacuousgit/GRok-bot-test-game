import { cardInfo, itemIds, monsterIds, starterMonsterIds, trickIds } from "../data";
import { attachItem } from "./play";
import { startClimb } from "./climb";
import { hashSeed, mulberry32, pick, pickN, type SaveData } from "../sim";

export const POUND_SEARCHES = 6;
export const POUND_SPOTS = 8;

export interface PoundSpot {
  index: number;
  cardId: string;
  kind: "monster" | "item" | "trick";
  choice: boolean;
}

/**
 * Eight hiding spots for one run seed. Six of them are creatures, so any six searches
 * include at least four creatures. The two non-creatures ask the player to keep or put back.
 */
export function planPound(seed: number): PoundSpot[] {
  const rng = mulberry32(hashSeed(seed, "pound"));
  const monsters = pickN(rng, starterMonsterIds, 6);
  const others = [...itemIds, ...trickIds];
  const firstOther = pick(rng, others);
  const secondOther = pick(
    rng,
    others.filter((id) => id !== firstOther),
  );
  const cards = [...monsters, firstOther, secondOther];
  const order = pickN(
    rng,
    cards.map((_, index) => index),
    cards.length,
  );
  const spots = order.map((cardIndex, index) => {
    const cardId = cards[cardIndex];
    if (!cardId) {
      throw new Error("The pound missed a card.");
    }
    const kind = monsterIds.includes(cardId) ? "monster" : itemIds.includes(cardId) ? "item" : "trick";
    return { index, cardId, kind, choice: kind !== "monster" } as PoundSpot;
  });
  return spots;
}

export function beginFromSearch(
  save: SaveData,
  opts: {
    seed: number;
    monsters: string[];
    items: string[];
    tricks: string[];
    walk: (number | null)[];
    attachments: { monsterIndex: number; itemIndex: number }[];
  },
): SaveData {
  if (opts.monsters.length > 6) {
    throw new Error("A night bag holds at most 6.");
  }
  let next = save;
  const monsterIdsKept: string[] = [];
  for (const cardId of opts.monsters) {
    const card = cardInfo(cardId);
    if (card.type !== "monster") {
      throw new Error("Only a creature can join the bag.");
    }
    const minted = mint(next, "m");
    next = {
      ...minted.save,
      collection: [
        ...minted.save.collection,
        {
          instanceId: minted.id,
          cardId,
          attack: card.attack,
          health: card.health,
          trainCount: 0,
          fusionGeneration: 0,
        },
      ],
    };
    monsterIdsKept.push(minted.id);
  }
  const itemIdsKept: string[] = [];
  for (const cardId of opts.items) {
    const card = cardInfo(cardId);
    if (card.type !== "item") {
      throw new Error("That find is not an item.");
    }
    const minted = mint(next, "i");
    next = { ...minted.save, items: [...minted.save.items, { instanceId: minted.id, cardId }] };
    itemIdsKept.push(minted.id);
  }
  let trickId: string | null = null;
  for (const cardId of opts.tricks) {
    const card = cardInfo(cardId);
    if (card.type !== "trick") {
      throw new Error("That find is not a trick.");
    }
    const minted = mint(next, "t");
    next = { ...minted.save, tricks: [...minted.save.tricks, { instanceId: minted.id, cardId }] };
    if (!trickId) {
      trickId = minted.id;
    }
  }
  for (const link of opts.attachments) {
    const monsterId = monsterIdsKept[link.monsterIndex];
    const itemId = itemIdsKept[link.itemIndex];
    if (monsterId && itemId) {
      next = attachItem(next, monsterId, itemId);
    }
  }
  const walk = [0, 1, 2, 3].map((slot) => {
    const index = opts.walk[slot];
    return index === null || index === undefined ? null : (monsterIdsKept[index] ?? null);
  });
  return startClimb(next, { seed: opts.seed, bagIds: monsterIdsKept, walk, trickId });
}

function mint(save: SaveData, prefix: string): { save: SaveData; id: string } {
  return {
    save: { ...save, nextInstanceSeq: save.nextInstanceSeq + 1 },
    id: `${prefix}_${save.nextInstanceSeq}`,
  };
}
