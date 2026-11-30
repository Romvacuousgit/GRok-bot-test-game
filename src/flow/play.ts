import {
  cardInfo,
  eliteFirst,
  elitePool,
  encounterById,
  fightPools,
  larkLines,
  monsterIds,
  rewardPool,
  starterItemIds,
  starterMonsterIds,
  starterTrickIds,
} from "../data";
import {
  BAG_LIMIT,
  NIGHT_BAG_START,
  fightStats,
  generateMap,
  hashSeed,
  mulberry32,
  pick,
  pickN,
  resolveBattle,
  type BattleOutcome,
  type ItemInstance,
  type MapNode,
  type MonsterInstance,
  type RunState,
  type SaveData,
  type TrickInstance,
} from "../sim";

export interface OptionRow {
  id: string;
  label: string;
  detail: string;
  disabled?: string;
}

export interface Prompt {
  title: string;
  flavor: string | null;
  options: OptionRow[];
}

export function createNewSave(): SaveData {
  let save: SaveData = {
    version: 3,
    collection: [],
    items: [],
    tricks: [],
    tokens: 3,
    coldStorage: [],
    unlockedCardIds: [...rewardPool, "supervisor"],
    nextInstanceSeq: 1,
    settings: {},
    run: null,
  };
  for (const cardId of starterMonsterIds) {
    const card = cardInfo(cardId);
    const minted = mint(save, "m");
    save = minted.save;
    save.collection.push({
      instanceId: minted.id,
      cardId,
      attack: card.attack,
      health: card.health,
      trainCount: 0,
      fusionGeneration: 0,
    });
  }
  for (const cardId of starterItemIds) {
    const minted = mint(save, "i");
    save = minted.save;
    save.items.push({ instanceId: minted.id, cardId });
  }
  for (const cardId of starterTrickIds) {
    const minted = mint(save, "t");
    save = minted.save;
    save.tricks.push({ instanceId: minted.id, cardId });
  }
  return save;
}

export function showLark(save: SaveData, lineId: string): { save: SaveData; text: string | null } {
  const index = larkLines.findIndex((line) => line.id === lineId);
  if (index < 0 || save.larkLineIndex === index) {
    return { save, text: null };
  }
  return { save: { ...save, larkLineIndex: index }, text: larkLines[index]?.text ?? null };
}

export function claimColdStorage(save: SaveData): SaveData {
  if (save.coldStorage.length === 0) {
    return save;
  }
  return {
    ...save,
    collection: [...save.collection, ...save.coldStorage.map(stripMods)],
    coldStorage: [],
  };
}

export function startRun(
  save: SaveData,
  opts: { seed: number; bagIds: string[]; walk: (string | null)[]; trickId: string | null },
): SaveData {
  if (opts.bagIds.length > NIGHT_BAG_START) {
    throw new Error(`A night bag holds at most ${NIGHT_BAG_START}.`);
  }
  const chosen: MonsterInstance[] = [];
  for (const id of opts.bagIds) {
    const monster = save.collection.find((entry) => entry.instanceId === id);
    if (!monster || chosen.some((entry) => entry.instanceId === id)) {
      throw new Error("Choose each creature once from the collection.");
    }
    chosen.push(monster);
  }
  if (opts.trickId && !save.tricks.some((trick) => trick.instanceId === opts.trickId)) {
    throw new Error("That trick is not in the collection.");
  }
  const map = generateMap(opts.seed);
  const run: RunState = {
    seed: opts.seed,
    map: { nodes: map.nodes, edges: map.edges, usedEventIds: [] },
    currentNodeId: "c0n0",
    visitedNodeIds: ["c0n0"],
    bag: chosen,
    graveyard: [],
    released: [],
    walk: [null, null, null, null],
    equippedTrickId: opts.trickId,
    trickSpent: false,
    tokensEarnedThisRun: 0,
    gold: 0,
    library: [],
    upgrades: [],
    status: "active",
  };
  const next = { ...save, collection: save.collection.filter((entry) => !opts.bagIds.includes(entry.instanceId)), run };
  return assignWalk(next, opts.walk);
}

