import { cardInfo, eliteFirst, elitePool, fightPools, itemIds, monsterIds, rewardPool, trickIds } from "../data";
import { actionById, actionText, actionsForSource, rewardActionIds } from "../sim/actions";
import {
  assignWalk,
  closeRun,
  describeEncounter,
  giveCard,
  playBattle,
  type Prompt,
} from "./play";
import { fightStats } from "../sim";
import { generateClimb } from "../sim/climb";
import {
  BOSS_GOLD,
  CARD_PRICE,
  ELITE_GOLD,
  FIGHT_GOLD,
  ITEM_PRICE,
  REMOVAL_PRICE,
  STARTING_GOLD,
  TREASURE_GOLD,
  hashSeed,
  mulberry32,
  pick,
  pickOffers,
  type BattleOutcome,
  type ItemInstance,
  type MapNode,
  type MonsterInstance,
  type RunState,
  type SaveData,
} from "../sim";

export interface ShopOffer {
  id: string;
  kind: "card" | "item" | "removal";
  cardId?: string;
  price: number;
  label: string;
  detail: string;
}

export function startClimb(
  save: SaveData,
  opts: { seed: number; bagIds: string[]; walk: (string | null)[]; trickId: string | null },
): SaveData {
  const begun = {
    ...save,
    run: null,
  };
  const bag = opts.bagIds.map((id) => {
    const monster = save.collection.find((entry) => entry.instanceId === id);
    if (!monster) {
      throw new Error("Choose creatures from the collection.");
    }
    const max = fightStats(monster, save.items).health;
    return { ...monster, currentHealth: max };
  });
  if (new Set(opts.bagIds).size !== opts.bagIds.length || bag.length !== opts.bagIds.length) {
    throw new Error("Choose each creature once.");
  }
  if (opts.bagIds.length > 6) {
    throw new Error("A night bag holds at most 6.");
  }
  const map = generateClimb(opts.seed);
  const next: SaveData = {
    ...begun,
    collection: save.collection.filter((entry) => !opts.bagIds.includes(entry.instanceId)),
    run: {
      seed: opts.seed,
      map: { nodes: map.nodes, edges: map.edges, usedEventIds: [] },
      currentNodeId: "f0r1",
      visitedNodeIds: ["f0r1"],
      bag,
      graveyard: [],
      released: [],
      walk: [null, null, null, null],
      equippedTrickId: opts.trickId,
      trickSpent: false,
      tokensEarnedThisRun: 0,
      gold: STARTING_GOLD,
      library: [],
      upgrades: [],
      status: "active",
    },
  };
  return assignWalk(next, opts.walk);
}

export function climbNodes(save: SaveData): { here: MapNode; next: MapNode[] } {
  const run = need(save);
  const here = run.map.nodes.find((node) => node.id === run.currentNodeId);
  if (!here) {
    throw new Error("The climb has no current floor.");
  }
  const next = run.map.edges
    .filter((edge) => edge.from === here.id)
    .map((edge) => run.map.nodes.find((node) => node.id === edge.to))
    .filter((node): node is MapNode => Boolean(node));
  return { here, next };
}

export function enterClimb(save: SaveData, nodeId: string): SaveData {
  const run = need(save);
  if (!run.map.edges.some((edge) => edge.from === run.currentNodeId && edge.to === nodeId)) {
    throw new Error("That path is not open.");
  }
  const nodes = run.map.nodes.map((node) => (node.id === run.currentNodeId ? { ...node, cleared: true } : node));
  return {
    ...save,
    run: {
      ...run,
      map: { ...run.map, nodes },
      currentNodeId: nodeId,
      visitedNodeIds: run.visitedNodeIds.includes(nodeId) ? run.visitedNodeIds : [...run.visitedNodeIds, nodeId],
    },
  };
}

export function livingBag(save: SaveData): MonsterInstance[] {
  const run = need(save);
  const grave = new Set(run.graveyard.map((monster) => monster.instanceId));
  return run.bag.filter((monster) => !grave.has(monster.instanceId) && hpOf(monster, save.items) > 0);
}

export function hpOf(monster: MonsterInstance, items: ItemInstance[]): number {
  const max = fightStats(monster, items).health;
  return monster.currentHealth === undefined ? max : Math.max(0, Math.min(monster.currentHealth, max));
}

