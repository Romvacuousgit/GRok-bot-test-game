import { describe, expect, it } from "vitest";
import { createCardInstance, createNewSave, parseSave } from "../src/sim";
import { createLocalStorageSaveStore } from "../src/storage/localStorageSave";
import { memoryStore } from "./helpers/memoryStore";

describe("save store", () => {
  it("round-trips a save through the storage adapter", () => {
    const store = createLocalStorageSaveStore(memoryStore());
    const save = createNewSave();
    save.profileName = "Ada";
    save.collection.push(
      createCardInstance({
        instanceId: "hound-1",
        definitionId: "kennel-hound",
        name: "Kennel Hound",
        attack: 3,
        health: 6,
      }),
    );

    expect(store.load()).toBeNull();
    store.save(save);
    expect(store.load()).toEqual(save);

    store.clear();
    expect(store.load()).toBeNull();
  });

  it("returns null for corrupt or unknown payloads", () => {
    const backing = memoryStore();
    const store = createLocalStorageSaveStore(backing, "slot");
    backing.setItem("slot", "{not json");
    expect(store.load()).toBeNull();

    backing.setItem("slot", JSON.stringify({ version: 2, profileName: "Ada", collection: [] }));
    expect(store.load()).toBeNull();
    expect(parseSave(null)).toBeNull();
    expect(parseSave({ version: 1, profileName: "Ada", collection: [{ attack: 1 }] })).toBeNull();
  });

  it("keeps a fresh save plain data", () => {
    const save = createNewSave();
    expect(parseSave(JSON.parse(JSON.stringify(save)))).toEqual(save);
  });
});
