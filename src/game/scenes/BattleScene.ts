import Phaser from "phaser";
import { settleCombat } from "../../flow/field";
import { describedCard, type Fighter } from "../../sim/combat";
import { applyCombat } from "../../sim/combat";
import { addTopBar, instruction, paintNight } from "../hud";
import { SCENE_KEYS } from "../sceneKeys";
import { commit, readNav, readSave, setNav } from "../session";
import { theme } from "../theme";
import { animScale } from "../settings";
import { button } from "../ui";

export class BattleScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.battle);
  }

  create(): void {
    const nav = readNav(this);
    if (!nav || nav.kind !== "combat") {
      this.scene.start(SCENE_KEYS.map);
      return;
    }
    let state = nav.state;
    let selected: string | null = null;
    let settled = false;
    let seenLog = state.log.length;

    const draw = (): void => {
      this.children.removeAll(true);
      paintNight(this, "bg-battle");
      addTopBar(this, readSave(this));
      instruction(this, "Play cards, then click an enemy to attack. End turn when done.", 78);
      this.add.circle(70, 150, 28, 0xe8a23a).setStrokeStyle(4, 0x1c140c);
      this.add
        .text(70, 150, String(state.energy), { fontFamily: theme.displayFont, fontSize: "28px", color: "#1c140c" })
        .setOrigin(0.5);
      this.add
        .text(70, 188, "Energy", { fontFamily: theme.uiFont, fontSize: "14px", color: theme.ink, stroke: "#1c140c", strokeThickness: 3 })
        .setOrigin(0.5);
      pile(160, 160, "Draw", state.draw.length);
      pile(1120, 160, "Discard", state.discard.length);
      state.allies.forEach((ally, index) => placeFighter(ally, 180 + index * 150, 340, false));
      state.enemies.forEach((enemy, index) => placeFighter(enemy, 760 + index * 160, 300, true));
      const latest = state.log.slice(-3).join("\n");
      this.add.image(420, 500, "plaque").setDisplaySize(700, 70);
      this.add
        .text(420, 500, latest, {
          fontFamily: theme.uiFont,
          fontSize: "15px",
          color: theme.ink,
          stroke: "#1c140c",
          strokeThickness: 2,
          align: "center",
          wordWrap: { width: 660 },
        })
        .setOrigin(0.5);
      fanHand();
      if (state.result === "ongoing") {
        button(this, 1160, 560, 180, 52, "End turn", () => {
          state = applyCombat(state, { type: "end" });
          selected = null;
          popNew();
          draw();
        });
      } else if (!settled) {
        button(this, 1160, 560, 180, 52, "Continue", () => finish());
      }
      popNew();
    };

    const pile = (x: number, y: number, label: string, count: number): void => {
      this.add.image(x, y, "frame-monster").setDisplaySize(70, 96);
      this.add
        .text(x, y, `${label}\n${count}`, {
          fontFamily: theme.uiFont,
          fontSize: "14px",
          color: theme.ink,
          stroke: "#1c140c",
          strokeThickness: 3,
          align: "center",
        })
        .setOrigin(0.5);
    };

    const placeFighter = (fighter: Fighter, x: number, y: number, enemy: boolean): void => {
      const dead = fighter.hp <= 0;
      if (this.textures.exists(fighter.cardId)) {
        const art = this.add.image(x, y, fighter.cardId).setDisplaySize(110, 120);
        if (enemy) art.setFlipX(true);
        if (dead) art.setAlpha(0.35);
        else this.tweens.add({ targets: art, y: y - 6, duration: 900 * animScale(), yoyo: true, repeat: -1 });
      }
      this.add
        .text(x, y + 78, fighter.name, {
          fontFamily: theme.displayFont,
          fontSize: "16px",
          color: theme.ink,
          stroke: "#1c140c",
          strokeThickness: 3,
        })
        .setOrigin(0.5);
      this.add
        .text(x, y + 100, `${fighter.hp}/${fighter.maxHp}  Block ${fighter.block}`, {
          fontFamily: theme.uiFont,
          fontSize: "14px",
          color: theme.ink,
          stroke: "#1c140c",
          strokeThickness: 3,
        })
        .setOrigin(0.5);
      if (enemy && !dead) {
        const intent = state.intents[fighter.id];
        if (intent) {
          const icon = intent.kind === "attack" ? "icon-claw" : intent.kind === "block" ? "icon-heart" : intent.kind === "buff" ? "icon-coin" : "icon-event";
          this.add.image(x, y - 78, "plaque").setDisplaySize(150, 36);
          if (this.textures.exists(icon)) this.add.image(x - 52, y - 78, icon).setDisplaySize(22, 22);
          this.add
            .text(x + 8, y - 78, intent.label, {
              fontFamily: theme.uiFont,
              fontSize: "13px",
              color: "#1c140c",
            })
            .setOrigin(0.5);
        }
        const hit = this.add.circle(x, y, 60, 0xf3c56b, selected ? 0.18 : 0.01).setInteractive({ useHandCursor: true });
        hit.on("pointerover", () => hit.setAlpha(0.45));
        hit.on("pointerout", () => hit.setAlpha(selected ? 0.18 : 0.01));
        hit.on("pointerup", () => {
          if (!selected) return;
          const card = state.hand.find((entry) => entry.instanceId === selected);
          if (!card || describedCard(card).target === "none") return;
          state = applyCombat(state, { type: "play", cardId: selected, targetId: fighter.id });
          selected = null;
          draw();
        });
      }
    };

    const fanHand = (): void => {
      const mid = (state.hand.length - 1) / 2;
      state.hand.forEach((card, index) => {
        const info = describedCard(card);
        const x = 640 + (index - mid) * 120;
        const y = selected === card.instanceId ? 560 : 600;
        const root = this.add.container(x, y);
        const frame = this.add.image(0, 0, info.target === "none" ? "frame-item" : "frame-trick").setDisplaySize(110, 150);
        const owner = state.allies.find((ally) => ally.id === card.ownerId);
        root.add(frame);
        if (owner && this.textures.exists(owner.cardId)) {
          root.add(this.add.image(0, -28, owner.cardId).setDisplaySize(48, 52));
        }
        root.add(
          this.add
            .text(0, 8, info.name, { fontFamily: theme.displayFont, fontSize: "14px", color: "#1c140c", align: "center", wordWrap: { width: 96 } })
            .setOrigin(0.5),
        );
        root.add(
          this.add
            .text(0, 36, info.text, { fontFamily: theme.uiFont, fontSize: "11px", color: "#1c140c", align: "center", wordWrap: { width: 96 } })
            .setOrigin(0.5, 0),
        );
        root.add(
          this.add
            .text(-40, -60, String(info.cost), { fontFamily: theme.displayFont, fontSize: "18px", color: "#1c140c" })
            .setOrigin(0.5),
        );
        frame.setInteractive({ useHandCursor: true });
        frame.on("pointerover", () => root.setY(y - 16));
        frame.on("pointerout", () => root.setY(y));
        frame.on("pointerup", () => {
          if (info.target === "none") {
            state = applyCombat(state, { type: "play", cardId: card.instanceId, targetId: null });
            selected = null;
            draw();
            return;
          }
          selected = card.instanceId;
          draw();
        });
      });
    };

    const popNew = (): void => {
      const fresh = state.log.slice(seenLog);
      seenLog = state.log.length;
      fresh.forEach((line, index) => {
        const match = line.match(/deals (\d+)/);
        const amount = match ? Number(match[1]) : 0;
        if (!amount) return;
        const pop = this.add
          .text(640, 240 - index * 18, `-${amount}`, {
            fontFamily: theme.displayFont,
            fontSize: "32px",
            color: "#ffd27a",
            stroke: "#1c140c",
            strokeThickness: 5,
          })
          .setOrigin(0.5)
          .setDepth(20);
        this.tweens.add({ targets: pop, y: pop.y - 30, alpha: 0, duration: 700 * animScale(), onComplete: () => pop.destroy() });
      });
    };

    const finish = (): void => {
      if (settled) return;
      settled = true;
      const result = settleCombat(readSave(this), nav.nodeId, state);
      if (result.draft) {
        this.registry.set("pending", result.save);
        setNav(this, { kind: "draft", nodeId: nav.nodeId, cardIds: result.draft, relic: result.relic, pending: result.save });
        this.scene.start(SCENE_KEYS.choice);
        return;
      }
      commit(this, result.save);
      this.scene.start(result.save.run?.status === "active" ? SCENE_KEYS.map : SCENE_KEYS.summary);
    };

    draw();
    if (state.result !== "ongoing") {
      finish();
    }
  }
}
