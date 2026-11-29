import Phaser from "phaser";
import { theme } from "./theme";

export function fillBackground(scene: Phaser.Scene): void {
  const { width, height } = scene.scale;
  scene.add.rectangle(width / 2, height / 2, width, height, theme.bg);
}

export function addButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
): void {
  const background = scene.add
    .rectangle(x, y, 220, 52, theme.amber)
    .setInteractive({ useHandCursor: true });

  scene.add
    .text(x, y, label, {
      fontFamily: theme.uiFont,
      fontSize: "22px",
      color: theme.inkDark,
    })
    .setOrigin(0.5);

  background.on("pointerover", () => {
    background.setFillStyle(theme.amberHover);
  });
  background.on("pointerout", () => {
    background.setFillStyle(theme.amber);
  });
  background.on("pointerup", onClick);
}
