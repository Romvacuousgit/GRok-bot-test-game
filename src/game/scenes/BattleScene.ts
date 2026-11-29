import Phaser from "phaser";
import { cardInfo } from "../../data";
import { settleBattle } from "../../flow/play";
import type { BattleEvent, CardSnap, SideId } from "../../sim";
import { SCENE_KEYS } from "../sceneKeys";
import { commit, readNav, readSave, setNav } from "../session";
import { theme } from "../theme";
import { button, fillBackground } from "../ui";

interface Actor {
  card: CardSnap;
  side: SideId;
  root: Phaser.GameObjects.Container;
  body: Phaser.GameObjects.Rectangle;
  stats: Phaser.GameObjects.Text;
}

interface View {
  walk: Record<SideId, (CardSnap | null)[]>;
  gy: Record<SideId, CardSnap[]>;
}

export class BattleScene extends Phaser.Scene {
  private fast = false;
  private timer: Phaser.Time.TimerEvent | null = null;

  constructor() {
    super(SCENE_KEYS.battle);
  }

  create(): void {
    const nav = readNav(this);
    if (!nav || nav.kind !== "battle") {
      this.scene.start(SCENE_KEYS.map);
      return;
    }
    fillBackground(this);
    const outcome = nav.outcome;
    const view = emptyView();
    const actors = new Map<string, Actor>();
    let cursor = 0;
    let finished = false;
    let wrapped = false;
    const status = this.add
      .text(640, 560, "The fight begins.", {
        fontFamily: theme.uiFont,
        fontSize: "18px",
        color: theme.ink,
        align: "center",
        wordWrap: { width: 980 },
      })
      .setOrigin(0.5);
    this.add.text(48, 200, "Side B", { fontFamily: theme.uiFont, fontSize: "16px", color: theme.muted }).setOrigin(0, 0.5);
    this.add.text(48, 390, "Side A", { fontFamily: theme.uiFont, fontSize: "16px", color: theme.muted }).setOrigin(0, 0.5);
    const gyText = this.add.text(48, 490, "", {
      fontFamily: theme.uiFont,
      fontSize: "15px",
      color: theme.ink,
      wordWrap: { width: 1180 },
    });

    const render = (animate: boolean): void => {
      const seen = new Set<string>();
      (["A", "B"] as const).forEach((side) => {
        view.walk[side].forEach((card, slot) => {
          if (!card) {
            return;
          }
          seen.add(card.instanceId);
          const actor = ensure(card, side);
          actor.stats.setText(`${actor.card.attack}/${actor.card.health}`);
          move(actor, walkX(side, slot), side === "A" ? 390 : 200, animate);
          actor.root.setAlpha(card.health <= 0 ? 0.35 : 1);
        });
      });
      for (const [id, actor] of actors) {
        if (!seen.has(id)) {
          actor.root.destroy();
          actors.delete(id);
        }
      }
      gyText.setText(
        `Graveyard A, top last\n${names(view.gy.A)}\n\nGraveyard B, top last\n${names(view.gy.B)}`,
      );
    };

    const ensure = (card: CardSnap, side: SideId): Actor => {
      const existing = actors.get(card.instanceId);
      if (existing) {
        existing.card = card;
        return existing;
      }
      const body = this.add.rectangle(0, 0, 108, 78, side === "A" ? theme.sideA : theme.sideB).setStrokeStyle(2, theme.stroke);
      const title = this.add
        .text(0, -16, cardInfo(card.cardId).name, {
          fontFamily: theme.uiFont,
          fontSize: "13px",
          color: theme.ink,
          align: "center",
          wordWrap: { width: 100 },
        })
        .setOrigin(0.5);
      const stats = this.add
        .text(0, 18, `${card.attack}/${card.health}`, { fontFamily: theme.uiFont, fontSize: "18px", color: theme.ink })
        .setOrigin(0.5);
      const root = this.add.container(640, 360, [body, title, stats]);
      const actor = { card, side, root, body, stats };
      actors.set(card.instanceId, actor);
      return actor;
    };

    const apply = (event: BattleEvent): void => {
      if (event.type === "start") {
        view.walk.A = event.sideA.walk;
        view.walk.B = event.sideB.walk;
        view.gy.A = event.sideA.graveyard;
        view.gy.B = event.sideB.graveyard;
        status.setText(`Seed ${event.seed}.`);
      } else if (event.type === "swap") {
        const row = view.walk[event.side];
        const from = row[event.fromSlot] ?? null;
        row[event.fromSlot] = row[event.toSlot] ?? null;
        row[event.toSlot] = from;
        status.setText(`Side ${event.side} swaps slot ${event.fromSlot} with slot ${event.toSlot}.`);
      } else if (event.type === "compact") {
        view.walk[event.side] = event.walkInstanceIds.map((id) => findCard(view, event.side, id));
        status.setText(`Side ${event.side} steps up.`);
      } else if (event.type === "hit") {
        const card = findById(view, event.targetId);
        if (card) {
          card.health = event.remainingHealth;
        }
        const actor = actors.get(event.targetId);
        actor?.body.setFillStyle(0x8d2f2f);
        this.time.delayedCall(120, () => {
          if (actor?.body.active) {
            actor.body.setFillStyle(actor.side === "A" ? theme.sideA : theme.sideB);
          }
        });
        status.setText(`${cardInfo(actors.get(event.sourceId)?.card.cardId ?? "").name || "A creature"} deals ${event.damage}. ${event.remainingHealth} health left.`);
      } else if (event.type === "statChange") {
        const card = findById(view, event.instanceId);
        if (card) {
          if (event.attack !== undefined) {
            card.attack = event.attack;
          }
          if (event.health !== undefined) {
            card.health = event.health;
          }
          if (event.maxHealth !== undefined) {
            card.maxHealth = event.maxHealth;
          }
        }
      } else if (event.type === "sentToGraveyard") {
        const card = takeFromWalk(view, event.side, event.instanceId);
        if (card) {
          view.gy[event.side].push(card);
        }
        status.setText(`${cardInfo(event.cardId).name} goes to the Graveyard.`);
      } else if (event.type === "revive") {
        const pool = event.toSlot < 0 ? view.gy[event.side] : view.gy[event.side];
        const index = pool.findIndex((card) => card.instanceId === event.instanceId);
        const fromGy = index >= 0 ? pool.splice(index, 1)[0] : takeFromWalk(view, event.side, event.instanceId);
        if (fromGy) {
          fromGy.health = event.health;
          if (event.toSlot >= 0) {
            view.walk[event.side][event.toSlot] = fromGy;
          }
        }
        status.setText(`${cardInfo(event.cardId).name} revives at ${event.health}.`);
      } else if (event.type === "consumeGraveyard") {
        const pile = view.gy[event.side];
        const index = pile.findIndex((card) => card.instanceId === event.instanceId);
        if (index >= 0) {
          pile.splice(index, 1);
        }
        status.setText(`${cardInfo(event.consumedCardId).name} leaves the Graveyard.`);
      } else if (event.type === "clash") {
        const frontA = view.walk.A[0];
        const frontB = view.walk.B[0];
        if (frontA) {
          frontA.attack = event.atkA;
        }
        if (frontB) {
          frontB.attack = event.atkB;
        }
        status.setText(
          `Exchange ${event.exchange}. Side A ${event.skipA ? "deals 0" : `deals ${event.atkA}`}. Side B ${event.skipB ? "deals 0" : `deals ${event.atkB}`}.`,
        );
      } else if (event.type === "faint") {
        status.setText(`${cardInfo(event.cardId).name} faints.`);
      } else if (event.type === "trick" || event.type === "ability") {
        status.setText(event.text);
      } else if (event.type === "becomeFront") {
        status.setText(`${cardInfo(actors.get(event.instanceId)?.card.cardId ?? "").name || "The Front"} becomes the Front.`);
      } else if (event.type === "stall") {
        status.setText(`Exchange ${event.exchange}. Nothing happens.`);
      } else if (event.type === "end") {
        finished = true;
        status.setText(event.result === "draw" ? "Draw." : `Side ${event.result} wins.`);
      }
      render(event.type === "compact" || event.type === "swap" || event.type === "becomeFront");
    };

    const step = (): void => {
      const event = outcome.log[cursor];
      if (!event) {
        finish();
        return;
      }
      cursor += 1;
      apply(event);
      if (event.type === "end") {
        finish();
      }
    };

    const finish = (): void => {
      if (wrapped) {
        return;
      }
      wrapped = true;
      if (this.timer) {
        this.timer.remove(false);
        this.timer = null;
      }
      finished = true;
      while (cursor < outcome.log.length) {
        const event = outcome.log[cursor];
        if (!event) {
          break;
        }
        cursor += 1;
        apply(event);
      }
      button(this, 980, 660, 220, 48, "Continue", () => {
        const settled = settleBattle(readSave(this), nav.nodeId, outcome, nav.reward);
        if (settled.draft) {
          setNav(this, {
            kind: "draft",
            nodeId: nav.nodeId,
            cardIds: settled.draft,
            note: `Choose 1 of 3. You gained ${nav.reward === "elite" ? 4 : 2} tokens.`,
            pending: settled.save,
          });
          this.scene.start(SCENE_KEYS.choice);
          return;
        }
        const next = settled.save;
        commit(this, next);
        this.scene.start(next.run?.status === "active" ? SCENE_KEYS.map : SCENE_KEYS.summary);
      });
    };

    button(this, 430, 660, 140, 44, "Faster", () => {
      this.fast = !this.fast;
    });
    button(this, 620, 660, 140, 44, "Skip", () => finish());

    this.timer = this.time.addEvent({
      delay: 460,
      loop: true,
      callback: () => {
        if (finished) {
          return;
        }
        step();
        if (this.fast && !finished) {
          step();
        }
      },
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.timer?.remove(false));
  }
}

function emptyView(): View {
  return {
    walk: { A: [null, null, null, null], B: [null, null, null, null] },
    gy: { A: [], B: [] },
  };
}

function walkX(side: SideId, slot: number): number {
  return side === "A" ? 500 - slot * 112 : 780 + slot * 112;
}

function move(actor: Actor, x: number, y: number, animate: boolean): void {
  if (!animate) {
    actor.root.setPosition(x, y);
    return;
  }
  actor.root.scene.tweens.add({ targets: actor.root, x, y, duration: 180 });
}

function names(cards: CardSnap[]): string {
  if (cards.length === 0) {
    return "Empty";
  }
  return cards.map((card) => cardInfo(card.cardId).name).join(", ");
}

function findCard(view: View, side: SideId, id: string | null): CardSnap | null {
  if (!id) {
    return null;
  }
  return (
    view.walk[side].find((card) => card?.instanceId === id) ??
    view.gy[side].find((card) => card.instanceId === id) ??
    findById(view, id)
  );
}

function findById(view: View, id: string): CardSnap | null {
  for (const side of ["A", "B"] as const) {
    for (const card of view.walk[side]) {
      if (card?.instanceId === id) {
        return card;
      }
    }
    const buried = view.gy[side].find((card) => card.instanceId === id);
    if (buried) {
      return buried;
    }
  }
  return null;
}

function takeFromWalk(view: View, side: SideId, id: string): CardSnap | null {
  const row = view.walk[side];
  const slot = row.findIndex((card) => card?.instanceId === id);
  if (slot < 0) {
    return null;
  }
  const card = row[slot] ?? null;
  row[slot] = null;
  return card;
}
