const NAMES: Record<string, string> = {
  alley_moth: "Alley Moth",
  drainpipe_hound: "Drainpipe Hound",
  filing_imp: "Filing Imp",
  soft_brick: "Soft Brick",
  gutter_choir: "Gutter Choir",
  claim_stub: "Claim Stub",
  tooth_jar: "Tooth Jar",
  night_stench: "Night Stench",
  paper_louse: "Paper Louse",
  shift_lead: "Shift Lead",
  lost_and_found: "Lost-and-Found",
  stamp_fiend: "Stamp Fiend",
  bin_cat: "Bin Cat",
  redacted_hound: "Redacted Hound",
  overtime_bat: "Overtime Bat",
  missed_shift: "Missed Shift",
  supervisor: "Street Supervisor",
  paper_collar: "Paper Collar",
  day_old_chow: "Day-Old Chow",
  claim_ticket: "Claim Ticket",
  splint_stamp: "Splint Stamp",
  mute_muzzle: "Mute Muzzle",
  lights_out: "Lights Out",
  roll_call: "Roll Call",
  false_alarm: "False Alarm",
  inventory_error: "Inventory Error",
};

export function cardName(cardId: string): string {
  return NAMES[cardId] ?? cardId;
}