export function teamHp(save: SaveData): { current: number; max: number } {
  const run = save.run;
  if (!run) {
    return { current: 0, max: 0 };
  }
  const grave = new Set(run.graveyard.map((monster) => monster.instanceId));
  let current = 0;
  let max = 0;
  for (const monster of run.bag) {
    if (grave.has(monster.instanceId)) {
      continue;
    }
    const full = fightStats(monster, save.items).health;
    max += full;
    current += hpOf(monster, save.items);
  }
  return { current, max };
}

export function climbEncounter(save: SaveData, nodeId: string): string {
  const node = nodeOf(save, nodeId);
  if (node.encounterId) {
    return node.encounterId;
  }
  if (node.type === "boss") {
    return "street_supervisor";
  }
  const pool = node.type === "elite" ? elitePool : actPool(node.col);
  return pick(mulberry32(hashSeed(need(save).seed, "enc", nodeId)), pool);
}

function actPool(floor: number): readonly string[] {
  if (floor <= 4) {
    return [...(fightPools[1] ?? []), ...(fightPools[2] ?? [])];
  }
  if (floor <= 9) {
    return [...(fightPools[2] ?? []), ...(fightPools[3] ?? [])];
  }
  return [...(fightPools[3] ?? []), ...(fightPools[4] ?? [])];
}

export function fightRoom(save: SaveData, nodeId: string): { encounterId: string; lines: string[] } {
  const encounterId = climbEncounter(save, nodeId);
  return { encounterId, lines: describeEncounter(encounterId) };
}

export function resolveClimbFight(
  save: SaveData,
  nodeId: string,
  encounterOverride?: string,
): { save: SaveData; outcome: BattleOutcome; draft: string[] | null; relic: string | null } {
  const node = nodeOf(save, nodeId);
  const kind = node.type === "elite" ? "elite" : node.type === "boss" ? "boss" : "fight";
  const outcome = playBattle(save, nodeId, encounterOverride ?? climbEncounter(save, nodeId));
  let next = writeBattle(save, outcome);
  const won = outcome.result === "A";
  if (!won) {
    return { save: closeRun(markCleared(next, nodeId), "lost"), outcome, draft: null, relic: null };
  }
  const gold = kind === "elite" ? ELITE_GOLD : kind === "boss" ? BOSS_GOLD : FIGHT_GOLD;
  next = addGold(next, gold);
  let relic: string | null = null;
  if (kind === "elite") {
    relic = pick(mulberry32(hashSeed(need(next).seed, "relic", nodeId)), itemIds);
    next = giveCard(next, relic);
  }
  if (kind === "boss") {
    const hounds = countCard(next, "redacted_hound");
    next = giveCard(next, hounds >= 2 ? "missed_shift" : "redacted_hound");
    if (!next.unlockedCardIds.includes("supervisor")) {
      next = { ...next, unlockedCardIds: [...next.unlockedCardIds, "supervisor"] };
    }
    return { save: closeRun(markCleared(next, nodeId), "won"), outcome, draft: null, relic };
  }
  const pool = kind === "elite" ? [...eliteFirst, ...rewardPool] : rewardPool;
  const draft = pickOffers(mulberry32(hashSeed(need(next).seed, "reward", nodeId)), pool, (id) => countCard(next, id), 3);
  return { save: next, outcome, draft, relic };
}

export function takeDraft(save: SaveData, nodeId: string, cardId: string | null): SaveData {
  if (!cardId) {
    return markCleared(save, nodeId);
  }
  if (cardId.startsWith("act:")) {
    const run = need(save);
    const defId = cardId.slice("act:".length);
    return markCleared(
      {
        ...save,
        nextInstanceSeq: save.nextInstanceSeq + 1,
        run: {
          ...run,
          library: [...run.library, { instanceId: `c_${save.nextInstanceSeq}`, defId, upgrade: false }],
        },
      },
      nodeId,
    );
  }
  return markCleared(giveCard(save, cardId), nodeId);
}

export function restView(save: SaveData): Prompt {
  const wounded = livingBag(save).some((monster) => hpOf(monster, save.items) < fightStats(monster, save.items).health);
  return {
    title: "Camp",
    flavor: null,
    options: [
      {
        id: "heal",
        label: "Rest the team.",
        detail: wounded
          ? "Set every creature that is not in the Graveyard to full health. No gold."
          : "The team is already at full health.",
        ...(wounded ? {} : { disabled: "Already at full health." }),
      },
      {
        id: "train",
        label: "Train one creature.",
        detail: "Choose a creature, then +1 attack or +1 health. Maximum 3 trains. No gold.",
        ...(livingBag(save).some((monster) => monster.trainCount < 3) ? {} : { disabled: "Every creature has trained 3 times." }),
      },
      {
        id: "upgrade",
        label: "Upgrade a card.",
        detail: "Choose one action. Its main number rises by 3. No gold.",
      },
    ],
  };
}

