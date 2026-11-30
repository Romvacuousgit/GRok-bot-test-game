import type Phaser from "phaser";
import {
  claimColdStorage,
  createNewSave,
  type OptionRow,
} from "../flow/play";
import { createLocalStorageSaveStore, SAVE_STORAGE_KEY } from "../storage/localStorageSave";
import type { BattleOutcome, SaveData } from "../sim";

export const SAVE_KEY = "save";
export const NAV_KEY = "nav";

export type Nav =
  | { kind: "battle"; nodeId: string; outcome: BattleOutcome; draft: string[] | null; relic: string | null }
  | { kind: "draft"; nodeId: string; cardIds: string[]; relic: string | null; pending: SaveData }
  | { kind: "event"; nodeId: string; phase: string }
  | { kind: "rest"; nodeId: string; phase: string }
  | { kind: "shop"; nodeId: string; phase: string }
  | { kind: "treasure"; nodeId: string }
  | { kind: "walk"; nodeId: string }
  | { kind: "combat"; nodeId: string; state: import("../sim/combat").CombatState };

export function readSave(scene: Phaser.Scene): SaveData {
  const value: unknown = scene.registry.get(SAVE_KEY);
  if (value && typeof value === "object" && "version" in value && (value as SaveData).version === 3) {
    return value as SaveData;
  }
  return createNewSave();
}

export function commit(scene: Phaser.Scene, save: SaveData): void {
  scene.registry.set(SAVE_KEY, save);
  createLocalStorageSaveStore(window.localStorage).save(save);
}

export function bootSave(): { save: SaveData; notice: string | null } {
  try {
    const store = createLocalStorageSaveStore(window.localStorage);
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    let notice: string | null = null;
    if (raw) {
      try {
        const version = (JSON.parse(raw) as { version?: unknown }).version;
        if (version === 1 || version === 2) {
          notice = "This save is from an earlier night. A new one was started.";
        }
      } catch {
        notice = null;
      }
    }
    const existing = store.load();
    if (existing) {
      return { save: existing, notice };
    }
    const fresh = claimColdStorage(createNewSave());
    store.save(fresh);
    return { save: fresh, notice };
  } catch {
    return { save: claimColdStorage(createNewSave()), notice: null };
  }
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
