import Phaser from "phaser";
import { createNewSave, showLark } from "../../flow/play";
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
    fillBackground(this);
    const { width, height } = this.scale;
    const save = readSave(this);
    const notice = this.registry.get("notice");
    if (typeof notice === "string") {
      this.add
        .text(width / 2, 120, notice, {
          fontFamily: theme.uiFont,
          fontSize: "16px",
          color: theme.ink,
          align: "center",
          wordWrap: { width: 800 },
        })
        .setOrigin(0.5);
    }
    const arrival = showLark(save, "arrival");
    if (arrival.text) {
      commit(this, arrival.save);
    }
    this.add
      .text(width / 2, 180, "The Night Pound", {
        fontFamily: theme.displayFont,
        fontSize: "64px",
        color: theme.ink,
      })
      .setOrigin(0.5);
    this.add.rectangle(width / 2, 230, 280, 2, theme.amber);
    if (arrival.text) {
      this.add
        .text(width / 2, 270, arrival.text, {
          fontFamily: theme.uiFont,
          fontSize: "18px",
          color: theme.muted,
          align: "center",
          wordWrap: { width: 760 },
        })
        .setOrigin(0.5);
    }

    const active = save.run?.status === "active";
    if (active) {
      button(this, width / 2, 390, 360, 52, "Continue", () => this.scene.start(SCENE_KEYS.map));
    } else {
      button(this, width / 2, 390, 420, 64, "Start a run\nPack a bag of up to 6 and open the gate.", () => {
        this.scene.start(SCENE_KEYS.roster);
      });
    }
    button(this, width / 2, 490, 420, 64, "New game\nErase the save. This cannot be undone.", () => {
      this.confirming = true;
      this.scene.restart();
    });
    if (this.confirming) {
      this.confirming = false;
      button(this, width / 2 - 160, 590, 280, 52, "Erase and start over", () => {
        commit(this, createNewSave());
        this.scene.restart();
      });
      button(this, width / 2 + 160, 590, 200, 52, "Cancel", () => this.scene.restart());
    }
    this.add
      .text(width / 2, height - 36, `Tokens ${readSave(this).tokens}`, {
        fontFamily: theme.uiFont,
        fontSize: "16px",
        color: theme.muted,
      })
      .setOrigin(0.5);
  }
}
