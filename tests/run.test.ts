import { describe, expect, it } from "vitest";
import {
  acceptDraft,
  applyEvent,
  applyKiosk,
  assignWalk,
  calledHome,
  claimColdStorage,
  createNewSave,
  currentNode,
  declineStray,
  encounterFor,
  eventView,
  fieldBlock,
  kioskView,
  moveTo,
  playBattle,
  reachableNodes,
  settleBattle,
  startRun,
  strayOffers,
  takeStray,
} from "../src/flow/play";
import type { SaveData } from "../src/sim";

function finish(seed: number): SaveData {
  const fresh = claimColdStorage(createNewSave());
  const ids = fresh.collection.slice(0, 4).map((monster) => monster.instanceId);
  let save = startRun(fresh, {
    seed,
    bagIds: ids,
    walk: [ids[0] ?? null, ids[1] ?? null, ids[2] ?? null, ids[3] ?? null],
    trickId: fresh.tricks[0]?.instanceId ?? null,
  });
  for (let step = 0; step < 30 && save.run?.status === "active"; step += 1) {
    const node = currentNode(save);
    if (node.type !== "start" && !node.cleared) {
      throw new Error(`Stopped on unresolved ${node.id}.`);
    }
    const next = reachableNodes(save)[0];
    if (!next) {
      save = calledHome(save);
      break;
    }
    if (next.type === "fight" || next.type === "elite" || next.type === "boss") {
      if (fieldBlock(save)) {
        save = calledHome(save);
        break;
      }
      save = assignWalk(save, livingWalk(save));
      save = moveTo(save, next.id);
      const encounterId = encounterFor(save, next.id);
      const outcome = playBattle(save, next.id, encounterId);
      const reward = next.type === "elite" ? "elite" : next.type === "boss" ? "boss" : "fight";
      const settled = settleBattle(save, next.id, outcome, reward);
      save = settled.draft ? acceptDraft(settled.save, next.id, settled.draft[0] ?? "alley_moth") : settled.save;
      continue;
    }
    save = moveTo(save, next.id);
    if (next.type === "stray") {
      const offer = strayOffers(save, next.id)[0];
      save = offer ? takeStray(save, next.id, offer) : declineStray(save, next.id);
    } else if (next.type === "kiosk") {
      const cash = kioskView(save).options.find((option) => option.id === "cash");
      if (!cash || cash.disabled) {
        throw new Error("Petty cash should be available.");
      }
      save = applyKiosk(save, next.id, "cash");
    } else if (next.type === "event") {
      save = chooseEvent(save, next.id);
    }
  }
  return save;
}

function chooseEvent(save: SaveData, nodeId: string): SaveData {
  const prompt = eventView(save, nodeId);
  const fight = prompt.options.find((option) => option.id === "fight" && !option.disabled);
  if (fight && prompt.options.every((option) => option.disabled || option.id === "fight")) {
    const outcome = playBattle(save, nodeId, "c2_a");
    const settled = settleBattle(save, nodeId, outcome, "event");
    return settled.draft ? acceptDraft(settled.save, nodeId, settled.draft[0] ?? "alley_moth") : settled.save;
  }
  const buff = prompt.options.find((option) => option.id === "buff" && !option.disabled);
  if (buff) {
    const target = eventView(save, nodeId, "buff").options.find((option) => option.id.startsWith("buff:") && !option.disabled);
    if (target) {
      return applyEvent(save, nodeId, target.id);
    }
  }
  const enabled = prompt.options.find((option) => !option.disabled && option.id !== "buff" && option.id !== "take" && option.id !== "return");
  if (!enabled) {
    throw new Error("Event has no enabled option.");
  }
  if (enabled.id === "fight") {
    const outcome = playBattle(save, nodeId, "c2_a");
    const settled = settleBattle(save, nodeId, outcome, "event");
    return settled.draft ? acceptDraft(settled.save, nodeId, settled.draft[0] ?? "alley_moth") : settled.save;
  }
  return applyEvent(save, nodeId, enabled.id);
}