export function assignWalk(save: SaveData, walk: (string | null)[]): SaveData {
  const run = active(save);
  if (walk.length !== 4) {
    throw new Error("A party list has 4 entries.");
  }
  const grave = new Set(run.graveyard.map((monster) => monster.instanceId));
  const bag = new Set(run.bag.map((monster) => monster.instanceId));
  const seen = new Set<string>();
  for (const id of walk) {
    if (!id) {
      continue;
    }
    if (grave.has(id)) {
      throw new Error("A Graveyard creature stays buried until something brings it back.");
    }
    if (!bag.has(id)) {
      throw new Error("Only living bag creatures can join the party.");
    }
    if (seen.has(id)) {
      throw new Error("A creature can only join the party once.");
    }
    seen.add(id);
  }
  return withRun(save, { ...run, walk: [...walk] });
}

export function fieldBlock(save: SaveData): string | null {
  const run = save.run;
  if (!run || run.status !== "active") {
    return "No active run.";
  }
  const grave = new Set(run.graveyard.map((monster) => monster.instanceId));
  if (run.bag.some((monster) => !grave.has(monster.instanceId))) {
    return null;
  }
  const trick = save.tricks.find((entry) => entry.instanceId === run.equippedTrickId);
  if (trick?.cardId === "roll_call" && !run.trickSpent && run.graveyard.length > 0) {
    return null;
  }
  return "No creature can fight, and nothing will bring one back. The run is called home.";
}

export function reachableNodes(save: SaveData): MapNode[] {
  const run = active(save);
  return run.map.edges
    .filter((edge) => edge.from === run.currentNodeId)
    .map((edge) => requireNode(run, edge.to));
}

export function currentNode(save: SaveData): MapNode {
  return requireNode(active(save), active(save).currentNodeId);
}

export function moveTo(save: SaveData, nodeId: string): SaveData {
  const run = active(save);
  if (!run.map.edges.some((edge) => edge.from === run.currentNodeId && edge.to === nodeId)) {
    throw new Error("That route is not open.");
  }
  const nodes = run.map.nodes.map((node) => (node.id === run.currentNodeId ? { ...node, cleared: true } : node));
  return withRun(save, {
    ...run,
    map: { ...run.map, nodes },
    currentNodeId: nodeId,
    visitedNodeIds: run.visitedNodeIds.includes(nodeId) ? run.visitedNodeIds : [...run.visitedNodeIds, nodeId],
  });
}

export function encounterFor(save: SaveData, nodeId: string): string {
  const run = active(save);
  const node = requireNode(run, nodeId);
  if (node.encounterId) {
    return node.encounterId;
  }
  if (node.type === "boss") {
    return "street_supervisor";
  }
  const pool = node.type === "elite" ? elitePool : fightPools[node.col];
  if (!pool) {
    throw new Error(`No encounters for ${node.id}.`);
  }
  return pick(mulberry32(hashSeed(run.seed, "enc", node.id)), pool);
}

export function describeEncounter(encounterId: string): string[] {
  return encounterById(encounterId)
    .slots.filter((slot): slot is NonNullable<typeof slot> => slot !== null)
    .map((slot) => `${cardInfo(slot.cardId).name} ${slot.attack}/${slot.health}`);
}

export function playBattle(save: SaveData, nodeId: string, encounterId: string): BattleOutcome {
  const run = active(save);
  const trick = save.tricks.find((entry) => entry.instanceId === run.equippedTrickId);
  const walk = run.walk.map((id) => (id ? run.bag.find((monster) => monster.instanceId === id) ?? null : null));
  return resolveBattle(
    {
      walk,
      graveyard: run.graveyard,
      bag: run.bag,
      trickCardId: trick && !run.trickSpent ? trick.cardId : null,
      items: save.items,
    },
    enemyInput(encounterId),
    hashSeed(run.seed, "battle", nodeId),
  );
}

export function settleBattle(
  save: SaveData,
  nodeId: string,
  outcome: BattleOutcome,
  reward: "fight" | "elite" | "boss" | "event",
): { save: SaveData; draft: string[] | null } {
  let next = applyBattle(save, outcome);
  active(next);
  const won = outcome.result === "A";
  if (reward === "boss") {
    if (won) {
      next = gainTokens(next, 6);
      next = grantBossReward(next);
      next = closeRun(next, "won");
    } else {
      next = closeRun(next, "lost");
    }
    return { save: clearNode(next, nodeId), draft: null };
  }
  if (!won) {
    return { save: clearNode(next, nodeId), draft: null };
  }
  const tokens = reward === "elite" ? 4 : 2;
  next = gainTokens(next, tokens);
  return { save: next, draft: draftOptions(next, nodeId, reward === "elite") };
}

