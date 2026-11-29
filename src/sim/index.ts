/**
 * Authoritative game logic. This module graph must stay free of the renderer.
 * See docs/ARCHITECTURE.md.
 */
export { createCardInstance } from "./cards";
export { resolveBattle } from "./battle";
export { createRng, normalizeSeed } from "./rng";
export type { Rng } from "./rng";
export { createNewSave, parseSave, SAVE_VERSION } from "./save";
export type { SaveData, SaveStore } from "./save";
export { MAX_BATTLE_ROUNDS, MAX_LINEUP_SIZE } from "./types";
export type { BattleEvent, BattleLog, CardInstance, Lineup, SideId } from "./types";
