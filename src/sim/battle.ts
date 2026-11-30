import { cardName } from "./names";
import { normalizeSeed } from "./rng";
import type {
  BattleEvent,
  BattleInput,
  BattleMonster,
  BattleOutcome,
  BattleResult,
  CardSnap,
  ItemInstance,
  MonsterInstance,
  SideId,
  SideSnap,
  SideState,
} from "./types";
import { MAX_EXCHANGES, STALL_LIMIT, WALK_LENGTH } from "./types";

/**
 * Resolve one fight. Inputs are copied. The same sides and seed always return the same log.
 * Starter abilities do not draw from the seed; the seed is still stored on the log.
 */
/** Attack and max health after run modifiers and attached items, before tricks. */
export function fightStats(
  instance: MonsterInstance,
  items: ItemInstance[] = [],
): { attack: number; health: number } {
  const copy = toBattle(instance, items);
  return { attack: copy.attack, health: copy.maxHealth };
}

export function resolveBattle(sideA: BattleInput, sideB: BattleInput, seed: number): BattleOutcome {
  const normalized = normalizeSeed(seed);
  const builtA = buildSide(clone(sideA));
  const builtB = buildSide(clone(sideB));
  const events: BattleEvent[] = [
    {
      type: "start",
      seed: normalized,
      sideA: snapSide(builtA),
      sideB: snapSide(builtB),
    },
  ];

  const skipStart = new Set<string>();
  castTrick("A", builtA, builtB, events, skipStart);
  castTrick("B", builtB, builtA, events, skipStart);
  resolveStart("A", builtA, builtB, events, skipStart);
  resolveStart("B", builtB, builtA, events, skipStart);

  let exchange = 0;
  let stall = 0;
  let forced: BattleResult | null = null;
  const moths: Record<SideId, BattleMonster[]> = { A: [], B: [] };

  while (livingCount(builtA) > 0 && livingCount(builtB) > 0 && exchange < MAX_EXCHANGES) {
    compact("A", builtA, events);
    compact("B", builtB, events);
    if (livingCount(builtA) === 0 || livingCount(builtB) === 0) {
      break;
    }

    let activity = false;
    const mark = (): void => {
      activity = true;
    };

    guardian("A", builtA, events, mark);
    guardian("B", builtB, events, mark);

    const justA = becomeFront("A", builtA, events);
    const justB = becomeFront("B", builtB, events);
    const frontA = builtA.walk[0];
    const frontB = builtB.walk[0];
    if (!frontA || !frontB) {
      break;
    }

    exchange += 1;
    const planA = outgoing(builtA, frontA, justA);
    const planB = outgoing(builtB, frontB, justB);
    events.push({
      type: "clash",
      exchange,
      atkA: frontA.health > 0 ? planA.damage : 0,
      atkB: frontB.health > 0 ? planB.damage : 0,
      skipA: planA.skip,
      skipB: planB.skip,
    });

    const dealt = new Map<string, number>();
    if (frontA.health > 0) {
      strike("A", frontA, "B", frontB, planA, exchange, events, dealt);
      if (frontA.health > 0 && (dealt.get(frontA.instanceId) ?? 0) >= 1) {
        onStrike("A", builtA, "B", builtB, frontA, exchange, events, mark);
      }
    }
    if (frontB.health > 0) {
      strike("B", frontB, "A", frontA, planB, exchange, events, dealt);
      if (frontB.health > 0 && (dealt.get(frontB.instanceId) ?? 0) >= 1) {
        onStrike("B", builtB, "A", builtA, frontB, exchange, events, mark);
      }
    }

    onFaintPasses(builtA, builtB, events, moths, mark);
    sendDying("A", builtA, events, mark);
    sendDying("B", builtB, events, mark);
    compact("A", builtA, events);
    compact("B", builtB, events);
    applyMothBuffs("A", builtA, moths, events, mark);
    applyMothBuffs("B", builtB, moths, events, mark);

    const totalDamage = damageDuring(events, exchange);
    if (totalDamage === 0 && !activity) {
      stall += 1;
      events.push({ type: "stall", exchange });
      if (stall >= STALL_LIMIT) {
        forced = "draw";
        break;
      }
    } else {
      stall = 0;
    }

    if (exchange === MAX_EXCHANGES && livingCount(builtA) > 0 && livingCount(builtB) > 0) {
      forced = "draw";
      break;
    }
  }

  const result = forced ?? winner(builtA, builtB);
  events.push({ type: "end", result, exchanges: exchange });
  return { result, log: events, sideA: builtA, sideB: builtB };
}