export function acceptDraft(save: SaveData, nodeId: string, cardId: string): SaveData {
  const next = giveCard(save, cardId);
  return clearNode(next, nodeId);
}

export function calledHome(save: SaveData): SaveData {
  return closeRun(save, "lost");
}

export function markEventSeen(save: SaveData, nodeId: string): SaveData {
  const run = active(save);
  return rememberEvent(save, nodeId, ensureEvent(run, nodeId));
}

export function eventView(save: SaveData, nodeId: string, phase = ""): Prompt {
  const run = active(save);
  const eventId = ensureEvent(run, nodeId);
  if (eventId === "the_jar") {
    return jarView(save, phase);
  }
  if (eventId === "unsigned_form") {
    return {
      title: "A blank card is pinned to the door.",
      flavor: null,
      options: [
        {
          id: "take-card",
          label: "Take the card.",
          detail: "Gain a Claim Ticket. It adds a card: draw 1 and gain 4 Block.",
        },
        { id: "take-tokens", label: "Take 2 tokens.", detail: "Gain 2 tokens." },
        { id: "leave", label: "Leave.", detail: "No effect." },
      ],
    };
  }
  if (eventId === "noise_after_hours") {
    const lines = describeEncounter("c2_a").join(", ");
    return {
      title: "Something in the alley is watching the door.",
      flavor: null,
      options: [
        {
          id: "fight",
          label: "Fight.",
          detail: `Enemy: ${lines}. Win: 2 tokens and 1 of 3 cards. Loss or draw: no reward. The run continues.`,
        },
        {
          id: "pay",
          label: "Spend 2 tokens and pass.",
          detail: "No fight. Spend 2 tokens.",
          ...(save.tokens < 2 ? { disabled: "Need 2 tokens." } : {}),
        },
      ],
    };
  }
  return binView(save, phase);
}

export function applyEvent(save: SaveData, nodeId: string, optionId: string): SaveData {
  const run = active(save);
  const eventId = ensureEvent(run, nodeId);
  let next = rememberEvent(save, nodeId, eventId);
  if (optionId === "leave") {
    return clearNode(next, nodeId);
  }
  if (eventId === "the_jar" && optionId === "release") {
    const top = run.graveyard.at(-1);
    if (!top) {
      throw new Error("Graveyard is empty.");
    }
    next = releaseMonster(next, top.instanceId);
    next = gainTokens(next, 3);
    return clearNode(next, nodeId);
  }
  if (eventId === "the_jar" && optionId.startsWith("buff:")) {
    const id = optionId.slice("buff:".length);
    const target = active(next).bag.find((monster) => monster.instanceId === id);
    if (!target || target.cardId === "soft_brick" || active(next).graveyard.some((monster) => monster.instanceId === id)) {
      throw new Error("That creature cannot take the attack.");
    }
    next = addRunAttack(next, id);
    return clearNode(next, nodeId);
  }
  if (eventId === "unsigned_form" && optionId === "take-card") {
    next = giveCard(next, "claim_ticket");
    return clearNode(next, nodeId);
  }
  if (eventId === "unsigned_form" && optionId === "take-tokens") {
    return clearNode(gainTokens(next, 2), nodeId);
  }
  if (eventId === "noise_after_hours" && optionId === "pay") {
    if (next.tokens < 2) {
      throw new Error("Need 2 tokens.");
    }
    next = { ...next, tokens: next.tokens - 2 };
    return clearNode(next, nodeId);
  }
  if (eventId === "wrong_bin" && optionId === "take") {
    if (active(next).bag.length >= BAG_LIMIT) {
      throw new Error("The bag is full.");
    }
    next = giveCard(next, "paper_louse");
    return clearNode(next, nodeId);
  }
  if (eventId === "wrong_bin" && optionId.startsWith("take-release:")) {
    next = releaseMonster(next, optionId.slice("take-release:".length));
    if (active(next).bag.length >= BAG_LIMIT) {
      throw new Error("The bag is full.");
    }
    next = giveCard(next, "paper_louse");
    return clearNode(next, nodeId);
  }
  if (eventId === "wrong_bin" && optionId.startsWith("return:")) {
    const id = optionId.slice("return:".length);
    next = returnFromGraveyard(next, id);
    return clearNode(next, nodeId);
  }
  throw new Error(`Unhandled event option ${optionId}.`);
}