export function restTrainView(save: SaveData, phase: string): Prompt {
  if (phase === "upgrade") {
    const run = need(save);
    const options = [
      ...livingBag(save).flatMap((monster) =>
        actionsForSource(monster.cardId).map((action) => {
          const key = `${monster.instanceId}:${action.id}`;
          const done = run.upgrades.includes(key);
          return {
            id: `upgrade:${key}`,
            label: `Upgrade ${action.name}.`,
            detail: `${cardInfo(monster.cardId).name}. ${done ? "Already upgraded." : `${actionText(action, false)} The main number rises by 3.`}`,
            ...(done ? { disabled: "Already upgraded." } : {}),
          };
        }),
      ),
      ...run.library.map((card) => {
        const action = actionById(card.defId);
        return {
          id: `upgrade:lib:${card.instanceId}`,
          label: `Upgrade ${action.name}.`,
          detail: card.upgrade ? "Already upgraded." : `${action.text} The main number rises by 3.`,
          ...(card.upgrade ? { disabled: "Already upgraded." } : {}),
        };
      }),
      { id: "back", label: "Back.", detail: "Return to the camp choices." },
    ];
    return { title: "Upgrade a card.", flavor: "The effect is written on the button. No gold.", options };
  }
  if (phase.startsWith("train:")) {
    const id = phase.slice("train:".length);
    const monster = livingBag(save).find((entry) => entry.instanceId === id);
    if (!monster) {
      throw new Error("That creature cannot train.");
    }
    const name = cardInfo(monster.cardId).name;
    const capped = monster.trainCount >= 3;
    return {
      title: `Train ${name}.`,
      flavor: null,
      options: [
        {
          id: `train-atk:${id}`,
          label: `+1 attack. ${name} becomes ${monster.attack + (monster.runAttackMod ?? 0) + 1} attack.`,
          detail: `Trains used ${monster.trainCount}/3. Permanent. No gold.`,
          ...(capped || monster.cardId === "soft_brick" ? { disabled: capped ? "Already trained 3 times." : "Attack cannot be raised." } : {}),
        },
        {
          id: `train-hp:${id}`,
          label: `+1 health. ${name} becomes ${fightStats(monster, save.items).health + 1} health.`,
          detail: `Trains used ${monster.trainCount}/3. Permanent. Current health also rises by 1. No gold.`,
          ...(capped ? { disabled: "Already trained 3 times." } : {}),
        },
        { id: "train", label: "Back.", detail: "Choose a different camp action." },
      ],
    };
  }
  return {
    title: "Train one creature.",
    flavor: null,
    options: [
      ...livingBag(save).map((monster) => ({
        id: `train:${monster.instanceId}`,
        label: cardInfo(monster.cardId).name,
        detail: `Attack ${monster.attack + (monster.runAttackMod ?? 0)}, health ${hpOf(monster, save.items)}/${fightStats(monster, save.items).health}. Trains ${monster.trainCount}/3.`,
        ...(monster.trainCount >= 3 ? { disabled: "Already trained 3 times." } : {}),
      })),
      { id: "back", label: "Back.", detail: "Return to the camp choices." },
    ],
  };
}

