import Phaser from "phaser";
import { climbNodes, enterClimb } from "../../flow/climb";
import type { MapNode } from "../../sim";
import { drawNodeIcon, nodeBlurb, nodeColor } from "../art";
import { addTooltip, addTopBar, paintNight } from "../hud";
import { SCENE_KEYS } from "../sceneKeys";
import { commit, readSave, setNav } from "../session";
import { theme } from "../theme";
import { button } from "../ui";

export class MapScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.map);
  }

  create(): void {
    const save = readSave(this);
    const run = save.run;
    if (!run || run.status !== "active") {
      this.scene.start(run ? SCENE_KEYS.summary : SCENE_KEYS.menu);
      return;
    }
    if (!run.currentNodeId.startsWith("f")) {
      this.scene.start(SCENE_KEYS.summary);
      return;
    }
    const { here, next } = climbNodes(save);
    if (here.type !== "start" && !here.cleared) {
      this.open(here);
      return;
    }
    paintNight(this);
    addTopBar(this, save);
    const tips = addTooltip(this);
    this.add.text(48, 58, "The climb", { fontFamily: theme.displayFont, fontSize: "28px", color: theme.ink });
    for (const [floor, label] of [
      [1, "Act I"],
      [6, "Act II"],
      [11, "Act III"],
    ] as const) {
      this.add.text(70, floorY(floor), label, { fontFamily: theme.uiFont, fontSize: "14px", color: theme.muted }).setOrigin(0, 0.5);
    }
    const open = new Set(next.map((node) => node.id));
    const graphics = this.add.graphics();
    graphics.lineStyle(3, 0x5c4a32, 0.9);
    for (const edge of run.map.edges) {
      const from = run.map.nodes.find((node) => node.id === edge.from);
      const to = run.map.nodes.find((node) => node.id === edge.to);
      if (!from || !to) continue;
      graphics.lineBetween(nodeX(from.row), floorY(from.col), nodeX(to.row), floorY(to.col));
    }
    for (const node of run.map.nodes) {
      const x = nodeX(node.row);
      const y = floorY(node.col);
      const icon = this.add.graphics({ x, y });
      drawNodeIcon(icon, node.type);
      if (node.cleared) icon.setAlpha(0.45);
      if (node.id === here.id) {
        this.add.circle(x, y, 20, nodeColor(node.type), 0.35);
      }
      this.add
        .text(x, y + 18, label(node.type), { fontFamily: theme.uiFont, fontSize: "11px", color: theme.ink })
        .setOrigin(0.5, 0);
      const reachable = open.has(node.id);
      const hit = this.add.circle(x, y, 18, 0x000000, 0.001);
      if (reachable) {
        hit.setInteractive({ useHandCursor: true });
        hit.on("pointerover", () => tips.show(x, y, `${label(node.type)}\n${nodeBlurb(node.type)}`));
        hit.on("pointerout", () => tips.hide());
        hit.on("pointerup", () => {
          const moved = enterClimb(readSave(this), node.id);
          commit(this, moved);
          this.open(node);
        });
      }
    }
    if (!save.hintsDismissed) {
      this.add.rectangle(640, 360, 760, 220, 0x1a140e, 0.96).setStrokeStyle(3, theme.amber).setInteractive();
      this.add
        .text(640, 300, "The Front is the creature nearest the middle of a fight. It takes the hits.\nThe Walk is your four slots. You can reorder them before each fight.\nThe Graveyard keeps fainted creatures for this climb. They are not gone.", {
          fontFamily: theme.uiFont,
          fontSize: "18px",
          color: theme.ink,
          align: "center",
          wordWrap: { width: 700 },
        })
        .setOrigin(0.5);
      button(this, 640, 420, 220, 44, "Got it", () => {
        commit(this, { ...readSave(this), hintsDismissed: true });
        this.scene.restart();
      });
    }
  }

  private open(node: MapNode): void {
    if (node.type === "fight" || node.type === "elite" || node.type === "boss") {
      setNav(this, { kind: "walk", nodeId: node.id });
      this.scene.start(SCENE_KEYS.walk);
      return;
    }
    if (node.type === "rest") setNav(this, { kind: "rest", nodeId: node.id, phase: "" });
    else if (node.type === "shop") setNav(this, { kind: "shop", nodeId: node.id, phase: "" });
    else if (node.type === "treasure") setNav(this, { kind: "treasure", nodeId: node.id });
    else if (node.type === "event") setNav(this, { kind: "event", nodeId: node.id, phase: "" });
    else {
      this.scene.restart();
      return;
    }
    this.scene.start(SCENE_KEYS.choice);
  }
}

function floorY(floor: number): number {
  return 630 - floor * 36;
}

function nodeX(row: number): number {
  return 430 + row * 170;
}

function label(type: string): string {
  if (type === "fight") return "Fight";
  if (type === "elite") return "Elite";
  if (type === "event") return "Event";
  if (type === "rest") return "Camp";
  if (type === "shop") return "Shop";
  if (type === "treasure") return "Treasure";
  if (type === "boss") return "Boss";
  return "Gate";
}