export function strayOffers(save: SaveData, nodeId: string): string[] {
  const run = active(save);
  return pickN(mulberry32(hashSeed(run.seed, "reward", nodeId)), monsterIds, 3);
}

export function takeStray(save: SaveData, nodeId: string, cardId: string, releaseId?: string): SaveData {
  let next = save;
  if (releaseId) {
    next = releaseMonster(next, releaseId);
  }
  if (active(next).bag.length >= BAG_LIMIT) {
    throw new Error("The bag is full.");
  }
  if (!strayOffers(save, nodeId).includes(cardId)) {
    throw new Error("That stray is not here.");
  }
  next = giveCard(next, cardId);
  next = gainTokens(next, 1);
  return clearNode(next, nodeId);
}

export function declineStray(save: SaveData, nodeId: string): SaveData {
  if (active(save).bag.length < BAG_LIMIT) {
    throw new Error("The bag has room. Choose a stray.");
  }
  return clearNode(save, nodeId);
}

export function kioskView(save: SaveData, phase = ""): Prompt {
  const run = active(save);
  if (phase === "claim") {
    const options = run.graveyard.map((monster) => ({
      id: `claim:${monster.instanceId}`,
      label: `Claim ${cardInfo(monster.cardId).name}.`,
      detail: `Return it to the bag at full health (${fightStats(monster, save.items).attack}/${fightStats(monster, save.items).health}).`,
      ...(run.bag.length >= BAG_LIMIT ? { disabled: "Bag is full (8)." } : {}),
    }));
    return {
      title: "Kiosk. Claim.",
      flavor: null,
      options: [...options, { id: "back", label: "Back.", detail: "Choose a different kiosk action." }],
    };
  }
  if (phase === "enrich") {
    return {
      title: "Kiosk. Enrich.",
      flavor: null,
      options: [
        ...eligibleBuffTargets(run).map((monster) => ({
          id: `enrich:${monster.instanceId}`,
          label: cardInfo(monster.cardId).name,
          detail: `Attack ${shownAttack(monster)} , health ${shownHealth(monster)}. Choose attack or health next. This is not training.`,
        })),
        { id: "back", label: "Back.", detail: "Choose a different kiosk action." },
      ],
    };
  }
  if (phase.startsWith("enrich:")) {
    const id = phase.slice("enrich:".length);
    const monster = run.bag.find((entry) => entry.instanceId === id);
    if (!monster) {
      throw new Error("That creature is not in the bag.");
    }
    const name = cardInfo(monster.cardId).name;
    return {
      title: `Enrich ${name}.`,
      flavor: null,
      options: [
        {
          id: `enrich-atk:${id}`,
          label: `+1 attack this run.`,
          detail: `${name} attack ${shownAttack(monster)} becomes ${shownAttack(monster) + 1} for this run. Does not raise train count.`,
          ...(monster.cardId === "soft_brick" ? { disabled: "Attack cannot be raised." } : {}),
        },
        {
          id: `enrich-hp:${id}`,
          label: `+1 health this run.`,
          detail: `${name} health ${shownHealth(monster)} becomes ${shownHealth(monster) + 1} for this run. Does not raise train count.`,
        },
        { id: "enrich", label: "Back.", detail: "Choose a different creature." },
      ],
    };
  }
  return {
    title: "Kiosk. Choose one.",
    flavor: null,
    options: [
      {
        id: "claim",
        label: "Claim one Graveyard creature.",
        detail: "Return it to the bag at full health.",
        ...(run.graveyard.length === 0 ? { disabled: "Graveyard is empty." } : {}),
      },
      {
        id: "enrich",
        label: "Enrich one bag creature.",
        detail: "+1 attack or +1 health for this run. Not training.",
        ...(eligibleBuffTargets(run).length === 0 ? { disabled: "No bag creature is outside the Graveyard." } : {}),
      },
      { id: "cash", label: "Petty cash.", detail: "Gain 2 tokens." },
    ],
  };
}

