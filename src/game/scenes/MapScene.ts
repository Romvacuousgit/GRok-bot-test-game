import Phaser from "phaser";
import { SCENE_KEYS } from "../sceneKeys";
import { theme } from "../theme";
import { addButton, fillBackground } from "../ui";

const nodes = [
  { x: 360, y: 360, label: "Route 1" },
  { x: 640, y: 270, label: "Route 2" },
  { x: 920, y: 360, label: "Route 3" },
] as const;

export class MapScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.map);
  }

  create(): void {
    fillBackground(this);
    const { width } = this.scale;

    this.add
      .text(width / 2, 78, "Map", {
        fontFamily: theme.displayFont,
        fontSize: "52px",
        color: theme.ink,
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, 132, "Route choices are not implemented yet.", {
        fontFamily: theme.uiFont,
        fontSize: "20px",
        color: theme.muted,
      })
      .setOrigin(0.5);

    const paths = this.add.graphics();
    paths.lineStyle(2, theme.amber, 0.55);
    paths.lineBetween(nodes[0].x, nodes[0].y, nodes[1].x, nodes[1].y);
    paths.lineBetween(nodes[1].x, nodes[1].y, nodes[2].x, nodes[2].y);

    for (const node of nodes) {
      this.add.circle(node.x, node.y, 28, theme.panel).setStrokeStyle(3, theme.amber);
      this.add
        .text(node.x, node.y + 52, node.label, {
          fontFamily: theme.uiFont,
          fontSize: "18px",
          color: theme.ink,
        })
        .setOrigin(0.5);
    }

    addButton(this, width / 2 - 140, 600, "Stub battle", () => {
      this.scene.start(SCENE_KEYS.battle);
    });
    addButton(this, width / 2 + 140, 600, "Title", () => {
      this.scene.start(SCENE_KEYS.title);
    });
  }
}
