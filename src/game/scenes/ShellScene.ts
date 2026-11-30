import Phaser from "phaser";
import { closeRun } from "../../flow/play";
import { applyDebug, debugCatalog, type DebugAction } from "../../flow/debug";
import { parseSave } from "../../sim";
import { CREDITS, HOW_TO_PLAY } from "../help";
import { SCENE_KEYS } from "../sceneKeys";
import { readSettings, writeSettings, type GameSettings } from "../settings";
import { commit, readNav, readSave, setNav } from "../session";
import { theme } from "../theme";
import { button } from "../ui";

const RUN_SCENES = [SCENE_KEYS.search, SCENE_KEYS.map, SCENE_KEYS.walk, SCENE_KEYS.battle, SCENE_KEYS.choice, SCENE_KEYS.summary];

type ShellMode = "none" | "pause" | "help" | "settings" | "credits" | "abandon" | "debug";

export class ShellScene extends Phaser.Scene {
  private mode: ShellMode = "none";
  private filter = "";
  private fpsText: Phaser.GameObjects.Text | null = null;

  constructor() {
    super(SCENE_KEYS.shell);
  }

  create(): void {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "F9") {
        event.preventDefault();
        this.mode = this.mode === "debug" ? "none" : "debug";
        this.filter = "";
        this.redraw();
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        if (!this.inRun()) {
          return;
        }
        this.mode = this.mode === "none" ? "pause" : "none";
        this.redraw();
        return;
      }
      if (this.mode === "debug" && event.key === "Backspace") {
        this.filter = this.filter.slice(0, -1);
        this.redraw();
      } else if (this.mode === "debug" && event.key.length === 1 && /[a-z0-9 ]/i.test(event.key)) {
        this.filter = `${this.filter}${event.key}`.slice(0, 24);
        this.redraw();
      }
    };
    window.addEventListener("keydown", onKey);
    this.events.once("shutdown", () => window.removeEventListener("keydown", onKey));
    this.time.addEvent({
      delay: 500,
      loop: true,
      callback: () => {
        if (!readSettings().showFps || !this.fpsText) {
          return;
        }
        this.fpsText.setText(`${Math.round(this.game.loop.actualFps)} fps`);
      },
    });
    this.redraw();
  }

  private inRun(): boolean {
    return RUN_SCENES.some((key) => this.scene.isActive(key));
  }

  private redraw(): void {
    this.children.removeAll(true);
    this.fpsText = null;
    if (readSettings().showFps) {
      this.fpsText = this.add
        .text(1240, 12, "...", { fontFamily: theme.uiFont, fontSize: "14px", color: "#f3c56b", stroke: "#1c140c", strokeThickness: 3 })
        .setOrigin(1, 0)
        .setDepth(80);
    }
    if (this.inRun() && this.mode === "none") {
      this.add
        .text(16, 700, "Esc: Menu", {
          fontFamily: theme.uiFont,
          fontSize: "14px",
          color: theme.ink,
          stroke: "#1c140c",
          strokeThickness: 3,
        })
        .setOrigin(0, 1)
        .setDepth(40);
    }
    if (this.mode === "none") {
      return;
    }
    this.add.rectangle(640, 360, 1280, 720, 0x07080c, 0.72).setInteractive().setDepth(60);
    if (this.mode === "debug") {
      this.debugPanel();
      this.raise();
      return;
    }
    this.add.image(640, 360, "panel").setDisplaySize(760, 520).setDepth(61);
    const title = this.mode === "help" ? "How to play" : this.mode === "settings" ? "Settings" : this.mode === "credits" ? "Credits" : this.mode === "abandon" ? "Abandon the run?" : "Menu";
    this.add
      .text(640, 150, title, { fontFamily: theme.displayFont, fontSize: "36px", color: "#f3c56b", stroke: "#1c140c", strokeThickness: 4 })
      .setOrigin(0.5)
      .setDepth(62);
    if (this.mode === "pause") {
      this.pauseButtons();
    } else if (this.mode === "help") {
      this.body(HOW_TO_PLAY);
    } else if (this.mode === "credits") {
      this.body(CREDITS);
    } else if (this.mode === "settings") {
      this.settingsButtons();
    } else {
      this.body("The run ends as a loss. Creatures still with you come home. Fainted ones wait in the quiet.");
      button(this, 500, 520, 240, 48, "Abandon", () => {
        commit(this, closeRun(readSave(this), "lost"));
        setNav(this, null);
        this.mode = "none";
        this.goto(SCENE_KEYS.menu);
        this.redraw();
      });
    }
    if (this.mode !== "pause") {
      button(this, 820, 520, 180, 48, "Back", () => {
        this.mode = "pause";
        this.redraw();
      });
    }
    this.raise();
  }

  private raise(): void {
    this.children.each((child) => {
      const withDepth = child as unknown as { depth?: number; setDepth?: (value: number) => void };
      if (typeof withDepth.setDepth === "function" && (withDepth.depth ?? 0) < 60) {
        withDepth.setDepth(70);
      }
    });
  }

  private pauseButtons(): void {
    button(this, 640, 230, 420, 48, "Resume", () => {
      this.mode = "none";
      this.redraw();
    });
    button(this, 640, 290, 420, 48, "How to play", () => {
      this.mode = "help";
      this.redraw();
    });
    button(this, 640, 350, 420, 48, "Settings", () => {
      this.mode = "settings";
      this.redraw();
    });
    button(this, 640, 410, 420, 48, "Abandon run", () => {
      this.mode = "abandon";
      this.redraw();
    });
    button(this, 640, 470, 420, 48, "Quit to main menu", () => {
      commit(this, readSave(this));
      setNav(this, null);
      this.mode = "none";
      this.goto(SCENE_KEYS.menu);
      this.redraw();
    });
  }

  private settingsButtons(): void {
    const settings = readSettings();
    button(this, 640, 230, 520, 44, `Master volume ${Math.round(settings.master * 100)} (no audio yet)`, () => this.patch({ master: cycle(settings.master) }));
    button(this, 640, 284, 520, 44, `SFX volume ${Math.round(settings.sfx * 100)} (no audio yet)`, () => this.patch({ sfx: cycle(settings.sfx) }));
    button(this, 640, 338, 520, 44, `Animation speed: ${settings.speed}`, () => this.patch({ speed: settings.speed === "fast" ? "normal" : "fast" }));
    button(this, 640, 392, 520, 44, `Show hints: ${settings.showHints ? "on" : "off"}`, () => this.patch({ showHints: !settings.showHints }));
  }

  private body(text: string): void {
    this.add
      .text(640, 210, text, {
        fontFamily: theme.uiFont,
        fontSize: "16px",
        color: theme.ink,
        stroke: "#1c140c",
        strokeThickness: 2,
        align: "center",
        wordWrap: { width: 680 },
      })
      .setOrigin(0.5, 0)
      .setDepth(62);
  }

  private patch(partial: Partial<GameSettings>): void {
    writeSettings({ ...readSettings(), ...partial });
    this.redraw();
  }

  private debugPanel(): void {
    this.add.image(640, 360, "panel").setDisplaySize(1180, 660).setDepth(61);
    this.add
      .text(90, 50, "DEBUG", { fontFamily: theme.displayFont, fontSize: "28px", color: "#c45a4a", stroke: "#1c140c", strokeThickness: 3 })
      .setOrigin(0, 0)
      .setDepth(62);
    const save = readSave(this);
    const nav = readNav(this);
    const combat = nav?.kind === "combat" ? nav.state : null;
    this.add
      .text(220, 58, `Seed ${save.run?.seed ?? "none"}   Gold ${save.run?.gold ?? 0}   God ${combat?.godMode || readSettings().godMode ? "on" : "off"}`, {
        fontFamily: theme.uiFont,
        fontSize: "14px",
        color: theme.ink,
        stroke: "#1c140c",
        strokeThickness: 2,
      })
      .setOrigin(0, 0)
      .setDepth(62);
    const act = (label: string, x: number, y: number, action: DebugAction | null, extra?: () => void): void => {
      button(this, x, y, 200, 36, label, () => {
        if (action) {
          this.dispatch(action);
        }
        extra?.();
      });
    };
    act("+50 gold", 160, 120, { type: "gainGold", amount: 50 });
    act("Heal party", 160, 162, { type: "healParty" });
    act("Full energy", 160, 204, { type: "fullEnergy" });
    act("Draw a card", 160, 246, { type: "drawCard" });
    act("Win the fight", 160, 288, { type: "killEnemies" });
    act("Enemy HP 1", 160, 330, { type: "enemyHp", hp: 1 });
    act("Lose the fight", 160, 372, { type: "loseFight" });
    act(readSettings().godMode ? "God mode on" : "God mode off", 160, 414, null, () => {
      const on = !readSettings().godMode;
      writeSettings({ ...readSettings(), godMode: on });
      if (combat) {
        this.dispatch({ type: "godMode", on });
      } else {
        this.redraw();
      }
    });
    act(readSettings().unlockAll ? "Paths unlocked" : "Unlock all paths", 380, 120, null, () => {
      writeSettings({ ...readSettings(), unlockAll: !readSettings().unlockAll });
      this.refresh();
    });
    act(readSettings().showFps ? "FPS on" : "FPS off", 380, 162, null, () => {
      writeSettings({ ...readSettings(), showFps: !readSettings().showFps });
      this.redraw();
    });
    act("Copy save JSON", 380, 204, null, () => {
      void navigator.clipboard.writeText(JSON.stringify(readSave(this)));
    });
    act("Import save JSON", 380, 246, null, () => {
      const raw = window.prompt("Paste save JSON");
      if (!raw) {
        return;
      }
      try {
        const parsed = parseSave(JSON.parse(raw) as unknown);
        if (!parsed) {
          window.alert("That save could not be read.");
          return;
        }
        commit(this, parsed);
        setNav(this, null);
        this.mode = "none";
        this.goto(parsed.run?.status === "active" ? SCENE_KEYS.map : SCENE_KEYS.menu);
        this.redraw();
      } catch {
        window.alert("That save could not be read.");
      }
    });
    act("Boss node", 380, 288, { type: "jumpNode", nodeId: "f14r1" });
    const types = ["fight", "elite", "event", "shop", "rest", "treasure", "boss"] as const;
    types.forEach((type, index) => {
      const node = save.run?.map.nodes.find((entry) => entry.type === type);
      act(type === "rest" ? "Camp" : type[0]?.toUpperCase() + type.slice(1), 380, 330 + index * 42, node ? { type: "jumpNode", nodeId: node.id } : null);
    });
    this.add
      .text(620, 100, `Find: ${this.filter || "type to filter"}`, {
        fontFamily: theme.uiFont,
        fontSize: "14px",
        color: theme.ink,
        stroke: "#1c140c",
        strokeThickness: 2,
      })
      .setOrigin(0, 0)
      .setDepth(62);
    const query = this.filter.toLowerCase();
    debugCatalog()
      .filter((entry) => entry.label.toLowerCase().includes(query) || entry.id.includes(query))
      .slice(0, 8)
      .forEach((entry, index) => {
        act(entry.kind === "card" ? `Card ${entry.label}` : `Creature ${entry.label}`, 760, 140 + index * 42, entry.kind === "card" ? { type: "addCard", defId: entry.id } : { type: "addCreature", cardId: entry.id });
      });
    const library = save.run?.library ?? [];
    library.slice(0, 4).forEach((card, index) => {
      act(`Remove ${card.defId}`, 1000, 140 + index * 42, { type: "removeCard", instanceId: card.instanceId });
    });
    this.add
      .text(620, 500, "Nodes", { fontFamily: theme.uiFont, fontSize: "14px", color: "#f3c56b", stroke: "#1c140c", strokeThickness: 2 })
      .setDepth(62);
    (save.run?.map.nodes ?? []).slice(0, 12).forEach((node, index) => {
      const column = index % 6;
      const row = Math.floor(index / 6);
      button(this, 700 + column * 90, 560 + row * 36, 84, 30, `${node.col} ${node.type.slice(0, 4)}`, () => {
        this.dispatch({ type: "jumpNode", nodeId: node.id });
      });
    });
    act("Set seed", 160, 470, null, () => {
      const raw = window.prompt("Run seed");
      const seed = Number(raw);
      if (!Number.isFinite(seed)) {
        return;
      }
      this.dispatch({ type: "setSeed", seed: seed >>> 0 });
    });
  }

  private dispatch(action: DebugAction): void {
    const nav = readNav(this);
    const combat = nav?.kind === "combat" ? nav.state : null;
    const result = applyDebug(readSave(this), combat, action);
    commit(this, result.save);
    if (nav?.kind === "combat" && result.combat) {
      setNav(this, { kind: "combat", nodeId: nav.nodeId, state: result.combat });
    }
    if (action.type === "jumpNode" || action.type === "setSeed") {
      setNav(this, null);
      this.mode = "none";
      this.goto(SCENE_KEYS.map);
      this.redraw();
      return;
    }
    this.refresh();
  }

  private goto(key: string): void {
    for (const sceneKey of [...RUN_SCENES, SCENE_KEYS.menu]) {
      if (sceneKey !== key && this.scene.isActive(sceneKey)) {
        this.scene.stop(sceneKey);
      }
    }
    this.scene.launch(key);
  }

  private refresh(): void {
    const active = RUN_SCENES.find((key) => this.scene.isActive(key));
    if (active) {
      this.scene.get(active)?.scene.restart();
    }
    this.redraw();
  }
}

function cycle(value: number): number {
  if (value >= 1) return 0.5;
  if (value >= 0.5) return 0;
  return 1;
}
