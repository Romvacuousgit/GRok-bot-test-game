import Phaser from "phaser";
import { cardInfo } from "../../data";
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
import { resolveClimbFight } from "../../flow/climb";
import type { SaveData } from "../../sim";
import { addTopBar, paintNight } from "../hud";
import { SCENE_KEYS } from "../sceneKeys";
import { commit, readNav, readSave, setNav, type Nav } from "../session";
import { theme } from "../theme";
import { button } from "../ui";

export class ChoiceScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.choice);
  }

  create(): void {
    const nav = readNav(this);
    if (!nav || nav.kind === "battle" || nav.kind === "walk") {
      this.scene.start(SCENE_KEYS.map);
      return;
    }
    paintNight(this);
    const save = nav.kind === "draft" ? nav.pending : readSave(this);
    addTopBar(this, save);
    const rows = rowsFor(save, nav);
    this.add.text(48, 58, rows.title, { fontFamily: theme.displayFont, fontSize: "28px", color: theme.ink });
    if (rows.flavor) {
      this.add.text(48, 96, rows.flavor, { fontFamily: theme.uiFont, fontSize: "16px", color: theme.muted, wordWrap: { width: 1100 } });
    }
    rows.options.forEach((option, index) => {
      button(this, 640, 170 + index * 72, 1000, 64, `${option.label}\n${option.detail}`, () => this.pick(nav, option.id), option.disabled);
    });
  }

  private pick(nav: Exclude<Nav, { kind: "battle" } | { kind: "walk" }>, optionId: string): void {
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
      if (optionId === "train" || optionId === "back" || optionId.startsWith("train:")) {
        setNav(this, { ...nav, phase: optionId === "back" ? "" : optionId === "train" ? "train" : optionId });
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
      const settled = resolveClimbFight(base, nav.nodeId, "c2_a");
      if (settled.outcome.result !== "A") commit(this, settled.save);
      else this.registry.set("pending", settled.save);
      setNav(this, { kind: "battle", nodeId: nav.nodeId, outcome: settled.outcome, draft: settled.draft, relic: settled.relic });
      this.scene.start(SCENE_KEYS.battle);
      return;
    }
    const applied = applyClimbEvent(save, nav.nodeId, optionId);
    commit(this, "fight" in applied ? applied.save : applied);
    this.scene.start(SCENE_KEYS.map);
  }
}

function rowsFor(save: SaveData, nav: Exclude<Nav, { kind: "battle" } | { kind: "walk" }>): { title: string; flavor: string | null; options: { id: string; label: string; detail: string; disabled?: string }[] } {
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