function damageDuring(events: BattleEvent[], exchange: number): number {
  let total = 0;
  for (const event of events) {
    if (event.type === "hit" && event.exchange === exchange) {
      total += event.damage;
    }
  }
  return total;
}

function winner(sideA: SideState, sideB: SideState): BattleResult {
  const a = livingCount(sideA) > 0;
  const b = livingCount(sideB) > 0;
  if (a && !b) {
    return "A";
  }
  if (b && !a) {
    return "B";
  }
  return "draw";
}

function buildSide(input: BattleInput): SideState {
  if (input.walk.length !== WALK_LENGTH) {
    throw new Error(`A walk must have ${WALK_LENGTH} slots.`);
  }
  const items = input.items ?? [];
  const walkIds = new Set(
    input.walk.flatMap((monster) => (monster ? [monster.instanceId] : [])),
  );
  const graveyard = input.graveyard.map((monster) => toBattle(monster, items));
  const graveIds = new Set(graveyard.map((monster) => monster.instanceId));
  const bag = (input.bag ?? [])
    .filter((monster) => !walkIds.has(monster.instanceId) && !graveIds.has(monster.instanceId))
    .map((monster) => toBattle(monster, items));
  return {
    walk: input.walk.map((monster) => (monster ? toBattle(monster, items) : null)),
    graveyard,
    bag,
    released: [],
    trickCardId: input.trickCardId ?? null,
    skipNextExchange: false,
  };
}

function toBattle(instance: MonsterInstance, items: ItemInstance[]): BattleMonster {
  const item = items.find((entry) => entry.instanceId === instance.attachedItemId);
  let attack = instance.attack + (instance.runAttackMod ?? 0);
  let maxHealth = instance.health + (instance.runHealthMod ?? 0);
  if (item?.cardId === "paper_collar") {
    maxHealth += 1;
  }
  if (item?.cardId === "day_old_chow" && instance.cardId !== "soft_brick") {
    attack += 2;
  }
  if (item?.cardId === "mute_muzzle") {
    if (instance.cardId !== "soft_brick") {
      attack -= 1;
    }
    maxHealth += 3;
  }
  if (instance.cardId === "soft_brick") {
    attack = 0;
  }
  const monster: BattleMonster = {
    instanceId: instance.instanceId,
    cardId: instance.cardId,
    attack: Math.max(0, attack),
    health: carriedHealth(instance.currentHealth, maxHealth),
    maxHealth: Math.max(1, maxHealth),
    flags: { hasBeenFront: false },
    tempAttack: 0,
    tempHealthBonus: 0,
    fusionGeneration: instance.fusionGeneration,
  };
  if (item) {
    monster.itemCardId = item.cardId;
  }
  return monster;
}

function carriedHealth(current: number | undefined, maxHealth: number): number {
  const cap = Math.max(0, maxHealth);
  if (current === undefined) {
    return cap;
  }
  return Math.max(0, Math.min(current, cap));
}

function clashAttack(monster: BattleMonster, graveyardSize: number): number {
  if (monster.cardId === "soft_brick") {
    return 0;
  }
  const base = (monster.attackOverride ?? monster.attack) + monster.tempAttack;
  const grow = monster.cardId === "gutter_choir" ? Math.min(3, graveyardSize) : 0;
  return Math.max(0, base + grow);
}

