import Phaser from "phaser";
import { cardInfo } from "../../data";
import { dismissRun, showLark } from "../../flow/play";
import { SCENE_KEYS } from "../sceneKeys";
import { commit, readSave } from "../session";
import { theme } from "../theme";
import { instruction } from "../hud";
import { button, fillBackground, heading } from "../ui";

export class SummaryScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.summary);
  }

  create(): void {
    fillBackground(this, "bg-summary");
    if (this.textures.exists("lark")) {
      this.add.image(1100, 430, "lark").setDisplaySize(200, 260);
    }
    let save = readSave(this);
    const run = save.run;
    if (!run || run.status === "active") {
      this.scene.start(run ? SCENE_KEYS.map : SCENE_KEYS.menu);
      return;
    }
    const lineId = run.status === "won" ? (run.graveyard.length + run.released.length === 0 ? "win_empty" : "win_gy") : "loss";
    const noted = showLark(save, lineId);
    save = noted.save;
    commit(this, save);
    const quiet = [...run.graveyard, ...run.released].map((monster) => cardInfo(monster.cardId).name);
    const home = run.bag.map((monster) => cardInfo(monster.cardId).name);
    heading(this, run.status === "won" ? "The street is quiet" : "Called home", noted.text ?? "");
    instruction(this, "Read who came home, then return.", 688);
    this.add
      .text(48, 140, `Tokens ${save.tokens}. Earned this run: ${run.tokensEarnedThisRun}.\n\nHome, in the collection:\n${home.join(", ") || "None."}\n\nIn the quiet, waiting:\n${quiet.join(", ") || "None."}`, {
        fontFamily: theme.uiFont,
        fontSize: "20px",
        color: theme.ink,
        wordWrap: { width: 1100 },
      })
      .setOrigin(0, 0);
    button(this, 320, 640, 280, 52, "Return", () => {
      commit(this, dismissRun(readSave(this)));
      this.scene.start(SCENE_KEYS.menu);
    });
  }
}
