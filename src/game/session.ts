import type Phaser from "phaser";
import {
  claimColdStorage,
  createNewSave,
  type OptionRow,
} from "../flow/play";
import { createLocalStorageSaveStore } from "../storage/localStorageSave";
import type { BattleOutcome, SaveData } from "../sim";

export const SAVE_KEY = "save";
export const NAV_KEY = "nav";

export type RewardKind = "fight" | "elite" | "boss" | "event";

export type Nav =
  | { kind: "battle"; nodeId: string; reward: RewardKind; outcome: BattleOutcome }
  | { kind: "draft"; nodeId: string; cardIds: string[]; note: string; pending: SaveData }
  | { kind: "event"; nodeId: string; phase: string }
  | { kind: "kiosk"; nodeId: string; phase: string }
  | { kind: "stray"; nodeId: string; phase: string; pendingCardId?: string }
  | { kind: "walk"; nodeId: string; editOnly?: boolean };

export function readSave(scene: Phaser.Scene): SaveData {
  const value: unknown = scene.registry.get(SAVE_KEY);
  if (value && typeof value === "object" && "version" in value && (value as SaveData).version === 1) {
    return value as SaveData;
  }
  return createNewSave();
}

export function commit(scene: Phaser.Scene, save: SaveData): void {
  scene.registry.set(SAVE_KEY, save);
  createLocalStorageSaveStore(window.localStorage).save(save);
}

export function bootSave(): SaveData {
  try {
    const existing = createLocalStorageSaveStore(window.localStorage).load();
    if (existing) {
      return existing;
    }
  } catch {
    // Private mode can reject storage. The run still plays in memory.
  }
  return claimColdStorage(createNewSave());
}

export function readNav(scene: Phaser.Scene): Nav | null {
  const value: unknown = scene.registry.get(NAV_KEY);
  if (!value || typeof value !== "object" || !("kind" in value)) {
    return null;
  }
  return value as Nav;
}

export function setNav(scene: Phaser.Scene, nav: Nav | null): void {
  if (nav) {
    scene.registry.set(NAV_KEY, nav);
  } else {
    scene.registry.remove(NAV_KEY);
  }
}

export function enabled(option: OptionRow): boolean {
  return option.disabled === undefined;
}
