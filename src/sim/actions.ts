export type ActionTarget = "enemy" | "all-enemies" | "none";

export type ActionEffect =
  | { kind: "damage"; amount: number }
  | { kind: "block"; amount: number }
  | { kind: "weak"; amount: number }
  | { kind: "vulnerable"; amount: number }
  | { kind: "poison"; amount: number }
  | { kind: "strength"; amount: number }
  | { kind: "draw"; amount: number };

export interface ActionDef {
  id: string;
  name: string;
  source: string;
  cost: number;
  target: ActionTarget;
  effects: ActionEffect[];
  text: string;
}

function card(
  id: string,
  name: string,
  source: string,
  cost: number,
  target: ActionTarget,
  effects: ActionEffect[],
  text: string,
): ActionDef {
  return { id, name, source, cost, target, effects, text };
}

/** Two actions for each creature, plus item and trick cards. Costs are 0, 1, or 2. */
export const actionCatalog: readonly ActionDef[] = [
  card("scratch", "Scratch", "bin_cat", 1, "enemy", [{ kind: "damage", amount: 6 }], "Deal 6."),
  card("hiss", "Hiss", "bin_cat", 1, "enemy", [{ kind: "weak", amount: 2 }], "Apply 2 Weak."),
  card("bite", "Bite", "drainpipe_hound", 1, "enemy", [{ kind: "damage", amount: 8 }], "Deal 8."),
  card("guard", "Guard", "drainpipe_hound", 1, "none", [{ kind: "block", amount: 7 }], "Gain 7 Block."),
  card("flutter", "Flutter", "alley_moth", 1, "enemy", [{ kind: "damage", amount: 5 }], "Deal 5."),
  card("dust", "Dust", "alley_moth", 1, "enemy", [{ kind: "damage", amount: 3 }, { kind: "weak", amount: 1 }], "Deal 3. Apply 1 Weak."),
  card("paperwork", "Paperwork", "filing_imp", 0, "none", [{ kind: "draw", amount: 1 }], "Draw 1."),
  card("red_ink", "Red Ink", "filing_imp", 1, "enemy", [{ kind: "damage", amount: 4 }], "Deal 4."),
  card("brace", "Brace", "soft_brick", 1, "none", [{ kind: "block", amount: 10 }], "Gain 10 Block. Deals no damage."),
  card("sit", "Sit", "soft_brick", 0, "none", [{ kind: "block", amount: 5 }], "Gain 5 Block. Deals no damage."),
  card("chorus", "Chorus", "gutter_choir", 1, "enemy", [{ kind: "damage", amount: 5 }], "Deal 5."),
  card("wail", "Wail", "gutter_choir", 1, "all-enemies", [{ kind: "vulnerable", amount: 1 }], "Apply 1 Vulnerable to every enemy."),
  card("stub", "Stub", "claim_stub", 0, "none", [{ kind: "block", amount: 4 }], "Gain 4 Block."),
  card("claim", "Claim", "claim_stub", 1, "none", [{ kind: "draw", amount: 2 }], "Draw 2."),
  card("gnash", "Gnash", "tooth_jar", 1, "enemy", [{ kind: "damage", amount: 7 }], "Deal 7."),
  card("rattle", "Rattle", "tooth_jar", 1, "none", [{ kind: "strength", amount: 1 }], "Gain 1 Strength."),
  card("reek", "Reek", "night_stench", 1, "enemy", [{ kind: "damage", amount: 4 }, { kind: "weak", amount: 2 }], "Deal 4. Apply 2 Weak."),
  card("haze", "Haze", "night_stench", 1, "all-enemies", [{ kind: "weak", amount: 1 }], "Apply 1 Weak to every enemy."),
  card("nibble", "Nibble", "paper_louse", 1, "enemy", [{ kind: "damage", amount: 6 }], "Deal 6."),
  card("shred", "Shred", "paper_louse", 1, "enemy", [{ kind: "poison", amount: 3 }], "Apply 3 Poison."),
  card("order", "Order", "shift_lead", 1, "none", [{ kind: "strength", amount: 2 }], "Gain 2 Strength."),
  card("clock_in", "Clock In", "shift_lead", 1, "enemy", [{ kind: "damage", amount: 7 }], "Deal 7."),
  card("lucky", "Lucky Hit", "lost_and_found", 1, "enemy", [{ kind: "damage", amount: 5 }], "Deal 5."),
  card("retrieve", "Retrieve", "lost_and_found", 1, "none", [{ kind: "draw", amount: 2 }], "Draw 2."),
  card("stamp", "Stamp", "stamp_fiend", 1, "enemy", [{ kind: "damage", amount: 9 }], "Deal 9."),
  card("mark", "Mark", "stamp_fiend", 1, "enemy", [{ kind: "vulnerable", amount: 2 }], "Apply 2 Vulnerable."),
  card("blackout", "Blackout", "redacted_hound", 1, "enemy", [{ kind: "damage", amount: 8 }], "Deal 8."),
  card("redact", "Redact", "redacted_hound", 1, "none", [{ kind: "block", amount: 6 }], "Gain 6 Block."),
  card("dive", "Dive", "overtime_bat", 1, "enemy", [{ kind: "damage", amount: 5 }], "Deal 5."),
  card("clock_out", "Clock Out", "overtime_bat", 1, "none", [{ kind: "block", amount: 6 }], "Gain 6 Block."),
  card("late", "Late Strike", "missed_shift", 2, "enemy", [{ kind: "damage", amount: 12 }], "Deal 12."),
  card("nap", "Nap", "missed_shift", 1, "none", [{ kind: "block", amount: 8 }], "Gain 8 Block."),
  card("write_up", "Write Up", "supervisor", 1, "enemy", [{ kind: "damage", amount: 10 }], "Deal 10."),
  card("overtime", "Overtime", "supervisor", 2, "enemy", [{ kind: "damage", amount: 14 }], "Deal 14."),
  card("collar", "Paper Collar", "paper_collar", 1, "none", [{ kind: "block", amount: 8 }], "Gain 8 Block."),
  card("chow", "Day-Old Chow", "day_old_chow", 1, "none", [{ kind: "strength", amount: 2 }], "Gain 2 Strength."),
  card("ticket", "Claim Ticket", "claim_ticket", 1, "none", [{ kind: "draw", amount: 1 }, { kind: "block", amount: 4 }], "Draw 1. Gain 4 Block."),
  card("splint", "Splint Stamp", "splint_stamp", 1, "none", [{ kind: "block", amount: 12 }], "Gain 12 Block."),
  card("muzzle", "Mute Muzzle", "mute_muzzle", 1, "enemy", [{ kind: "weak", amount: 3 }], "Apply 3 Weak. Deals no damage."),
  card("lights_out", "Lights Out", "lights_out", 1, "all-enemies", [{ kind: "weak", amount: 2 }], "Apply 2 Weak to every enemy."),
  card("roll_call", "Roll Call", "roll_call", 1, "none", [{ kind: "draw", amount: 3 }], "Draw 3."),
  card("false_alarm", "False Alarm", "false_alarm", 1, "none", [{ kind: "strength", amount: 1 }, { kind: "block", amount: 5 }], "Gain 1 Strength and 5 Block."),
  card("inventory_error", "Inventory Error", "inventory_error", 0, "none", [{ kind: "draw", amount: 2 }], "Draw 2."),
];

export const rewardActionIds = actionCatalog.filter((action) => action.source !== "supervisor").map((action) => action.id);

export function actionById(id: string): ActionDef {
  const action = actionCatalog.find((entry) => entry.id === id);
  if (!action) {
    throw new Error(`Unknown action ${id}.`);
  }
  return action;
}

export function actionsForSource(source: string): ActionDef[] {
  return actionCatalog.filter((action) => action.source === source);
}

export function upgradedEffects(action: ActionDef, upgrade: boolean): ActionEffect[] {
  if (!upgrade) {
    return action.effects;
  }
  let bumped = false;
  return action.effects.map((effect) => {
    if (bumped || effect.kind === "draw") {
      return effect;
    }
    bumped = true;
    return { ...effect, amount: effect.amount + 3 };
  });
}

export function actionText(action: ActionDef, upgrade: boolean): string {
  const effects = upgradedEffects(action, upgrade);
  if (!upgrade) {
    return action.text;
  }
  const first = effects[0];
  if (!first || first.kind === "draw") {
    return `${action.text} Upgraded.`;
  }
  return `${action.text} Upgraded to ${first.amount}.`;
}
