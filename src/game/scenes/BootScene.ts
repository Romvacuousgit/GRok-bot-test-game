import Phaser from "phaser";
import { createNewSave, type SaveData } from "../../sim";
import { createLocalStorageSaveStore } from "../../storage/localStorageSave";
import { SAVE_REGISTRY_KEY } from "../saveRegistry";
import { SCENE_KEYS } from "../sceneKeys";

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.boot);
  }

  create(): void {
    this.registry.set(SAVE_REGISTRY_KEY, loadSave());
    this.scene.start(SCENE_KEYS.title);
  }
}

function loadSave(): SaveData {
  try {
    const store = createLocalStorageSaveStore(window.localStorage);
    const existing = store.load();
    if (existing) {
      return existing;
    }
    const fresh = createNewSave();
    store.save(fresh);
    return fresh;
  } catch {
    return createNewSave();
  }
}
