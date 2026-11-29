import Phaser from "phaser";
import { cardInfo } from "../../data";
import {
  acceptDraft,
  applyEvent,
  applyKiosk,
  declineStray,
  eventView,
  kioskView,
  markEventSeen,
  playBattle,
  showLark,
  strayOffers,
  takeStray,
  type Prompt,
} from "../../flow/play";
import { SCENE_KEYS } from "../sceneKeys";
import { commit, readNav, readSave, setNav, type Nav } from "../session";
import { button, fillBackground, heading } from "../ui";

export class ChoiceScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.choice);
  }

  create(): void {
    const nav = readNav(this);
    if (!nav || (nav.kind !== "event" && nav.kind !== "kiosk" && nav.kind !== "stray" && nav.kind !== "draft")) {
      this.scene.start(SCENE_KEYS.map);
      return;
    }
    fillBackground(this);
    const save = nav.kind === "draft" ? nav.pending : readSave(this);
    const prompt = promptFor(save, nav);
    heading(this, prompt.title, prompt.flavor ?? "");
    prompt.options.forEach((option, index) => {
      const y = 150 + index * 68;
      button(this, 640, y, 980, 60, `${option.label}\n${option.detail}`, () => this.pick(nav, option.id), option.disabled);
    });
  }

  private pick(nav: Nav, optionId: string): void {
    if (nav.kind === "draft") {
      commit(this, acceptDraft(nav.pending, nav.nodeId, optionId));
      this.scene.start(SCENE_KEYS.map);
      return;
    }
    if (nav.kind === "event") {
      if (optionId === "buff" || optionId === "return" || optionId === "back" || (optionId === "take" && bagFull(readSave(this)))) {
        const phase = optionId === "back" ? "" : optionId === "take" ? "take" : optionId;
        setNav(this, { ...nav, phase });
        this.scene.restart();
        return;
      }
      if (optionId === "fight") {
        const save = markEventSeen(readSave(this), nav.nodeId);
        commit(this, save);
        const outcome = playBattle(save, nav.nodeId, "c2_a");
        setNav(this, { kind: "battle", nodeId: nav.nodeId, reward: "event", outcome });
        this.scene.start(SCENE_KEYS.battle);
        return;
      }
      commit(this, applyEvent(readSave(this), nav.nodeId, optionId));
      this.scene.start(SCENE_KEYS.map);
      return;
    }
    if (nav.kind === "kiosk") {
      if (optionId === "claim" || optionId === "enrich" || optionId === "back" || optionId.startsWith("enrich:")) {
        const phase = optionId === "back" ? "" : optionId;
        setNav(this, { ...nav, phase });
        this.scene.restart();
        return;
      }
      commit(this, applyKiosk(readSave(this), nav.nodeId, optionId));
      this.scene.start(SCENE_KEYS.map);
      return;
    }
    if (nav.kind === "stray") {
      if (optionId === "decline") {
        commit(this, declineStray(readSave(this), nav.nodeId));
        this.scene.start(SCENE_KEYS.map);
        return;
      }
      if (optionId === "back") {
        setNav(this, { ...nav, phase: "", pendingCardId: undefined });
        this.scene.restart();
        return;
      }
      if (optionId.startsWith("release:")) {
        const cardId = nav.pendingCardId;
        if (!cardId) {
          return;
        }
        let save = takeStray(readSave(this), nav.nodeId, cardId, optionId.slice("release:".length));
        save = showLark(save, "stray").save;
        commit(this, save);
        this.scene.start(SCENE_KEYS.map);
        return;
      }
      const save = readSave(this);
      if ((save.run?.bag.length ?? 0) >= 8) {
        setNav(this, { ...nav, phase: "release", pendingCardId: optionId });
        this.scene.restart();
        return;
      }
      let next = takeStray(save, nav.nodeId, optionId);
      next = showLark(next, "stray").save;
      commit(this, next);
      this.scene.start(SCENE_KEYS.map);
    }
  }
}

function bagFull(save: ReturnType<typeof readSave>): boolean {
  return (save.run?.bag.length ?? 0) >= 8;
}

function promptFor(save: ReturnType<typeof readSave>, nav: Nav): Prompt {
  if (nav.kind === "event") {
    return eventView(save, nav.nodeId, nav.phase);
  }
  if (nav.kind === "kiosk") {
    return kioskView(save, nav.phase);
  }
  if (nav.kind === "draft") {
    return {
      title: "Draft",
      flavor: nav.note,
      options: nav.cardIds.map((cardId) => {
        const card = cardInfo(cardId);
        const stats = card.type === "monster" ? `${card.attack}/${card.health}. ` : "";
        const place = card.type === "monster" ? "Add it to the bag." : card.type === "item" ? "Add it to your items." : "Add it to your tricks.";
        return { id: cardId, label: card.name, detail: `${place} ${stats}${card.text}` };
      }),
    };
  }
  if (nav.kind === "stray" && nav.phase === "release" && nav.pendingCardId) {
    const run = save.run;
    const bodies = [...(run?.bag ?? []), ...(run?.graveyard ?? [])];
    return {
      title: "The bag is full.",
      flavor: "Release one creature for the rest of this run, or decline the stray. A released creature still comes home afterward.",
      options: [
        ...bodies.map((monster) => ({
          id: `release:${monster.instanceId}`,
          label: `Release ${cardInfo(monster.cardId).name}.`,
          detail: "It leaves the bag or Graveyard now. Then the stray joins the bag. Gain 1 token.",
        })),
        { id: "decline", label: "Decline the stray.", detail: "No creature. No token." },
        { id: "back", label: "Back.", detail: "Choose a different stray." },
      ],
    };
  }
  const offers = nav.kind === "stray" ? strayOffers(save, nav.nodeId) : [];
  const full = bagFull(save);
  return {
    title: "A stray followed.",
    flavor: null,
    options: [
      ...offers.map((cardId) => {
        const card = cardInfo(cardId);
        return {
          id: cardId,
          label: `Take ${card.name}.`,
          detail: `Add ${card.name} ${card.attack}/${card.health} to the bag. ${card.text} Gain 1 token.${full ? " The bag is full, so you must release one first." : ""}`,
        };
      }),
      ...(full ? [{ id: "decline", label: "Decline the stray.", detail: "No creature. No token." }] : []),
    ],
  };
}