export function applyRest(save: SaveData, nodeId: string, optionId: string): SaveData {
  if (optionId === "heal") {
    const run = need(save);
    const grave = new Set(run.graveyard.map((monster) => monster.instanceId));
    return markCleared(
      {
        ...save,
        run: {
          ...run,
          bag: run.bag.map((monster) =>
            grave.has(monster.instanceId) ? monster : { ...monster, currentHealth: fightStats(monster, save.items).health },
          ),
        },
      },
      nodeId,
    );
  }
  if (optionId.startsWith("upgrade:")) {
    const run = need(save);
    const key = optionId.slice("upgrade:".length);
    if (key.startsWith("lib:")) {
      const id = key.slice("lib:".length);
      if (!run.library.some((card) => card.instanceId === id)) {
        throw new Error("That card is not in the deck.");
      }
      return markCleared(
        {
          ...save,
          run: { ...run, library: run.library.map((card) => (card.instanceId === id ? { ...card, upgrade: true } : card)) },
        },
        nodeId,
      );
    }
    if (!key.includes(":")) {
      throw new Error("That card cannot be upgraded.");
    }
    return markCleared({ ...save, run: { ...run, upgrades: run.upgrades.includes(key) ? run.upgrades : [...run.upgrades, key] } }, nodeId);
  }
  if (optionId.startsWith("train-atk:") || optionId.startsWith("train-hp:")) {
    const attack = optionId.startsWith("train-atk:");
    const id = optionId.slice(attack ? "train-atk:".length : "train-hp:".length);
    const monster = livingBag(save).find((entry) => entry.instanceId === id);
    if (!monster || monster.trainCount >= 3 || (attack && monster.cardId === "soft_brick")) {
      throw new Error("That train is not available.");
    }
    const run = need(save);
    return markCleared(
      {
        ...save,
        run: {
          ...run,
          bag: run.bag.map((entry) => {
            if (entry.instanceId !== id) {
              return entry;
            }
            if (attack) {
              return { ...entry, attack: entry.attack + 1, trainCount: entry.trainCount + 1 };
            }
            return {
              ...entry,
              health: entry.health + 1,
              trainCount: entry.trainCount + 1,
              currentHealth: hpOf(entry, save.items) + 1,
            };
          }),
        },
      },
      nodeId,
    );
  }
  throw new Error("Choose rest or train.");
}

export function shopOffers(save: SaveData, nodeId: string): ShopOffer[] {
  const run = need(save);
  const rng = mulberry32(hashSeed(run.seed, "shop", nodeId));
  const cards = pickOffers(rng, [...monsterIds, ...trickIds], (id) => countCard(save, id), 3);
  const actionId = pick(rng, rewardActionIds);
  const action = actionById(actionId);
  const item = pick(rng, itemIds);
  const offers: ShopOffer[] = cards.map((cardId) => {
    const card = cardInfo(cardId);
    return {
      id: `buy:${cardId}`,
      kind: card.type === "item" ? "item" : "card",
      cardId,
      price: CARD_PRICE,
      label: `Buy ${card.name} for ${CARD_PRICE} gold.`,
      detail: `${card.type}. ${card.text}`,
    };
  });
  const itemCard = cardInfo(item);
  offers.push({
    id: `buyact:${actionId}`,
    kind: "card",
    cardId: actionId,
    price: CARD_PRICE,
    label: `Buy ${action.name} for ${CARD_PRICE} gold.`,
    detail: `${action.text} It joins your deck.`,
  });
  offers.push({
    id: `buy:${item}`,
    kind: "item",
    cardId: item,
    price: ITEM_PRICE,
    label: `Buy ${itemCard.name} for ${ITEM_PRICE} gold.`,
    detail: itemCard.text,
  });
  offers.push({
    id: "remove",
    kind: "removal",
    price: REMOVAL_PRICE,
    label: `Remove a creature for ${REMOVAL_PRICE} gold.`,
    detail: "It leaves this climb and goes home to the collection.",
  });
  for (const card of run.library) {
    const learned = actionById(card.defId);
    offers.push({
      id: `unlearn:${card.instanceId}`,
      kind: "removal",
      price: REMOVAL_PRICE,
      label: `Remove ${learned.name} for ${REMOVAL_PRICE} gold.`,
      detail: "It leaves your deck. The creature stays.",
    });
  }
  return offers;
}