function castTrick(
  sideId: SideId,
  state: SideState,
  other: SideState,
  events: BattleEvent[],
  skipStart: Set<string>,
): void {
  const cardId = state.trickCardId;
  if (!cardId) {
    return;
  }
  state.trickCardId = null;
  if (cardId === "lights_out") {
    state.skipNextExchange = true;
    other.skipNextExchange = true;
    events.push({
      type: "trick",
      side: sideId,
      cardId,
      text: "Lights Out. Both Fronts deal 0 next exchange.",
    });
    return;
  }
  if (cardId === "roll_call") {
    const top = popGraveyard(state);
    if (!top) {
      events.push({ type: "trick", side: sideId, cardId, text: "Roll Call. The Graveyard is empty." });
      return;
    }
    const placed = placeRevive(state, top, top.maxHealth, false, skipStart);
    const text =
      placed === -1
        ? "Roll Call. Graveyard top goes to the bag at full health."
        : "Roll Call. Graveyard top returns at full health + 1 this fight.";
    if (placed !== -1) {
      top.health = top.maxHealth + 1;
      top.maxHealth += 1;
      top.tempHealthBonus += 1;
    }
    events.push({
      type: "revive",
      side: sideId,
      instanceId: top.instanceId,
      cardId: top.cardId,
      toSlot: placed,
      health: top.health,
    });
    events.push({ type: "trick", side: sideId, cardId, text });
    return;
  }
  if (cardId === "false_alarm") {
    const last = lastOccupied(state.walk);
    if (last > 0) {
      swap(state, 0, last);
      events.push({ type: "swap", side: sideId, fromSlot: last, toSlot: 0 });
    }
    const front = state.walk[0];
    if (front) {
      front.tempAttack += 1;
      events.push(statOf(sideId, state, front));
    }
    events.push({
      type: "trick",
      side: sideId,
      cardId,
      text: "False Alarm. The Front gets +1 attack this fight.",
    });
    return;
  }
  if (cardId === "inventory_error") {
    const front = state.walk[0];
    const top = popGraveyard(state);
    if (top) {
      state.released.push(top);
      events.push({
        type: "consumeGraveyard",
        side: sideId,
        instanceId: top.instanceId,
        consumedCardId: top.cardId,
      });
      if (front) {
        front.tempAttack += 2;
        front.health += 2;
        front.maxHealth += 2;
        front.tempHealthBonus += 2;
        events.push(statOf(sideId, state, front));
      }
      events.push({
        type: "trick",
        side: sideId,
        cardId,
        text: "Inventory Error. The top of the Graveyard is released. The Front gets +2 attack and +2 health this fight.",
      });
      return;
    }
    if (front) {
      front.tempAttack += 1;
      events.push(statOf(sideId, state, front));
      events.push({
        type: "trick",
        side: sideId,
        cardId,
        text: "Inventory Error. The Graveyard is empty. The Front gets +1 attack this fight.",
      });
      return;
    }
    events.push({
      type: "trick",
      side: sideId,
      cardId,
      text: "Inventory Error. There is no Front, and the Graveyard is empty.",
    });
  }
}

function resolveStart(
  sideId: SideId,
  state: SideState,
  other: SideState,
  events: BattleEvent[],
  skipStart: Set<string>,
): void {
  const seen = new Set<string>();
  for (let slot = 0; slot < WALK_LENGTH; slot += 1) {
    const monster = state.walk[slot];
    if (!monster || monster.health <= 0 || seen.has(monster.instanceId) || skipStart.has(monster.instanceId)) {
      continue;
    }
    seen.add(monster.instanceId);
    runStartAbility(sideId, state, other, monster, slot, events, skipStart);
    if (monster.itemCardId === "claim_ticket") {
      reviveTop(sideId, state, events, skipStart, monster, "Claim Ticket revives the top of the Graveyard.");
    }
  }
}

