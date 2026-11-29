import { mulberry32, nextInt, pick, pickN } from "./rng";
import type { MapNode, NodeType } from "./types";

export interface GeneratedMap {
  nodes: MapNode[];
  edges: { from: string; to: string }[];
}

const COLUMN_COUNTS: Record<number, number> = { 1: 2, 2: 3, 3: 2, 4: 2 };

/** Build the 6-column route map. The same runSeed always yields the same nodes and edges. */
export function generateMap(runSeed: number): GeneratedMap {
  const rng = mulberry32(runSeed);
  const nodes: MapNode[] = [
    { id: "c0n0", col: 0, row: 1, type: "start", cleared: false },
    { id: "c5n0", col: 5, row: 1, type: "boss", cleared: false },
  ];

  for (const col of [1, 2, 3, 4]) {
    const count = COLUMN_COUNTS[col] ?? 0;
    const rows =
      count === 3 ? [0, 1, 2] : pickN(rng, [0, 1, 2], 2).sort((a, b) => a - b);
    for (const row of rows) {
      nodes.push({ id: `c${col}n${row}`, col, row, type: "fight", cleared: false });
    }
  }

  const column1 = nodes.filter((node) => node.col === 1);
  for (const node of column1) {
    node.type = "fight";
  }
  if (nextInt(rng, 2) === 0) {
    pick(rng, column1).type = "stray";
  } else {
    const column2Fights = nodes.filter((node) => node.col === 2 && node.type === "fight");
    pick(rng, column2Fights).type = "stray";
  }

  placeAmongFights(rng, nodes, [2, 3], "event");
  placeAmongFights(rng, nodes, [3, 4], "elite");
  placeAmongFights(rng, nodes, [3, 4], "kiosk");

  return { nodes, edges: connect(nodes) };
}

function placeAmongFights(
  rng: () => number,
  nodes: MapNode[],
  columns: number[],
  type: NodeType,
): void {
  const eligible = nodes.filter((node) => columns.includes(node.col) && node.type === "fight");
  pick(rng, eligible).type = type;
}

function connect(nodes: MapNode[]): { from: string; to: string }[] {
  const edges: { from: string; to: string }[] = [];
  for (const node of nodes.filter((entry) => entry.col === 1)) {
    edges.push({ from: "c0n0", to: node.id });
  }
  for (const node of nodes.filter((entry) => entry.col === 4)) {
    edges.push({ from: node.id, to: "c5n0" });
  }
  for (const col of [1, 2, 3]) {
    const current = nodes.filter((node) => node.col === col);
    const next = nodes.filter((node) => node.col === col + 1);
    for (const node of current) {
      const near = next
        .filter((other) => Math.abs(other.row - node.row) <= 1)
        .sort((a, b) => a.row - b.row);
      const targets = near.length > 0 ? near : [nearestRow(next, node.row)];
      for (const target of targets) {
        edges.push({ from: node.id, to: target.id });
      }
    }
  }
  return edges;
}

function nearestRow(nodes: MapNode[], row: number): MapNode {
  let best = nodes[0];
  if (!best) {
    throw new Error("A column has no nodes.");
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
