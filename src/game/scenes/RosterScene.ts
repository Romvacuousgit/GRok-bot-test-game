import Phaser from "phaser";
import { cardInfo } from "../../data";
import { startClimb } from "../../flow/climb";
import { attachItem, claimColdStorage, showLark } from "../../flow/play";
import { fightStats, type MonsterInstance } from "../../sim";
import { SCENE_KEYS } from "../sceneKeys";
import { commit, readSave } from "../session";
import { theme } from "../theme";
import { button, chip, fillBackground, heading } from "../ui";

export class RosterScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.roster);
  }

  create(): void {
    fillBackground(this, "bg-roster");
    let save = claimColdStorage(readSave(this));
    commit(this, save);
    const bag = new Set<string>();
    const walk: (string | null)[] = [null, null, null, null];
    let selected: string | null = null;
    let itemId: string | null = null;
    let trickId: string | null = save.tricks[0]?.instanceId ?? null;
    let message = "Click creatures to pack up to 6. Then set the Walk: front fights first.";

    const draw = (): void => {
      this.children.removeAll(true);
      fillBackground(this, "bg-roster");
      save = readSave(this);
      heading(this, "Night Gate", message);
      save.collection.forEach((monster, index) => {
        const column = index % 2;
        const row = Math.floor(index / 2);
        const info = cardInfo(monster.cardId);
        const stats = fightStats(monster, save.items);
        const item = save.items.find((entry) => entry.instanceId === monster.attachedItemId);
        const inBag = bag.has(monster.instanceId);
        chip(
          this,
          180 + column * 170,
          150 + row * 78,
          156,
          68,
          `${info.name}\n${stats.attack}/${stats.health}${item ? `\n${cardInfo(item.cardId).name}` : ""}${inBag ? "\nIn bag" : ""}`,
          inBag ? theme.sideA : theme.panel,
          () => {
            if (itemId) {
              commit(this, attachItem(save, monster.instanceId, itemId));
              itemId = null;
              message = `${cardInfo(save.items.find((entry) => entry.instanceId === monster.attachedItemId)?.cardId ?? "").name || "Item"} attached.`;
              draw();
              return;
            }
            if (inBag) {
              bag.delete(monster.instanceId);
              for (let slot = 0; slot < 4; slot += 1) {
                if (walk[slot] === monster.instanceId) {
                  walk[slot] = null;
                }
              }
            } else if (bag.size < 6) {
              bag.add(monster.instanceId);
            } else {
              message = "The night bag holds 6. Remove one first.";
            }
            draw();
          },
          selected === monster.instanceId,
          monster.cardId,
        );
      });

      this.add.text(560, 120, "Bag", { fontFamily: theme.uiFont, fontSize: "16px", color: theme.muted });
      const bagMonsters = save.collection.filter((monster) => bag.has(monster.instanceId));
      bagMonsters.forEach((monster, index) => {
        chip(this, 640, 160 + index * 62, 200, 54, bagLabel(monster, save.items), theme.sideA, () => {
          selected = monster.instanceId;
          message = `${cardInfo(monster.cardId).name} selected. Click a Walk slot.`;
          draw();
        }, selected === monster.instanceId, monster.cardId);
      });

      this.add.text(880, 118, "Walk", { fontFamily: theme.uiFont, fontSize: "16px", color: theme.muted }).setOrigin(0, 0);
      walk.forEach((id, slot) => {
        const monster = save.collection.find((entry) => entry.instanceId === id);
        chip(
          this,
          980,
          160 + slot * 70,
          200,
          60,
          monster ? `${slot === 0 ? "Front" : `Slot ${slot}`}\n${bagLabel(monster, save.items)}` : `${slot === 0 ? "Front" : `Slot ${slot}`}\nEmpty`,
          theme.panel,
          () => {
            if (selected && bag.has(selected)) {
              for (let other = 0; other < 4; other += 1) {
                if (walk[other] === selected) {
                  walk[other] = null;
                }
              }
              walk[slot] = selected;
            } else {
              walk[slot] = null;
            }
            draw();
          },
          selected === id,
          monster?.cardId,
        );
      });

      save.items.forEach((item, index) => {
        const info = cardInfo(item.cardId);
        chip(this, 220 + index * 200, 560, 190, 56, `${info.name}\n${info.text}`, itemId === item.instanceId ? theme.amber : theme.panel, () => {
          itemId = item.instanceId;
          message = `${info.name}: ${info.text} Click a creature.`;
          draw();
        }, itemId === item.instanceId, item.cardId);
      });
      save.tricks.forEach((trick, index) => {
        const info = cardInfo(trick.cardId);
        const on = trickId === trick.instanceId;
        chip(this, 700 + index * 200, 560, 180, 56, `${on ? "Equipped" : "Trick"}\n${info.name}`, on ? theme.amber : theme.panel, () => {
          trickId = on ? null : trick.instanceId;
          message = on ? "Trick removed." : `${info.name}: ${info.text} It fires once, on the next fight.`;
          draw();
        }, false, trick.cardId);
      });

      button(this, 280, 660, 220, 44, "Back", () => this.scene.start(SCENE_KEYS.menu));
      button(this, 980, 660, 320, 44, "Open the gate", () => {
        const next = startClimb(readSave(this), {
          seed: newRunSeed(),
          bagIds: [...bag],
          walk,
          trickId,
        });
        const noted = showLark(next, "gate");
        commit(this, noted.save);
        this.scene.start(SCENE_KEYS.map);
      });
    };
    draw();
  }
}

function bagLabel(monster: MonsterInstance, items: Parameters<typeof fightStats>[1]): string {
  const stats = fightStats(monster, items);
  return `${cardInfo(monster.cardId).name} ${stats.attack}/${stats.health}`;
}

function newRunSeed(): number {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return bytes[0] ?? 1;
}
