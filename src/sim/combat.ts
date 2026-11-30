import { actionById, actionText, upgradedEffects, type ActionDef, type ActionEffect } from "./actions";
import { hashSeed, mulberry32, nextInt } from "./rng";

export interface Fighter {
  id: string;
  side: "A" | "B";
  cardId: string;
  name: string;
  hp: number;
  maxHp: number;
  block: number;
  strength: number;
  weak: number;
  vulnerable: number;
  poison: number;
  attack: number;
}

export interface CombatCard {
  instanceId: string;
  defId: string;
  ownerId: string | null;
  upgrade: boolean;
}

export interface Intent {
  kind: "attack" | "block" | "buff" | "debuff";
  value: number;
  label: string;
}

export interface CombatState {
  seed: number;
  turn: number;
  energy: number;
  maxEnergy: number;
  allies: Fighter[];
  enemies: Fighter[];
  draw: CombatCard[];
  hand: CombatCard[];
  discard: CombatCard[];
  exhaust: CombatCard[];
  intents: Record<string, Intent>;
  log: string[];
  result: "ongoing" | "A" | "B";
  /** When set, side A loses no hit points. */
  godMode?: boolean;
}

export type CombatAction = { type: "play"; cardId: string; targetId: string | null } | { type: "end" };

export interface OpenCombatInput {
  seed: number;
  allies: Fighter[];
  enemies: Fighter[];
  cards: CombatCard[];
}

const PATTERNS: Record<string, Intent[]> = {
  supervisor: [
    { kind: "attack", value: 8, label: "Attack 8" },
    { kind: "debuff", value: 2, label: "Weak 2" },
    { kind: "attack", value: 12, label: "Attack 12" },
    { kind: "buff", value: 2, label: "Strength 2" },
  ],
  stamp_fiend: [
    { kind: "attack", value: 9, label: "Attack 9" },
    { kind: "debuff", value: 2, label: "Vulnerable 2" },
  ],
  redacted_hound: [
    { kind: "attack", value: 7, label: "Attack 7" },
    { kind: "block", value: 8, label: "Block 8" },
    { kind: "attack", value: 10, label: "Attack 10" },
  ],
  gutter_choir: [
    { kind: "debuff", value: 1, label: "Weak 1" },
    { kind: "attack", value: 6, label: "Attack 6" },
  ],
  night_stench: [
    { kind: "debuff", value: 2, label: "Weak 2" },
    { kind: "attack", value: 6, label: "Attack 6" },
  ],
  soft_brick: [{ kind: "block", value: 8, label: "Block 8" }],
};

export function openCombat(input: OpenCombatInput): CombatState {
  const state: CombatState = {
    seed: input.seed >>> 0,
    turn: 1,
    energy: 3,
    maxEnergy: 3,
    allies: input.allies.map(copyFighter),
    enemies: input.enemies.map(copyFighter),
    draw: shuffle(input.cards.map(copyCard), hashSeed(input.seed, "opening")),
    hand: [],
    discard: [],
    exhaust: [],
    intents: {},
    log: ["The pound steps into the street."],
    result: "ongoing",
    godMode: false,
  };
  drawInto(state, 5);
  refreshIntents(state);
  return state;
}

export function applyCombat(state: CombatState, action: CombatAction): CombatState {
  if (state.result !== "ongoing") {
    return state;
  }
  const next = clone(state);
  if (action.type === "end") {
    endPlayerTurn(next);
    return next;
  }
  if (!playCard(next, action.cardId, action.targetId)) {
    return state;
  }
  return next;
}

export function canPlay(state: CombatState, cardId: string, targetId: string | null): boolean {
  if (state.result !== "ongoing") {
    return false;
  }
  const card = state.hand.find((entry) => entry.instanceId === cardId);
  if (!card) {
    return false;
  }
  const def = actionById(card.defId);
  if (state.energy < def.cost) {
    return false;
  }
  if (card.ownerId && !living(state.allies, card.ownerId)) {
    return false;
  }
  if (def.target === "enemy") {
    return Boolean(targetId && living(state.enemies, targetId));
  }
  return true;
}

export function intentFor(enemy: Fighter, turn: number, seed: number): Intent {
  if (enemy.hp <= 0 || enemy.attack <= 0 || enemy.cardId === "soft_brick") {
    return { kind: "block", value: 8, label: "Block 8" };
  }
  const pattern = PATTERNS[enemy.cardId];
  if (pattern && pattern.length > 0) {
    return pattern[(turn - 1) % pattern.length] ?? pattern[0]!;
  }
  const roll = nextInt(mulberry32(hashSeed(seed, "intent", enemy.id, turn)), 3);
  const attack = Math.max(1, enemy.attack * 3);
  if (roll === 0) {
    return { kind: "attack", value: attack, label: `Attack ${attack}` };
  }
  if (roll === 1) {
    return { kind: "block", value: 6, label: "Block 6" };
  }
  return { kind: "debuff", value: 1, label: "Weak 1" };
}

