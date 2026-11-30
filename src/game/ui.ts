import Phaser from "phaser";
import { paintNight } from "./hud";
import { theme } from "./theme";

export function fillBackground(scene: Phaser.Scene, key = "bg-title"): void {
  paintNight(scene, key);
}

export function heading(scene: Phaser.Scene, title: string, sub = ""): void {
  scene.add
    .text(48, 56, title, {
      fontFamily: theme.displayFont,
      fontSize: "40px",
      color: theme.ink,
      stroke: "#1c140c",
      strokeThickness: 5,
    })
    .setOrigin(0, 0);
  if (sub) {
    scene.add
      .text(48, 108, sub, {
        fontFamily: theme.uiFont,
        fontSize: "18px",
        color: theme.ink,
        stroke: "#1c140c",
        strokeThickness: 3,
        wordWrap: { width: 900 },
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
  const usingArt = scene.textures.exists("btn");
  const background = usingArt
    ? scene.add.image(x, y, disabled ? "btn-down" : "btn").setDisplaySize(width, height)
    : scene.add.rectangle(x, y, width, height, disabled ? 0x2a261f : theme.amber);
  if (!disabled) {
    background.setInteractive({ useHandCursor: true });
    background.on("pointerover", () => {
      if (background instanceof Phaser.GameObjects.Image && scene.textures.exists("btn-hover")) {
        background.setTexture("btn-hover").setDisplaySize(width, height);
      }
    });
    background.on("pointerout", () => {
      if (background instanceof Phaser.GameObjects.Image) background.setTexture("btn").setDisplaySize(width, height);
      background.y = y;
    });
    background.on("pointerdown", () => {
      if (background instanceof Phaser.GameObjects.Image && scene.textures.exists("btn-down")) {
        background.setTexture("btn-down").setDisplaySize(width, height);
      }
      background.y = y + 3;
    });
    background.on("pointerup", () => {
      background.y = y;
      onClick();
    });
  } else if (background instanceof Phaser.GameObjects.Image) {
    background.setAlpha(0.55);
  }
  scene.add
    .text(x, y, disabled ? `${label}\n${disabled}` : label, {
      fontFamily: theme.uiFont,
      fontSize: height > 56 ? "16px" : "18px",
      color: theme.inkDark,
      align: "center",
      wordWrap: { width: width - 28 },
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
  _fill: number,
  onClick?: () => void,
  selected = false,
  artKey?: string,
): Phaser.GameObjects.GameObject {
  const background = scene.textures.exists("plaque")
    ? scene.add.image(x, y, "plaque").setDisplaySize(width, height)
    : scene.add.rectangle(x, y, width, height, theme.panel).setStrokeStyle(selected ? 3 : 1, theme.stroke);
  if (background instanceof Phaser.GameObjects.Image && selected) background.setTint(0xffd27a);
  if (onClick) {
    background.setInteractive({ useHandCursor: true });
    background.on("pointerover", () => {
      if (background instanceof Phaser.GameObjects.Image) background.setTint(0xffe2a8);
    });
    background.on("pointerout", () => {
      if (background instanceof Phaser.GameObjects.Image) {
        if (selected) background.setTint(0xffd27a);
        else background.clearTint();
      }
    });
    background.on("pointerup", onClick);
  }
  const hasArt = Boolean(artKey && scene.textures.exists(artKey));
  if (hasArt && artKey) {
    scene.add.image(x - width / 2 + 28, y, artKey).setDisplaySize(height - 16, height - 12);
  }
  scene.add
    .text(hasArt ? x + 16 : x, y, label, {
      fontFamily: theme.uiFont,
      fontSize: "14px",
      color: theme.ink,
      stroke: "#1c140c",
      strokeThickness: 2,
      align: "center",
      wordWrap: { width: width - (hasArt ? 48 : 16) },
    })
    .setOrigin(0.5);
  return background;
}
