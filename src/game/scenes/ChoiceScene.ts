import Phaser from "phaser";
import { cardInfo } from "../../data";
import { actionById, actionText } from "../../sim/actions";
import {
  applyClimbEvent,
  applyRest,
  applyShop,
  climbEventView,
  livingBag,
  restTrainView,
  restView,
  shopOffers,
  takeDraft,
  takeTreasure,
  treasureReward,
} from "../../flow/climb";
import { beginCombat } from "../../flow/field";
import type { SaveData } from "../../sim";
import { addTopBar, instruction, offerCard, paintNight } from "../hud";
import { SCENE_KEYS } from "../sceneKeys";
import { commit, readNav, readSave, setNav, type Nav } from "../session";
import { theme } from "../theme";
import { readSettings } from "../settings";
import { button } from "../ui";

export class ChoiceScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.choice);
  }

  create(): void {
    const nav = readNav(this);
    if (!nav || nav.kind === "battle" || nav.kind === "walk" || nav.kind === "combat") {
      this.scene.start(nav?.kind === "combat" ? SCENE_KEYS.battle : SCENE_KEYS.map);
      return;
    }
    const backdrop =
      nav.kind === "rest" ? "bg-camp" : nav.kind === "shop" ? "bg-shop" : nav.kind === "treasure" ? "bg-treasure" : nav.kind === "event" ? "bg-event" : "bg-map";
    paintNight(this, backdrop);
    const save = nav.kind === "draft" ? nav.pending : readSave(this);
    addTopBar(this, save);
    const rows = rowsFor(save, nav);
    const help =
      nav.kind === "draft"
        ? "Choose a card to add, or skip."
        : nav.kind === "rest"
          ? "Heal the team, or train one creature."
          : nav.kind === "shop"
            ? "Buy a card, remove one, or leave."
            : nav.kind === "treasure"
              ? "Take what is in the chest."
              : "Read the effect, then choose.";
    this.add.text(nav.kind === "event" || nav.kind === "rest" ? 280 : 48, 56, rows.title, {
      fontFamily: theme.displayFont,
      fontSize: "36px",
      color: theme.ink,
      stroke: "#1c140c",
      strokeThickness: 5,
    });
    instruction(this, help, 688);
    if ((nav.kind === "event" || nav.kind === "rest") && this.textures.exists("lark")) {
      const portrait = this.add.image(140, 390, "lark").setDisplaySize(200, 260);
      this.tweens.add({ targets: portrait, y: 378, duration: 1400, yoyo: true, repeat: -1 });
    }
    if (rows.flavor) {
      this.add.text(nav.kind === "event" || nav.kind === "rest" ? 280 : 48, 108, rows.flavor, {
        fontFamily: theme.uiFont,
        fontSize: "16px",
        color: theme.ink,
        stroke: "#1c140c",
        strokeThickness: 3,
        wordWrap: { width: nav.kind === "draft" ? 1180 : 900 },
      });
    }
    if (nav.kind === "draft") {
      nav.cardIds.forEach((cardId, index) => {
        if (cardId.startsWith("act:")) {
          drawActionOffer(this, 250 + index * 250, 390, cardId, () => this.pick(nav, cardId));
        } else {
          offerCard(this, 250 + index * 250, 390, cardId, () => this.pick(nav, cardId));
        }
      });
      button(this, 1040, 390, 200, 72, "Skip the card", () => this.pick(nav, "skip"));
      return;
    }
    const shift = nav.kind === "event" || nav.kind === "rest";
    rows.options.forEach((option, index) => {
      const raw = option.id.includes(":") ? option.id.slice(option.id.indexOf(":") + 1) : option.id;
      const artId = this.textures.exists(raw) ? raw : null;
      const x = shift ? 780 : 690;
      const y = 168 + index * 70;
      const width = shift ? 700 : 820;
      button(this, x, y, width, 62, `${option.label}\n${option.detail}`, () => this.pick(nav, option.id), option.disabled);
      if (artId) this.add.image(x - width / 2 - 40, y, artId).setDisplaySize(44, 48);
    });
  }

  private pick(nav: Exclude<Nav, { kind: "battle" } | { kind: "walk" } | { kind: "combat" }>, optionId: string): void {
    const save = nav.kind === "draft" ? nav.pending : readSave(this);
    if (nav.kind === "draft") {
      commit(this, takeDraft(save, nav.nodeId, optionId === "skip" ? null : optionId));
      this.scene.start(SCENE_KEYS.map);
      return;
    }
    if (nav.kind === "treasure") {
      commit(this, takeTreasure(save, nav.nodeId));
      this.scene.start(SCENE_KEYS.map);
      return;
    }
    if (nav.kind === "rest") {
      if (optionId === "train" || optionId === "upgrade" || optionId === "back" || optionId.startsWith("train:")) {
        const phase = optionId === "back" ? "" : optionId === "train" ? "train" : optionId === "upgrade" ? "upgrade" : optionId;
        setNav(this, { ...nav, phase });
        this.scene.restart();
        return;
      }
      commit(this, applyRest(save, nav.nodeId, optionId));
      this.scene.start(SCENE_KEYS.map);
      return;
    }
    if (nav.kind === "shop") {
      if (optionId === "remove") {
        setNav(this, { ...nav, phase: "remove" });
        this.scene.restart();
        return;
      }
      if (optionId === "back") {
        setNav(this, { ...nav, phase: "" });
        this.scene.restart();
        return;
      }
      commit(this, applyShop(save, nav.nodeId, optionId));
      this.scene.start(SCENE_KEYS.map);
      return;
    }
    if (optionId === "buff" || optionId === "return" || optionId === "back") {
      setNav(this, { kind: "event", nodeId: nav.nodeId, phase: optionId === "back" ? "" : optionId });
      this.scene.restart();
      return;
    }
    if (optionId === "fight") {
      const marked = applyClimbEvent(save, nav.nodeId, "fight");
      const base = "fight" in marked ? marked.save : save;
      commit(this, base);
      setNav(this, { kind: "combat", nodeId: nav.nodeId, state: beginCombat(base, nav.nodeId, "c2_a", readSettings().godMode) });
      this.scene.start(SCENE_KEYS.battle);
      return;
    }
    const applied = applyClimbEvent(save, nav.nodeId, optionId);
    commit(this, "fight" in applied ? applied.save : applied);
    this.scene.start(SCENE_KEYS.map);
  }
}

