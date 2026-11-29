import { createCardInstance, type Lineup } from "../sim";
import { cardCatalog, type CardDefinition } from "./cards";

/** Fixed seed for the placeholder fight the battle scene replays. */
export const STUB_BATTLE_SEED = 1;

const sideAIds = ["kennel-hound", "alley-cat", "night-rat", "moth-swarm"] as const;
const sideBIds = ["yard-goat", "cage-crow", "pound-keeper", "lantern-moth"] as const;

export function createStubBattleInput(): { sideA: Lineup; sideB: Lineup; seed: number } {
  return {
    seed: STUB_BATTLE_SEED,
    sideA: { cards: sideAIds.map((id, index) => instanceFromCatalog("A", id, index)) },
    sideB: { cards: sideBIds.map((id, index) => instanceFromCatalog("B", id, index)) },
  };
}

function instanceFromCatalog(side: "A" | "B", id: string, index: number) {
  const definition = cardCatalog.find((card) => card.id === id);
  if (!definition) {
    throw new Error(`Missing card definition ${id}.`);
  }
  return toInstance(side, definition, index);
}

function toInstance(side: "A" | "B", definition: CardDefinition, index: number) {
  return createCardInstance({
    instanceId: `${side}-${index}-${definition.id}`,
    definitionId: definition.id,
    name: definition.name,
    attack: definition.attack,
    health: definition.health,
  });
}
