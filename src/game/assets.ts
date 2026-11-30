const creatures = [
  "alley_moth",
  "drainpipe_hound",
  "filing_imp",
  "soft_brick",
  "gutter_choir",
  "claim_stub",
  "tooth_jar",
  "night_stench",
  "paper_louse",
  "shift_lead",
  "lost_and_found",
  "stamp_fiend",
  "bin_cat",
  "redacted_hound",
  "overtime_bat",
  "missed_shift",
  "supervisor",
] as const;

const ui = [
  "btn",
  "btn-hover",
  "btn-down",
  "plaque",
  "panel",
  "frame-monster",
  "frame-trick",
  "frame-item",
  "lark",
  "firefly",
  "icon-fight",
  "icon-elite",
  "icon-event",
  "icon-camp",
  "icon-shop",
  "icon-treasure",
  "icon-boss",
  "icon-start",
  "icon-heart",
  "icon-coin",
  "icon-flag",
  "icon-bag",
  "icon-tomb",
  "icon-claw",
  "paper_collar",
  "day_old_chow",
  "claim_ticket",
  "splint_stamp",
  "mute_muzzle",
  "lights_out",
  "roll_call",
  "false_alarm",
  "inventory_error",
] as const;

const backgrounds = ["title", "map", "battle", "camp", "shop", "event", "treasure", "roster", "summary", "pound"] as const;

export const artFiles: Record<string, string> = {};

for (const id of creatures) {
  artFiles[id] = `assets/svg/creatures/${id}.svg`;
}
for (const id of ui) {
  artFiles[id] = `assets/svg/ui/${id}.svg`;
}
for (const id of backgrounds) {
  artFiles[`bg-${id}`] = `assets/svg/bg/${id}.svg`;
}

export function nodeIconKey(type: string): string {
  if (type === "rest") return "icon-camp";
  if (type === "start") return "icon-start";
  return `icon-${type}`;
}
