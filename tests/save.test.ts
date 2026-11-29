import { describe, expect, it } from "vitest";
import { createNewSave } from "../src/flow/play";
import { parseSave } from "../src/sim";
import { createLocalStorageSaveStore } from "../src/storage/localStorageSave";
import { memoryStore } from "./helpers/memoryStore";

describe("save store", () => {
  it("round-trips the version 1 save", () => {
    const store = createLocalStorageSaveStore(memoryStore());
    const save = createNewSave();
    expect(store.load()).toBeNull();
    store.save(save);
    expect(store.load()).toEqual(save);
    store.clear();
    expect(store.load()).toBeNull();
  });

  it("rejects a corrupt payload", () => {
    const backing = memoryStore();
    const store = createLocalStorageSaveStore(backing, "night-pound-save-v1");
    backing.setItem("night-pound-save-v1", "{");
    expect(store.load()).toBeNull();
    expect(parseSave({ version: 1 })).toBeNull();
    expect(parseSave(JSON.parse(JSON.stringify(createNewSave())))).toEqual(createNewSave());
  });
});
