export type SideId = "A" | "B";

export type CardType = "monster" | "item" | "trick";

export type NodeType =
  | "start"
  | "fight"
  | "elite"
  | "event"
  | "stray"
  | "kiosk"
  | "boss"
  | "rest"
  | "shop"
  | "treasure";

export type BattleResult = SideId | "draw";

export interface MonsterInstance {
  instanceId: string;
  cardId: string;
  attack: number;
  health: number;
  trainCount: number;
  fusionGeneration: number;
  fusedFrom?: [string, string];
  attachedItemId?: string;
  runAttackMod?: number;
  runHealthMod?: number;
  /** Hit points left on this climb. Missing means the creature is at full health. */
  currentHealth?: number;
}

export interface ItemInstance {
  instanceId: string;
  cardId: string;
}

export interface TrickInstance {
  instanceId: string;
  cardId: string;
}

export interface BattleFlags {
  hasBeenFront: boolean;
  lostAndFoundUsed?: boolean;
  splintUsed?: boolean;
  supervisorUsed?: boolean;
}

/** Fight-only copy. attackOverride replaces attack for Filing Imp's copied clash base. */
export interface BattleMonster {
  instanceId: string;
  cardId: string;
  attack: number;
  health: number;
  maxHealth: number;
  itemCardId?: string;
  flags: BattleFlags;
  tempAttack: number;
  tempHealthBonus: number;
  fusionGeneration: number;
  attackOverride?: number;
}

export interface SideState {
  walk: (BattleMonster | null)[];
  graveyard: BattleMonster[];
  bag: BattleMonster[];
  released: BattleMonster[];
  trickCardId: string | null;
  skipNextExchange: boolean;
}

export interface BattleInput {
  walk: (MonsterInstance | null)[];
  graveyard: MonsterInstance[];
  bag?: MonsterInstance[];
  trickCardId?: string | null;
  /** Resolves attachedItemId to a card id. */
  items?: ItemInstance[];
}

export interface CardSnap {
  instanceId: string;
  cardId: string;
  attack: number;
  health: number;
  maxHealth: number;
  itemCardId?: string;
}

export interface SideSnap {
  walk: (CardSnap | null)[];
  graveyard: CardSnap[];
}

export type BattleEvent =
  | { type: "start"; seed: number; sideA: SideSnap; sideB: SideSnap }
  | { type: "trick"; side: SideId; cardId: string; text: string }
  | {
      type: "ability";
      side: SideId;
      instanceId: string;
      cardId: string;
      trigger: "start" | "strike" | "faint" | "graveyard";
      text: string;
    }
  | { type: "swap"; side: SideId; fromSlot: number; toSlot: number }
  | { type: "becomeFront"; side: SideId; instanceId: string; slot: number }
  | {
      type: "clash";
      exchange: number;
      atkA: number;
      atkB: number;
      skipA: boolean;
      skipB: boolean;
    }
  | {
      type: "hit";
      exchange: number;
      sourceSide: SideId;
      sourceId: string;
      targetSide: SideId;
      targetId: string;
      damage: number;
      remainingHealth: number;
    }
  | { type: "faint"; side: SideId; instanceId: string; cardId: string }
  | { type: "sentToGraveyard"; side: SideId; instanceId: string; cardId: string }
  | { type: "revive"; side: SideId; instanceId: string; cardId: string; toSlot: number; health: number }
  | { type: "consumeGraveyard"; side: SideId; instanceId: string; consumedCardId: string }
  | { type: "compact"; side: SideId; walkInstanceIds: (string | null)[] }
  | {
      type: "statChange";
      side: SideId;
      instanceId: string;
      attack?: number;
      health?: number;
      maxHealth?: number;
      tempAttack?: number;
    }
  | { type: "stall"; exchange: number }
  | { type: "end"; result: BattleResult; exchanges: number };

export interface BattleOutcome {
  result: BattleResult;
  log: BattleEvent[];
  sideA: SideState;
  sideB: SideState;
}

export interface MapNode {
  id: string;
  col: number;
  row: number;
  type: NodeType;
  encounterId?: string;
  eventId?: string;
  cleared: boolean;
}

export interface LibraryCard {
  instanceId: string;
  defId: string;
  upgrade: boolean;
}

export interface RunState {
  seed: number;
  map: {
    nodes: MapNode[];
    edges: { from: string; to: string }[];
    usedEventIds: string[];
  };
  currentNodeId: string;
  visitedNodeIds: string[];
  bag: MonsterInstance[];
  graveyard: MonsterInstance[];
  released: MonsterInstance[];
  walk: (string | null)[];
  equippedTrickId: string | null;
  trickSpent: boolean;
  tokensEarnedThisRun: number;
  /** Run currency for the shop. The old 6-column path leaves this at 0. */
  gold: number;
  /** Action cards won on the climb. Creature actions are built from the living bag. */
  library: LibraryCard[];
  /** Keys `monsterId:defId` for upgraded innate actions. */
  upgrades: string[];
  status: "active" | "won" | "lost";
}

export interface SaveData {
  version: 3;
  collection: MonsterInstance[];
  items: ItemInstance[];
  tricks: TrickInstance[];
  tokens: number;
  coldStorage: MonsterInstance[];
  unlockedCardIds: string[];
  nextInstanceSeq: number;
  larkLineIndex?: number;
  settings: {
    volume?: number;
  };
  hintsDismissed?: boolean;
  run: RunState | null;
}

export const WALK_LENGTH = 4;
export const BAG_LIMIT = 8;
export const NIGHT_BAG_START = 6;
export const MAX_EXCHANGES = 99;
export const STALL_LIMIT = 2;
