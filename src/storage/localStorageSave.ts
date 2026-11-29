import { parseSave, type SaveData, type SaveStore } from "../sim";

export const SAVE_STORAGE_KEY = "night-pound.save.v1";

/** The slice of Web Storage this adapter needs. Tests can pass a memory fake. */
export type KeyValueStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export function createLocalStorageSaveStore(
  storage: KeyValueStore,
  key: string = SAVE_STORAGE_KEY,
): SaveStore {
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
