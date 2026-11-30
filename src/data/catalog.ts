export interface CardInfo {
  id: string;
  name: string;
  type: "monster" | "item" | "trick";
  attack: number;
  health: number;
  text: string;
}

export const cards: readonly CardInfo[] = [
  { id: "alley_moth", name: "Alley Moth", type: "monster", attack: 2, health: 3, text: "Adds Flutter (deal 5) and Dust (deal 3, apply 1 Weak)." },
  { id: "drainpipe_hound", name: "Drainpipe Hound", type: "monster", attack: 3, health: 4, text: "Adds Bite (deal 8) and Guard (gain 7 Block)." },
  { id: "filing_imp", name: "Filing Imp", type: "monster", attack: 1, health: 2, text: "Adds Paperwork (draw 1) and Red Ink (deal 4)." },
  { id: "soft_brick", name: "Soft Brick", type: "monster", attack: 0, health: 7, text: "Adds Brace (gain 10 Block) and Sit (gain 5 Block). These cards deal no damage." },
  { id: "gutter_choir", name: "Gutter Choir", type: "monster", attack: 2, health: 4, text: "Adds Chorus (deal 5) and Wail (1 Vulnerable to every enemy)." },
  { id: "claim_stub", name: "Claim Stub", type: "monster", attack: 1, health: 3, text: "Adds Stub (gain 4 Block) and Claim (draw 2)." },
  { id: "tooth_jar", name: "Tooth Jar", type: "monster", attack: 2, health: 3, text: "Adds Gnash (deal 7) and Rattle (gain 1 Strength)." },
  { id: "night_stench", name: "Night Stench", type: "monster", attack: 3, health: 2, text: "Adds Reek (deal 4, apply 2 Weak) and Haze (1 Weak to every enemy)." },
  { id: "paper_louse", name: "Paper Louse", type: "monster", attack: 2, health: 2, text: "Adds Nibble (deal 6) and Shred (apply 3 Poison)." },
  { id: "shift_lead", name: "Shift Lead", type: "monster", attack: 3, health: 3, text: "Adds Order (gain 2 Strength) and Clock In (deal 7)." },
  { id: "lost_and_found", name: "Lost-and-Found", type: "monster", attack: 1, health: 5, text: "Adds Lucky Hit (deal 5) and Retrieve (draw 2)." },
  { id: "stamp_fiend", name: "Stamp Fiend", type: "monster", attack: 4, health: 2, text: "Adds Stamp (deal 9) and Mark (apply 2 Vulnerable)." },
  { id: "bin_cat", name: "Bin Cat", type: "monster", attack: 2, health: 3, text: "Adds Scratch (deal 6) and Hiss (apply 2 Weak)." },
  { id: "redacted_hound", name: "Redacted Hound", type: "monster", attack: 2, health: 5, text: "Adds Blackout (deal 8) and Redact (gain 6 Block)." },
  { id: "overtime_bat", name: "Overtime Bat", type: "monster", attack: 1, health: 4, text: "Adds Dive (deal 5) and Clock Out (gain 6 Block)." },
  { id: "missed_shift", name: "Missed Shift", type: "monster", attack: 3, health: 5, text: "Adds Late Strike (deal 12, costs 2) and Nap (gain 8 Block)." },
  { id: "supervisor", name: "Street Supervisor", type: "monster", attack: 4, health: 9, text: "Adds Write Up (deal 10) and Overtime (deal 14, costs 2)." },
  { id: "paper_collar", name: "Paper Collar", type: "item", attack: 0, health: 1, text: "+1 max health while attached. Adds a card: gain 8 Block." },
  { id: "day_old_chow", name: "Day-Old Chow", type: "item", attack: 2, health: 0, text: "+2 attack while attached. Adds a card: gain 2 Strength." },
  { id: "claim_ticket", name: "Claim Ticket", type: "item", attack: 0, health: 0, text: "Adds a card: draw 1 and gain 4 Block." },
  { id: "splint_stamp", name: "Splint Stamp", type: "item", attack: 0, health: 0, text: "Adds a card: gain 12 Block." },
  { id: "mute_muzzle", name: "Mute Muzzle", type: "item", attack: -1, health: 3, text: "-1 attack (minimum 0) and +3 max health while attached. Adds a card: apply 3 Weak. That card deals no damage." },
  { id: "lights_out", name: "Lights Out", type: "trick", attack: 0, health: 0, text: "Adds a card: apply 2 Weak to every enemy." },
  { id: "roll_call", name: "Roll Call", type: "trick", attack: 0, health: 0, text: "Adds a card: draw 3." },
  { id: "false_alarm", name: "False Alarm", type: "trick", attack: 0, health: 0, text: "Adds a card: gain 1 Strength and 5 Block." },
  { id: "inventory_error", name: "Inventory Error", type: "trick", attack: 0, health: 0, text: "Adds a card: draw 2." },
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