export function applyShop(save: SaveData, nodeId: string, optionId: string): SaveData {
  const run = need(save);
  if (optionId === "leave") {
    return markCleared(save, nodeId);
  }
  if (optionId.startsWith("remove:")) {
    if (run.gold < REMOVAL_PRICE) {
      throw new Error("Not enough gold.");
    }
    const id = optionId.slice("remove:".length);
    const monster = run.bag.find((entry) => entry.instanceId === id);
    if (!monster) {
      throw new Error("That creature is not in the bag.");
    }
    const { currentHealth: _hp, runAttackMod: _a, runHealthMod: _h, ...home } = monster;
    void _hp;
    void _a;
    void _h;
    return markCleared(
      {
        ...save,
        collection: [...save.collection, home],
        run: {
          ...run,
          gold: run.gold - REMOVAL_PRICE,
          bag: run.bag.filter((entry) => entry.instanceId !== id),
          graveyard: run.graveyard.filter((entry) => entry.instanceId !== id),
          walk: run.walk.map((slot) => (slot === id ? null : slot)),
        },
      },
      nodeId,
    );
  }
  if (optionId.startsWith("buyact:")) {
    const defId = optionId.slice("buyact:".length);
    if (run.gold < CARD_PRICE) {
      throw new Error("Not enough gold.");
    }
    actionById(defId);
    return markCleared(
      {
        ...save,
        nextInstanceSeq: save.nextInstanceSeq + 1,
        run: {
          ...run,
          gold: run.gold - CARD_PRICE,
          library: [...run.library, { instanceId: `c_${save.nextInstanceSeq}`, defId, upgrade: false }],
        },
      },
      nodeId,
    );
  }
  if (optionId.startsWith("unlearn:")) {
    const id = optionId.slice("unlearn:".length);
    if (run.gold < REMOVAL_PRICE || !run.library.some((card) => card.instanceId === id)) {
      throw new Error("That card cannot be removed.");
    }
    return markCleared(
      {
        ...save,
        run: { ...run, gold: run.gold - REMOVAL_PRICE, library: run.library.filter((card) => card.instanceId !== id) },
      },
      nodeId,
    );
  }
  if (optionId.startsWith("buy:")) {
    const cardId = optionId.slice("buy:".length);
    const offer = shopOffers(save, nodeId).find((entry) => entry.cardId === cardId);
    if (!offer) {
      throw new Error("That is not for sale.");
    }
    if (run.gold < offer.price) {
      throw new Error("Not enough gold.");
    }
    if (cardInfo(cardId).type === "monster" && run.bag.length >= 8) {
      throw new Error("The bag is full.");
    }
    const bought = giveCard(addGold(save, -offer.price), cardId);
    return markCleared(bought, nodeId);
  }
  throw new Error("Unknown shop action.");
}

export function treasureReward(save: SaveData, nodeId: string): { gold: number; itemId: string } {
  const run = need(save);
  return {
    gold: TREASURE_GOLD,
    itemId: pick(mulberry32(hashSeed(run.seed, "treasure", nodeId)), itemIds),
  };
}

export function takeTreasure(save: SaveData, nodeId: string): SaveData {
  const reward = treasureReward(save, nodeId);
  return markCleared(giveCard(addGold(save, reward.gold), reward.itemId), nodeId);
}

