import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..");

const rendererLeak: { label: string; pattern: RegExp }[] = [
  { label: "phaser import", pattern: /from\s+["'][^"']*phaser[^"']*["']/ },
  { label: "renderer import", pattern: /from\s+["'](?:\.\.\/)+game(?:\/|["'])/ },
  { label: "storage import", pattern: /from\s+["'](?:\.\.\/)+storage(?:\/|["'])/ },
  { label: "Math.random", pattern: /\bMath\.random\s*\(/ },
  { label: "Date.now", pattern: /\bDate\.now\s*\(/ },
  { label: "new Date", pattern: /\bnew Date\b/ },
  { label: "performance.now", pattern: /\bperformance\.now\s*\(/ },
  { label: "setTimeout", pattern: /\bsetTimeout\s*\(/ },
  { label: "setInterval", pattern: /\bsetInterval\s*\(/ },
  { label: "getRandomValues", pattern: /\bgetRandomValues\s*\(/ },
  { label: "localStorage", pattern: /\blocalStorage\b/ },
  { label: "document", pattern: /\bdocument\b/ },
  { label: "window", pattern: /\bwindow\b/ },
];

describe("sim boundary", () => {
  it("keeps sim and content free of the renderer, the clock, and unseeded randomness", () => {
    const files = [...walk(join(root, "src/sim")), ...walk(join(root, "src/data"))];
    const leaks = files.flatMap((file) =>
      rendererLeak.flatMap(({ label, pattern }) =>
        pattern.test(readFileSync(file, "utf8")) ? [`${file} uses ${label}`] : [],
      ),
    );
    expect(leaks).toEqual([]);
  });

  it("keeps the sim from importing content definitions", () => {
    const leaks = walk(join(root, "src/sim")).filter((file) =>
      /from\s+["'](?:\.\.\/)+data(?:\/|["'])/.test(readFileSync(file, "utf8")),
    );
    expect(leaks).toEqual([]);
  });

  it("builds with a relative Vite base for GitHub Pages", () => {
    const config = readFileSync(join(root, "vite.config.ts"), "utf8");
    expect(config).toMatch(/base:\s*["']\.\/["']/);
  });
});

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      files.push(...walk(path));
    } else if (path.endsWith(".ts")) {
      files.push(path);
    }
  }
  return files;
}
