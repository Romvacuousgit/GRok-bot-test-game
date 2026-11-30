import Phaser from "phaser";
import { cardInfo, encounterById } from "../../data";
import { climbEncounter, fightRoom, hpOf, livingBag, resolveClimbFight } from "../../flow/climb";
import { assignWalk, calledHome, fieldBlock } from "../../flow/play";
import { fightStats } from "../../sim";
import { addTooltip, addTopBar, instruction, monsterCard, paintNight, tipForMonster } from "../hud";
import { SCENE_KEYS } from "../sceneKeys";
import { commit, readNav, readSave, setNav } from "../session";
import { theme } from "../theme";
import { button } from "../ui";

export class WalkScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.walk);
  }

  create(): void {
    const nav = readNav(this);
    if (!nav || nav.kind !== "walk") {
      this.scene.start(SCENE_KEYS.map);
      return;
    }
    const initial = readSave(this);
    if (!initial.run) {
      this.scene.start(SCENE_KEYS.menu);
      return;
    }
    const walk = [...initial.run.walk];
    let selected: string | null = null;
    const room = fightRoom(initial, nav.nodeId);

    const draw = (): void => {
      this.children.removeAll(true);
      paintNight(this, "bg-battle");
      const save = readSave(this);
      const run = save.run;
      if (!run) return;
      addTopBar(this, save);
      const tips = addTooltip(this);
      this.add.text(48, 56, "Before the fight", {
        fontFamily: theme.displayFont,
        fontSize: "32px",
        color: theme.ink,
        stroke: "#1c140c",
        strokeThickness: 4,
      });
      instruction(this, "Arrange your Walk: front fights first.", 96);
      this.add.text(48, 124, `Enemy: ${room.lines.join("  ")}`, {
        fontFamily: theme.uiFont,
        fontSize: "16px",
        color: theme.ink,
        stroke: "#1c140c",
        strokeThickness: 3,
      });
      this.add
        .text(300, 168, "Your Walk", {
          fontFamily: theme.displayFont,
          fontSize: "22px",
          color: theme.ink,
          stroke: "#1c140c",
          strokeThickness: 3,
        })
        .setOrigin(0.5);
      this.add
        .text(980, 168, "Enemy Walk", {
          fontFamily: theme.displayFont,
          fontSize: "22px",
          color: theme.ink,
          stroke: "#1c140c",
          strokeThickness: 3,
        })
        .setOrigin(0.5);
      walk.forEach((id, slot) => {
        const monster = run.bag.find((entry) => entry.instanceId === id);
        const x = 80 + slot * 150;
        if (!monster) {
          this.add.image(x, 250, "plaque").setDisplaySize(132, 90);
          this.add
            .text(x, 250, slot === 0 ? "Front\nEmpty" : `Slot ${slot}\nEmpty`, {
              fontFamily: theme.uiFont,
              fontSize: "14px",
              color: theme.ink,
              align: "center",
              stroke: "#1c140c",
              strokeThickness: 2,
            })
            .setOrigin(0.5);
          const hit = this.add.rectangle(x, 250, 132, 90, 0x000000, 0.001).setInteractive({ useHandCursor: true });
          hit.on("pointerup", () => place(slot));
          return;
        }
        const card = monsterCard(this, x, 270, monster, save.items, () => place(slot));
        card.setScale(0.86);
      });
      const encounter = climbEncounter(save, nav.nodeId);
      const enemy = enemySlots(encounter);
      enemy.forEach((slot, index) => {
        const x = 820 + index * 110;
        if (!slot) return;
        const artCard = monsterCard(
          this,
          x,
          270,
          { instanceId: `enc-${index}`, cardId: slot.cardId, attack: slot.attack, health: slot.health, trainCount: 0, fusionGeneration: 0 },
          [],
        );
        artCard.setScale(0.78);
      });
      this.add.text(48, 430, "Click a bag creature, then a Walk slot. The left slot is the Front.", {
        fontFamily: theme.uiFont,
        fontSize: "16px",
        color: theme.ink,
        stroke: "#1c140c",
        strokeThickness: 3,
      });
      livingBag(save).forEach((monster, index) => {
        const x = 90 + index * 150;
        const selectedNow = selected === monster.instanceId;
        const chip = this.add.image(x, 510, "plaque").setDisplaySize(140, 64).setInteractive({ useHandCursor: true });
        if (selectedNow) chip.setTint(0xffd27a);
        if (this.textures.exists(monster.cardId)) this.add.image(x - 46, 510, monster.cardId).setDisplaySize(36, 40);
        this.add.text(x + 16, 510, `${cardInfo(monster.cardId).name}\n${hpOf(monster, save.items)}/${fightStats(monster, save.items).health}`, {
          fontFamily: theme.uiFont,
          fontSize: "13px",
          color: theme.ink,
          stroke: "#1c140c",
          strokeThickness: 2,
          align: "center",
        }).setOrigin(0.5);
        chip.on("pointerup", () => {
          selected = monster.instanceId;
          draw();
        });
        chip.on("pointerover", () => tips.show(x, 500, tipForMonster(monster, save.items)));
        chip.on("pointerout", () => tips.hide());
      });
      const block = fieldBlock(save);
      if (block) {
        button(this, 640, 620, 520, 56, `Called home\n${block}`, () => {
          commit(this, calledHome(readSave(this)));
          this.scene.start(SCENE_KEYS.summary);
        });
      } else {
        button(this, 640, 640, 280, 56, "Fight", () => {
          let next = assignWalk(readSave(this), walk);
          const settled = resolveClimbFight(next, nav.nodeId);
          commit(this, settled.outcome.result === "A" ? next : settled.save);
          if (settled.outcome.result !== "A") {
            setNav(this, { kind: "battle", nodeId: nav.nodeId, outcome: settled.outcome, draft: null, relic: null });
            this.scene.start(SCENE_KEYS.battle);
            return;
          }
          setNav(this, { kind: "battle", nodeId: nav.nodeId, outcome: settled.outcome, draft: settled.draft, relic: settled.relic });
          this.registry.set("pending", settled.save);
          this.scene.start(SCENE_KEYS.battle);
        });
      }
    };

    const place = (slot: number): void => {
      if (!selected) {
        walk[slot] = null;
      } else {
        for (let other = 0; other < 4; other += 1) {
          if (walk[other] === selected) walk[other] = null;
        }
        walk[slot] = selected;
      }
      draw();
    };
    draw();
  }
}

function enemySlots(encounterId: string): ({ cardId: string; attack: number; health: number } | null)[] {
  return encounterById(encounterId).slots;
}