export function climbEventView(save: SaveData, nodeId: string, phase = ""): Prompt {
  const eventId = climbEventId(save, nodeId);
  const run = need(save);
  if (eventId === "the_jar") {
    if (phase === "buff") {
      return {
        title: "A jar, half full, on a shelf.",
        flavor: "Leave it, or do not.",
        options: [
          ...livingBag(save).map((monster) => ({
            id: `buff:${monster.instanceId}`,
            label: cardInfo(monster.cardId).name,
            detail:
              monster.cardId === "soft_brick"
                ? "Attack cannot be raised."
                : `Attack ${monster.attack + (monster.runAttackMod ?? 0)} becomes ${monster.attack + (monster.runAttackMod ?? 0) + 1} for this climb.`,
            ...(monster.cardId === "soft_brick" ? { disabled: "Attack cannot be raised." } : {}),
          })),
          { id: "back", label: "Back.", detail: "Return to the jar's choices." },
        ],
      };
    }
    const top = run.graveyard.at(-1);
    const targets = livingBag(save).filter((monster) => monster.cardId !== "soft_brick");
    return {
      title: "A jar, half full, on a shelf.",
      flavor: "Leave it, or do not.",
      options: [
        {
          id: "release",
          label: "Release the top of your Graveyard for the rest of this climb. Gain 18 gold.",
          detail: top ? `Release ${cardInfo(top.cardId).name}. Gain 18 gold.` : "Gain 18 gold.",
          ...(top ? {} : { disabled: "Graveyard is empty." }),
        },
        {
          id: "buff",
          label: "Give one creature +1 attack for the rest of this climb.",
          detail: targets.map((monster) => `${cardInfo(monster.cardId).name} attack ${monster.attack + (monster.runAttackMod ?? 0)}`).join(". ") || "No eligible creature.",
          ...(targets.length === 0 ? { disabled: "No eligible creature." } : {}),
        },
        { id: "leave", label: "Leave.", detail: "No effect." },
      ],
    };
  }
  if (eventId === "unsigned_form") {
    return {
      title: "A blank card is pinned to the door.",
      flavor: null,
      options: [
        { id: "take-card", label: "Take the card.", detail: "Gain a Claim Ticket. It revives the top of your Graveyard at the start of a fight." },
        { id: "take-gold", label: "Take 12 gold.", detail: "Gain 12 gold." },
        { id: "leave", label: "Leave.", detail: "No effect." },
      ],
    };
  }
  if (eventId === "noise_after_hours") {
    return {
      title: "Something in the alley is watching the door.",
      flavor: null,
      options: [
        {
          id: "fight",
          label: "Fight.",
          detail: `Enemy: ${describeEncounter("c2_a").join(", ")}. Win: ${FIGHT_GOLD} gold and 1 of 3 cards. Loss: the climb ends.`,
        },
        {
          id: "pay",
          label: "Spend 20 gold and walk on.",
          detail: "No fight.",
          ...(run.gold < 20 ? { disabled: "Need 20 gold." } : {}),
        },
      ],
    };
  }
  if (phase === "return") {
    return {
      title: "A closed stall. Something moves inside.",
      flavor: null,
      options: [
        ...run.graveyard.map((monster) => ({
          id: `return:${monster.instanceId}`,
          label: `Bring back ${cardInfo(monster.cardId).name}.`,
          detail: `Return it to the bag at full health (${fightStats(monster, save.items).health}).`,
          ...(run.bag.length >= 8 ? { disabled: "The bag is full." } : {}),
        })),
        { id: "back", label: "Back.", detail: "Return to the stall's choices." },
      ],
    };
  }
  const louse = cardInfo("paper_louse");
  return {
    title: "A closed stall. Something moves inside.",
    flavor: null,
    options: [
      {
        id: "take",
        label: "Take the creature.",
        detail: `Add ${louse.name} ${louse.attack}/${louse.health} to the bag. ${louse.text}`,
        ...(run.bag.length >= 8 ? { disabled: "The bag is full." } : {}),
      },
      {
        id: "return",
        label: "Bring one creature back from your Graveyard, at full health.",
        detail: "Choose which one.",
        ...(run.graveyard.length === 0 ? { disabled: "Graveyard is empty." } : {}),
      },
      { id: "leave", label: "Leave.", detail: "No effect." },
    ],
  };
}

export function applyClimbEvent(save: SaveData, nodeId: string, optionId: string): SaveData | { fight: true; save: SaveData } {
  const eventId = climbEventId(save, nodeId);
  let next = remember(save, nodeId, eventId);
  const run = need(next);
  if (optionId === "leave") {
    return markCleared(next, nodeId);
  }
  if (eventId === "the_jar" && optionId === "release") {
    const top = run.graveyard.at(-1);
    if (!top) {
      throw new Error("Graveyard is empty.");
    }
    next = {
      ...next,
      run: {
        ...run,
        graveyard: run.graveyard.slice(0, -1),
        released: [...run.released, top],
        gold: run.gold + 18,
      },
    };
    return markCleared(next, nodeId);
  }
  if (optionId.startsWith("buff:")) {
    const id = optionId.slice("buff:".length);
    const monster = livingBag(next).find((entry) => entry.instanceId === id);
    if (!monster || monster.cardId === "soft_brick") {
      throw new Error("That creature cannot take the attack.");
    }
    return markCleared(
      {
        ...next,
        run: {
          ...need(next),
          bag: need(next).bag.map((entry) =>
            entry.instanceId === id ? { ...entry, runAttackMod: (entry.runAttackMod ?? 0) + 1 } : entry,
          ),
        },
      },
      nodeId,
    );
  }
  if (optionId === "take-card") {
    return markCleared(giveCard(next, "claim_ticket"), nodeId);
  }
  if (optionId === "take-gold") {
    return markCleared(addGold(next, 12), nodeId);
  }
  if (optionId === "pay") {
    if (need(next).gold < 20) {
      throw new Error("Need 20 gold.");
    }
    return markCleared(addGold(next, -20), nodeId);
  }
  if (optionId === "fight") {
    return { fight: true, save: next };
  }
  if (optionId === "take") {
    return markCleared(giveCard(next, "paper_louse"), nodeId);
  }
  if (optionId.startsWith("return:")) {
    const id = optionId.slice("return:".length);
    const monster = run.graveyard.find((entry) => entry.instanceId === id);
    if (!monster || run.bag.length >= 8) {
      throw new Error("That creature cannot return.");
    }
    const healed = { ...monster, currentHealth: fightStats(monster, next.items).health };
    return markCleared(
      {
        ...next,
        run: {
          ...need(next),
          graveyard: need(next).graveyard.filter((entry) => entry.instanceId !== id),
          bag: [...need(next).bag, healed],
        },
      },
      nodeId,
    );
  }
  throw new Error("Unknown event action.");
}

