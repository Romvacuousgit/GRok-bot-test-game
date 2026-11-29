import { parseSave, type SaveData } from "../sim";

export const SAVE_STORAGE_KEY = "night-pound-save-v1";

export type KeyValueStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export function createLocalStorageSaveStore(
  storage: KeyValueStore,
  key: string = SAVE_STORAGE_KEY,
): {
  load(): SaveData | null;
  save(data: SaveData): void;
  clear(): void;
} {
  return {
    load(): SaveData | null {
      const raw = storage.getItem(key);
      if (raw === null) {
        return null;
      }
      try {
        return parseSave(JSON.parse(raw) as unknown);
      } catch {
        return null;
      }
    },
    save(data: SaveData): void {
      const parsed = parseSave(data);
      if (!parsed) {
        throw new Error("Refusing to store an invalid save.");
      }
      storage.setItem(key, JSON.stringify(parsed));
    },
    clear(): void {
      storage.removeItem(key);
    },
  };
}
