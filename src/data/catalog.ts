export interface CardInfo {
  id: string;
  name: string;
  type: "monster" | "item" | "trick";
  attack: number;
  health: number;
  text: string;
}

export const cards: readonly CardInfo[] = [
  { id: "alley_moth", name: "Alley Moth", type: "monster", attack: 2, health: 3, text: "On faint: the new Front gets +1 attack this fight." },
  { id: "drainpipe_hound", name: "Drainpipe Hound", type: "monster", attack: 3, health: 4, text: "The first time this becomes Front, it strikes twice." },
  { id: "filing_imp", name: "Filing Imp", type: "monster", attack: 1, health: 2, text: "Start of fight: copy the enemy Front's attack." },
  { id: "soft_brick", name: "Soft Brick", type: "monster", attack: 0, health: 7, text: "Guardian. Moves to the Front. Deals 0. Attack cannot be raised." },
  { id: "gutter_choir", name: "Gutter Choir", type: "monster", attack: 2, health: 4, text: "At each clash, +1 attack per Graveyard card, up to +3." },
  { id: "claim_stub", name: "Claim Stub", type: "monster", attack: 1, health: 3, text: "Start of fight: revive the top of your Graveyard to the last empty Walk slot, or to the bag if the Walk is full." },
  { id: "tooth_jar", name: "Tooth Jar", type: "monster", attack: 2, health: 3, text: "When an ally enters your Graveyard, this gains +1 health this fight." },
  { id: "night_stench", name: "Night Stench", type: "monster", attack: 3, health: 2, text: "On strike: the enemy Front gets -1 attack this fight." },
  { id: "paper_louse", name: "Paper Louse", type: "monster", attack: 2, health: 2, text: "On faint: if the enemy Graveyard has a card, consume the top and deal 2 to the enemy Front." },
  { id: "shift_lead", name: "Shift Lead", type: "monster", attack: 3, health: 3, text: "Start of fight: move to the Front, then +1 attack this fight." },
  { id: "lost_and_found", name: "Lost-and-Found", type: "monster", attack: 1, health: 5, text: "On faint, once: revive to the last empty Walk slot at 2 health. A second faint is normal." },
  { id: "stamp_fiend", name: "Stamp Fiend", type: "monster", attack: 4, health: 2, text: "On strike: if your Graveyard has 2 or more cards, deal 1 more to the enemy Front." },
  { id: "bin_cat", name: "Bin Cat", type: "monster", attack: 2, health: 3, text: "When an ally enters your Graveyard, step one slot forward if this is not the Front." },
  { id: "redacted_hound", name: "Redacted Hound", type: "monster", attack: 2, health: 5, text: "Start of fight: if this is a fusion, +2 attack this fight." },
  { id: "overtime_bat", name: "Overtime Bat", type: "monster", attack: 1, health: 4, text: "On faint: deal 1 to the enemy Front, then 1 to the creature in the slot behind if it is living." },
  { id: "missed_shift", name: "Missed Shift", type: "monster", attack: 3, health: 5, text: "Start of fight: -1 attack if your Graveyard is empty. +2 attack if it has 3 or more." },
  { id: "supervisor", name: "Street Supervisor", type: "monster", attack: 4, health: 9, text: "On faint, once: revive to the last empty Walk slot at 3 health." },
  { id: "paper_collar", name: "Paper Collar", type: "item", attack: 0, health: 1, text: "+1 max health while attached." },
  { id: "day_old_chow", name: "Day-Old Chow", type: "item", attack: 2, health: 0, text: "+2 attack while attached." },
  { id: "claim_ticket", name: "Claim Ticket", type: "item", attack: 0, health: 0, text: "Start of fight: revive the top of your Graveyard to the last empty Walk slot, or to the bag if the Walk is full." },
  { id: "splint_stamp", name: "Splint Stamp", type: "item", attack: 0, health: 0, text: "The first time the wearer would be buried, revive it in the same slot at 1 health." },
  { id: "mute_muzzle", name: "Mute Muzzle", type: "item", attack: -1, health: 3, text: "-1 attack (minimum 0) and +3 max health while attached." },
  { id: "lights_out", name: "Lights Out", type: "trick", attack: 0, health: 0, text: "The next exchange, both Fronts deal 0." },
  { id: "roll_call", name: "Roll Call", type: "trick", attack: 0, health: 0, text: "Revive the top of your Graveyard to the last empty Walk slot at full health + 1 this fight, or to the bag at full health." },
  { id: "false_alarm", name: "False Alarm", type: "trick", attack: 0, health: 0, text: "Swap your Front with your last creature. The Front gets +1 attack this fight." },
  { id: "inventory_error", name: "Inventory Error", type: "trick", attack: 0, health: 0, text: "Release the top of your Graveyard. The Front gets +2 attack and +2 health this fight. If the Graveyard is empty, the Front gets +1 attack instead." },
];

export function cardInfo(id: string): CardInfo {
  const card = cards.find((entry) => entry.id === id);
  if (!card) {
    throw new Error(`Unknown card ${id}.`);
  }
  return card;
}

export const monsterIds = cards.filter((card) => card.type === "monster" && card.id !== "supervisor").map((card) => card.id);
export const itemIds = cards.filter((card) => card.type === "item").map((card) => card.id);
export const trickIds = cards.filter((card) => card.type === "trick").map((card) => card.id);
export const rewardPool = [...monsterIds, ...itemIds, ...trickIds];
export const eliteFirst = [
  "claim_stub",
  "gutter_choir",
  "lost_and_found",
  "stamp_fiend",
  "missed_shift",
  "redacted_hound",
  "claim_ticket",
  "splint_stamp",
  "roll_call",
  "inventory_error",
];

