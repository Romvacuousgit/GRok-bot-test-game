import Phaser from "phaser";

export const looks: Record<string, { fill: number; accent: number; shape: string }> = {
  alley_moth: { fill: 0xc4a15a, accent: 0x6d4a28, shape: "moth" },
  drainpipe_hound: { fill: 0x8d5a3c, accent: 0x2e241c, shape: "hound" },
  filing_imp: { fill: 0x6e8f62, accent: 0x243024, shape: "imp" },
  soft_brick: { fill: 0xb5523a, accent: 0x4a241c, shape: "brick" },
  gutter_choir: { fill: 0x7f6aa8, accent: 0x2c2438, shape: "choir" },
  claim_stub: { fill: 0xd7c7a2, accent: 0x5c4a32, shape: "stub" },
  tooth_jar: { fill: 0x8fbfc4, accent: 0x245056, shape: "jar" },
  night_stench: { fill: 0x5d6a62, accent: 0x1e2824, shape: "cloud" },
  paper_louse: { fill: 0xc47a62, accent: 0x4a2c24, shape: "louse" },
  shift_lead: { fill: 0x3f5f86, accent: 0x1c2838, shape: "lead" },
  lost_and_found: { fill: 0xa68455, accent: 0x3a2c1c, shape: "box" },
  stamp_fiend: { fill: 0xa33b4a, accent: 0x3a1820, shape: "stamp" },
  bin_cat: { fill: 0xd7a15a, accent: 0x3a2a18, shape: "cat" },
  redacted_hound: { fill: 0x6a5348, accent: 0x1a1412, shape: "redact" },
  overtime_bat: { fill: 0x4c5670, accent: 0x1c2030, shape: "bat" },
  missed_shift: { fill: 0x7a6a58, accent: 0x2c241c, shape: "slump" },
  supervisor: { fill: 0x2f3d4a, accent: 0xc4a15a, shape: "boss" },
};

export function drawMonster(g: Phaser.GameObjects.Graphics, id: string): void {
  const look = looks[id] ?? { fill: 0x8a7a68, accent: 0x241c14, shape: "lead" };
  g.clear();
  ink(g, look.fill);
  const shape = look.shape;
  if (shape === "moth") {
    g.fillTriangle(-34, 6, -6, -8, -8, 20);
    g.fillTriangle(34, 6, 6, -8, 8, 20);
    g.fillEllipse(0, 4, 16, 28);
    eyes(g, -4, 0, 4, 0);
  } else if (shape === "hound") {
    g.fillEllipse(-16, -16, 12, 16);
    g.fillEllipse(16, -16, 12, 16);
    g.fillEllipse(0, 2, 36, 30);
    g.fillEllipse(0, 14, 16, 12);
    eyes(g, -8, 0, 8, 0);
  } else if (shape === "imp") {
    g.fillTriangle(-10, -8, -4, -28, 0, -8);
    g.fillTriangle(10, -8, 4, -28, 0, -8);
    g.fillEllipse(0, 8, 26, 24);
    eyes(g, -6, 4, 6, 4);
  } else if (shape === "brick") {
    g.fillRoundedRect(-28, -16, 56, 36, 4);
    g.lineStyle(3, 0x1a1208, 1);
    g.strokeRoundedRect(-28, -16, 56, 36, 4);
    eyes(g, -8, -2, 8, -2);
  } else if (shape === "choir") {
    g.fillCircle(-16, 6, 12);
    g.fillCircle(16, 6, 12);
    g.fillCircle(0, -4, 14);
    eyes(g, -4, -6, 4, -6);
  } else if (shape === "stub") {
    g.fillRoundedRect(-22, -18, 44, 40, 3);
    g.fillRect(18, -4, 8, 10);
    eyes(g, -6, -4, 4, -4);
  } else if (shape === "jar") {
    g.fillRoundedRect(-16, -6, 32, 30, 6);
    g.fillRect(-10, -18, 20, 12);
    eyes(g, -5, 4, 5, 4);
  } else if (shape === "cloud") {
    g.fillCircle(-12, 6, 12);
    g.fillCircle(12, 8, 14);
    g.fillCircle(0, -2, 16);
    eyes(g, -4, 0, 6, 0);
  } else if (shape === "louse") {
    g.fillEllipse(0, 4, 40, 22);
    g.lineStyle(3, 0x1a1208, 1);
    g.lineBetween(-6, -8, -12, -20);
    g.lineBetween(6, -8, 12, -20);
    eyes(g, -8, 2, 8, 2);
  } else if (shape === "lead") {
    g.fillRoundedRect(-14, -4, 28, 32, 6);
    g.fillCircle(0, -16, 12);
    eyes(g, -4, -16, 4, -16);
  } else if (shape === "box") {
    g.fillRect(-22, -8, 44, 30);
    g.fillRect(-24, -18, 48, 12);
    eyes(g, -6, 2, 6, 2);
  } else if (shape === "stamp") {
    g.fillRect(-18, -8, 36, 28);
    g.fillCircle(0, 4, 8);
    eyes(g, -12, -16, 12, -16);
  } else if (shape === "cat") {
    g.fillTriangle(-16, -6, -8, -26, 0, -6);
    g.fillTriangle(16, -6, 8, -26, 0, -6);
    g.fillCircle(0, 6, 16);
    eyes(g, -6, 4, 6, 4);
  } else if (shape === "redact") {
    g.fillEllipse(0, 4, 36, 28);
    g.fillRect(-20, -2, 40, 8);
    eyes(g, -8, -8, 8, -8);
  } else if (shape === "bat") {
    g.fillTriangle(-36, 4, -4, -6, -6, 16);
    g.fillTriangle(36, 4, 4, -6, 6, 16);
    g.fillEllipse(0, 2, 16, 22);
    eyes(g, -4, -2, 4, -2);
  } else if (shape === "slump") {
    g.fillRoundedRect(-20, 0, 36, 24, 8);
    g.fillCircle(-6, -10, 11);
    eyes(g, -10, -10, -2, -10);
  } else {
    g.fillRoundedRect(-16, -2, 32, 36, 4);
    g.fillRect(-18, -22, 36, 10);
    g.fillCircle(0, -8, 12);
    eyes(g, -4, -8, 4, -8);
  }
  if (shape !== "brick") {
    g.lineStyle(3, 0x1a1208, 1);
  }
}

