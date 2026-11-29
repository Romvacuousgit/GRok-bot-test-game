import Phaser from "phaser";
import { cardInfo } from "../../data";
import { currentNode, moveTo, reachableNodes, showLark } from "../../flow/play";
import type { MapNode } from "../../sim";
import { SCENE_KEYS } from "../sceneKeys";
import { commit, readSave, setNav } from "../session";
import { theme } from "../theme";
import { button, fillBackground, heading } from "../ui";

const columnX = [150, 310, 470, 630, 790, 960];
const rowY = [210, 350, 490];

export class MapScene extends Phaser.Scene {
  private showGrave = false;
  private lark = "";

  constructor() {
    super(SCENE_KEYS.map);
  }

  create(): void {
    this.draw();
  }

  private draw(): void {
    this.children.removeAll(true);
    fillBackground(this);
    const save = readSave(this);
    const run = save.run;
    if (!run || run.status !== "active") {
      this.scene.start(SCENE_KEYS.summary);
      return;
    }
    const here = currentNode(save);
    if (here.type !== "start" && !here.cleared) {
      this.enter(here);
      return;
    }
    const open = new Set(reachableNodes(save).map((node) => node.id));
    heading(
      this,
      "Streets",
      `${here.type} ${here.id}. Tokens ${save.tokens}. Bag ${run.bag.length}. Graveyard ${run.graveyard.length}. ${this.lark}`,
    );
    const graphics = this.add.graphics();
    for (const edge of run.map.edges) {
      const from = run.map.nodes.find((node) => node.id === edge.from);
      const to = run.map.nodes.find((node) => node.id === edge.to);
      if (!from || !to) {
        continue;
      }
      const lit = run.visitedNodeIds.includes(from.id) && run.visitedNodeIds.includes(to.id);
      graphics.lineStyle(2, lit ? theme.amber : 0x3a342c, lit ? 1 : 0.7);
      graphics.lineBetween(columnX[from.col] ?? 0, rowY[from.row] ?? 0, columnX[to.col] ?? 0, rowY[to.row] ?? 0);
    }
    for (const node of run.map.nodes) {
      const x = columnX[node.col] ?? 0;
      const y = rowY[node.row] ?? 0;
      const reachable = open.has(node.id);
      const fill = node.id === here.id ? theme.amber : node.cleared ? 0x2c3138 : theme.panel;
      const circle = this.add.circle(x, y, 26, fill).setStrokeStyle(reachable ? 3 : 1, reachable ? theme.stroke : 0x5c5348);
      if (reachable) {
        circle.setInteractive({ useHandCursor: true });
        circle.on("pointerup", () => this.enter(node));
      }
      this.add
        .text(x, y + 36, node.type, { fontFamily: theme.uiFont, fontSize: "14px", color: theme.ink })
        .setOrigin(0.5, 0);
    }
    if (this.showGrave) {
      const lines = run.graveyard.length
        ? run.graveyard.map((monster, index) => `${index === run.graveyard.length - 1 ? "Top" : index + 1}. ${cardInfo(monster.cardId).name}`).join("\n")
        : "Empty.";
      this.add
        .text(1040, 180, `Graveyard\n${lines}`, {
          fontFamily: theme.uiFont,
          fontSize: "14px",
          color: theme.ink,
          wordWrap: { width: 200 },
        })
        .setOrigin(0, 0);
    }
    button(this, 1040, 640, 160, 44, "Set Walk", () => {
      setNav(this, { kind: "walk", nodeId: here.id, editOnly: true });
      this.scene.start(SCENE_KEYS.walk);
    });
    button(this, 860, 640, 160, 44, "Graveyard", () => {
      const noted = showLark(readSave(this), "gy");
      this.lark = noted.text ?? "";
      if (noted.text) {
        commit(this, noted.save);
      }
      this.showGrave = !this.showGrave;
      this.draw();
    });
  }

  private enter(node: MapNode): void {
    if (node.type === "fight" || node.type === "elite" || node.type === "boss") {
      setNav(this, { kind: "walk", nodeId: node.id });
      this.scene.start(SCENE_KEYS.walk);
      return;
    }
    const here = currentNode(readSave(this));
    let save = readSave(this);
    if (here.id !== node.id) {
      save = moveTo(save, node.id);
      commit(this, save);
    }
    if (node.type === "event") {
      setNav(this, { kind: "event", nodeId: node.id, phase: "" });
    } else if (node.type === "kiosk") {
      setNav(this, { kind: "kiosk", nodeId: node.id, phase: "" });
    } else {
      setNav(this, { kind: "stray", nodeId: node.id, phase: "" });
    }
    this.scene.start(SCENE_KEYS.choice);
  }
}
