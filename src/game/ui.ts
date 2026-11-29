import Phaser from "phaser";
import { theme } from "./theme";

export function fillBackground(scene: Phaser.Scene): void {
  const { width, height } = scene.scale;
  scene.add.rectangle(width / 2, height / 2, width, height, theme.bg);
}

export function heading(scene: Phaser.Scene, title: string, sub = ""): void {
  scene.add
    .text(48, 28, title, { fontFamily: theme.displayFont, fontSize: "36px", color: theme.ink })
    .setOrigin(0, 0);
  if (sub) {
    scene.add
      .text(48, 72, sub, {
        fontFamily: theme.uiFont,
        fontSize: "16px",
        color: theme.muted,
        wordWrap: { width: 1180 },
      })
      .setOrigin(0, 0);
  }
}

export function button(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  label: string,
  onClick: () => void,
  disabled?: string,
): void {
  const fill = disabled ? 0x2a261f : theme.amber;
  const background = scene.add.rectangle(x, y, width, height, fill);
  if (!disabled) {
    background.setInteractive({ useHandCursor: true });
    background.on("pointerover", () => background.setFillStyle(theme.amberHover));
    background.on("pointerout", () => background.setFillStyle(theme.amber));
    background.on("pointerup", onClick);
  }
  scene.add
    .text(x, y, disabled ? `${label}\n${disabled}` : label, {
      fontFamily: theme.uiFont,
      fontSize: height > 56 ? "16px" : "18px",
      color: disabled ? theme.muted : theme.inkDark,
      align: "center",
      wordWrap: { width: width - 24 },
    })
    .setOrigin(0.5);
}

export function chip(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  label: string,
  fill: number,
  onClick?: () => void,
  selected = false,
): Phaser.GameObjects.Rectangle {
  const background = scene.add.rectangle(x, y, width, height, fill).setStrokeStyle(selected ? 3 : 1, theme.stroke);
  if (onClick) {
    background.setInteractive({ useHandCursor: true });
    background.on("pointerup", onClick);
  }
  scene.add
    .text(x, y, label, {
      fontFamily: theme.uiFont,
      fontSize: "14px",
      color: theme.ink,
      align: "center",
      wordWrap: { width: width - 12 },
    })
    .setOrigin(0.5);
  return background;
}
