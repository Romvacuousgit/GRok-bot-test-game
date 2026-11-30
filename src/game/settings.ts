export interface GameSettings {
  master: number;
  sfx: number;
  speed: "normal" | "fast";
  showHints: boolean;
  unlockAll: boolean;
  showFps: boolean;
  godMode: boolean;
}

const KEY = "night-pound-settings-v1";

const defaults: GameSettings = {
  master: 1,
  sfx: 1,
  speed: "normal",
  showHints: true,
  unlockAll: false,
  showFps: false,
  godMode: false,
};

export function readSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) {
      return { ...defaults };
    }
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      master: clamp(parsed.master, defaults.master),
      sfx: clamp(parsed.sfx, defaults.sfx),
      speed: parsed.speed === "fast" ? "fast" : "normal",
      showHints: parsed.showHints !== false,
      unlockAll: parsed.unlockAll === true,
      showFps: parsed.showFps === true,
      godMode: parsed.godMode === true,
    };
  } catch {
    return { ...defaults };
  }
}

export function writeSettings(settings: GameSettings): void {
  window.localStorage.setItem(KEY, JSON.stringify(settings));
}

export function animScale(): number {
  return readSettings().speed === "fast" ? 0.35 : 1;
}

function clamp(value: unknown, fallback: number): number {
  return typeof value === "number" && value >= 0 && value <= 1 ? value : fallback;
}
