import Phaser from "phaser";
import { artFiles } from "../assets";
import { SCENE_KEYS } from "../sceneKeys";
import { ShellScene } from "./ShellScene";
import { bootSave, commit } from "../session";

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.boot);
  }

  preload(): void {
    for (const [key, url] of Object.entries(artFiles)) {
      this.load.image(key, url);
    }
  }

  create(): void {
    const booted = bootSave();
    const save = booted.save;
    commit(this, save);
    if (booted.notice) {
      this.registry.set("notice", booted.notice);
    }
    if (!this.scene.get(SCENE_KEYS.shell)) {
      this.scene.add(SCENE_KEYS.shell, ShellScene, true);
    } else if (!this.scene.isActive(SCENE_KEYS.shell)) {
      this.scene.launch(SCENE_KEYS.shell);
    }
    this.scene.start(SCENE_KEYS.menu);
  }
}
