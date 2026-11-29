import Phaser from "phaser";
import { readSave } from "../saveRegistry";
import { SCENE_KEYS } from "../sceneKeys";
import { theme } from "../theme";
import { addButton, fillBackground } from "../ui";

export class TitleScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.title);
  }

  create(): void {
    fillBackground(this);
    const { width, height } = this.scale;
    const save = readSave(this);

    this.add
      .text(width / 2, height / 2 - 96, "The Night Pound", {
        fontFamily: theme.displayFont,
        fontSize: "68px",
        color: theme.ink,
      })
      .setOrigin(0.5);

    this.add.rectangle(width / 2, height / 2 - 46, 320, 2, theme.amber);

    this.add
      .text(width / 2, height / 2 - 12, "Desktop auto-battler", {
        fontFamily: theme.uiFont,
        fontSize: "20px",
        color: theme.muted,
      })
      .setOrigin(0.5);

    addButton(this, width / 2, height / 2 + 78, "Begin", () => {
      this.scene.start(SCENE_KEYS.map);
    });

    this.add
      .text(48, height - 36, `Record: ${save.profileName}`, {
        fontFamily: theme.uiFont,
        fontSize: "16px",
        color: theme.muted,
      })
      .setOrigin(0, 0.5);
  }
}
