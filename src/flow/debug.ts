import { cardInfo, monsterIds } from "../data";
import { actionById, actionsForSource, rewardActionIds } from "../sim/actions";
import { fightStats } from "../sim/battle";
import { generateClimb } from "../sim/climb";
import { drawCards, type CombatCard, type CombatState } from "../sim/combat";
import type { MonsterInstance, SaveData } from "../sim/types";

export type DebugAction =
  | { type: "gainGold"; amount: number }
  | { type: "healParty" }
  | { type: "fullEnergy" }
  | { type: "drawCard" }
  | { type: "killEnemies" }
  | { type: "enemyHp"; hp: number }
  | { type: "loseFight" }
  | { type: "addCard"; defId: string }
  | { type: "addCreature"; cardId: string }
  | { type: "removeCard"; instanceId: string }
  | { type: "jumpNode"; nodeId: string }
  | { type: "setSeed"; seed: number }
  | { type: "godMode"; on: boolean };

export interface DebugResult {
  save: SaveData;
  combat: CombatState | null;
}

/** Apply one debug action. The result is a new save and, when a fight is open, a new combat state. */
export function applyDebug(save: SaveData, combat: CombatState | null, action: DebugAction): DebugResult {
  const next = JSON.parse(JSON.stringify(save)) as SaveData;
  let fight = combat ? (JSON.parse(JSON.stringify(combat)) as CombatState) : null;
  const run = next.run;
  if (action.type === "gainGold" && run) {
    run.gold += action.amount;
  } else if (action.type === "healParty" && run) {
    const grave = new Set(run.graveyard.map((monster) => monster.instanceId));
    run.bag = run.bag.map((monster) =>
      grave.has(monster.instanceId) ? monster : { ...monster, currentHealth: fightStats(monster, next.items).health },
    );
    if (fight) {
      fight.allies = fight.allies.map((ally) => (ally.hp > 0 ? { ...ally, hp: ally.maxHp } : ally));
    }
  } else if (action.type === "fullEnergy" && fight) {
    fight.energy = fight.maxEnergy;
  } else if (action.type === "drawCard" && fight) {
    fight = drawCards(fight, 1);
  } else if (action.type === "killEnemies" && fight) {
    fight.enemies = fight.enemies.map((enemy) => ({ ...enemy, hp: 0 }));
    fight.result = "A";
    fight.log = [...fight.log, "DEBUG: the enemies fall."];
  } else if (action.type === "enemyHp" && fight) {
    const target = fight.enemies.find((enemy) => enemy.hp > 0);
    if (target) {
      target.hp = Math.max(0, action.hp);
    }
  } else if (action.type === "loseFight" && fight) {
    fight.allies = fight.allies.map((ally) => ({ ...ally, hp: 0 }));
    fight.result = "B";
    fight.log = [...fight.log, "DEBUG: the party falls."];
  } else if (action.type === "addCard" && run) {
    actionById(action.defId);
    const instanceId = `c_${next.nextInstanceSeq}`;
    next.nextInstanceSeq += 1;
    run.library = [...run.library, { instanceId, defId: action.defId, upgrade: false }];
    if (fight) {
      const card: CombatCard = { instanceId, defId: action.defId, ownerId: null, upgrade: false };
      fight.hand = [...fight.hand, card];
    }
  } else if (action.type === "addCreature" && run && monsterIds.includes(action.cardId)) {
    const card = cardInfo(action.cardId);
    const instanceId = `m_${next.nextInstanceSeq}`;
    next.nextInstanceSeq += 1;
    const monster: MonsterInstance = {
      instanceId,
      cardId: action.cardId,
      attack: card.attack,
      health: card.health,
      trainCount: 0,
      fusionGeneration: 0,
      currentHealth: card.health,
    };
    run.bag = [...run.bag, monster];
    const empty = run.walk.findIndex((slot) => slot === null);
    if (empty >= 0 && empty < 3) {
      run.walk = run.walk.map((slot, index) => (index === empty ? instanceId : slot));
    }
    if (fight && fight.allies.filter((ally) => ally.hp > 0).length < 3) {
      fight.allies = [
        ...fight.allies,
        {
          id: instanceId,
          side: "A",
          cardId: action.cardId,
          name: card.name,
          hp: card.health,
          maxHp: card.health,
          block: 0,
          strength: 0,
          weak: 0,
          vulnerable: 0,
          poison: 0,
          attack: card.attack,
        },
      ];
      for (const actionCard of actionsForSource(action.cardId)) {
        fight.draw.push({
          instanceId: `${instanceId}:${actionCard.id}`,
          defId: actionCard.id,
          ownerId: instanceId,
          upgrade: false,
        });
      }
    }
  } else if (action.type === "removeCard" && run) {
    run.library = run.library.filter((card) => card.instanceId !== action.instanceId);
    if (fight) {
      const drop = (pile: CombatCard[]) => pile.filter((card) => card.instanceId !== action.instanceId);
      fight.hand = drop(fight.hand);
      fight.draw = drop(fight.draw);
      fight.discard = drop(fight.discard);
    }
  } else if (action.type === "jumpNode" && run && run.map.nodes.some((node) => node.id === action.nodeId)) {
    run.map = {
      ...run.map,
      nodes: run.map.nodes.map((node) => {
        if (node.id === run.currentNodeId) {
          return { ...node, cleared: true };
        }
        if (node.id === action.nodeId) {
          return { ...node, cleared: false };
        }
        return node;
      }),
    };
    run.currentNodeId = action.nodeId;
    if (!run.visitedNodeIds.includes(action.nodeId)) {
      run.visitedNodeIds = [...run.visitedNodeIds, action.nodeId];
    }
  } else if (action.type === "setSeed" && run) {
    const map = generateClimb(action.seed);
    run.seed = action.seed;
    run.map = { nodes: map.nodes, edges: map.edges, usedEventIds: [] };
    run.currentNodeId = "f0r1";
    run.visitedNodeIds = ["f0r1"];
  } else if (action.type === "godMode" && fight) {
    fight.godMode = action.on;
    fight.log = [...fight.log, action.on ? "DEBUG: god mode on." : "DEBUG: god mode off."];
  }
  return { save: next, combat: fight };
}

export function debugCatalog(): { id: string; label: string; kind: "card" | "creature" }[] {
  return [
    ...rewardActionIds.map((id) => ({ id, label: actionById(id).name, kind: "card" as const })),
    ...monsterIds.map((id) => ({ id, label: cardInfo(id).name, kind: "creature" as const })),
  ];
}
