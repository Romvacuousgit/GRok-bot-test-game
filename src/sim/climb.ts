import { mulberry32, pick } from "./rng";
import type { GeneratedMap } from "./map";
import type { MapNode, NodeType } from "./types";

/** Floors 0 through 14. 0 is the gate at the bottom. 14 is the boss. */
export const CLIMB_TOP = 14;

const WIDTHS = [1, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 2, 1, 1];

/**
 * One climb, bottom to top, in three acts (floors 0–4, 5–9, 10–14).
 * The same seed always builds the same nodes and paths.
 */
export function generateClimb(seed: number): GeneratedMap {
  const rng = mulberry32(seed);
  const nodes: MapNode[] = [];
  for (let floor = 0; floor <= CLIMB_TOP; floor += 1) {
    const count = WIDTHS[floor] ?? 1;
    const rows = count === 3 ? [0, 1, 2] : count === 1 ? [1] : pickRows(rng);
    for (const row of rows) {
      nodes.push({
        id: `f${floor}r${row}`,
        col: floor,
        row,
        type: floor === 0 ? "start" : floor === CLIMB_TOP ? "boss" : "fight",
        cleared: false,
      });
    }
  }

  const on = (floor: number, type: NodeType) =>
    nodes.filter((node) => node.col === floor && node.type === type);

  const setOne = (floors: number[], type: NodeType) => {
    const pool = floors.flatMap((floor) => on(floor, "fight"));
    if (pool.length === 0) {
      return;
    }
    pick(rng, pool).type = type;
  };

  for (const node of on(13, "fight")) {
    node.type = "rest";
  }
  setOne([2, 3, 4, 5, 6], "elite");
  setOne([7, 8, 9, 10, 11, 12], "elite");
  setOne([2, 3, 4, 5, 6, 7, 8], "shop");
  setOne([6, 7, 8, 9, 10, 11, 12], "shop");
  setOne([1, 2, 3, 4], "event");
  setOne([5, 6, 7, 8], "event");
  setOne([9, 10, 11, 12], "event");
  setOne([3, 4, 5, 6, 7], "treasure");
  setOne([8, 9, 10, 11, 12], "treasure");
  setOne([3, 4, 5, 6], "rest");
  setOne([7, 8, 9, 10, 11], "rest");

  const edges = connectFloors(nodes);
  return { nodes, edges };
}

function pickRows(rng: () => number): number[] {
  const first = pick(rng, [0, 1, 2]);
  const second = pick(
    rng,
    [0, 1, 2].filter((row) => row !== first),
  );
  return [first, second].sort((a, b) => a - b);
}

function connectFloors(nodes: MapNode[]): { from: string; to: string }[] {
  const edges: { from: string; to: string }[] = [];
  for (let floor = 0; floor < CLIMB_TOP; floor += 1) {
    const current = nodes.filter((node) => node.col === floor);
    const next = nodes.filter((node) => node.col === floor + 1);
    for (const node of current) {
      const near = next.filter((other) => Math.abs(other.row - node.row) <= 1).sort((a, b) => a.row - b.row);
      const targets = near.length > 0 ? near : [nearest(next, node.row)];
      for (const target of targets) {
        edges.push({ from: node.id, to: target.id });
      }
    }
    for (const node of next) {
      if (!edges.some((edge) => edge.to === node.id)) {
        edges.push({ from: nearest(current, node.row).id, to: node.id });
      }
    }
  }
  return edges;
}

function nearest(nodes: MapNode[], row: number): MapNode {
  let best = nodes[0];
  if (!best) {
    throw new Error("A floor has no nodes.");
  }
  for (const node of nodes) {
    const distance = Math.abs(node.row - row);
    const bestDistance = Math.abs(best.row - row);
    if (distance < bestDistance || (distance === bestDistance && node.row < best.row)) {
      best = node;
    }
  }
  return best;
}
