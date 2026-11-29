import Phaser from "phaser";
import { bootSave, commit } from "../session";
import { SCENE_KEYS } from "../sceneKeys";

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.boot);
  }

  create(): void {
    const save = bootSave();
    commit(this, save);
    if (save.run?.status === "active") {
      this.scene.start(SCENE_KEYS.map);
      return;
    }
    if (save.run?.status === "won" || save.run?.status === "lost") {
      this.scene.start(SCENE_KEYS.summary);
      return;
    }
    this.scene.start(SCENE_KEYS.menu);
  }
}
