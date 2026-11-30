import Phaser from "phaser";
import { climbNodes, enterClimb } from "../../flow/climb";
import type { MapNode, SaveData } from "../../sim";
import { nodeIconKey } from "../assets";
import { nodeBlurb, nodeColor } from "../art";
import { addTooltip, addTopBar, instruction, paintNight } from "../hud";
import { SCENE_KEYS } from "../sceneKeys";
import { commit, readSave, setNav } from "../session";
import { readSettings } from "../settings";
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
    paintNight(this, "bg-map");
    addTopBar(this, save);
    const tips = addTooltip(this);
    this.add.text(48, 58, "The climb", {
      fontFamily: theme.displayFont,
      fontSize: "32px",
      color: theme.ink,
      stroke: "#1c140c",
      strokeThickness: 4,
    });
    instruction(this, "Pick your next stop. A label marks the stops you can reach.", 688);
    const legend = [
      ["icon-fight", "Fight"],
      ["icon-elite", "Elite"],
      ["icon-event", "Event"],
      ["icon-camp", "Camp"],
      ["icon-shop", "Shop"],
      ["icon-treasure", "Chest"],
      ["icon-boss", "Boss"],
    ] as const;
    legend.forEach(([key, name], index) => {
      const y = 150 + index * 36;
      this.add.image(1180, y, key).setDisplaySize(26, 26);
      this.add
        .text(1200, y, name, {
          fontFamily: theme.uiFont,
          fontSize: "14px",
          color: theme.ink,
          stroke: "#1c140c",
          strokeThickness: 3,
        })
        .setOrigin(0, 0.5);
    });
    for (const [floor, label] of [
      [1, "Act I"],
      [6, "Act II"],
      [11, "Act III"],
    ] as const) {
      this.add.text(70, floorY(floor), label, { fontFamily: theme.uiFont, fontSize: "14px", color: theme.muted }).setOrigin(0, 0.5);
    }
    const open = new Set(next.map((node) => node.id));
    const graphics = this.add.graphics();
    for (const edge of run.map.edges) {
      const from = run.map.nodes.find((node) => node.id === edge.from);
      const to = run.map.nodes.find((node) => node.id === edge.to);
      if (!from || !to) continue;
      const x1 = nodeX(from.row);
      const y1 = floorY(from.col);
      const x2 = nodeX(to.row);
      const y2 = floorY(to.col);
      for (let step = 1; step < 7; step += 1) {
        const t = step / 7;
        graphics.fillStyle(0xe8a23a, 0.9);
        graphics.fillCircle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 2.4);
      }
    }
    for (const node of run.map.nodes) {
      const x = nodeX(node.row);
      const y = floorY(node.col);
      const icon = this.add.image(x, y, nodeIconKey(node.type)).setDisplaySize(32, 32);
      if (node.cleared) icon.setAlpha(0.45);
      if (node.id === here.id) {
        this.add.circle(x, y, 22, nodeColor(node.type), 0.35);
      }
      const reachable = readSettings().unlockAll || open.has(node.id);
      if (reachable || node.id === here.id) {
        this.add
          .text(x, y + 20, label(node.type), {
            fontFamily: theme.uiFont,
            fontSize: "13px",
            color: "#ffd27a",
            stroke: "#1c140c",
            strokeThickness: 3,
          })
          .setOrigin(0.5, 0);
      }
      if (reachable) {
        this.tweens.add({ targets: icon, scale: icon.scale * 1.12, duration: 700, yoyo: true, repeat: -1 });
      }
      const hit = this.add.circle(x, y, 18, 0x000000, 0.001);
      if (reachable) {
        hit.setInteractive({ useHandCursor: true });
        hit.on("pointerover", () => tips.show(x, y, `${label(node.type)}\n${nodeBlurb(node.type)}`));
        hit.on("pointerout", () => tips.hide());
        hit.on("pointerup", () => {
          const current = readSave(this);
          const linked = current.run?.map.edges.some((edge) => edge.from === current.run?.currentNodeId && edge.to === node.id);
          const moved = linked ? enterClimb(current, node.id) : jumpUnlocked(current, node.id);
          commit(this, moved);
          this.open(node);
        });
      }
    }
    if (!save.hintsDismissed && readSettings().showHints) {
      this.add.image(640, 360, "panel").setDisplaySize(780, 240).setInteractive();
      this.add
        .text(640, 300, "You draw 5 cards and have 3 energy. An attack needs a target. Block resets at the start of your turn.\nEnemies show their intent before you play. A fainted creature's cards leave the deck.\nThe Graveyard keeps fainted creatures for this climb. They are not gone.", {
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

function jumpUnlocked(save: SaveData, nodeId: string): SaveData {
  const run = save.run;
  if (!run) {
    return save;
  }
  return {
    ...save,
    run: {
      ...run,
      currentNodeId: nodeId,
      visitedNodeIds: run.visitedNodeIds.includes(nodeId) ? run.visitedNodeIds : [...run.visitedNodeIds, nodeId],
      map: {
        ...run.map,
        nodes: run.map.nodes.map((node) => {
          if (node.id === run.currentNodeId) {
            return { ...node, cleared: true };
          }
          if (node.id === nodeId) {
            return { ...node, cleared: false };
          }
          return node;
        }),
      },
    },
  };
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