function livingWalk(save: SaveData): (string | null)[] {
  const run = save.run;
  if (!run) {
    return [null, null, null, null];
  }
  const grave = new Set(run.graveyard.map((monster) => monster.instanceId));
  const ids = run.bag.filter((monster) => !grave.has(monster.instanceId)).map((monster) => monster.instanceId);
  return [ids[0] ?? null, ids[1] ?? null, ids[2] ?? null, ids[3] ?? null];
}

describe("run flow", () => {
  it("refuses to put a Graveyard creature back on the Walk", () => {
    const fresh = createNewSave();
    const ids = fresh.collection.slice(0, 2).map((monster) => monster.instanceId);
    let save = startRun(fresh, { seed: 3, bagIds: ids, walk: [ids[0] ?? null, ids[1] ?? null, null, null], trickId: null });
    const next = reachableNodes(save).find((node) => node.type === "fight");
    expect(next).toBeTruthy();
    save = moveTo(save, next?.id ?? "");
    const outcome = playBattle(save, next?.id ?? "", encounterFor(save, next?.id ?? ""));
    save = settleBattle(save, next?.id ?? "", outcome, "fight").save;
    const buried = save.run?.graveyard[0];
    expect(buried).toBeTruthy();
    expect(() => assignWalk(save, [buried?.instanceId ?? null, null, null, null])).toThrow(/Graveyard/);
  });

  it("does not apply the jar attack until a named creature is chosen", () => {
    const fresh = createNewSave();
    const ids = fresh.collection.map((monster) => monster.instanceId);
    let save = startRun(fresh, { seed: 11, bagIds: ids.slice(0, 4), walk: [ids[0] ?? null, null, null, null], trickId: null });
    const eventNode = save.run?.map.nodes.find((node) => node.type === "event");
    expect(eventNode).toBeTruthy();
    save = moveTo(save, "c0n0" === currentNode(save).id ? reachableNodes(save)[0]?.id ?? eventNode?.id ?? "" : eventNode?.id ?? "");
    const nodeId = save.run?.map.nodes.find((node) => node.type === "event")?.id ?? "";
    if (currentNode(save).id !== nodeId) {
      save = { ...save, run: save.run ? { ...save.run, currentNodeId: nodeId } : null };
    }
    const before = save.run?.bag.map((monster) => monster.runAttackMod ?? 0);
    const view = eventView({ ...save, run: save.run ? { ...save.run, map: { ...save.run.map, nodes: save.run.map.nodes.map((node) => node.id === nodeId ? { ...node, eventId: "the_jar" } : node) } } : null }, nodeId);
    expect(view.options.find((option) => option.id === "buff")?.disabled).toBeUndefined();
    expect(before?.every((value) => value === 0)).toBe(true);
    const jarSave = {
      ...save,
      run: save.run
        ? {
            ...save.run,
            map: {
              ...save.run.map,
              nodes: save.run.map.nodes.map((node) => (node.id === nodeId ? { ...node, eventId: "the_jar" } : node)),
            },
          }
        : null,
    };
    const chosen = eventView(jarSave, nodeId, "buff").options.find((option) => option.id.startsWith("buff:") && !option.disabled);
    const after = applyEvent(jarSave, nodeId, chosen?.id ?? "");
    expect(after.run?.bag.some((monster) => (monster.runAttackMod ?? 0) === 1)).toBe(true);
    expect(after.run?.bag.filter((monster) => (monster.runAttackMod ?? 0) === 1)).toHaveLength(1);
  });

  it("plays a seeded run through to a win or a loss", () => {
    for (const seed of [1, 2, 5, 9]) {
      const save = finish(seed);
      expect(["won", "lost"]).toContain(save.run?.status);
      expect(save.run?.visitedNodeIds.length).toBeGreaterThan(1);
    }
  });
});