export function describedCard(card: CombatCard): { name: string; cost: number; text: string; target: ActionDef["target"] } {
  const def = actionById(card.defId);
  return { name: def.name, cost: def.cost, text: actionText(def, card.upgrade), target: def.target };
}

function playCard(state: CombatState, cardId: string, targetId: string | null): boolean {
  const index = state.hand.findIndex((entry) => entry.instanceId === cardId);
  const card = index >= 0 ? state.hand[index] : undefined;
  if (!card || !canPlay(state, cardId, targetId)) {
    return false;
  }
  const def = actionById(card.defId);
  const actor = actorFor(state, card);
  if (!actor || actor.hp <= 0) {
    return false;
  }
  state.energy -= def.cost;
  state.hand.splice(index, 1);
  state.discard.push(card);
  const effects = upgradedEffects(def, card.upgrade);
  if (def.target === "enemy") {
    const target = state.enemies.find((entry) => entry.id === targetId);
    if (target) {
      applyEffects(state, actor, [target], effects, def.name);
    }
  } else if (def.target === "all-enemies") {
    applyEffects(state, actor, state.enemies.filter((entry) => entry.hp > 0), effects, def.name);
  } else {
    applyEffects(state, actor, [actor], effects, def.name);
  }
  buryDead(state);
  finishIfDone(state);
  return true;
}

function endPlayerTurn(state: CombatState): void {
  state.discard.push(...state.hand);
  state.hand = [];
  tickPoison(state, state.allies);
  tickDown(state.allies);
  buryDead(state);
  if (finishIfDone(state)) {
    return;
  }
  for (const enemy of state.enemies) {
    if (enemy.hp > 0) {
      enemy.block = 0;
    }
  }
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0) {
      continue;
    }
    const intent = state.intents[enemy.id] ?? intentFor(enemy, state.turn, state.seed);
    const target = state.allies.find((entry) => entry.hp > 0);
    if (intent.kind === "attack") {
      if (target) {
        const dealt = strike(state, enemy, target, intent.value);
        state.log.push(dealt > 0 ? `${enemy.name} deals ${dealt}.` : `${enemy.name} deals 0.`);
      }
    } else if (intent.kind === "block") {
      enemy.block += intent.value;
      state.log.push(`${enemy.name} gains ${intent.value} Block.`);
    } else if (intent.kind === "buff") {
      enemy.strength += intent.value;
      state.log.push(`${enemy.name} gains ${intent.value} Strength.`);
    } else if (target) {
      target.weak += intent.value;
      state.log.push(`${enemy.name} applies ${intent.value} Weak.`);
    }
  }
  tickPoison(state, state.enemies);
  tickDown(state.enemies);
  buryDead(state);
  if (finishIfDone(state)) {
    return;
  }
  state.turn += 1;
  state.energy = state.maxEnergy;
  for (const ally of state.allies) {
    ally.block = 0;
  }
  drawInto(state, 5);
  refreshIntents(state);
  state.log.push(`Turn ${state.turn}.`);
}

function applyEffects(state: CombatState, actor: Fighter, targets: Fighter[], effects: ActionEffect[], name: string): void {
  if (actor.hp <= 0) {
    state.log.push(`${name} does nothing. The owner has fainted.`);
    return;
  }
  for (const effect of effects) {
    if (effect.kind === "damage") {
      for (const target of targets) {
        if (target.hp <= 0) {
          continue;
        }
        const dealt = strike(state, actor, target, effect.amount);
        state.log.push(dealt > 0 ? `${name} deals ${dealt} to ${target.name}.` : `${name} deals 0 to ${target.name}.`);
      }
    } else if (effect.kind === "block") {
      actor.block += effect.amount;
      state.log.push(`${name} gives ${effect.amount} Block.`);
    } else if (effect.kind === "strength") {
      actor.strength += effect.amount;
      state.log.push(`${name} gives ${effect.amount} Strength.`);
    } else if (effect.kind === "draw") {
      drawInto(state, effect.amount);
      state.log.push(`${name} draws ${effect.amount}.`);
    } else if (effect.kind === "weak") {
      for (const target of targets) {
        if (target.hp > 0 && target.id !== actor.id) {
          target.weak += effect.amount;
        }
      }
      state.log.push(`${name} applies ${effect.amount} Weak.`);
    } else if (effect.kind === "vulnerable") {
      for (const target of targets) {
        if (target.hp > 0 && target.id !== actor.id) {
          target.vulnerable += effect.amount;
        }
      }
      state.log.push(`${name} applies ${effect.amount} Vulnerable.`);
    } else if (effect.kind === "poison") {
      for (const target of targets) {
        if (target.hp > 0 && target.id !== actor.id) {
          target.poison += effect.amount;
        }
      }
      state.log.push(`${name} applies ${effect.amount} Poison.`);
    }
  }
}