export function applyKiosk(save: SaveData, nodeId: string, optionId: string): SaveData {
  let next = save;
  if (optionId.startsWith("claim:")) {
    next = returnFromGraveyard(next, optionId.slice("claim:".length));
    return clearNode(next, nodeId);
  }
  if (optionId.startsWith("enrich-atk:")) {
    const id = optionId.slice("enrich-atk:".length);
    const monster = active(next).bag.find((entry) => entry.instanceId === id);
    if (!monster || monster.cardId === "soft_brick") {
      throw new Error("Attack cannot be raised.");
    }
    return clearNode(addRunAttack(next, id), nodeId);
  }
  if (optionId.startsWith("enrich-hp:")) {
    return clearNode(addRunHealth(next, optionId.slice("enrich-hp:".length)), nodeId);
  }
  if (optionId === "cash") {
    return clearNode(gainTokens(next, 2), nodeId);
  }
  throw new Error(`Unhandled kiosk option ${optionId}.`);
}

export function dismissRun(save: SaveData): SaveData {
  if (save.run && save.run.status === "active") {
    throw new Error("The run is still active.");
  }
  return { ...save, run: null };
}

export function equipTrick(save: SaveData, trickId: string | null): SaveData {
  const run = active(save);
  if (trickId === run.equippedTrickId) {
    return save;
  }
  if (trickId && !save.tricks.some((trick) => trick.instanceId === trickId)) {
    throw new Error("That trick is not owned.");
  }
  return withRun(save, { ...run, equippedTrickId: trickId, trickSpent: false });
}

export function attachItem(save: SaveData, monsterId: string, itemId: string | null): SaveData {
  const edit = (monster: MonsterInstance): MonsterInstance => {
    const { attachedItemId: _ignore, ...rest } = monster;
    void _ignore;
    if (itemId && monster.attachedItemId === itemId && monster.instanceId !== monsterId) {
      return rest;
    }
    if (monster.instanceId !== monsterId) {
      return monster;
    }
    return itemId ? { ...rest, attachedItemId: itemId } : rest;
  };
  return {
    ...save,
    collection: save.collection.map(edit),
    coldStorage: save.coldStorage.map(edit),
    run: save.run
      ? {
          ...save.run,
          bag: save.run.bag.map(edit),
          graveyard: save.run.graveyard.map(edit),
          released: save.run.released.map(edit),
        }
      : null,
  };
}

export function shownAttack(monster: MonsterInstance): number {
  return monster.cardId === "soft_brick" ? 0 : monster.attack + (monster.runAttackMod ?? 0);
}

export function shownHealth(monster: MonsterInstance): number {
  return monster.health + (monster.runHealthMod ?? 0);
}

function jarView(save: SaveData, phase: string): Prompt {
  const run = active(save);
  const top = run.graveyard.at(-1);
  if (phase === "buff") {
    const targets = eligibleBuffTargets(run);
    return {
      title: "A jar, half full, on a shelf.",
      flavor: "Leave it, or do not.",
      options: [
        ...targets.map((monster) => ({
          id: `buff:${monster.instanceId}`,
          label: cardInfo(monster.cardId).name,
          detail:
            monster.cardId === "soft_brick"
              ? "Attack cannot be raised."
              : `Attack ${shownAttack(monster)} becomes ${shownAttack(monster) + 1} for the rest of this run.`,
          ...(monster.cardId === "soft_brick" ? { disabled: "Attack cannot be raised." } : {}),
        })),
        { id: "back", label: "Back.", detail: "Return to the jar's choices." },
      ],
    };
  }
  return {
    title: "A jar, half full, on a shelf.",
    flavor: "Leave it, or do not.",
    options: [
      {
        id: "release",
        label: "Release the top of your Graveyard for the rest of this run. Gain 3 tokens.",
        detail: top
          ? `Release ${cardInfo(top.cardId).name}. It stays out of the bag until the run ends, then comes home. Gain 3 tokens.`
          : "Release the top Graveyard card and gain 3 tokens.",
        ...(top ? {} : { disabled: "Graveyard is empty." }),
      },
      {
        id: "buff",
        label: "Give one creature +1 attack for the rest of this run.",
        detail: buffTargetLines(run),
        ...(buffTargets(run).length === 0 ? { disabled: "No eligible creature." } : {}),
      },
      { id: "leave", label: "Leave.", detail: "No effect." },
    ],
  };
}

