import type Phaser from "phaser";
import { createNewSave, parseSave, type SaveData } from "../sim";

export const SAVE_REGISTRY_KEY = "save";

export function readSave(scene: Phaser.Scene): SaveData {
  return parseSave(scene.registry.get(SAVE_REGISTRY_KEY)) ?? createNewSave();
}
