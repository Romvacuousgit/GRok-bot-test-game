import type {
  ItemInstance,
  LibraryCard,
  MapNode,
  MonsterInstance,
  RunState,
  SaveData,
  TrickInstance,
} from "./types";

export const SAVE_VERSION = 3 as const;

export function parseSave(value: unknown): SaveData | null {
  if (!isRecord(value) || value.version !== SAVE_VERSION) {
    return null;
  }
  if (
    !Array.isArray(value.collection) ||
    !Array.isArray(value.items) ||
    !Array.isArray(value.tricks) ||
    !Array.isArray(value.coldStorage) ||
    !Array.isArray(value.unlockedCardIds) ||
    typeof value.tokens !== "number" ||
    !Number.isInteger(value.tokens) ||
    typeof value.nextInstanceSeq !== "number" ||
    !Number.isInteger(value.nextInstanceSeq)
  ) {
    return null;
  }

  const collection = parseMonsters(value.collection);
  const coldStorage = parseMonsters(value.coldStorage);
  const items = parseItems(value.items);
  const tricks = parseTricks(value.tricks);
  const unlockedCardIds = value.unlockedCardIds.every((id) => typeof id === "string")
    ? value.unlockedCardIds
    : null;
  if (!collection || !coldStorage || !items || !tricks || !unlockedCardIds) {
    return null;
  }

  let larkLineIndex: number | undefined;
  if (value.larkLineIndex !== undefined) {
    if (typeof value.larkLineIndex !== "number" || !Number.isInteger(value.larkLineIndex)) {
      return null;
    }
    larkLineIndex = value.larkLineIndex;
  }

  if (!isRecord(value.settings)) {
    return null;
  }
  const settings: SaveData["settings"] = {};
  if (typeof value.settings.volume === "number") {
    settings.volume = value.settings.volume;
  }

  const run = value.run === null ? null : parseRun(value.run);
  if (run === undefined) {
    return null;
  }

  const save: SaveData = {
    version: SAVE_VERSION,
    collection,
    items,
    tricks,
    tokens: value.tokens,
    coldStorage,
    unlockedCardIds,
    nextInstanceSeq: value.nextInstanceSeq,
    settings,
    run,
  };
  if (larkLineIndex !== undefined) {
    save.larkLineIndex = larkLineIndex;
  }
  if (value.hintsDismissed !== undefined) {
    if (typeof value.hintsDismissed !== "boolean") {
      return null;
    }
    save.hintsDismissed = value.hintsDismissed;
  }
  return save;
}

function parseRun(value: unknown): RunState | null | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  if (
    typeof value.seed !== "number" ||
    !isRecord(value.map) ||
    typeof value.currentNodeId !== "string" ||
    !Array.isArray(value.visitedNodeIds) ||
    !Array.isArray(value.bag) ||
    !Array.isArray(value.graveyard) ||
    !Array.isArray(value.released) ||
    !Array.isArray(value.walk) ||
    value.walk.length !== 4 ||
    (value.equippedTrickId !== null && typeof value.equippedTrickId !== "string") ||
    typeof value.trickSpent !== "boolean" ||
    typeof value.tokensEarnedThisRun !== "number" ||
    typeof value.gold !== "number" ||
    !Array.isArray(value.library) ||
    !Array.isArray(value.upgrades) ||
    (value.status !== "active" && value.status !== "won" && value.status !== "lost")
  ) {
    return undefined;
  }
  const map = value.map;
  if (!Array.isArray(map.nodes) || !Array.isArray(map.edges) || !Array.isArray(map.usedEventIds)) {
    return undefined;
  }
  const nodes = parseNodes(map.nodes);
  const bag = parseMonsters(value.bag);
  const graveyard = parseMonsters(value.graveyard);
  const released = parseMonsters(value.released);
  if (!nodes || !bag || !graveyard || !released) {
    return undefined;
  }
  if (!value.visitedNodeIds.every((id) => typeof id === "string")) {
    return undefined;
  }
  if (!map.usedEventIds.every((id) => typeof id === "string")) {
    return undefined;
  }
  const walk: (string | null)[] = [];
  for (const entry of value.walk) {
    if (entry === null) {
      walk.push(null);
    } else if (typeof entry === "string") {
      walk.push(entry);
    } else {
      return undefined;
    }
  }
  const edges: { from: string; to: string }[] = [];
  for (const edge of map.edges) {
    if (!isRecord(edge) || typeof edge.from !== "string" || typeof edge.to !== "string") {
      return undefined;
    }
    edges.push({ from: edge.from, to: edge.to });
  }
  const library = parseLibrary(value.library);
  const upgrades = parseUpgrades(value.upgrades);
  if (!library || !upgrades) {
    return undefined;
  }
  return {
    seed: value.seed,
    map: { nodes, edges, usedEventIds: map.usedEventIds },
    currentNodeId: value.currentNodeId,
    visitedNodeIds: value.visitedNodeIds,
    bag,
    graveyard,
    released,
    walk,
    equippedTrickId: value.equippedTrickId,
    trickSpent: value.trickSpent,
    tokensEarnedThisRun: value.tokensEarnedThisRun,
    gold: value.gold,
    library,
    upgrades,
    status: value.status,
  };
}

