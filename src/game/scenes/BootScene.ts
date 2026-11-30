import Phaser from "phaser";
import { bootSave, commit } from "../session";
import { SCENE_KEYS } from "../sceneKeys";

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.boot);
  }

  create(): void {
    const booted = bootSave();
    const save = booted.save;
    commit(this, save);
    if (booted.notice) {
      this.registry.set("notice", booted.notice);
    }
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