function runStartAbility(
  sideId: SideId,
  state: SideState,
  other: SideState,
  monster: BattleMonster,
  slot: number,
  events: BattleEvent[],
  skipStart: Set<string>,
): void {
  if (monster.cardId === "filing_imp") {
    const enemy = other.walk[0];
    if (!enemy || enemy.health <= 0) {
      return;
    }
    const copied = clashAttack(enemy, other.graveyard.length);
    monster.attackOverride = copied - monster.tempAttack;
    events.push(statOf(sideId, state, monster));
    events.push(
      ability(sideId, monster, "start", `${cardName(monster.cardId)} copies the enemy Front's attack (${copied}).`),
    );
    return;
  }
  if (monster.cardId === "shift_lead") {
    if (slot !== 0) {
      swap(state, slot, 0);
      events.push({ type: "swap", side: sideId, fromSlot: slot, toSlot: 0 });
    }
    monster.tempAttack += 1;
    events.push(statOf(sideId, state, monster));
    events.push(ability(sideId, monster, "start", `${cardName(monster.cardId)} steps to the Front and gains +1 attack.`));
    return;
  }
  if (monster.cardId === "claim_stub") {
    reviveTop(sideId, state, events, skipStart, monster, "Claim Stub revives the top of the Graveyard.");
    return;
  }
  if (monster.cardId === "redacted_hound" && monster.fusionGeneration >= 1) {
    monster.tempAttack += 2;
    events.push(statOf(sideId, state, monster));
    events.push(ability(sideId, monster, "start", `${cardName(monster.cardId)} gains +2 attack this fight.`));
    return;
  }
  if (monster.cardId === "missed_shift") {
    if (state.graveyard.length === 0) {
      monster.tempAttack -= 1;
      events.push(statOf(sideId, state, monster));
      events.push(ability(sideId, monster, "start", `${cardName(monster.cardId)} loses 1 attack. The Graveyard is empty.`));
    } else if (state.graveyard.length >= 3) {
      monster.tempAttack += 2;
      events.push(statOf(sideId, state, monster));
      events.push(
        ability(sideId, monster, "start", `${cardName(monster.cardId)} gains +2 attack. The Graveyard has ${state.graveyard.length}.`),
      );
    }
  }
}

function reviveTop(
  sideId: SideId,
  state: SideState,
  events: BattleEvent[],
  skipStart: Set<string>,
  source: BattleMonster,
  text: string,
): void {
  const top = popGraveyard(state);
  if (!top) {
    return;
  }
  const slot = placeRevive(state, top, top.maxHealth, false, skipStart);
  events.push({
    type: "revive",
    side: sideId,
    instanceId: top.instanceId,
    cardId: top.cardId,
    toSlot: slot,
    health: top.health,
  });
  events.push(ability(sideId, source, "start", text));
}

function guardian(sideId: SideId, state: SideState, events: BattleEvent[], mark: () => void): void {
  const front = state.walk[0];
  if (front && front.health > 0 && front.cardId === "soft_brick") {
    return;
  }
  let from = -1;
  for (let slot = 1; slot < WALK_LENGTH; slot += 1) {
    const monster = state.walk[slot];
    if (monster && monster.health > 0 && monster.cardId === "soft_brick") {
      from = slot;
      break;
    }
  }
  if (from < 0) {
    return;
  }
  swap(state, from, 0);
  mark();
  events.push({ type: "swap", side: sideId, fromSlot: from, toSlot: 0 });
}

function becomeFront(sideId: SideId, state: SideState, events: BattleEvent[]): BattleMonster | null {
  const front = state.walk[0];
  if (!front || front.health <= 0 || front.flags.hasBeenFront) {
    return null;
  }
  front.flags.hasBeenFront = true;
  events.push({ type: "becomeFront", side: sideId, instanceId: front.instanceId, slot: 0 });
  return front;
}

function outgoing(
  state: SideState,
  monster: BattleMonster,
  justBecame: BattleMonster | null,
): { damage: number; hits: number; skip: boolean } {
  const doubled = justBecame?.instanceId === monster.instanceId && monster.cardId === "drainpipe_hound";
  if (state.skipNextExchange) {
    state.skipNextExchange = false;
    return { damage: 0, hits: doubled ? 2 : 1, skip: true };
  }
  if (monster.cardId === "soft_brick") {
    return { damage: 0, hits: 1, skip: false };
  }
  return {
    damage: clashAttack(monster, state.graveyard.length),
    hits: doubled ? 2 : 1,
    skip: false,
  };
}

function strike(
  sourceSide: SideId,
  source: BattleMonster,
  targetSide: SideId,
  target: BattleMonster,
  plan: { damage: number; hits: number },
  exchange: number,
  events: BattleEvent[],
  dealt: Map<string, number>,
): number {
  if (source.health <= 0 || target.health <= 0 || plan.damage <= 0) {
    return 0;
  }
  let total = 0;
  for (let hit = 0; hit < plan.hits; hit += 1) {
    if (source.health <= 0 || target.health <= 0) {
      break;
    }
    target.health = Math.max(0, target.health - plan.damage);
    total += plan.damage;
    dealt.set(source.instanceId, (dealt.get(source.instanceId) ?? 0) + plan.damage);
    events.push({
      type: "hit",
      exchange,
      sourceSide,
      sourceId: source.instanceId,
      targetSide,
      targetId: target.instanceId,
      damage: plan.damage,
      remainingHealth: target.health,
    });
  }
  return total;
}

