import Phaser from "phaser";
import { BattleScene } from "./scenes/BattleScene";
import { BootScene } from "./scenes/BootScene";
import { ChoiceScene } from "./scenes/ChoiceScene";
import { MapScene } from "./scenes/MapScene";
import { MenuScene } from "./scenes/MenuScene";
import { SearchScene } from "./scenes/SearchScene";
import { SummaryScene } from "./scenes/SummaryScene";
import { WalkScene } from "./scenes/WalkScene";

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export function createGame(parent: string | HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: "#0c0e14",
    banner: false,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [BootScene, MenuScene, SearchScene, MapScene, WalkScene, BattleScene, ChoiceScene, SummaryScene],
  });
}