function binView(save: SaveData, phase: string): Prompt {
  const run = active(save);
  if (phase === "take") {
    const releasable = [...run.bag, ...run.graveyard];
    return {
      title: "A closed stall. Something moves inside.",
      flavor: null,
      options: [
        ...releasable.map((monster) => ({
          id: `take-release:${monster.instanceId}`,
          label: `Release ${cardInfo(monster.cardId).name} for the rest of this run.`,
          detail: "It leaves the bag or Graveyard now and still comes home after the run. Then take Paper Louse 2/2.",
        })),
        { id: "back", label: "Cancel.", detail: "Do not take the creature." },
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
          detail: `Return it to the bag at full health (${fightStats(monster, save.items).attack}/${fightStats(monster, save.items).health}).`,
          ...(run.bag.length >= BAG_LIMIT ? { disabled: "Bag is full (8)." } : {}),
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
        id: run.bag.length >= BAG_LIMIT ? "take" : "take",
        label: "Take the creature.",
        detail: `Add ${louse.name} ${louse.attack}/${louse.health} to the bag. ${louse.text}`,
      },
      {
        id: "return",
        label: "Bring one creature back from your Graveyard, at full health.",
        detail: "Choose which Graveyard creature returns to the bag.",
        ...(run.graveyard.length === 0 ? { disabled: "Graveyard is empty." } : {}),
      },
      { id: "leave", label: "Leave.", detail: "No effect." },
    ],
  };
}

function applyBattle(save: SaveData, outcome: BattleOutcome): SaveData {
  const run = active(save);
  const known = new Map(
    [...run.bag, ...run.graveyard, ...run.released].map((monster) => [monster.instanceId, monster]),
  );
  const revive = (id: string): MonsterInstance | null => known.get(id) ?? null;
  const bagIds = [
    ...outcome.sideA.bag.map((monster) => monster.instanceId),
    ...outcome.sideA.walk.flatMap((monster) => (monster ? [monster.instanceId] : [])),
  ];
  const bag = bagIds.flatMap((id) => {
    const monster = revive(id);
    return monster ? [monster] : [];
  });
  const graveyard = outcome.sideA.graveyard.flatMap((monster) => {
    const original = revive(monster.instanceId);
    return original ? [original] : [];
  });
  const releasedNow = outcome.sideA.released.flatMap((monster) => {
    const original = revive(monster.instanceId);
    return original ? [original] : [];
  });
  const walk = outcome.sideA.walk.map((monster) => (monster && bag.some((entry) => entry.instanceId === monster.instanceId) ? monster.instanceId : null));
  const trick = save.tricks.find((entry) => entry.instanceId === run.equippedTrickId);
  return withRun(save, {
    ...run,
    bag,
    graveyard,
    released: [...run.released, ...releasedNow],
    walk,
    trickSpent: run.trickSpent || Boolean(trick),
  });
}

function enemyInput(encounterId: string) {
  const encounter = encounterById(encounterId);
  return {
    walk: encounter.slots.map((slot, index) =>
      slot
        ? {
            instanceId: `enc_${encounterId}_${index}`,
            cardId: slot.cardId,
            attack: slot.attack,
            health: slot.health,
            trainCount: 0,
            fusionGeneration: 0,
          }
        : null,
    ),
    graveyard: [],
  };
}

function draftOptions(save: SaveData, nodeId: string, elite: boolean): string[] {
  const run = active(save);
  const rng = mulberry32(hashSeed(run.seed, "reward", nodeId));
  const fresh = (ids: readonly string[]) => ids.filter((id) => ownedCount(save, id) < 3);
  const preferred = elite ? fresh(eliteFirst) : [];
  const normal = fresh(rewardPool);
  let picked = pickN(rng, preferred.length > 0 ? preferred : normal, 3);
  if (picked.length < 3) {
    picked = [...picked, ...pickN(rng, normal.filter((id) => !picked.includes(id)), 3 - picked.length)];
  }
  if (picked.length < 3) {
    picked = [...picked, ...pickN(rng, rewardPool.filter((id) => !picked.includes(id)), 3 - picked.length)];
  }
  return picked;
}

