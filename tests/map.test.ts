import { describe, expect, it } from "vitest";
import { generateMap, type MapNode } from "../src/sim";

describe("generateMap", () => {
  it("is identical for the same seed and can change with the seed", () => {
    expect(generateMap(7)).toEqual(generateMap(7));
    const maps = new Set<string>();
    for (let seed = 1; seed <= 12; seed += 1) {
      maps.add(JSON.stringify(generateMap(seed)));
    }
    expect(maps.size).toBeGreaterThan(1);
  });

  it("builds the required columns, guarantees, and edges", () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const map = generateMap(seed);
      const start = map.nodes.find((node) => node.id === "c0n0");
      const boss = map.nodes.find((node) => node.id === "c5n0");
      expect(start).toMatchObject({ col: 0, row: 1, type: "start" });
      expect(boss).toMatchObject({ col: 5, row: 1, type: "boss" });

      for (const [col, count] of [
        [1, 2],
        [2, 3],
        [3, 2],
        [4, 2],
      ] as const) {
        expect(map.nodes.filter((node) => node.col === col)).toHaveLength(count);
      }

      const column1 = map.nodes.filter((node) => node.col === 1);
      expect(column1.some((node) => node.type === "fight")).toBe(true);
      expect(column1.every((node) => node.type === "fight" || node.type === "stray")).toBe(true);

      const stray = map.nodes.filter((node) => node.type === "stray");
      expect(stray).toHaveLength(1);
      expect([1, 2]).toContain(stray[0]?.col);

      const events = map.nodes.filter((node) => node.type === "event");
      expect(events).toHaveLength(1);
      expect([2, 3]).toContain(events[0]?.col);

      const elite = map.nodes.find((node) => node.type === "elite");
      const kiosk = map.nodes.find((node) => node.type === "kiosk");
      expect(elite && [3, 4].includes(elite.col)).toBe(true);
      expect(kiosk && [3, 4].includes(kiosk.col)).toBe(true);
      expect(kiosk?.id).not.toBe(elite?.id);

      const ids = new Set(map.nodes.map((node) => node.id));
      expect(ids.size).toBe(map.nodes.length);
      expect(map.edges.filter((edge) => edge.from === "c0n0")).toHaveLength(2);
      expect(map.edges.filter((edge) => edge.to === "c5n0").length).toBeGreaterThan(0);
      for (const node of map.nodes.filter((entry) => entry.col < 5)) {
        expect(map.edges.some((edge) => edge.from === node.id)).toBe(true);
      }
      expect(reachableRows(map.nodes, map.edges)).toBe(true);
    }
  });
});

function reachableRows(nodes: MapNode[], edges: { from: string; to: string }[]): boolean {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  for (const edge of edges) {
    const from = byId.get(edge.from);
    const to = byId.get(edge.to);
    if (!from || !to) {
      return false;
    }
    if (from.col === 0 || to.col === 5) {
      continue;
    }
    if (to.col !== from.col + 1) {
      return false;
    }
  }
  return true;
}