export const starterMonsterIds = [
  "alley_moth",
  "drainpipe_hound",
  "soft_brick",
  "filing_imp",
  "overtime_bat",
  "bin_cat",
  "night_stench",
  "tooth_jar",
];
export const starterItemIds = ["paper_collar", "day_old_chow"];
export const starterTrickIds = ["lights_out"];

export interface EncounterSlot {
  cardId: string;
  attack: number;
  health: number;
}

export interface Encounter {
  id: string;
  name: string;
  slots: (EncounterSlot | null)[];
}

function encounter(id: string, name: string, slots: (EncounterSlot | null)[]): Encounter {
  return { id, name, slots: [...slots, null, null, null, null].slice(0, 4) };
}

export const encounters: readonly Encounter[] = [
  encounter("c1_a", "Alley pair", [
    { cardId: "filing_imp", attack: 1, health: 2 },
    { cardId: "alley_moth", attack: 2, health: 3 },
  ]),
  encounter("c1_b", "Bin and bat", [
    { cardId: "bin_cat", attack: 2, health: 3 },
    { cardId: "overtime_bat", attack: 1, health: 4 },
  ]),
  encounter("c2_a", "Alley watch", [
    { cardId: "night_stench", attack: 3, health: 2 },
    { cardId: "alley_moth", attack: 2, health: 3 },
    { cardId: "paper_louse", attack: 2, health: 2 },
  ]),
  encounter("c2_b", "Brick and imp", [
    { cardId: "soft_brick", attack: 0, health: 7 },
    { cardId: "filing_imp", attack: 1, health: 2 },
  ]),
  encounter("c2_c", "Hound and cat", [
    { cardId: "drainpipe_hound", attack: 3, health: 4 },
    { cardId: "bin_cat", attack: 2, health: 3 },
  ]),
  encounter("c3_a", "Choir", [
    { cardId: "gutter_choir", attack: 2, health: 4 },
    { cardId: "tooth_jar", attack: 2, health: 3 },
    { cardId: "alley_moth", attack: 2, health: 3 },
  ]),
  encounter("c3_b", "Shift", [
    { cardId: "shift_lead", attack: 3, health: 3 },
    { cardId: "night_stench", attack: 3, health: 2 },
    { cardId: "overtime_bat", attack: 1, health: 4 },
  ]),
  encounter("c4_a", "Stamps", [
    { cardId: "stamp_fiend", attack: 4, health: 2 },
    { cardId: "missed_shift", attack: 3, health: 5 },
    { cardId: "paper_louse", attack: 2, health: 2 },
  ]),
  encounter("c4_b", "Found", [
    { cardId: "lost_and_found", attack: 1, health: 5 },
    { cardId: "drainpipe_hound", attack: 3, health: 4 },
    { cardId: "night_stench", attack: 3, health: 2 },
  ]),
  encounter("elite_a", "Elite brick", [
    { cardId: "soft_brick", attack: 0, health: 8 },
    { cardId: "stamp_fiend", attack: 4, health: 3 },
    { cardId: "gutter_choir", attack: 2, health: 5 },
    { cardId: "claim_stub", attack: 1, health: 3 },
  ]),
  encounter("elite_b", "Elite hound", [
    { cardId: "redacted_hound", attack: 2, health: 6 },
    { cardId: "missed_shift", attack: 3, health: 6 },
    { cardId: "tooth_jar", attack: 2, health: 4 },
  ]),
  encounter("street_supervisor", "The Street Supervisor", [
    { cardId: "supervisor", attack: 4, health: 9 },
    { cardId: "night_stench", attack: 3, health: 3 },
    { cardId: "soft_brick", attack: 0, health: 8 },
    { cardId: "stamp_fiend", attack: 4, health: 3 },
  ]),
];

export const fightPools: Record<number, readonly string[]> = {
  1: ["c1_a", "c1_b"],
  2: ["c2_a", "c2_b", "c2_c"],
  3: ["c3_a", "c3_b"],
  4: ["c4_a", "c4_b"],
};

export const elitePool = ["elite_a", "elite_b"] as const;

export function encounterById(id: string): Encounter {
  const found = encounters.find((entry) => entry.id === id);
  if (!found) {
    throw new Error(`Unknown encounter ${id}.`);
  }
  return found;
}

export interface LarkLine {
  id: string;
  text: string;
}

export const larkLines: readonly LarkLine[] = [
  { id: "arrival", text: "You can leave them here. The house will keep them." },
  { id: "desk", text: "The pens are down the hall. I will be here." },
  { id: "training", text: "They will come back heavier. Or they will not." },
  { id: "binding", text: "Two go in. One returns." },
  { id: "cold", text: "They are not gone. They are waiting in the quiet." },
  { id: "claim", text: "Take them when you are ready." },
  { id: "gate", text: "The gate is open." },
  { id: "win_empty", text: "You brought them all back." },
  { id: "win_gy", text: "Some of them are in the quiet. They can be taken home." },
  { id: "loss", text: "The street does not keep what you send. Come in." },
  { id: "gy", text: "The pile is only a place to wait." },
  { id: "boss", text: "Something at the end of the street is waiting." },
  { id: "stray", text: "If it followed you, it stays." },
  { id: "idle", text: "I am still here." },
  { id: "night", text: "It is late. That is when this house is for." },
];

export function larkLine(id: string): string {
  return larkLines.find((line) => line.id === id)?.text ?? "";
}