function ownedCount(save: SaveData, cardId: string): number {
  const monsters = [...save.collection, ...save.coldStorage, ...(save.run?.bag ?? [])];
  return (
    monsters.filter((monster) => monster.cardId === cardId).length +
    save.items.filter((item) => item.cardId === cardId).length +
    save.tricks.filter((trick) => trick.cardId === cardId).length
  );
}

export function giveCard(save: SaveData, cardId: string): SaveData {
  const card = cardInfo(cardId);
  const prefix = card.type === "monster" ? "m" : card.type === "item" ? "i" : "t";
  const minted = mint(save, prefix);
  if (card.type === "monster") {
    const run = active(minted.save);
    return withRun(minted.save, {
      ...run,
      bag: [
        ...run.bag,
        {
          instanceId: minted.id,
          cardId,
          attack: card.attack,
          health: card.health,
          trainCount: 0,
          fusionGeneration: 0,
        },
      ],
    });
  }
  if (card.type === "item") {
    return { ...minted.save, items: [...minted.save.items, { instanceId: minted.id, cardId }] };
  }
  return { ...minted.save, tricks: [...minted.save.tricks, { instanceId: minted.id, cardId }] };
}

function grantBossReward(save: SaveData): SaveData {
  const hounds = ownedCount(save, "redacted_hound") + (save.run?.graveyard.filter((monster) => monster.cardId === "redacted_hound").length ?? 0);
  const cardId = hounds >= 2 ? "missed_shift" : "redacted_hound";
  const unlocked = save.unlockedCardIds.includes("supervisor")
    ? save.unlockedCardIds
    : [...save.unlockedCardIds, "supervisor"];
  return { ...giveCard({ ...save, unlockedCardIds: unlocked }, cardId) };
}

function gainTokens(save: SaveData, amount: number): SaveData {
  const run = active(save);
  return {
    ...withRun(save, { ...run, tokensEarnedThisRun: run.tokensEarnedThisRun + amount }),
    tokens: save.tokens + amount,
  };
}

export function closeRun(save: SaveData, status: "won" | "lost"): SaveData {
  const run = active(save);
  const survivors = run.bag.map(stripMods);
  const quiet = [...run.graveyard, ...run.released].map(stripMods);
  return {
    ...save,
    collection: [...save.collection, ...survivors],
    coldStorage: [...save.coldStorage, ...quiet],
    run: { ...run, status, bag: survivors, graveyard: quiet.slice(0, run.graveyard.length), released: quiet.slice(run.graveyard.length) },
  };
}

function clearNode(save: SaveData, nodeId: string): SaveData {
  if (!save.run) {
    return save;
  }
  return withRun(save, {
    ...save.run,
    map: {
      ...save.run.map,
      nodes: save.run.map.nodes.map((node) => (node.id === nodeId ? { ...node, cleared: true } : node)),
    },
  });
}

function rememberEvent(save: SaveData, nodeId: string, eventId: string): SaveData {
  const run = active(save);
  const used = run.map.usedEventIds.includes(eventId) ? run.map.usedEventIds : [...run.map.usedEventIds, eventId];
  return withRun(save, {
    ...run,
    map: {
      ...run.map,
      usedEventIds: used,
      nodes: run.map.nodes.map((node) => (node.id === nodeId ? { ...node, eventId } : node)),
    },
  });
}

function ensureEvent(run: RunState, nodeId: string): string {
  const node = requireNode(run, nodeId);
  if (node.eventId) {
    return node.eventId;
  }
  const ids = ["the_jar", "unsigned_form", "noise_after_hours", "wrong_bin"];
  const remaining = ids.filter((id) => !run.map.usedEventIds.includes(id));
  return pick(mulberry32(hashSeed(run.seed, "event", nodeId)), remaining.length > 0 ? remaining : ids);
}