function parseLibrary(value: unknown): LibraryCard[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const cards: LibraryCard[] = [];
  for (const entry of value) {
    if (!isRecord(entry) || typeof entry.instanceId !== "string" || typeof entry.defId !== "string" || typeof entry.upgrade !== "boolean") {
      return null;
    }
    cards.push({ instanceId: entry.instanceId, defId: entry.defId, upgrade: entry.upgrade });
  }
  return cards;
}

function parseUpgrades(value: unknown): string[] | null {
  if (!Array.isArray(value) || !value.every((entry) => typeof entry === "string")) {
    return null;
  }
  return value;
}

function parseNodes(value: unknown[]): MapNode[] | null {
  const nodes: MapNode[] = [];
  for (const entry of value) {
    if (
      !isRecord(entry) ||
      typeof entry.id !== "string" ||
      typeof entry.col !== "number" ||
      typeof entry.row !== "number" ||
      typeof entry.cleared !== "boolean" ||
      !isNodeType(entry.type)
    ) {
      return null;
    }
    const node: MapNode = {
      id: entry.id,
      col: entry.col,
      row: entry.row,
      type: entry.type,
      cleared: entry.cleared,
    };
    if (entry.encounterId !== undefined) {
      if (typeof entry.encounterId !== "string") {
        return null;
      }
      node.encounterId = entry.encounterId;
    }
    if (entry.eventId !== undefined) {
      if (typeof entry.eventId !== "string") {
        return null;
      }
      node.eventId = entry.eventId;
    }
    nodes.push(node);
  }
  return nodes;
}

function isNodeType(value: unknown): value is MapNode["type"] {
  return (
    value === "start" ||
    value === "fight" ||
    value === "elite" ||
    value === "event" ||
    value === "stray" ||
    value === "kiosk" ||
    value === "boss" ||
    value === "rest" ||
    value === "shop" ||
    value === "treasure"
  );
}

function parseMonsters(value: unknown[]): MonsterInstance[] | null {
  const monsters: MonsterInstance[] = [];
  for (const entry of value) {
    const monster = parseMonster(entry);
    if (!monster) {
      return null;
    }
    monsters.push(monster);
  }
  return monsters;
}

function parseMonster(value: unknown): MonsterInstance | null {
  if (
    !isRecord(value) ||
    typeof value.instanceId !== "string" ||
    typeof value.cardId !== "string" ||
    typeof value.attack !== "number" ||
    typeof value.health !== "number" ||
    typeof value.trainCount !== "number" ||
    typeof value.fusionGeneration !== "number"
  ) {
    return null;
  }
  const monster: MonsterInstance = {
    instanceId: value.instanceId,
    cardId: value.cardId,
    attack: value.attack,
    health: value.health,
    trainCount: value.trainCount,
    fusionGeneration: value.fusionGeneration,
  };
  if (value.fusedFrom !== undefined) {
    if (
      !Array.isArray(value.fusedFrom) ||
      value.fusedFrom.length !== 2 ||
      typeof value.fusedFrom[0] !== "string" ||
      typeof value.fusedFrom[1] !== "string"
    ) {
      return null;
    }
    monster.fusedFrom = [value.fusedFrom[0], value.fusedFrom[1]];
  }
  if (value.attachedItemId !== undefined) {
    if (typeof value.attachedItemId !== "string") {
      return null;
    }
    monster.attachedItemId = value.attachedItemId;
  }
  if (value.runAttackMod !== undefined) {
    if (typeof value.runAttackMod !== "number") {
      return null;
    }
    monster.runAttackMod = value.runAttackMod;
  }
  if (value.runHealthMod !== undefined) {
    if (typeof value.runHealthMod !== "number") {
      return null;
    }
    monster.runHealthMod = value.runHealthMod;
  }
  if (value.currentHealth !== undefined) {
    if (typeof value.currentHealth !== "number") {
      return null;
    }
    monster.currentHealth = value.currentHealth;
  }
  return monster;
}

function parseItems(value: unknown[]): ItemInstance[] | null {
  const items: ItemInstance[] = [];
  for (const entry of value) {
    if (!isRecord(entry) || typeof entry.instanceId !== "string" || typeof entry.cardId !== "string") {
      return null;
    }
    items.push({ instanceId: entry.instanceId, cardId: entry.cardId });
  }
  return items;
}

function parseTricks(value: unknown[]): TrickInstance[] | null {
  const tricks: TrickInstance[] = [];
  for (const entry of value) {
    if (!isRecord(entry) || typeof entry.instanceId !== "string" || typeof entry.cardId !== "string") {
      return null;
    }
    tricks.push({ instanceId: entry.instanceId, cardId: entry.cardId });
  }
  return tricks;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
