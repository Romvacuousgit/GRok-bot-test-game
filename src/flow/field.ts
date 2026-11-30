import { cardInfo, encounterById, monsterIds } from "../data";
import { actionById, actionsForSource, rewardActionIds } from "../sim/actions";
import { hashSeed, mulberry32, pick, type CombatCard, type CombatState, type Fighter } from "../sim";
import { openCombat } from "../sim/combat";
import { fightStats, type LibraryCard, type MonsterInstance, type SaveData } from "../sim";
import { BOSS_GOLD, ELITE_GOLD, FIGHT_GOLD } from "../sim";
import { climbEncounter, hpOf } from "./climb";
import { closeRun, giveCard } from "./play";

export function beginCombat(save: SaveData, nodeId: string, encounterOverride?: string, godMode = false): CombatState {
  const run = save.run;
  if (!run) {
    throw new Error("No active run.");
  }
  const grave = new Set(run.graveyard.map((monster) => monster.instanceId));
  const party = run.walk
    .flatMap((id) => (id ? [run.bag.find((monster) => monster.instanceId === id)] : []))
    .filter((monster): monster is MonsterInstance => {
      if (!monster) {
        return false;
      }
      return !grave.has(monster.instanceId) && hpOf(monster, save.items) > 0;
    })
    .slice(0, 3);
  if (party.length === 0) {
    throw new Error("Bring at least one living creature.");
  }
  const encounter = encounterById(encounterOverride ?? climbEncounter(save, nodeId));
  const enemies = encounter.slots
    .flatMap((slot, index) => (slot ? [{ slot, index }] : []))
    .slice(0, 3)
    .map(({ slot, index }) =>
      fighter(`e${index}`, "B", slot.cardId, cardInfo(slot.cardId).name, slot.health, slot.attack),
    );
  const cards: CombatCard[] = [];
  for (const monster of party) {
    for (const action of actionsForSource(monster.cardId)) {
      cards.push({
        instanceId: `${monster.instanceId}:${action.id}`,
        defId: action.id,
        ownerId: monster.instanceId,
        upgrade: run.upgrades.includes(`${monster.instanceId}:${action.id}`),
      });
    }
    const item = save.items.find((entry) => entry.instanceId === monster.attachedItemId);
    if (item) {
      const action = actionsForSource(item.cardId)[0];
      if (action) {
        cards.push({
          instanceId: `${item.instanceId}:${action.id}`,
          defId: action.id,
          ownerId: monster.instanceId,
          upgrade: false,
        });
      }
    }
  }
  for (const entry of run.library) {
    cards.push({ instanceId: entry.instanceId, defId: entry.defId, ownerId: null, upgrade: entry.upgrade });
  }
  const trick = save.tricks.find((entry) => entry.instanceId === run.equippedTrickId);
  if (trick && !run.trickSpent) {
    const action = actionsForSource(trick.cardId)[0];
    if (action) {
      cards.push({ instanceId: trick.instanceId, defId: action.id, ownerId: null, upgrade: false });
    }
  }
  const opened = openCombat({
    seed: hashSeed(run.seed, "combat", nodeId),
    allies: party.map((monster) =>
      fighter(monster.instanceId, "A", monster.cardId, cardInfo(monster.cardId).name, hpOf(monster, save.items), monster.attack),
    ),
    enemies,
    cards,
  });
  opened.godMode = godMode;
  return opened;
}

