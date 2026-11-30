import type { Rng } from "./rng";
import { pickN } from "./rng";

export const STARTING_GOLD = 50;
export const FIGHT_GOLD = 12;
export const ELITE_GOLD = 25;
export const TREASURE_GOLD = 20;
export const BOSS_GOLD = 40;
export const CARD_PRICE = 35;
export const ITEM_PRICE = 40;
export const REMOVAL_PRICE = 25;

/** Up to `count` distinct ids. Prefer ids the player owns fewer than 3 of, then fill from the pool. */
export function pickOffers(rng: Rng, pool: readonly string[], owned: (id: string) => number, count: number): string[] {
  const fresh = pool.filter((id) => owned(id) < 3);
  let picked = pickN(rng, fresh.length > 0 ? fresh : pool, count);
  if (picked.length < count) {
    picked = [...picked, ...pickN(rng, pool.filter((id) => !picked.includes(id)), count - picked.length)];
  }
  return picked;
}

export function goldFor(type: "fight" | "elite" | "boss" | "treasure"): number {
  if (type === "fight") {
    return FIGHT_GOLD;
  }
  if (type === "elite") {
    return ELITE_GOLD;
  }
  if (type === "treasure") {
    return TREASURE_GOLD;
  }
  return BOSS_GOLD;
}
