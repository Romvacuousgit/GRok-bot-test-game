import Phaser from "phaser";
import { cardInfo } from "../../data";
import type { BattleEvent, CardSnap, SaveData, SideId } from "../../sim";
import { drawMonster } from "../art";
import { addTopBar, paintNight } from "../hud";
import { SCENE_KEYS } from "../sceneKeys";
import { commit, readNav, readSave, setNav } from "../session";
import { theme } from "../theme";
import { button } from "../ui";

interface Actor {
  card: CardSnap;
  side: SideId;
  root: Phaser.GameObjects.Container;
  art: Phaser.GameObjects.Graphics;
  stats: Phaser.GameObjects.Text;
  fill: Phaser.GameObjects.Rectangle;
  glow: Phaser.GameObjects.Rectangle;
}

interface View {
  walk: Record<SideId, (CardSnap | null)[]>;
  gy: Record<SideId, CardSnap[]>;
}

export class BattleScene extends Phaser.Scene {
  private fast = false;

  constructor() {
    super(SCENE_KEYS.battle);
  }

  create(): void {
    const nav = readNav(this);
    if (!nav || nav.kind !== "battle") {
      this.scene.start(SCENE_KEYS.map);
      return;
    }
    paintNight(this);
    addTopBar(this, readSave(this));
    const outcome = nav.outcome;
    const view = emptyView();
    const actors = new Map<string, Actor>();
    const logLines: string[] = [];
    let cursor = 0;
    let finished = false;
    let wrapped = false;
    const logText = this.add.text(24, 560, "", { fontFamily: theme.uiFont, fontSize: "15px", color: theme.ink, wordWrap: { width: 900 } });
    const gyText = this.add.text(24, 500, "", { fontFamily: theme.uiFont, fontSize: "14px", color: theme.muted, wordWrap: { width: 1230 } });

    const say = (line: string): void => {
      logLines.push(line);
      logText.setText(logLines.slice(-4).join("\n"));
    };

    const render = (animate: boolean): void => {
      const seen = new Set<string>();
      (["A", "B"] as const).forEach((side) => {
        view.walk[side].forEach((card, slot) => {
          if (!card) return;
          seen.add(card.instanceId);
          const actor = ensure(card, side);
          actor.stats.setText(`${actor.card.attack} atk  ${actor.card.health}/${actor.card.maxHealth}`);
          actor.fill.width = 84 * (actor.card.maxHealth === 0 ? 0 : actor.card.health / actor.card.maxHealth);
          actor.glow.setVisible(slot === 0 && card.health > 0);
          const x = side === "A" ? 560 - slot * 120 : 740 + slot * 120;
          const y = side === "A" ? 400 : 230;
          if (animate) this.tweens.add({ targets: actor.root, x, y, duration: this.fast ? 60 : 180 });
          else actor.root.setPosition(x, y);
          actor.root.setAlpha(card.health <= 0 ? 0.35 : 1);
        });
      });
      for (const [id, actor] of actors) {
        if (!seen.has(id)) {
          this.tweens.add({
            targets: actor.root,
            alpha: 0,
            y: actor.root.y + 30,
            duration: 280,
            onComplete: () => actor.root.destroy(),
          });
          actors.delete(id);
        }
      }
      gyText.setText(`Graveyard A: ${names(view.gy.A)}    Graveyard B: ${names(view.gy.B)}`);
    };

    const ensure = (card: CardSnap, side: SideId): Actor => {
      const existing = actors.get(card.instanceId);
      if (existing) {
        existing.card = card;
        return existing;
      }
      const glow = this.add.rectangle(0, 96, 96, 4, 0xe0a24a);
      const art = this.add.graphics();
      drawMonster(art, card.cardId);
      art.setScale(0.7);
      const name = this.add.text(0, 46, cardInfo(card.cardId).name, { fontFamily: theme.uiFont, fontSize: "13px", color: theme.ink, align: "center", wordWrap: { width: 108 } }).setOrigin(0.5);
      const stats = this.add.text(0, 66, "", { fontFamily: theme.uiFont, fontSize: "13px", color: theme.ink }).setOrigin(0.5);
      const back = this.add.rectangle(-42, 82, 84, 6, 0x3a2420).setOrigin(0, 0.5);
      const fill = this.add.rectangle(-42, 82, 84, 6, side === "A" ? 0x6ea86a : 0xc45a4a).setOrigin(0, 0.5);
      const root = this.add.container(640, 320, [glow, art, name, stats, back, fill]);
      this.tweens.add({ targets: art, y: 4, duration: 800, yoyo: true, repeat: -1 });
      const actor = { card, side, root, art, stats, fill, glow };
      actors.set(card.instanceId, actor);
      return actor;
    };

    const popup = (id: string, text: string): void => {
      const actor = actors.get(id);
      if (!actor) return;
      const pop = this.add.text(actor.root.x, actor.root.y - 40, text, { fontFamily: theme.uiFont, fontSize: "22px", color: "#f3ead7" }).setOrigin(0.5);
      this.tweens.add({ targets: pop, y: pop.y - 28, alpha: 0, duration: 500, onComplete: () => pop.destroy() });
      this.tweens.add({ targets: actor.root, x: actor.root.x + (actor.side === "A" ? 8 : -8), duration: 40, yoyo: true });
    };

    const apply = (event: BattleEvent): void => {
      if (event.type === "start") {
        view.walk.A = event.sideA.walk.map((card) => (card ? { ...card } : null));
        view.walk.B = event.sideB.walk.map((card) => (card ? { ...card } : null));
        view.gy.A = event.sideA.graveyard.map((card) => ({ ...card }));
        view.gy.B = event.sideB.graveyard.map((card) => ({ ...card }));
        say("The walk steps up.");
      } else if (event.type === "swap") {
        const row = view.walk[event.side];
        const from = row[event.fromSlot] ?? null;
        row[event.fromSlot] = row[event.toSlot] ?? null;
        row[event.toSlot] = from;
      } else if (event.type === "compact") {
        view.walk[event.side] = event.walkInstanceIds.map((id) => findCard(view, id));
        say(`Side ${event.side} steps up.`);
      } else if (event.type === "hit") {
        const card = findCard(view, event.targetId);
        if (card) card.health = event.remainingHealth;
        popup(event.targetId, `-${event.damage}`);
        const source = actors.get(event.sourceId);
        if (source) {
          const lunge = source.side === "A" ? 36 : -36;
          this.tweens.add({ targets: source.root, x: source.root.x + lunge, duration: 90, yoyo: true });
        }
        say(`${cardInfo(findCard(view, event.sourceId)?.cardId ?? "").name || "A creature"} deals ${event.damage}.`);
      } else if (event.type === "statChange") {
        const card = findCard(view, event.instanceId);
        if (card) {
          if (event.attack !== undefined) card.attack = event.attack;
          if (event.health !== undefined) card.health = event.health;
          if (event.maxHealth !== undefined) card.maxHealth = event.maxHealth;
        }
      } else if (event.type === "sentToGraveyard") {
        const card = takeFromWalk(view, event.side, event.instanceId);
        if (card) view.gy[event.side].push(card);
        say(`${cardInfo(event.cardId).name} slides into the Graveyard.`);
      } else if (event.type === "revive") {
        const pile = view.gy[event.side];
        const index = pile.findIndex((card) => card.instanceId === event.instanceId);
        const card = index >= 0 ? pile.splice(index, 1)[0] : takeFromWalk(view, event.side, event.instanceId);
        if (card) {
          card.health = event.health;
          if (event.toSlot >= 0) view.walk[event.side][event.toSlot] = card;
        }
        say(`${cardInfo(event.cardId).name} returns at ${event.health} health.`);
      } else if (event.type === "consumeGraveyard") {
        const pile = view.gy[event.side];
        const index = pile.findIndex((card) => card.instanceId === event.instanceId);
        if (index >= 0) pile.splice(index, 1);
      } else if (event.type === "clash") {
        const frontA = view.walk.A[0];
        const frontB = view.walk.B[0];
        if (frontA) frontA.attack = event.atkA;
        if (frontB) frontB.attack = event.atkB;
        say(`Exchange ${event.exchange}. Fronts deal ${event.atkA} and ${event.atkB}.`);
      } else if (event.type === "faint") say(`${cardInfo(event.cardId).name} faints.`);
      else if (event.type === "trick" || event.type === "ability") say(event.text);
      else if (event.type === "becomeFront") say("A new Front steps in.");
      else if (event.type === "stall") say(`Exchange ${event.exchange}. Nothing happens.`);
      else if (event.type === "end") say(event.result === "draw" ? "Draw. The climb ends." : `Side ${event.result} wins.`);
      render(event.type === "compact" || event.type === "swap");
    };

    const step = (): void => {
      const event = outcome.log[cursor];
      if (!event) {
        finish();
        return;
      }
      cursor += 1;
      apply(event);
      if (event.type === "end") finish();
    };

    const finish = (): void => {
      if (wrapped) return;
      wrapped = true;
      finished = true;
      while (cursor < outcome.log.length) {
        const event = outcome.log[cursor];
        if (!event) break;
        cursor += 1;
        apply(event);
      }
      button(this, 1080, 660, 220, 48, "Continue", () => {
        const pending = this.registry.get("pending") as SaveData | undefined;
        if (nav.draft && pending) {
          setNav(this, { kind: "draft", nodeId: nav.nodeId, cardIds: nav.draft, relic: nav.relic, pending });
          this.scene.start(SCENE_KEYS.choice);
          return;
        }
        if (pending && pending.run && pending.run.status !== "active") {
          commit(this, pending);
        }
        this.scene.start(readSave(this).run?.status === "active" ? SCENE_KEYS.map : SCENE_KEYS.summary);
      });
    };

    button(this, 620, 660, 140, 44, "Faster", () => {
      this.fast = !this.fast;
    });
    button(this, 800, 660, 140, 44, "Skip", () => finish());
    this.time.addEvent({
      delay: 480,
      loop: true,
      callback: () => {
        if (finished) return;
        step();
        if (this.fast && !finished) step();
      },
    });
  }
}

function emptyView(): View {
  return { walk: { A: [null, null, null, null], B: [null, null, null, null] }, gy: { A: [], B: [] } };
}

function names(cards: CardSnap[]): string {
  return cards.length === 0 ? "empty" : cards.map((card) => cardInfo(card.cardId).name).join(", ");
}

function findCard(view: View, id: string | null): CardSnap | null {
  if (!id) return null;
  for (const side of ["A", "B"] as const) {
    for (const card of view.walk[side]) if (card?.instanceId === id) return card;
    const buried = view.gy[side].find((card) => card.instanceId === id);
    if (buried) return buried;
  }
  return null;
}

function takeFromWalk(view: View, side: SideId, id: string): CardSnap | null {
  const row = view.walk[side];
  const slot = row.findIndex((card) => card?.instanceId === id);
  if (slot < 0) return null;
  const card = row[slot] ?? null;
  row[slot] = null;
  return card;
}
