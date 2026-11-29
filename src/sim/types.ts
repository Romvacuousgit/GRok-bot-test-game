/** Which lineup is acting. Neutral on purpose so either side can be a human. */
export type SideId = "A" | "B";

/**
 * A card as it exists in a save or a battle.
 * Stats are copied onto the instance. Battle resolution does not look up a catalog.
 */
export type CardInstance = {
  instanceId: string;
  definitionId: string;
  name: string;
  attack: number;
  health: number;
  maxHealth: number;
};

export type Lineup = {
  cards: readonly CardInstance[];
};

export type BattleEvent =
  | {
      type: "battleStart";
      seed: number;
    }
  | {
      type: "strike";
      attackerSide: SideId;
      attackerIndex: number;
      targetSide: SideId;
      targetIndex: number;
      damage: number;
    }
  | {
      type: "damage";
      side: SideId;
      index: number;
      amount: number;
      remainingHealth: number;
    }
  | {
      type: "faint";
      side: SideId;
      index: number;
    }
  | {
      type: "battleEnd";
      winner: SideId | "draw";
      roundLimitReached: boolean;
    };

/** JSON-serializable result of a battle. The renderer replays `events`. */
export type BattleLog = {
  seed: number;
  events: BattleEvent[];
  winner: SideId | "draw";
  finalSideA: CardInstance[];
  finalSideB: CardInstance[];
};

/** Lineups in this milestone hold at most this many cards. */
export const MAX_LINEUP_SIZE = 4;

/** Safety cap so a stub fight with zero attack cannot loop forever. */
export const MAX_BATTLE_ROUNDS = 64;