export function climbEventId(save: SaveData, nodeId: string): string {
  const run = need(save);
  const node = nodeOf(save, nodeId);
  if (node.eventId) {
    return node.eventId;
  }
  const ids = ["the_jar", "unsigned_form", "noise_after_hours", "wrong_bin"];
  const left = ids.filter((id) => !run.map.usedEventIds.includes(id));
  return pick(mulberry32(hashSeed(run.seed, "event", nodeId)), left.length > 0 ? left : ids);
}

function writeBattle(save: SaveData, outcome: BattleOutcome): SaveData {
  const run = need(save);
  const known = new Map([...run.bag, ...run.graveyard, ...run.released].map((monster) => [monster.instanceId, monster]));
  const stamp = (id: string, health: number): MonsterInstance | null => {
    const original = known.get(id);
    if (!original) {
      return null;
    }
    const max = fightStats(original, save.items).health;
    return { ...original, currentHealth: Math.max(0, Math.min(health, max)) };
  };
  const bag = [
    ...outcome.sideA.bag.flatMap((monster) => {
      const next = stamp(monster.instanceId, monster.health);
      return next ? [next] : [];
    }),
    ...outcome.sideA.walk.flatMap((monster) => {
      if (!monster) {
        return [];
      }
      const next = stamp(monster.instanceId, monster.health);
      return next ? [next] : [];
    }),
  ];
  const graveyard = outcome.sideA.graveyard.flatMap((monster) => {
    const next = stamp(monster.instanceId, 0);
    return next ? [next] : [];
  });
  const released = [
    ...run.released,
    ...outcome.sideA.released.flatMap((monster) => {
      const original = known.get(monster.instanceId);
      return original ? [original] : [];
    }),
  ];
  const bagIds = new Set(bag.map((monster) => monster.instanceId));
  const trick = save.tricks.find((entry) => entry.instanceId === run.equippedTrickId);
  return {
    ...save,
    run: {
      ...run,
      bag,
      graveyard,
      released,
      walk: outcome.sideA.walk.map((monster) => (monster && bagIds.has(monster.instanceId) ? monster.instanceId : null)),
      trickSpent: run.trickSpent || Boolean(trick && !run.trickSpent),
    },
  };
}

function addGold(save: SaveData, amount: number): SaveData {
  const run = need(save);
  return { ...save, run: { ...run, gold: run.gold + amount } };
}

function markCleared(save: SaveData, nodeId: string): SaveData {
  const run = save.run;
  if (!run) {
    return save;
  }
  return {
    ...save,
    run: {
      ...run,
      map: {
        ...run.map,
        nodes: run.map.nodes.map((node) => (node.id === nodeId ? { ...node, cleared: true } : node)),
      },
    },
  };
}

function remember(save: SaveData, nodeId: string, eventId: string): SaveData {
  const run = need(save);
  return {
    ...save,
    run: {
      ...run,
      map: {
        ...run.map,
        usedEventIds: run.map.usedEventIds.includes(eventId) ? run.map.usedEventIds : [...run.map.usedEventIds, eventId],
        nodes: run.map.nodes.map((node) => (node.id === nodeId ? { ...node, eventId } : node)),
      },
    },
  };
}

function countCard(save: SaveData, cardId: string): number {
  const bodies = [...save.collection, ...save.coldStorage, ...(save.run?.bag ?? []), ...(save.run?.graveyard ?? [])];
  return (
    bodies.filter((monster) => monster.cardId === cardId).length +
    save.items.filter((item) => item.cardId === cardId).length +
    save.tricks.filter((trick) => trick.cardId === cardId).length
  );
}

function nodeOf(save: SaveData, id: string): MapNode {
  const node = need(save).map.nodes.find((entry) => entry.id === id);
  if (!node) {
    throw new Error(`Missing floor ${id}.`);
  }
  return node;
}

function need(save: SaveData): RunState {
  if (!save.run || save.run.status !== "active") {
    throw new Error("No active climb.");
  }
  return save.run;
}