function eligibleBuffTargets(run: RunState): MonsterInstance[] {
  const grave = new Set(run.graveyard.map((monster) => monster.instanceId));
  return run.bag.filter((monster) => !grave.has(monster.instanceId));
}

function buffTargets(run: RunState): MonsterInstance[] {
  return eligibleBuffTargets(run).filter((monster) => monster.cardId !== "soft_brick");
}

function buffTargetLines(run: RunState): string {
  const targets = eligibleBuffTargets(run);
  if (targets.length === 0) {
    return "No bag creature is outside the Graveyard.";
  }
  return targets
    .map((monster) =>
      monster.cardId === "soft_brick"
        ? `${cardInfo(monster.cardId).name} attack cannot be raised`
        : `${cardInfo(monster.cardId).name} attack ${shownAttack(monster)}`,
    )
    .join(". ");
}

function addRunAttack(save: SaveData, instanceId: string): SaveData {
  return mapRunMonster(save, instanceId, (monster) => ({
    ...monster,
    runAttackMod: (monster.runAttackMod ?? 0) + 1,
  }));
}

function addRunHealth(save: SaveData, instanceId: string): SaveData {
  return mapRunMonster(save, instanceId, (monster) => ({
    ...monster,
    runHealthMod: (monster.runHealthMod ?? 0) + 1,
  }));
}

function returnFromGraveyard(save: SaveData, instanceId: string): SaveData {
  const run = active(save);
  const monster = run.graveyard.find((entry) => entry.instanceId === instanceId);
  if (!monster) {
    throw new Error("That creature is not in the Graveyard.");
  }
  if (run.bag.length >= BAG_LIMIT) {
    throw new Error("Bag is full (8).");
  }
  return withRun(save, {
    ...run,
    graveyard: run.graveyard.filter((entry) => entry.instanceId !== instanceId),
    bag: [...run.bag, monster],
  });
}

function releaseMonster(save: SaveData, instanceId: string): SaveData {
  const run = active(save);
  const fromBag = run.bag.find((monster) => monster.instanceId === instanceId);
  const fromGrave = run.graveyard.find((monster) => monster.instanceId === instanceId);
  const monster = fromBag ?? fromGrave;
  if (!monster) {
    throw new Error("That creature is not here.");
  }
  return withRun(save, {
    ...run,
    bag: run.bag.filter((entry) => entry.instanceId !== instanceId),
    graveyard: run.graveyard.filter((entry) => entry.instanceId !== instanceId),
    released: [...run.released, monster],
    walk: run.walk.map((id) => (id === instanceId ? null : id)),
  });
}

function mapRunMonster(save: SaveData, instanceId: string, edit: (monster: MonsterInstance) => MonsterInstance): SaveData {
  const run = active(save);
  const hit = run.bag.some((monster) => monster.instanceId === instanceId);
  if (!hit) {
    throw new Error("That creature is not in the bag.");
  }
  return withRun(save, { ...run, bag: run.bag.map((monster) => (monster.instanceId === instanceId ? edit(monster) : monster)) });
}

function stripMods(monster: MonsterInstance): MonsterInstance {
  const { runAttackMod: _attack, runHealthMod: _health, ...rest } = monster;
  return rest;
}

function mint(save: SaveData, prefix: string): { save: SaveData; id: string } {
  return {
    save: { ...save, nextInstanceSeq: save.nextInstanceSeq + 1 },
    id: `${prefix}_${save.nextInstanceSeq}`,
  };
}

function withRun(save: SaveData, run: RunState): SaveData {
  return { ...save, run };
}

function active(save: SaveData): RunState {
  if (!save.run || save.run.status !== "active") {
    throw new Error("No active run.");
  }
  return save.run;
}

function requireNode(run: RunState, id: string): MapNode {
  const node = run.map.nodes.find((entry) => entry.id === id);
  if (!node) {
    throw new Error(`Missing node ${id}.`);
  }
  return node;
}

export function monsterName(monster: MonsterInstance): string {
  return cardInfo(monster.cardId).name;
}

export function trickName(trick: TrickInstance): string {
  return cardInfo(trick.cardId).name;
}

export function itemName(item: ItemInstance): string {
  return cardInfo(item.cardId).name;
}