function rowsFor(save: SaveData, nav: Exclude<Nav, { kind: "battle" } | { kind: "walk" } | { kind: "combat" }>): { title: string; flavor: string | null; options: { id: string; label: string; detail: string; disabled?: string }[] } {
  if (nav.kind === "draft") {
    const relic = nav.relic ? `Relic taken: ${cardInfo(nav.relic).name}. ${cardInfo(nav.relic).text}` : "Choose 1 of 3, or skip the card. The gold is already yours.";
    return {
      title: "Reward",
      flavor: relic,
      options: [
        ...nav.cardIds.map((cardId) => {
          const card = cardInfo(cardId);
          const place = card.type === "monster" ? "Add it to the bag." : card.type === "item" ? "Add it to your items." : "Add it to your tricks.";
          return { id: cardId, label: card.name, detail: `${place} ${card.type === "monster" ? `${card.attack}/${card.health}. ` : ""}${card.text}` };
        }),
        { id: "skip", label: "Skip the card.", detail: "Keep the gold. Take nothing else." },
      ],
    };
  }
  if (nav.kind === "treasure") {
    const reward = treasureReward(save, nav.nodeId);
    const item = cardInfo(reward.itemId);
    return {
      title: "Treasure",
      flavor: null,
      options: [{ id: "take", label: `Take ${reward.gold} gold and ${item.name}.`, detail: item.text }],
    };
  }
  if (nav.kind === "rest") {
    return nav.phase === "" ? restView(save) : restTrainView(save, nav.phase);
  }
  if (nav.kind === "shop") {
    if (nav.phase === "remove") {
      return {
        title: "Remove a creature.",
        flavor: "Pay 25 gold. It leaves the climb and goes home to the collection.",
        options: [
          ...livingBag(save).map((monster) => ({
            id: `remove:${monster.instanceId}`,
            label: `Remove ${cardInfo(monster.cardId).name} for 25 gold.`,
            detail: "It is back in the collection. It is not in the Graveyard.",
            ...((save.run?.gold ?? 0) < 25 ? { disabled: "Need 25 gold." } : {}),
          })),
          { id: "back", label: "Back.", detail: "Return to the shop." },
        ],
      };
    }
    const gold = save.run?.gold ?? 0;
    return {
      title: "Shop",
      flavor: `You have ${gold} gold. Leaving buys nothing.`,
      options: [
        ...shopOffers(save, nav.nodeId).map((offer) => ({
          id: offer.id,
          label: offer.label,
          detail: offer.detail,
          ...(gold < offer.price ? { disabled: `Need ${offer.price} gold.` } : {}),
        })),
        { id: "leave", label: "Leave the shop.", detail: "No purchase." },
      ],
    };
  }
  return climbEventView(save, nav.nodeId, nav.phase);
}

function drawActionOffer(scene: Phaser.Scene, x: number, y: number, cardId: string, onClick: () => void): void {
  const action = actionById(cardId.slice("act:".length));
  const root = scene.add.container(x, y);
  const frame = scene.add.image(0, 0, "frame-trick").setDisplaySize(210, 286);
  const name = scene.add
    .text(0, 10, action.name, { fontFamily: theme.displayFont, fontSize: "22px", color: "#1c140c", align: "center", wordWrap: { width: 170 } })
    .setOrigin(0.5);
  const body = scene.add
    .text(0, 70, `Cost ${action.cost}. ${actionText(action, false)}`, {
      fontFamily: theme.uiFont,
      fontSize: "16px",
      color: "#1c140c",
      align: "center",
      wordWrap: { width: 170 },
    })
    .setOrigin(0.5, 0);
  root.add([frame, name, body]);
  frame.setInteractive({ useHandCursor: true });
  frame.on("pointerover", () => root.setY(y - 10));
  frame.on("pointerout", () => root.setY(y));
  frame.on("pointerup", onClick);
}