function onStrike(
  sideId: SideId,
  state: SideState,
  otherId: SideId,
  other: SideState,
  monster: BattleMonster,
  exchange: number,
  events: BattleEvent[],
  mark: () => void,
): void {
  if (monster.health <= 0) {
    return;
  }
  if (monster.cardId === "night_stench") {
    const front = other.walk[0];
    if (front && front.health > 0) {
      front.tempAttack -= 1;
      mark();
      events.push(statOf(otherId, other, front));
      events.push(
        ability(sideId, monster, "strike", `${cardName(monster.cardId)} lowers the enemy Front's attack by 1.`),
      );
    }
  }
  if (monster.cardId === "stamp_fiend" && state.graveyard.length >= 2) {
    const front = other.walk[0];
    if (front && front.health > 0) {
      front.health = Math.max(0, front.health - 1);
      mark();
      events.push({
        type: "hit",
        exchange,
        sourceSide: sideId,
        sourceId: monster.instanceId,
        targetSide: otherId,
        targetId: front.instanceId,
        damage: 1,
        remainingHealth: front.health,
      });
      events.push(ability(sideId, monster, "strike", `${cardName(monster.cardId)} deals 1 more damage.`));
    }
  }
}

function onFaintPasses(
  sideA: SideState,
  sideB: SideState,
  events: BattleEvent[],
  moths: Record<SideId, BattleMonster[]>,
  mark: () => void,
): void {
  const resolved = new Set<string>();
  for (let pass = 0; pass < 16; pass += 1) {
    let found = false;
    for (const sideId of ["A", "B"] as const) {
      const state = sideId === "A" ? sideA : sideB;
      const other = sideId === "A" ? sideB : sideA;
      const otherId: SideId = sideId === "A" ? "B" : "A";
      for (let slot = 0; slot < WALK_LENGTH; slot += 1) {
        const monster = state.walk[slot];
        if (!monster || monster.health > 0 || resolved.has(monster.instanceId)) {
          continue;
        }
        found = true;
        resolved.add(monster.instanceId);
        resolveOnFaint(sideId, state, otherId, other, monster, slot, events, moths, mark);
      }
    }
    if (!found) {
      break;
    }
  }
}

