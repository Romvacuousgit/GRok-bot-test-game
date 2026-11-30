import Phaser from "phaser";
import { cardInfo, encounterById } from "../../data";
import { climbEncounter, hpOf, livingBag } from "../../flow/climb";
import { beginCombat } from "../../flow/field";
import { assignWalk, calledHome, fieldBlock } from "../../flow/play";
import { actionsForSource } from "../../sim/actions";
import { hashSeed, intentFor, type Fighter } from "../../sim";
import { addTopBar, instruction, paintNight } from "../hud";
import { SCENE_KEYS } from "../sceneKeys";
import { commit, readNav, readSave, setNav } from "../session";
import { theme } from "../theme";
import { readSettings } from "../settings";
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
    const party = initial.run.walk.filter((id): id is string => id !== null).slice(0, 3);
    let note = "Click a creature to add or remove it. Three is the most.";

    const draw = (): void => {
      this.children.removeAll(true);
      paintNight(this, "bg-battle");
      const save = readSave(this);
      const run = save.run;
      if (!run) return;
      addTopBar(this, save);
      this.add.text(48, 56, "Before the fight", {
        fontFamily: theme.displayFont,
        fontSize: "32px",
        color: theme.ink,
        stroke: "#1c140c",
        strokeThickness: 4,
      });
      instruction(this, "Your creatures' cards make up your deck. Play cards, then click an enemy to target it.", 96);
      const encounterId = climbEncounter(save, nav.nodeId);
      const encounter = encounterById(encounterId);
      const enemies = encounter.slots.flatMap((slot) => (slot ? [slot] : [])).slice(0, 3);
      const deck = deckSize(save, party);
      this.add
        .text(48, 128, note, {
          fontFamily: theme.uiFont,
          fontSize: "16px",
          color: theme.ink,
          stroke: "#1c140c",
          strokeThickness: 3,
        })
        .setOrigin(0, 0);
      this.add
        .text(48, 156, "Your creatures", {
          fontFamily: theme.displayFont,
          fontSize: "22px",
          color: theme.ink,
          stroke: "#1c140c",
          strokeThickness: 3,
        })
        .setOrigin(0, 0);
      livingBag(save).forEach((monster, index) => {
        const info = cardInfo(monster.cardId);
        const inParty = party.includes(monster.instanceId);
        const x = 160 + (index % 3) * 210;
        const y = 250 + Math.floor(index / 3) * 120;
        const plaque = this.add.image(x, y, "plaque").setDisplaySize(190, 100).setInteractive({ useHandCursor: true });
        if (inParty) plaque.setTint(0xffd27a);
        if (this.textures.exists(monster.cardId)) this.add.image(x - 58, y, monster.cardId).setDisplaySize(40, 44);
        const cards = actionsForSource(monster.cardId)
          .map((action) => action.name)
          .join(", ");
        this.add
          .text(x + 16, y, `${info.name}\n${hpOf(monster, save.items)}/${info.health} HP\n${cards}`, {
            fontFamily: theme.uiFont,
            fontSize: "13px",
            color: theme.ink,
            stroke: "#1c140c",
            strokeThickness: 2,
            align: "center",
          })
          .setOrigin(0.5);
        plaque.on("pointerover", () => plaque.setTint(0xffe2a8));
        plaque.on("pointerout", () => {
          if (party.includes(monster.instanceId)) plaque.setTint(0xffd27a);
          else plaque.clearTint();
        });
        plaque.on("pointerup", () => {
          const at = party.indexOf(monster.instanceId);
          if (at >= 0) party.splice(at, 1);
          else if (party.length >= 3) {
            note = "Three creatures is the party limit. Remove one first.";
          } else {
            party.push(monster.instanceId);
            note = `${info.name} joins the party. Order does not matter.`;
          }
          draw();
        });
      });
      this.add
        .text(1080, 156, "Enemies", {
          fontFamily: theme.displayFont,
          fontSize: "22px",
          color: theme.ink,
          stroke: "#1c140c",
          strokeThickness: 3,
        })
        .setOrigin(0.5, 0);
      const combatSeed = hashSeed(run.seed, "combat", nav.nodeId);
      enemies.forEach((slot, index) => {
        const info = cardInfo(slot.cardId);
        const y = 230 + index * 100;
        if (this.textures.exists(slot.cardId)) this.add.image(980, y, slot.cardId).setDisplaySize(48, 52).setFlipX(true);
        const intent = intentFor(preview(slot.cardId, info.name, slot.health, slot.attack, index), 1, combatSeed);
        this.add
          .text(1020, y, `${info.name}\n${slot.health} HP\n${intent.label}`, {
            fontFamily: theme.uiFont,
            fontSize: "15px",
            color: theme.ink,
            stroke: "#1c140c",
            strokeThickness: 3,
          })
          .setOrigin(0, 0.5);
      });
      this.add
        .text(640, 520, `Deck: ${deck} cards. You will draw 5 and have 3 energy.`, {
          fontFamily: theme.uiFont,
          fontSize: "18px",
          color: theme.ink,
          stroke: "#1c140c",
          strokeThickness: 3,
        })
        .setOrigin(0.5);
      const block = fieldBlock(save);
      if (block) {
        button(this, 640, 620, 520, 56, `Called home\n${block}`, () => {
          commit(this, calledHome(readSave(this)));
          this.scene.start(SCENE_KEYS.summary);
        });
      } else {
        button(this, 640, 640, 280, 56, "Fight", () => {
          if (party.length === 0) {
            note = "Choose at least one creature.";
            draw();
            return;
          }
          const lineup: (string | null)[] = [party[0] ?? null, party[1] ?? null, party[2] ?? null, null];
          const next = assignWalk(readSave(this), lineup);
          commit(this, next);
          setNav(this, { kind: "combat", nodeId: nav.nodeId, state: beginCombat(next, nav.nodeId, undefined, readSettings().godMode) });
          this.scene.start(SCENE_KEYS.battle);
        });
      }
    };
    draw();
  }
}

function deckSize(save: ReturnType<typeof readSave>, party: string[]): number {
  const run = save.run;
  if (!run) return 0;
  let count = run.library.length;
  if (run.equippedTrickId && !run.trickSpent) count += 1;
  for (const id of party) {
    const monster = run.bag.find((entry) => entry.instanceId === id);
    if (!monster) continue;
    count += actionsForSource(monster.cardId).length;
    if (monster.attachedItemId) count += 1;
  }
  return count;
}

function preview(cardId: string, name: string, hp: number, attack: number, index: number): Fighter {
  return {
    id: `e${index}`,
    side: "B",
    cardId,
    name,
    hp,
    maxHp: hp,
    block: 0,
    strength: 0,
    weak: 0,
    vulnerable: 0,
    poison: 0,
    attack,
  };
}