export function settleCombat(
  save: SaveData,
  nodeId: string,
  state: CombatState,
): { save: SaveData; draft: string[] | null; relic: string | null } {
  const run = save.run;
  if (!run) {
    throw new Error("No active run.");
  }
  const node = run.map.nodes.find((entry) => entry.id === nodeId);
  const kind = node?.type === "elite" ? "elite" : node?.type === "boss" ? "boss" : "fight";
  const known = new Map(run.bag.map((monster) => [monster.instanceId, monster]));
  const fainted = new Set(state.allies.filter((ally) => ally.hp <= 0).map((ally) => ally.id));
  const bag = run.bag.flatMap((monster) => {
    const ally = state.allies.find((entry) => entry.id === monster.instanceId);
    if (!ally) {
      return fainted.has(monster.instanceId) ? [] : [monster];
    }
    if (ally.hp <= 0) {
      return [];
    }
    const max = fightStats(monster, save.items).health;
    return [{ ...monster, currentHealth: Math.max(0, Math.min(ally.hp, max)) }];
  });
  const graveyard = [
    ...run.graveyard,
    ...state.allies.flatMap((ally) => {
      if (ally.hp > 0) {
        return [];
      }
      const original = known.get(ally.id);
      return original ? [{ ...original, currentHealth: 0 }] : [];
    }),
  ];
  const trick = save.tricks.find((entry) => entry.instanceId === run.equippedTrickId);
  let next: SaveData = {
    ...save,
    run: {
      ...run,
      bag,
      graveyard,
      walk: run.walk.map((id) => (id && bag.some((monster) => monster.instanceId === id) ? id : null)),
      trickSpent: run.trickSpent || Boolean(trick),
    },
  };
  if (state.result !== "A") {
    return { save: closeRun(mark(next, nodeId), "lost"), draft: null, relic: null };
  }
  const gold = kind === "elite" ? ELITE_GOLD : kind === "boss" ? BOSS_GOLD : FIGHT_GOLD;
  next = addGold(next, gold);
  let relic: string | null = null;
  if (kind === "elite") {
    relic = pick(mulberry32(hashSeed(run.seed, "relic", nodeId)), ["paper_collar", "day_old_chow", "claim_ticket", "splint_stamp", "mute_muzzle"]);
    next = giveCard(next, relic);
  }
  if (kind === "boss") {
    next = giveCard(next, "redacted_hound");
    return { save: closeRun(mark(next, nodeId), "won"), draft: null, relic };
  }
  return { save: next, draft: combatRewardIds(run.seed, nodeId), relic };
}

export function combatRewardIds(seed: number, nodeId: string): string[] {
  const rng = mulberry32(hashSeed(seed, "card-reward", nodeId));
  const first = pick(rng, rewardActionIds);
  const second = pick(rng, rewardActionIds.filter((id) => id !== first));
  const monster = pick(rng, monsterIds);
  return [`act:${first}`, `act:${second}`, monster];
}

export function grantAction(save: SaveData, defId: string, upgrade = false): SaveData {
  actionById(defId);
  const run = save.run;
  if (!run) {
    throw new Error("No active run.");
  }
  const card: LibraryCard = { instanceId: `c_${save.nextInstanceSeq}`, defId, upgrade };
  return {
    ...save,
    nextInstanceSeq: save.nextInstanceSeq + 1,
    run: { ...run, library: [...run.library, card] },
  };
}

export function upgradeKey(save: SaveData, key: string): SaveData {
  const run = save.run;
  if (!run) {
    throw new Error("No active run.");
  }
  if (key.startsWith("lib:")) {
    const id = key.slice("lib:".length);
    return {
      ...save,
      run: {
        ...run,
        library: run.library.map((card) => (card.instanceId === id ? { ...card, upgrade: true } : card)),
      },
    };
  }
  if (run.upgrades.includes(key)) {
    return save;
  }
  return { ...save, run: { ...run, upgrades: [...run.upgrades, key] } };
}

function fighter(id: string, side: "A" | "B", cardId: string, name: string, hp: number, attack: number): Fighter {
  return { id, side, cardId, name, hp, maxHp: hp, block: 0, strength: 0, weak: 0, vulnerable: 0, poison: 0, attack };
}

function addGold(save: SaveData, amount: number): SaveData {
  const run = save.run;
  if (!run) {
    return save;
  }
  return { ...save, run: { ...run, gold: run.gold + amount } };
}

function mark(save: SaveData, nodeId: string): SaveData {
  const run = save.run;
  if (!run) {
    return save;
  }
  return {
    ...save,
    run: {
      ...run,
      map: { ...run.map, nodes: run.map.nodes.map((node) => (node.id === nodeId ? { ...node, cleared: true } : node)) },
    },
  };
}