function resolveOnFaint(
  sideId: SideId,
  state: SideState,
  otherId: SideId,
  other: SideState,
  monster: BattleMonster,
  slot: number,
  events: BattleEvent[],
  moths: Record<SideId, BattleMonster[]>,
  mark: () => void,
): void {
  if (monster.cardId === "alley_moth") {
    moths[sideId].push(monster);
    mark();
  } else if (monster.cardId === "paper_louse") {
    const top = popGraveyard(other);
    if (top) {
      other.released.push(top);
      mark();
      events.push({
        type: "consumeGraveyard",
        side: otherId,
        instanceId: top.instanceId,
        consumedCardId: top.cardId,
      });
      const front = other.walk[0];
      if (front && front.health > 0) {
        front.health = Math.max(0, front.health - 2);
        events.push({
          type: "hit",
          exchange: currentExchange(events),
          sourceSide: sideId,
          sourceId: monster.instanceId,
          targetSide: otherId,
          targetId: front.instanceId,
          damage: 2,
          remainingHealth: front.health,
        });
      }
      events.push(
        ability(
          sideId,
          monster,
          "faint",
          `${cardName(monster.cardId)} consumes ${cardName(top.cardId)} and deals 2 damage.`,
        ),
      );
    }
  } else if (monster.cardId === "overtime_bat") {
    const front = other.walk[0];
    if (front && front.health > 0) {
      front.health = Math.max(0, front.health - 1);
      mark();
      events.push({
        type: "hit",
        exchange: currentExchange(events),
        sourceSide: sideId,
        sourceId: monster.instanceId,
        targetSide: otherId,
        targetId: front.instanceId,
        damage: 1,
        remainingHealth: front.health,
      });
    }
    const behind = other.walk[1];
    if (behind && behind.health > 0) {
      behind.health = Math.max(0, behind.health - 1);
      events.push({
        type: "hit",
        exchange: currentExchange(events),
        sourceSide: sideId,
        sourceId: monster.instanceId,
        targetSide: otherId,
        targetId: behind.instanceId,
        damage: 1,
        remainingHealth: behind.health,
      });
    }
    events.push(ability(sideId, monster, "faint", `${cardName(monster.cardId)} deals 1, then 1 to the creature behind.`));
  } else if (monster.cardId === "lost_and_found" && !monster.flags.lostAndFoundUsed) {
    monster.flags.lostAndFoundUsed = true;
    state.walk[slot] = null;
    const dest = placeRevive(state, monster, 2, true, new Set());
    mark();
    events.push({
      type: "revive",
      side: sideId,
      instanceId: monster.instanceId,
      cardId: monster.cardId,
      toSlot: dest,
      health: monster.health,
    });
    return;
  } else if (monster.cardId === "supervisor" && !monster.flags.supervisorUsed) {
    monster.flags.supervisorUsed = true;
    state.walk[slot] = null;
    const dest = placeRevive(state, monster, 3, true, new Set());
    mark();
    events.push({
      type: "revive",
      side: sideId,
      instanceId: monster.instanceId,
      cardId: monster.cardId,
      toSlot: dest,
      health: monster.health,
    });
    return;
  }

  if (monster.health <= 0 && monster.itemCardId === "splint_stamp" && !monster.flags.splintUsed) {
    monster.flags.splintUsed = true;
    monster.health = 1;
    mark();
    events.push({
      type: "revive",
      side: sideId,
      instanceId: monster.instanceId,
      cardId: monster.cardId,
      toSlot: slot,
      health: 1,
    });
    return;
  }

  if (monster.health <= 0) {
    events.push({ type: "faint", side: sideId, instanceId: monster.instanceId, cardId: monster.cardId });
  }
}

function sendDying(sideId: SideId, state: SideState, events: BattleEvent[], mark: () => void): void {
  const dying: BattleMonster[] = [];
  for (const monster of state.walk) {
    if (monster && monster.health <= 0) {
      dying.push(monster);
    }
  }
  for (const monster of dying) {
    const slot = state.walk.findIndex((entry) => entry?.instanceId === monster.instanceId);
    if (slot < 0) {
      continue;
    }
    state.walk[slot] = null;
    state.bag = state.bag.filter((entry) => entry.instanceId !== monster.instanceId);
    state.graveyard.push(monster);
    events.push({
      type: "sentToGraveyard",
      side: sideId,
      instanceId: monster.instanceId,
      cardId: monster.cardId,
    });
    const listeners: BattleMonster[] = [];
    for (const ally of state.walk) {
      if (ally && ally.health > 0) {
        listeners.push(ally);
      }
    }
    for (const ally of listeners) {
      if (ally.cardId === "tooth_jar") {
        ally.health += 1;
        ally.maxHealth += 1;
        ally.tempHealthBonus += 1;
        mark();
        events.push(statOf(sideId, state, ally));
        events.push(ability(sideId, ally, "graveyard", `${cardName(ally.cardId)} gains +1 health.`));
      }
    }
    const cats: BattleMonster[] = [];
    for (let index = 1; index < WALK_LENGTH; index += 1) {
      const ally = state.walk[index];
      if (ally && ally.health > 0 && ally.cardId === "bin_cat") {
        cats.push(ally);
      }
    }
    for (const cat of cats) {
      const index = state.walk.findIndex((entry) => entry?.instanceId === cat.instanceId);
      if (index <= 0) {
        continue;
      }
      swap(state, index, index - 1);
      mark();
      events.push({ type: "swap", side: sideId, fromSlot: index, toSlot: index - 1 });
      events.push(ability(sideId, cat, "graveyard", `${cardName(cat.cardId)} steps forward.`));
    }
  }
}

