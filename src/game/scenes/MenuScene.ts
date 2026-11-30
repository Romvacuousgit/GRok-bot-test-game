import Phaser from "phaser";
import { createNewSave, showLark } from "../../flow/play";
import { CREDITS, HOW_TO_PLAY } from "../help";
import { instruction } from "../hud";
import { SCENE_KEYS } from "../sceneKeys";
import { readSettings, writeSettings, type GameSettings } from "../settings";
import { commit, readSave, setNav } from "../session";
import { theme } from "../theme";
import { button, fillBackground } from "../ui";

type MenuView = "root" | "settings" | "help" | "credits" | "confirm-new" | "confirm-reset";

export class MenuScene extends Phaser.Scene {
  private view: MenuView = "root";

  constructor() {
    super(SCENE_KEYS.menu);
  }

  create(): void {
    this.draw();
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape" && this.view !== "root") {
        this.view = "root";
        this.draw();
      }
    };
    window.addEventListener("keydown", onKey);
    this.events.once("shutdown", () => window.removeEventListener("keydown", onKey));
  }

  private draw(): void {
    this.children.removeAll(true);
    fillBackground(this, "bg-title");
    const { width, height } = this.scale;
    const save = readSave(this);
    if (this.textures.exists("lark")) {
      const portrait = this.add.image(200, 440, "lark").setDisplaySize(220, 290);
      this.tweens.add({ targets: portrait, y: 428, duration: 1400, yoyo: true, repeat: -1 });
    }
    this.add
      .text(width / 2 + 90, 90, "The Night Pound", {
        fontFamily: theme.displayFont,
        fontSize: "64px",
        color: "#f3c56b",
        stroke: "#1c140c",
        strokeThickness: 8,
      })
      .setOrigin(0.5);
    const notice = this.registry.get("notice");
    if (typeof notice === "string" && this.view === "root") {
      this.add
        .text(width / 2 + 90, 145, notice, {
          fontFamily: theme.uiFont,
          fontSize: "15px",
          color: theme.ink,
          align: "center",
          stroke: "#1c140c",
          strokeThickness: 3,
          wordWrap: { width: 640 },
        })
        .setOrigin(0.5);
    }
    if (this.view === "root") {
      this.root(save, width, height);
    } else if (this.view === "settings") {
      this.settingsPanel();
    } else if (this.view === "help") {
      this.page("How to play", HOW_TO_PLAY);
    } else if (this.view === "credits") {
      this.page("Credits", CREDITS);
    } else if (this.view === "confirm-new") {
      this.confirm(
        "Start a new run? The current run will be overwritten. Creatures already home stay in the collection.",
        "Overwrite and search",
        () => {
          const cleared = { ...readSave(this), run: null };
          commit(this, cleared);
          setNav(this, null);
          this.scene.start(SCENE_KEYS.search);
        },
      );
    } else {
      this.confirm("Erase the whole save? This cannot be undone.", "Erase the save", () => {
        commit(this, createNewSave());
        setNav(this, null);
        this.view = "root";
        this.draw();
      });
    }
  }

  private root(save: ReturnType<typeof readSave>, width: number, height: number): void {
    const arrival = showLark(save, "arrival");
    if (arrival.text) {
      commit(this, arrival.save);
    }
    let y = 190;
    if (save.run) {
      button(this, width / 2 + 90, y, 420, 52, save.run.status === "active" ? "Continue" : "Continue\nSee how the run ended.", () => {
        this.scene.start(save.run?.status === "active" ? SCENE_KEYS.map : SCENE_KEYS.summary);
      });
      y += 70;
    }
    button(this, width / 2 + 90, y, 420, 52, "New run", () => {
      if (readSave(this).run) {
        this.view = "confirm-new";
        this.draw();
        return;
      }
      this.scene.start(SCENE_KEYS.search);
    });
    y += 64;
    button(this, width / 2 + 90, y, 420, 48, "Settings", () => {
      this.view = "settings";
      this.draw();
    });
    y += 58;
    button(this, width / 2 + 90, y, 420, 48, "How to play", () => {
      this.view = "help";
      this.draw();
    });
    y += 58;
    button(this, width / 2 + 90, y, 420, 48, "Credits", () => {
      this.view = "credits";
      this.draw();
    });
    instruction(this, "Choose what to do. Esc steps back from a page.", height - 28);
  }

  private settingsPanel(): void {
    const settings = readSettings();
    this.add.image(640, 400, "panel").setDisplaySize(820, 520);
    this.add
      .text(640, 180, "Settings", { fontFamily: theme.displayFont, fontSize: "36px", color: "#f3c56b", stroke: "#1c140c", strokeThickness: 4 })
      .setOrigin(0.5);
    this.add
      .text(640, 220, "No sounds are in this build yet. The volumes are saved for later.", {
        fontFamily: theme.uiFont,
        fontSize: "15px",
        color: theme.ink,
        stroke: "#1c140c",
        strokeThickness: 2,
      })
      .setOrigin(0.5);
    const row = (label: string, y: number, onClick: () => void): void => {
      button(this, 640, y, 640, 46, label, onClick);
    };
    row(`Master volume ${Math.round(settings.master * 100)}`, 270, () => this.patch({ master: cycle(settings.master) }));
    row(`SFX volume ${Math.round(settings.sfx * 100)}`, 324, () => this.patch({ sfx: cycle(settings.sfx) }));
    row(`Animation speed: ${settings.speed}`, 378, () => this.patch({ speed: settings.speed === "fast" ? "normal" : "fast" }));
    row(`Show hints: ${settings.showHints ? "on" : "off"}`, 432, () => this.patch({ showHints: !settings.showHints }));
    row("Reset save", 500, () => {
      this.view = "confirm-reset";
      this.draw();
    });
    button(this, 640, 580, 200, 44, "Back", () => {
      this.view = "root";
      this.draw();
    });
  }

  private page(title: string, body: string): void {
    this.add.image(640, 400, "panel").setDisplaySize(860, 480);
    this.add
      .text(640, 190, title, { fontFamily: theme.displayFont, fontSize: "36px", color: "#f3c56b", stroke: "#1c140c", strokeThickness: 4 })
      .setOrigin(0.5);
    this.add
      .text(640, 250, body, {
        fontFamily: theme.uiFont,
        fontSize: "18px",
        color: theme.ink,
        stroke: "#1c140c",
        strokeThickness: 2,
        align: "center",
        wordWrap: { width: 760 },
      })
      .setOrigin(0.5, 0);
    button(this, 640, 590, 200, 44, "Back", () => {
      this.view = "root";
      this.draw();
    });
  }

  private confirm(text: string, yes: string, onYes: () => void): void {
    this.add.image(640, 380, "panel").setDisplaySize(760, 280).setInteractive();
    this.add
      .text(640, 320, text, {
        fontFamily: theme.uiFont,
        fontSize: "18px",
        color: theme.ink,
        stroke: "#1c140c",
        strokeThickness: 2,
        align: "center",
        wordWrap: { width: 680 },
      })
      .setOrigin(0.5);
    button(this, 500, 450, 280, 52, yes, onYes);
    button(this, 800, 450, 180, 52, "Cancel", () => {
      this.view = "root";
      this.draw();
    });
  }

  private patch(partial: Partial<GameSettings>): void {
    writeSettings({ ...readSettings(), ...partial });
    this.draw();
  }
}

function cycle(value: number): number {
  if (value >= 1) return 0.5;
  if (value >= 0.5) return 0;
  return 1;
}
