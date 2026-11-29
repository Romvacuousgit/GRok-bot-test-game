import { assertCard } from "./cards";
import type { CardInstance } from "./types";

export const SAVE_VERSION = 1 as const;

export type SaveData = {
  version: typeof SAVE_VERSION;
  profileName: string;
  collection: CardInstance[];
};

/** Persistence port. The browser adapter lives outside the sim. */
export type SaveStore = {
  load(): SaveData | null;
  save(data: SaveData): void;
  clear(): void;
};

export function createNewSave(): SaveData {
  return {
    version: SAVE_VERSION,
    profileName: "Keeper",
    collection: [],
  };
}

/** Returns a plain save, or null when the payload is not version 1. */
export function parseSave(value: unknown): SaveData | null {
  if (!isRecord(value)) {
    return null;
  }
  if (value.version !== SAVE_VERSION || typeof value.profileName !== "string") {
    return null;
  }
  if (!Array.isArray(value.collection)) {
    return null;
  }

  const collection: CardInstance[] = [];
  for (const entry of value.collection) {
    const card = parseCard(entry);
    if (!card) {
      return null;
    }
    collection.push(card);
  }

  return {
    version: SAVE_VERSION,
    profileName: value.profileName,
    collection,
  };
}

function parseCard(value: unknown): CardInstance | null {
  if (!isRecord(value)) {
    return null;
  }
  if (
    typeof value.instanceId !== "string" ||
    typeof value.definitionId !== "string" ||
    typeof value.name !== "string" ||
    typeof value.attack !== "number" ||
    typeof value.health !== "number" ||
    typeof value.maxHealth !== "number"
  ) {
    return null;
  }

  const card: CardInstance = {
    instanceId: value.instanceId,
    definitionId: value.definitionId,
    name: value.name,
    attack: value.attack,
    health: value.health,
    maxHealth: value.maxHealth,
  };

  try {
    assertCard(card);
  } catch {
    return null;
  }
  return card;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