function applyMothBuffs(
  sideId: SideId,
  state: SideState,
  moths: Record<SideId, BattleMonster[]>,
  events: BattleEvent[],
  mark: () => void,
): void {
  const queued = moths[sideId];
  if (queued.length === 0) {
    return;
  }
  const front = state.walk[0];
  moths[sideId] = [];
  if (!front || front.health <= 0) {
    return;
  }
  for (const moth of queued) {
    front.tempAttack += 1;
    mark();
    events.push(
      ability(sideId, moth, "faint", `${cardName(moth.cardId)} fainted. The new Front gets +1 attack.`),
    );
  }
  events.push(statOf(sideId, state, front));
}

function compact(sideId: SideId, state: SideState, events: BattleEvent[]): void {
  const before = state.walk.map((monster) => monster?.instanceId ?? null);
  const living = state.walk.filter((monster): monster is BattleMonster => monster !== null && monster.health > 0);
  const next: (BattleMonster | null)[] = [null, null, null, null];
  for (let index = 0; index < living.length && index < WALK_LENGTH; index += 1) {
    next[index] = living[index] ?? null;
  }
  state.walk = next;
  const after = next.map((monster) => monster?.instanceId ?? null);
  if (before.some((id, index) => id !== after[index])) {
    events.push({ type: "compact", side: sideId, walkInstanceIds: after });
  }
}

function placeRevive(
  state: SideState,
  monster: BattleMonster,
  health: number,
  keepMax: boolean,
  skipStart: Set<string>,
): number {
  monster.health = health;
  if (!keepMax) {
    monster.maxHealth = Math.max(monster.maxHealth, health);
  }
  skipStart.add(monster.instanceId);
  const slot = lastEmpty(state.walk);
  if (slot < 0) {
    state.bag.push(monster);
    return -1;
  }
  state.walk[slot] = monster;
  return slot;
}

function popGraveyard(state: SideState): BattleMonster | null {
  return state.graveyard.pop() ?? null;
}

function lastEmpty(walk: (BattleMonster | null)[]): number {
  for (let slot = WALK_LENGTH - 1; slot >= 0; slot -= 1) {
    if (walk[slot] === null) {
      return slot;
    }
  }
  return -1;
}

function lastOccupied(walk: (BattleMonster | null)[]): number {
  for (let slot = WALK_LENGTH - 1; slot >= 0; slot -= 1) {
    if (walk[slot]) {
      return slot;
    }
  }
  return -1;
}

function swap(state: SideState, from: number, to: number): void {
  const next = state.walk.slice();
  const source = next[from] ?? null;
  const target = next[to] ?? null;
  next[from] = target;
  next[to] = source;
  state.walk = next;
}

function livingCount(state: SideState): number {
  return state.walk.filter((monster) => monster && monster.health > 0).length;
}

function snapSide(state: SideState): SideSnap {
  return {
    walk: state.walk.map((monster) => (monster ? snapCard(monster, state.graveyard.length) : null)),
    graveyard: state.graveyard.map((monster) => snapCard(monster, state.graveyard.length)),
  };
}

function snapCard(monster: BattleMonster, graveyardSize: number): CardSnap {
  const snap: CardSnap = {
    instanceId: monster.instanceId,
    cardId: monster.cardId,
    attack: clashAttack(monster, graveyardSize),
    health: monster.health,
    maxHealth: monster.maxHealth,
  };
  if (monster.itemCardId) {
    snap.itemCardId = monster.itemCardId;
  }
  return snap;
}

function statOf(side: SideId, state: SideState, monster: BattleMonster): BattleEvent {
  return {
    type: "statChange",
    side,
    instanceId: monster.instanceId,
    attack: clashAttack(monster, state.graveyard.length),
    health: monster.health,
    maxHealth: monster.maxHealth,
    tempAttack: monster.tempAttack,
  };
}

function ability(
  side: SideId,
  monster: BattleMonster,
  trigger: "start" | "strike" | "faint" | "graveyard",
  text: string,
): BattleEvent {
  return {
    type: "ability",
    side,
    instanceId: monster.instanceId,
    cardId: monster.cardId,
    trigger,
    text,
  };
}

function currentExchange(events: BattleEvent[]): number {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index];
    if (event && event.type === "clash") {
      return event.exchange;
    }
  }
  return 0;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
