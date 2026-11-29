import Phaser from "phaser";
import { cardInfo } from "../../data";
import {
  assignWalk,
  calledHome,
  describeEncounter,
  encounterFor,
  fieldBlock,
  moveTo,
  playBattle,
  showLark,
} from "../../flow/play";
import { fightStats, type MonsterInstance } from "../../sim";
import { SCENE_KEYS } from "../sceneKeys";
import { commit, readNav, readSave, setNav, type RewardKind } from "../session";
import { theme } from "../theme";
import { button, chip, fillBackground, heading } from "../ui";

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
    const save = readSave(this);
    const run = save.run;
    if (!run || run.status !== "active") {
      this.scene.start(SCENE_KEYS.summary);
      return;
    }
    const walk = [...run.walk];
    let selected: string | null = null;
    const enemy = nav.editOnly ? [] : describeEncounter(encounterFor(save, nav.nodeId));
    let lark = "";
    if (!nav.editOnly && run.map.nodes.find((node) => node.id === nav.nodeId)?.type === "boss") {
      const noted = showLark(save, "boss");
      lark = noted.text ?? "";
      if (noted.text) {
        commit(this, noted.save);
      }
    }

    const draw = (): void => {
      this.children.removeAll(true);
      fillBackground(this);
      const latest = readSave(this);
      const active = latest.run;
      if (!active) {
        return;
      }
      heading(
        this,
        nav.editOnly ? "Set the Walk" : "Before the fight",
        nav.editOnly ? "Bag creatures in the Graveyard stay out." : `Enemy: ${enemy.join(", ") || "none"}. ${lark}`,
      );
      const grave = new Set(active.graveyard.map((monster) => monster.instanceId));
      active.bag.forEach((monster, index) => {
        const buried = grave.has(monster.instanceId);
        chip(
          this,
          200 + (index % 4) * 190,
          160 + Math.floor(index / 4) * 80,
          170,
          68,
          `${label(monster, latest.items)}${buried ? "\nIn the Graveyard" : ""}`,
          buried ? 0x2a2e38 : theme.sideA,
          buried
            ? undefined
            : () => {
                selected = monster.instanceId;
                draw();
              },
          selected === monster.instanceId,
        );
      });
      walk.forEach((id, slot) => {
        const monster = active.bag.find((entry) => entry.instanceId === id);
        chip(
          this,
          240 + slot * 220,
          430,
          190,
          72,
          monster ? `${slot === 0 ? "Front" : `Slot ${slot}`}\n${label(monster, latest.items)}` : `${slot === 0 ? "Front" : `Slot ${slot}`}\nEmpty`,
          theme.panel,
          () => {
            if (selected && !grave.has(selected)) {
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
        );
      });
      const block = fieldBlock(latest);
      const locked = !nav.editOnly && latest.run?.currentNodeId === nav.nodeId;
      if (!locked) {
        button(this, 280, 640, 200, 48, "Back", () => this.scene.start(SCENE_KEYS.map));
      }
      if (nav.editOnly) {
        button(this, 900, 640, 280, 48, "Save the Walk", () => {
          commit(this, assignWalk(readSave(this), walk));
          this.scene.start(SCENE_KEYS.map);
        });
      } else if (block) {
        button(this, 900, 640, 420, 56, `Called home\n${block}`, () => {
          commit(this, calledHome(readSave(this)));
          this.scene.start(SCENE_KEYS.summary);
        });
      } else {
        const empty = walk.every((id) => !id);
        button(this, 900, 640, 320, 56, empty ? "Fight\nThe Walk is empty. You field nobody." : "Fight", () => {
          let next = assignWalk(readSave(this), walk);
          if (next.run?.currentNodeId !== nav.nodeId) {
            next = moveTo(next, nav.nodeId);
          }
          const encounterId = encounterFor(next, nav.nodeId);
          const outcome = playBattle(next, nav.nodeId, encounterId);
          const kind = next.run?.map.nodes.find((node) => node.id === nav.nodeId)?.type;
          const reward: RewardKind = kind === "elite" ? "elite" : kind === "boss" ? "boss" : "fight";
          commit(this, next);
          setNav(this, { kind: "battle", nodeId: nav.nodeId, reward, outcome });
          this.scene.start(SCENE_KEYS.battle);
        });
      }
    };
    draw();
  }
}

function label(monster: MonsterInstance, items: Parameters<typeof fightStats>[1]): string {
  const stats = fightStats(monster, items);
  return `${cardInfo(monster.cardId).name} ${stats.attack}/${stats.health}`;
}
