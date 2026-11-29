import type { CardInstance } from "./types";

export function createCardInstance(input: {
  instanceId: string;
  definitionId: string;
  name: string;
  attack: number;
  health: number;
  maxHealth?: number;
}): CardInstance {
  const card: CardInstance = {
    instanceId: input.instanceId,
    definitionId: input.definitionId,
    name: input.name,
    attack: input.attack,
    health: input.health,
    maxHealth: input.maxHealth ?? input.health,
  };
  assertCard(card);
  return card;
}

export function assertCard(card: CardInstance): void {
  if (!isNonEmpty(card.instanceId) || !isNonEmpty(card.definitionId) || !isNonEmpty(card.name)) {
    throw new Error("Card instance id, definition id, and name must be non-empty.");
  }
  if (!isNonNegativeInt(card.attack)) {
    throw new Error(`Card ${card.instanceId} attack must be a non-negative integer.`);
  }
  if (
    !isNonNegativeInt(card.health) ||
    !isPositiveInt(card.maxHealth) ||
    card.health > card.maxHealth
  ) {
    throw new Error(`Card ${card.instanceId} health must be an integer from 0 through maxHealth.`);
  }
}

function isNonEmpty(value: string): boolean {
  return value.length > 0;
}

function isNonNegativeInt(value: number): boolean {
  return Number.isInteger(value) && value >= 0;
}

function isPositiveInt(value: number): boolean {
  return Number.isInteger(value) && value >= 1;
}
