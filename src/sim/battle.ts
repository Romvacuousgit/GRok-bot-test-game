import { assertCard } from "./cards";
import { createRng } from "./rng";
import {
  MAX_BATTLE_ROUNDS,
  MAX_LINEUP_SIZE,
  type BattleEvent,
  type BattleLog,
  type CardInstance,
  type Lineup,
  type SideId,
} from "./types";

/**
 * Placeholder battle resolver.
 *
 * The real turn structure arrives with the design doc. Until then this function
 * only guarantees a deterministic, serializable log:
 *
 * 1. Lineups longer than {@link MAX_LINEUP_SIZE} are rejected.
 * 2. Inputs are copied. The caller's cards are not modified.
 * 3. While both sides have a living card, and for at most {@link MAX_BATTLE_ROUNDS}
 *    exchanges, the acting side's lowest-index living card strikes a living card
 *    on the other side. The first acting side and each target are chosen with the
 *    seeded generator. Damage equals the attacker's attack.
 * 4. The side that still has a living card wins. Otherwise the result is a draw.
 */
export function resolveBattle(sideA: Lineup, sideB: Lineup, seed: number): BattleLog {
  assertLineup("A", sideA);
  assertLineup("B", sideB);
  assertUniqueInstanceIds(sideA, sideB);

  const a = sideA.cards.map(cloneCard);
  const b = sideB.cards.map(cloneCard);
  const rng = createRng(seed);
  const events: BattleEvent[] = [{ type: "battleStart", seed: rng.seed }];

  let acting: SideId = "A";
  if (isAlive(a) && isAlive(b)) {
    acting = rng.nextInt(0, 2) === 0 ? "A" : "B";
  }

  let rounds = 0;
  let roundLimitReached = false;

  while (isAlive(a) && isAlive(b)) {
    if (rounds >= MAX_BATTLE_ROUNDS) {
      roundLimitReached = true;
      break;
    }

    const attackers = acting === "A" ? a : b;
    const defenders = acting === "A" ? b : a;
    const attackerIndex = lowestLivingIndex(attackers);
    const defenderChoices = livingIndices(defenders);
    const choice = defenderChoices.length > 0 ? rng.nextInt(0, defenderChoices.length) : undefined;
    const targetIndex = choice === undefined ? undefined : defenderChoices[choice];
    const attacker = attackerIndex === undefined ? undefined : attackers[attackerIndex];
    const target = targetIndex === undefined ? undefined : defenders[targetIndex];
    if (attackerIndex === undefined || targetIndex === undefined || !attacker || !target) {
      break;
    }

    const targetSide = opposite(acting);
    const damage = attacker.attack;
    target.health = Math.max(0, target.health - damage);

    events.push({
      type: "strike",
      attackerSide: acting,
      attackerIndex,
      targetSide,
      targetIndex,
      damage,
    });
    events.push({
      type: "damage",
      side: targetSide,
      index: targetIndex,
      amount: damage,
      remainingHealth: target.health,
    });
    if (target.health === 0) {
      events.push({ type: "faint", side: targetSide, index: targetIndex });
    }

    acting = opposite(acting);
    rounds += 1;
  }

  const winner = winnerOf(a, b);
  events.push({ type: "battleEnd", winner, roundLimitReached });

  return {
    seed: rng.seed,
    events,
    winner,
    finalSideA: a,
    finalSideB: b,
  };
}

function assertLineup(side: SideId, lineup: Lineup): void {
  if (lineup.cards.length > MAX_LINEUP_SIZE) {
    throw new Error(
      `Side ${side} has ${lineup.cards.length} cards; lineups hold at most ${MAX_LINEUP_SIZE}.`,
    );
  }
  for (const card of lineup.cards) {
    assertCard(card);
  }
}

function assertUniqueInstanceIds(sideA: Lineup, sideB: Lineup): void {
  const seen = new Set<string>();
  for (const card of [...sideA.cards, ...sideB.cards]) {
    if (seen.has(card.instanceId)) {
      throw new Error(`Duplicate card instance id ${card.instanceId}.`);
    }
    seen.add(card.instanceId);
  }
}

function cloneCard(card: CardInstance): CardInstance {
  return {
    instanceId: card.instanceId,
    definitionId: card.definitionId,
    name: card.name,
    attack: card.attack,
    health: card.health,
    maxHealth: card.maxHealth,
  };
}

function opposite(side: SideId): SideId {
  return side === "A" ? "B" : "A";
}

function isAlive(cards: readonly CardInstance[]): boolean {
  return cards.some((card) => card.health > 0);
}

function lowestLivingIndex(cards: readonly CardInstance[]): number | undefined {
  for (let index = 0; index < cards.length; index += 1) {
    const card = cards[index];
    if (card && card.health > 0) {
      return index;
    }
  }
  return undefined;
}

function livingIndices(cards: readonly CardInstance[]): number[] {
  const indices: number[] = [];
  for (let index = 0; index < cards.length; index += 1) {
    const card = cards[index];
    if (card && card.health > 0) {
      indices.push(index);
    }
  }
  return indices;
}

function winnerOf(a: readonly CardInstance[], b: readonly CardInstance[]): SideId | "draw" {
  const aAlive = isAlive(a);
  const bAlive = isAlive(b);
  if (aAlive && !bAlive) {
    return "A";
  }
  if (bAlive && !aAlive) {
    return "B";
  }
  return "draw";
}
