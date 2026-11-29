import Phaser from "phaser";
import { createStubBattleInput } from "../../data";
import { resolveBattle, type BattleEvent, type BattleLog, type CardInstance, type SideId } from "../../sim";
import { SCENE_KEYS } from "../sceneKeys";
import { theme } from "../theme";
import { addButton, fillBackground } from "../ui";

type Slot = {
  name: string;
  body: Phaser.GameObjects.Rectangle;
  hpText: Phaser.GameObjects.Text;
};

const STEP_MS = 420;

export class BattleScene extends Phaser.Scene {
  private log: BattleLog | null = null;
  private readonly slots = new Map<string, Slot>();
  private cursor = 0;
  private status: Phaser.GameObjects.Text | null = null;
  private stepTimer: Phaser.Time.TimerEvent | null = null;

  constructor() {
    super(SCENE_KEYS.battle);
  }

  create(): void {
    this.slots.clear();
    this.cursor = 0;
    this.stepTimer = null;

    fillBackground(this);
    const input = createStubBattleInput();
    const log = resolveBattle(input.sideA, input.sideB, input.seed);
    this.log = log;

    const { width, height } = this.scale;
    this.add
      .text(width / 2, 42, "Battle", {
        fontFamily: theme.displayFont,
        fontSize: "42px",
        color: theme.ink,
      })
      .setOrigin(0.5);
    this.add
      .text(width / 2, 84, `Seed ${log.seed}. Placeholder resolver.`, {
        fontFamily: theme.uiFont,
        fontSize: "18px",
        color: theme.muted,
      })
      .setOrigin(0.5);

    this.addLabel("Side B", 128);
    this.addLabel("Side A", 372);
    this.drawSide("B", input.sideB.cards, 210);
    this.drawSide("A", input.sideA.cards, 454);

    this.status = this.add
      .text(width / 2, 590, "Replaying the log.", {
        fontFamily: theme.uiFont,
        fontSize: "20px",
        color: theme.ink,
        align: "center",
        wordWrap: { width: 960 },
      })
      .setOrigin(0.5);

    addButton(this, width / 2 - 140, height - 52, "Replay", () => {
      this.scene.restart();
    });
    addButton(this, width / 2 + 140, height - 52, "Map", () => {
      this.scene.start(SCENE_KEYS.map);
    });

    this.stepTimer = this.time.addEvent({
      delay: STEP_MS,
      loop: true,
      callback: () => {
        this.playNext();
      },
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.stepTimer?.remove(false);
      this.stepTimer = null;
    });
  }

  private addLabel(label: string, y: number): void {
    this.add
      .text(this.scale.width / 2, y, label, {
        fontFamily: theme.uiFont,
        fontSize: "16px",
        color: theme.muted,
      })
      .setOrigin(0.5);
  }

  private drawSide(side: SideId, cards: readonly CardInstance[], y: number): void {
    const fill = side === "A" ? theme.sideA : theme.sideB;
    cards.forEach((card, index) => {
      const x = 295 + index * 230;
      const body = this.add.rectangle(x, y, 180, 112, fill).setStrokeStyle(2, theme.stroke);
      this.add
        .text(x, y - 22, card.name, {
          fontFamily: theme.uiFont,
          fontSize: "18px",
          color: theme.ink,
        })
        .setOrigin(0.5);
      const hpText = this.add
        .text(x, y + 18, String(card.health), {
          fontFamily: theme.uiFont,
          fontSize: "28px",
          color: theme.ink,
        })
        .setOrigin(0.5);
      this.slots.set(slotKey(side, index), { name: card.name, body, hpText });
    });
  }

  private playNext(): void {
    const log = this.log;
    if (!log) {
      return;
    }
    const event = log.events[this.cursor];
    if (!event) {
      this.stepTimer?.remove(false);
      this.stepTimer = null;
      return;
    }
    this.cursor += 1;
    this.apply(event);
    if (event.type === "battleEnd") {
      this.stepTimer?.remove(false);
      this.stepTimer = null;
    }
  }

  private apply(event: BattleEvent): void {
    this.status?.setText(describe(event, this.slots));
    if (event.type === "strike") {
      const slot = this.slots.get(slotKey(event.attackerSide, event.attackerIndex));
      if (!slot) {
        return;
      }
      slot.body.setStrokeStyle(4, theme.flash);
      this.time.delayedCall(160, () => {
        if (slot.body.active) {
          slot.body.setStrokeStyle(2, theme.stroke);
        }
      });
      return;
    }
    if (event.type === "damage") {
      this.slots.get(slotKey(event.side, event.index))?.hpText.setText(String(event.remainingHealth));
      return;
    }
    if (event.type === "faint") {
      const slot = this.slots.get(slotKey(event.side, event.index));
      if (!slot) {
        return;
      }
      slot.body.setAlpha(0.28);
      slot.hpText.setText("0");
    }
  }
}

function slotKey(side: SideId, index: number): string {
  return `${side}:${index}`;
}

function describe(event: BattleEvent, slots: ReadonlyMap<string, Slot>): string {
  switch (event.type) {
    case "battleStart":
      return `Battle start. Seed ${event.seed}.`;
    case "strike":
      return `${slotName(slots, event.attackerSide, event.attackerIndex)} strikes ${slotName(slots, event.targetSide, event.targetIndex)} for ${event.damage}.`;
    case "damage":
      return `Side ${event.side} has ${event.remainingHealth} health on card ${event.index + 1}.`;
    case "faint":
      return `${slotName(slots, event.side, event.index)} faints.`;
    case "battleEnd": {
      const outcome = event.winner === "draw" ? "Draw" : `Side ${event.winner} wins`;
      const limit = event.roundLimitReached ? " Round limit reached." : "";
      return `${outcome}.${limit} Stub log finished.`;
    }
    default: {
      const neverEvent: never = event;
      return neverEvent;
    }
  }
}

function slotName(slots: ReadonlyMap<string, Slot>, side: SideId, index: number): string {
  return slots.get(slotKey(side, index))?.name ?? `Side ${side}`;
}