export function drawNodeIcon(g: Phaser.GameObjects.Graphics, type: string): void {
  g.clear();
  const fill = nodeColor(type);
  g.fillStyle(fill, 1);
  g.lineStyle(3, 0x1a1208, 1);
  g.fillCircle(0, 0, 14);
  g.strokeCircle(0, 0, 14);
  g.lineStyle(2, 0xf3ead7, 1);
  if (type === "fight") {
    g.lineBetween(0, 7, 0, -6);
    g.lineBetween(-4, -2, 0, -6);
    g.lineBetween(4, -2, 0, -6);
  } else if (type === "elite") {
    g.strokeTriangle(0, -7, 7, 5, -7, 5);
  } else if (type === "rest") {
    g.fillStyle(0xf3ead7, 1);
    g.fillTriangle(0, -7, 5, 2, -5, 2);
  } else if (type === "shop") {
    g.strokeCircle(0, 1, 5);
    g.lineBetween(0, -4, 0, 1);
  } else if (type === "treasure") {
    g.strokeRect(-6, -1, 12, 8);
    g.lineBetween(-6, 2, 6, 2);
  } else if (type === "boss") {
    g.strokeTriangle(-7, 1, 0, -7, 7, 1);
    g.lineBetween(-8, 4, 8, 4);
  } else if (type === "start") {
    g.strokeRect(-5, -4, 10, 9);
  }
}

export function nodeColor(type: string): number {
  if (type === "elite") return 0x8c3d3a;
  if (type === "boss") return 0x6a3a78;
  if (type === "rest") return 0x3f6a4a;
  if (type === "shop") return 0xb1842e;
  if (type === "treasure") return 0xc4a15a;
  if (type === "event") return 0x3c6f8c;
  if (type === "start") return 0xd0892d;
  return 0x4a4038;
}

export function nodeBlurb(type: string): string {
  if (type === "fight") return "Fight. Win: 12 gold and 1 of 3 cards. You may skip the card. Loss: the climb ends.";
  if (type === "elite") return "Elite. Win: 25 gold, one relic, and 1 of 3 cards. Loss: the climb ends.";
  if (type === "event") return "Event. A short choice. The effect is written on each option.";
  if (type === "rest") return "Camp. Heal the team to full, or give one creature +1 attack or +1 health. No gold.";
  if (type === "shop") return "Shop. Cards cost 35 gold. An item costs 40. Removing a creature costs 25.";
  if (type === "treasure") return "Treasure. 20 gold and one item. You see both before you take them.";
  if (type === "boss") return "Boss. Win: 40 gold and a creature, and the climb ends. Loss: the climb ends.";
  return "The gate. Choose the first path.";
}

function ink(g: Phaser.GameObjects.Graphics, fill: number): void {
  g.fillStyle(fill, 1);
  g.lineStyle(3, 0x1a1208, 1);
}

function eyes(g: Phaser.GameObjects.Graphics, x1: number, y1: number, x2: number, y2: number): void {
  g.fillStyle(0xf3ead7, 1);
  g.fillCircle(x1, y1, 3);
  g.fillCircle(x2, y2, 3);
  g.fillStyle(0x1a1208, 1);
  g.fillCircle(x1, y1, 1.4);
  g.fillCircle(x2, y2, 1.4);
}
