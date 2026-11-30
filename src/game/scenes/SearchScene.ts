import Phaser from "phaser";
import { cardInfo } from "../../data";
import { showLark } from "../../flow/play";
import { POUND_SEARCHES, beginFromSearch, planPound, type PoundSpot } from "../../flow/search";
import { instruction } from "../hud";
import { SCENE_KEYS } from "../sceneKeys";
import { commit, readSave } from "../session";
import { theme } from "../theme";
import { button, fillBackground } from "../ui";

const SPOTS: { name: string; x: number; y: number }[] = [
  { name: "Kennel", x: 150, y: 310 },
  { name: "Kennel", x: 290, y: 310 },
  { name: "Kennel", x: 425, y: 310 },
  { name: "Crate", x: 620, y: 400 },
  { name: "Cage", x: 790, y: 340 },
  { name: "Cubby", x: 960, y: 210 },
  { name: "Shelf", x: 1140, y: 210 },
  { name: "Basket", x: 1005, y: 430 },
];

type SpotState = "closed" | "kept" | "returned";

export class SearchScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.search);
  }

  create(): void {
    const seed = newRunSeed();
    const plan = planPound(seed);
    const states: SpotState[] = plan.map(() => "closed");
    const monsters: string[] = [];
    const items: string[] = [];
    const tricks: string[] = [];
    let searchesLeft = POUND_SEARCHES;
    let pending: PoundSpot | null = null;
    let phase: "search" | "walk" = "search";
    const walk: (number | null)[] = [null, null, null, null];
    let selected: number | null = null;
    let itemPick: number | null = null;
    const attachments: { monsterIndex: number; itemIndex: number }[] = [];
    let message = "Search the Pound for creatures to take with you.";
    let busy = false;

    const draw = (): void => {
      this.children.removeAll(true);
      fillBackground(this, "bg-pound");
      if (this.textures.exists("lark")) {
        const portrait = this.add.image(70, 560, "lark").setDisplaySize(120, 156);
        this.tweens.add({ targets: portrait, y: 548, duration: 1400, yoyo: true, repeat: -1 });
      }
      this.add
        .text(160, 36, phase === "search" ? "Search the Pound" : "Set the Walk", {
          fontFamily: theme.displayFont,
          fontSize: "36px",
          color: "#f3c56b",
          stroke: "#1c140c",
          strokeThickness: 5,
        })
        .setOrigin(0, 0.5);
      instruction(
        this,
        phase === "search"
          ? `Search the Pound for creatures to take with you. ${searchesLeft} searches left.`
          : "Arrange your Walk: front fights first. Then open the gate.",
        78,
      );
      this.add
        .text(160, 112, message, {
          fontFamily: theme.uiFont,
          fontSize: "16px",
          color: theme.ink,
          stroke: "#1c140c",
          strokeThickness: 3,
          wordWrap: { width: 980 },
        })
        .setOrigin(0, 0);

      if (phase === "search") {
        drawSpots();
        drawKept();
        if (monsters.length >= 4) {
          button(this, 1040, 650, 280, 52, "Set the Walk", () => {
            phase = "walk";
            for (let slot = 0; slot < 4; slot += 1) {
              walk[slot] = slot < monsters.length ? slot : null;
            }
            message = "The left slot is the Front. It fights first.";
            draw();
          });
        }
      } else {
        drawWalk();
      }

      if (pending) {
        drawPending(pending);
      }
    };

    const drawSpots = (): void => {
      plan.forEach((spot, index) => {
        const place = SPOTS[index];
        if (!place) return;
        const state = states[index] ?? "closed";
        const glow = this.add.circle(place.x, place.y, 46, 0xf3c56b, state === "closed" ? 0.28 : 0.08);
        if (state === "closed" && !pending && searchesLeft > 0) {
          this.tweens.add({ targets: glow, alpha: 0.55, duration: 700, yoyo: true, repeat: -1 });
        }
        const marker = this.add.image(place.x, place.y, "plaque").setDisplaySize(120, 64);
        if (state !== "closed") marker.setAlpha(0.55);
        const found = state === "kept" ? spot.cardId : "";
        const label = state === "closed" ? place.name : state === "returned" ? "Empty" : cardInfo(found).name;
        this.add
          .text(place.x, place.y, label, {
            fontFamily: theme.uiFont,
            fontSize: "14px",
            color: theme.ink,
            stroke: "#1c140c",
            strokeThickness: 2,
            align: "center",
            wordWrap: { width: 100 },
          })
          .setOrigin(0.5);
        if (state === "closed" && !pending && searchesLeft > 0) {
          marker.setInteractive({ useHandCursor: true });
          marker.on("pointerover", () => {
            glow.setAlpha(0.9);
            marker.setTint(0xffe2a8);
          });
          marker.on("pointerout", () => {
            marker.clearTint();
          });
          marker.on("pointerup", () => {
            if (busy || pending || searchesLeft <= 0 || states[index] !== "closed") return;
            busy = true;
            searchesLeft -= 1;
            let finished = false;
            this.tweens.add({
              targets: [marker, glow],
              angle: 6,
              y: place.y - 8,
              duration: 80,
              yoyo: true,
              repeat: 1,
              onComplete: () => {
                if (finished) return;
                finished = true;
                busy = false;
                pending = spot;
                message = spot.choice
                  ? "This one asks you to keep it or put it back. The effect is on the buttons."
                  : "This one comes with you. Read it, then take it.";
                draw();
              },
            });
          });
        }
      });
    };

    const drawKept = (): void => {
      const lines = [
        ...monsters.map((id) => cardInfo(id).name),
        ...items.map((id) => cardInfo(id).name),
        ...tricks.map((id) => cardInfo(id).name),
      ];
      this.add
        .text(420, 600, lines.length ? `Found: ${lines.join(", ")}` : "Found: nothing yet.", {
          fontFamily: theme.uiFont,
          fontSize: "16px",
          color: theme.ink,
          stroke: "#1c140c",
          strokeThickness: 3,
          wordWrap: { width: 700 },
        })
        .setOrigin(0, 0.5);
    };

    const drawPending = (spot: PoundSpot): void => {
      const info = cardInfo(spot.cardId);
      this.add.image(640, 390, "panel").setDisplaySize(760, 280).setInteractive();
      if (this.textures.exists(spot.cardId)) {
        this.add.image(360, 390, spot.cardId).setDisplaySize(info.type === "monster" ? 140 : 90, info.type === "monster" ? 154 : 90);
      }
      const stats = info.type === "monster" ? `${info.attack} attack, ${info.health} health. ` : "";
      this.add
        .text(460, 300, info.name, {
          fontFamily: theme.displayFont,
          fontSize: "28px",
          color: "#f3c56b",
          stroke: "#1c140c",
          strokeThickness: 4,
        })
        .setOrigin(0, 0);
      this.add
        .text(460, 350, `${stats}${info.text}`, {
          fontFamily: theme.uiFont,
          fontSize: "16px",
          color: theme.ink,
          stroke: "#1c140c",
          strokeThickness: 2,
          wordWrap: { width: 480 },
        })
        .setOrigin(0, 0);
      const takeLabel =
        info.type === "monster"
          ? `Take it\n${info.name} joins the bag.`
          : info.type === "item"
            ? `Keep it\nAdd ${info.name} to your items.`
            : `Keep it\nEquip ${info.name} for the next fight.`;
      button(this, spot.choice ? 560 : 700, 500, 240, 64, takeLabel, () => {
        if (states[spot.index] !== "closed") return;
        states[spot.index] = "kept";
        if (info.type === "monster") monsters.push(spot.cardId);
        else if (info.type === "item") items.push(spot.cardId);
        else tricks.push(spot.cardId);
        pending = null;
        message =
          monsters.length >= 4
            ? "You have a bag. Search more, or set the Walk."
            : "It comes with you. Keep searching.";
        draw();
      });
      if (spot.choice) {
        button(this, 840, 500, 240, 64, "Put it back\nThis search is not spent.", () => {
          if (states[spot.index] !== "closed") return;
          searchesLeft += 1;
          states[spot.index] = "returned";
          pending = null;
          message = "Put back. That spot stays empty. The search is yours again.";
          draw();
        });
      }
    };

    const drawWalk = (): void => {
      monsters.forEach((cardId, index) => {
        const info = cardInfo(cardId);
        const x = 180 + (index % 4) * 160;
        const y = 200 + Math.floor(index / 4) * 90;
        const plaque = this.add.image(x, y, "plaque").setDisplaySize(146, 72).setInteractive({ useHandCursor: true });
        if (selected === index) plaque.setTint(0xffd27a);
        if (this.textures.exists(cardId)) this.add.image(x - 48, y, cardId).setDisplaySize(40, 44);
        const attached = attachments.find((link) => link.monsterIndex === index);
        const itemId = attached ? items[attached.itemIndex] : undefined;
        const itemName = itemId ? cardInfo(itemId).name : "";
        this.add
          .text(x + 16, y, `${info.name}\n${info.attack}/${info.health}${itemName ? `\n${itemName}` : ""}`, {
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
          if (selected === index) plaque.setTint(0xffd27a);
          else plaque.clearTint();
        });
        plaque.on("pointerup", () => {
          if (itemPick !== null) {
            attachments.splice(
              0,
              attachments.length,
              ...attachments.filter((link) => link.monsterIndex !== index && link.itemIndex !== itemPick),
              { monsterIndex: index, itemIndex: itemPick },
            );
            const item = cardInfo(items[itemPick] ?? "");
            message = `${item.name} attached. ${item.text}`;
            itemPick = null;
            draw();
            return;
          }
          selected = index;
          message = `${info.name} selected. Click a Walk slot. Front is the left slot.`;
          draw();
        });
      });
      walk.forEach((index, slot) => {
        const x = 220 + slot * 200;
        const cardId = index === null ? null : monsters[index];
        const plaque = this.add.image(x, 420, "plaque").setDisplaySize(170, 70).setInteractive({ useHandCursor: true });
        this.add
          .text(x, 420, cardId ? `${slot === 0 ? "Front" : `Slot ${slot}`}\n${cardInfo(cardId).name}` : `${slot === 0 ? "Front" : `Slot ${slot}`}\nEmpty`, {
            fontFamily: theme.uiFont,
            fontSize: "15px",
            color: theme.ink,
            stroke: "#1c140c",
            strokeThickness: 2,
            align: "center",
          })
          .setOrigin(0.5);
        plaque.on("pointerup", () => {
          if (selected === null) {
            walk[slot] = null;
          } else {
            for (let other = 0; other < 4; other += 1) {
              if (walk[other] === selected) walk[other] = null;
            }
            walk[slot] = selected;
          }
          draw();
        });
      });
      items.forEach((cardId, index) => {
        const info = cardInfo(cardId);
        const plaque = this.add.image(180 + index * 220, 520, "plaque").setDisplaySize(200, 56).setInteractive({ useHandCursor: true });
        if (itemPick === index) plaque.setTint(0xffd27a);
        this.add
          .text(180 + index * 220, 520, `${info.name}\n${info.text}`, {
            fontFamily: theme.uiFont,
            fontSize: "12px",
            color: theme.ink,
            stroke: "#1c140c",
            strokeThickness: 2,
            align: "center",
            wordWrap: { width: 180 },
          })
          .setOrigin(0.5);
        plaque.on("pointerup", () => {
          itemPick = index;
          message = `${info.name}: ${info.text} Click a creature to attach it.`;
          draw();
        });
      });
      if (tricks[0]) {
        const info = cardInfo(tricks[0]);
        this.add
          .text(980, 520, `Equipped\n${info.name}\n${info.text}`, {
            fontFamily: theme.uiFont,
            fontSize: "13px",
            color: theme.ink,
            stroke: "#1c140c",
            strokeThickness: 2,
            align: "center",
            wordWrap: { width: 240 },
          })
          .setOrigin(0.5);
      }
      button(this, 1040, 640, 300, 56, "Open the gate", () => {
        if (walk.every((slot) => slot === null)) {
          message = "Put at least one creature in the Walk. The left slot is the Front.";
          draw();
          return;
        }
        const next = beginFromSearch(readSave(this), {
          seed,
          monsters,
          items,
          tricks,
          walk,
          attachments,
        });
        const noted = showLark(next, "gate");
        commit(this, noted.save);
        this.scene.start(SCENE_KEYS.map);
      });
    };

    draw();
  }
}

function newRunSeed(): number {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return bytes[0] ?? 1;
}