/** Damage after Strength, Weak, and Vulnerable. A fainted attacker or a 0 base deals 0. */
export function outgoingDamage(attacker: Fighter, target: Fighter, base: number): number {
  if (attacker.hp <= 0 || target.hp <= 0 || base <= 0) {
    return 0;
  }
  let amount = base + attacker.strength;
  if (amount < 0) {
    amount = 0;
  }
  if (attacker.weak > 0) {
    amount = Math.floor(amount * 0.75);
  }
  if (target.vulnerable > 0) {
    amount = Math.floor(amount * 1.5);
  }
  return amount;
}

function strike(state: CombatState, attacker: Fighter, target: Fighter, base: number): number {
  if (state.godMode && target.side === "A") {
    return 0;
  }
  const amount = outgoingDamage(attacker, target, base);
  if (amount <= 0 || target.hp <= 0) {
    return 0;
  }
  const blocked = Math.min(target.block, amount);
  target.block -= blocked;
  const loss = amount - blocked;
  target.hp = Math.max(0, target.hp - loss);
  return loss;
}

function tickPoison(state: CombatState, fighters: Fighter[]): void {
  for (const fighter of fighters) {
    if (fighter.hp <= 0 || fighter.poison <= 0) {
      continue;
    }
    if (state.godMode && fighter.side === "A") {
      continue;
    }
    fighter.hp = Math.max(0, fighter.hp - fighter.poison);
    state.log.push(`${fighter.name} takes ${fighter.poison} poison.`);
    fighter.poison = Math.max(0, fighter.poison - 1);
  }
}

function tickDown(fighters: Fighter[]): void {
  for (const fighter of fighters) {
    if (fighter.hp <= 0) {
      continue;
    }
    fighter.weak = Math.max(0, fighter.weak - 1);
    fighter.vulnerable = Math.max(0, fighter.vulnerable - 1);
  }
}

function buryDead(state: CombatState): void {
  for (const ally of state.allies) {
    if (ally.hp > 0) {
      continue;
    }
    const pull = (pile: CombatCard[]): CombatCard[] => {
      const keep: CombatCard[] = [];
      for (const card of pile) {
        if (card.ownerId === ally.id) {
          state.exhaust.push(card);
        } else {
          keep.push(card);
        }
      }
      return keep;
    };
    state.hand = pull(state.hand);
    state.draw = pull(state.draw);
    state.discard = pull(state.discard);
  }
}

function finishIfDone(state: CombatState): boolean {
  const allies = state.allies.some((entry) => entry.hp > 0);
  const enemies = state.enemies.some((entry) => entry.hp > 0);
  if (!enemies && allies) {
    state.result = "A";
    state.log.push("The street is clear.");
    return true;
  }
  if (!allies) {
    state.result = "B";
    state.log.push("The walk has fainted.");
    return true;
  }
  return false;
}

export function drawCards(state: CombatState, count: number): CombatState {
  const next = JSON.parse(JSON.stringify(state)) as CombatState;
  drawInto(next, count);
  return next;
}

function drawInto(state: CombatState, count: number): void {
  for (let i = 0; i < count; i += 1) {
    if (state.draw.length === 0) {
      if (state.discard.length === 0) {
        return;
      }
      state.draw = shuffle(state.discard, hashSeed(state.seed, "reshuffle", state.turn, state.hand.length, i));
      state.discard = [];
      state.log.push("The discard is shuffled into the draw pile.");
    }
    const card = state.draw.pop();
    if (card) {
      state.hand.push(card);
    }
  }
}

function refreshIntents(state: CombatState): void {
  state.intents = {};
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0) {
      continue;
    }
    state.intents[enemy.id] = intentFor(enemy, state.turn, state.seed);
  }
}

function actorFor(state: CombatState, card: CombatCard): Fighter | undefined {
  if (card.ownerId) {
    return state.allies.find((entry) => entry.id === card.ownerId && entry.hp > 0);
  }
  return state.allies.find((entry) => entry.hp > 0);
}

function living(fighters: Fighter[], id: string): boolean {
  return fighters.some((entry) => entry.id === id && entry.hp > 0);
}

function shuffle(cards: CombatCard[], seed: number): CombatCard[] {
  const copy = cards.slice();
  const rng = mulberry32(seed);
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = nextInt(rng, i + 1);
    const current = copy[i];
    const swap = copy[j];
    if (!current || !swap) {
      continue;
    }
    copy[i] = swap;
    copy[j] = current;
  }
  return copy;
}

function copyFighter(fighter: Fighter): Fighter {
  return { ...fighter };
}

function copyCard(card: CombatCard): CombatCard {
  return { ...card };
}

function clone(state: CombatState): CombatState {
  return JSON.parse(JSON.stringify(state)) as CombatState;
}
