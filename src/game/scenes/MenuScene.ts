import Phaser from "phaser";
import { createNewSave, showLark } from "../../flow/play";
import { instruction } from "../hud";
import { SCENE_KEYS } from "../sceneKeys";
import { commit, readSave } from "../session";
import { theme } from "../theme";
import { button, fillBackground } from "../ui";

export class MenuScene extends Phaser.Scene {
  private confirming = false;

  constructor() {
    super(SCENE_KEYS.menu);
  }

  create(): void {
    fillBackground(this, "bg-title");
    const { width, height } = this.scale;
    const save = readSave(this);
    const notice = this.registry.get("notice");
    if (typeof notice === "string") {
      this.add
        .text(width / 2, 48, notice, {
          fontFamily: theme.uiFont,
          fontSize: "16px",
          color: theme.ink,
          align: "center",
          stroke: "#1c140c",
          strokeThickness: 3,
          wordWrap: { width: 800 },
        })
        .setOrigin(0.5);
    }
    const arrival = showLark(save, "arrival");
    if (arrival.text) {
      commit(this, arrival.save);
    }
    if (this.textures.exists("lark")) {
      const portrait = this.add.image(210, 430, "lark").setDisplaySize(230, 300);
      this.tweens.add({ targets: portrait, y: 418, duration: 1400, yoyo: true, repeat: -1 });
    }
    this.add
      .text(width / 2 + 80, 150, "The Night Pound", {
        fontFamily: theme.displayFont,
        fontSize: "72px",
        color: "#f3c56b",
        stroke: "#1c140c",
        strokeThickness: 8,
      })
      .setOrigin(0.5);
    if (arrival.text) {
      this.add
        .text(width / 2 + 80, 230, arrival.text, {
          fontFamily: theme.uiFont,
          fontSize: "20px",
          color: theme.ink,
          align: "center",
          stroke: "#1c140c",
          strokeThickness: 3,
          wordWrap: { width: 640 },
        })
        .setOrigin(0.5);
    }
    instruction(this, "Start a run, or erase the save and begin again.", height - 28);

    const active = save.run?.status === "active";
    if (active) {
      button(this, width / 2 + 80, 360, 360, 64, "Continue", () => this.scene.start(SCENE_KEYS.map));
    } else {
      button(this, width / 2 + 80, 340, 460, 72, "Start a run\nPack a bag of up to 6 and open the gate.", () => {
        this.scene.start(SCENE_KEYS.roster);
      });
    }
    button(this, width / 2 + 80, 450, 460, 72, "New game\nErase the save. This cannot be undone.", () => {
      this.confirming = true;
      this.scene.restart();
    });
    if (this.confirming) {
      this.confirming = false;
      button(this, width / 2 - 40, 560, 280, 56, "Erase and start over", () => {
        commit(this, createNewSave());
        this.scene.restart();
      });
      button(this, width / 2 + 280, 560, 200, 56, "Cancel", () => this.scene.restart());
    }
    this.add
      .text(width - 80, height - 28, `Tokens ${readSave(this).tokens}`, {
        fontFamily: theme.uiFont,
        fontSize: "16px",
        color: theme.ink,
        stroke: "#1c140c",
        strokeThickness: 3,
      })
      .setOrigin(0.5);
  }
}
