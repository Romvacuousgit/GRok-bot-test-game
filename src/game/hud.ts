import Phaser from "phaser";
import { cardInfo } from "../data";
import { hpOf, teamHp } from "../flow/climb";
import { fightStats, type ItemInstance, type MonsterInstance, type SaveData } from "../sim";
import { theme } from "./theme";

export function paintNight(scene: Phaser.Scene, background = "bg-map"): void {
  if (scene.textures.exists(background)) {
    scene.add.image(640, 360, background).setDisplaySize(1280, 720);
  } else {
    scene.add.rectangle(640, 360, 1280, 720, theme.bg);
  }
  scene.cameras.main.fadeIn(220, 14, 18, 32);
  if (!scene.textures.exists("firefly")) return;
  for (let i = 0; i < 8; i += 1) {
    const x = 60 + ((i * 157) % 1160);
    const y = 90 + ((i * 97) % 480);
    const bug = scene.add.image(x, y, "firefly").setAlpha(0.85);
    scene.tweens.add({
      targets: bug,
      x: x + 36,
      y: y - 28,
      alpha: 0.15,
      duration: 1700 + i * 140,
      yoyo: true,
      repeat: -1,
    });
  }
}

export function addTopBar(scene: Phaser.Scene, save: SaveData): void {
  const run = save.run;
  const hp = teamHp(save);
  const floor = run ? run.map.nodes.find((node) => node.id === run.currentNodeId)?.col ?? 0 : 0;
  scene.add.rectangle(640, 24, 1280, 48, 0x100e12, 0.72);
  const bits: { icon: string; text: string }[] = [
    { icon: "icon-heart", text: `${hp.current}/${hp.max}` },
    { icon: "icon-coin", text: `${run?.gold ?? 0}` },
    { icon: "icon-flag", text: `${floor}/14` },
    { icon: "icon-bag", text: `${run?.bag.length ?? save.collection.length}` },
    { icon: "icon-tomb", text: `${run?.graveyard.length ?? 0}` },
  ];
  bits.forEach((bit, index) => {
    const x = 36 + index * 210;
    if (scene.textures.exists(bit.icon)) {
      scene.add.image(x, 24, bit.icon).setDisplaySize(28, 28);
    }
    scene.add
      .text(x + 22, 24, bit.text, {
        fontFamily: theme.uiFont,
        fontSize: "20px",
        color: theme.ink,
        stroke: "#1c140c",
        strokeThickness: 3,
      })
      .setOrigin(0, 0.5);
  });
}

export function instruction(scene: Phaser.Scene, text: string, y = 96): void {
  if (scene.textures.exists("plaque")) {
    scene.add.image(640, y, "plaque").setDisplaySize(Math.min(980, text.length * 9 + 80), 36);
  }
  scene.add
    .text(640, y, text, {
      fontFamily: theme.uiFont,
      fontSize: "16px",
      color: theme.ink,
      stroke: "#1c140c",
      strokeThickness: 3,
    })
    .setOrigin(0.5);
}

export function addTooltip(scene: Phaser.Scene): {
  show: (x: number, y: number, text: string) => void;
  hide: () => void;
} {
  const bg = scene.textures.exists("panel")
    ? scene.add.image(0, 0, "panel").setOrigin(0, 0).setVisible(false)
    : scene.add.rectangle(0, 0, 280, 80, 0x1a140e, 0.96).setOrigin(0, 0).setVisible(false);
  const label = scene.add
    .text(8, 8, "", {
      fontFamily: theme.uiFont,
      fontSize: "15px",
      color: theme.ink,
      stroke: "#1c140c",
      strokeThickness: 2,
      wordWrap: { width: 264 },
    })
    .setVisible(false);
  bg.setDepth(50);
  label.setDepth(51);
  return {
    show(x: number, y: number, text: string) {
      label.setText(text);
      const height = Math.max(64, label.height + 20);
      if (bg instanceof Phaser.GameObjects.Image) bg.setDisplaySize(300, height);
      else bg.setSize(300, height);
      const left = Math.min(x + 16, 960);
      const top = Math.min(y + 12, 720 - height - 8);
      bg.setPosition(left, top).setVisible(true);
      label.setPosition(left + 12, top + 10).setVisible(true);
    },
    hide() {
      bg.setVisible(false);
      label.setVisible(false);
    },
  };
}

export function monsterCard(
  scene: Phaser.Scene,
  x: number,
  y: number,
  monster: MonsterInstance,
  items: ItemInstance[],
  onClick?: () => void,
): Phaser.GameObjects.Container {
  const info = cardInfo(monster.cardId);
  const max = fightStats(monster, items).health;
  const now = hpOf(monster, items);
  const atk = fightStats(monster, items).attack;
  const root = scene.add.container(x, y);
  const frame = scene.add.image(0, 0, "frame-monster").setDisplaySize(148, 202);
  const art = scene.add.image(0, -48, monster.cardId).setDisplaySize(88, 96);
  const name = scene.add
    .text(0, 2, info.name, {
      fontFamily: theme.displayFont,
      fontSize: "14px",
      color: "#1c140c",
      align: "center",
      wordWrap: { width: 120 },
    })
    .setOrigin(0.5);
  const claw = scene.textures.exists("icon-claw") ? scene.add.image(-52, 36, "icon-claw").setDisplaySize(16, 16) : null;
  const heart = scene.textures.exists("icon-heart") ? scene.add.image(18, 36, "icon-heart").setDisplaySize(16, 16) : null;
  const stats = scene.add
    .text(-40, 36, String(atk), { fontFamily: theme.uiFont, fontSize: "14px", color: "#1c140c" })
    .setOrigin(0, 0.5);
  const hpText = scene.add
    .text(30, 36, `${now}/${max}`, { fontFamily: theme.uiFont, fontSize: "14px", color: "#1c140c" })
    .setOrigin(0, 0.5);
  const barBack = scene.add.rectangle(-36, 78, 72, 6, 0x3a2420).setOrigin(0, 0.5);
  const bar = scene.add.rectangle(-36, 78, 72 * (max === 0 ? 0 : now / max), 6, now > 0 ? 0x6ea86a : 0x8c3d3a).setOrigin(0, 0.5);
  root.add([frame, art, name, stats, hpText, barBack, bar, ...(claw ? [claw] : []), ...(heart ? [heart] : [])]);
  scene.tweens.add({ targets: art, y: -36, duration: 900, yoyo: true, repeat: -1 });
  if (onClick) {
    frame.setInteractive({ useHandCursor: true });
    frame.on("pointerover", () => root.setScale(1.05));
    frame.on("pointerout", () => root.setScale(1));
    frame.on("pointerup", onClick);
  }
  return root;
}

export function offerCard(scene: Phaser.Scene, x: number, y: number, cardId: string, onClick: () => void): void {
  const info = cardInfo(cardId);
  const frameKey = info.type === "trick" ? "frame-trick" : info.type === "item" ? "frame-item" : "frame-monster";
  const root = scene.add.container(x, y);
  const frame = scene.add.image(0, 0, frameKey).setDisplaySize(210, 286);
  const artKey = scene.textures.exists(cardId) ? cardId : "icon-bag";
  const art = scene.add.image(0, -70, artKey).setDisplaySize(info.type === "monster" ? 108 : 72, info.type === "monster" ? 118 : 72);
  const name = scene.add
    .text(0, 4, info.name, {
      fontFamily: theme.displayFont,
      fontSize: "18px",
      color: "#1c140c",
      align: "center",
      wordWrap: { width: 170 },
    })
    .setOrigin(0.5);
  const stats =
    info.type === "monster"
      ? scene.add.text(0, 48, `${info.attack} atk    ${info.health} hp`, { fontFamily: theme.uiFont, fontSize: "14px", color: "#1c140c" }).setOrigin(0.5, 0)
      : scene.add.text(0, 48, info.type, { fontFamily: theme.uiFont, fontSize: "14px", color: "#1c140c" }).setOrigin(0.5, 0);
  const body = scene.add
    .text(0, 70, info.text, {
      fontFamily: theme.uiFont,
      fontSize: "12px",
      color: "#1c140c",
      align: "center",
      wordWrap: { width: 168 },
    })
    .setOrigin(0.5, 0);
  root.add([frame, art, name, stats, body]);
  frame.setInteractive({ useHandCursor: true });
  frame.on("pointerover", () => root.setY(y - 10));
  frame.on("pointerout", () => root.setY(y));
  frame.on("pointerup", onClick);
}

export function tipForMonster(monster: MonsterInstance, items: ItemInstance[]): string {
  const info = cardInfo(monster.cardId);
  const item = items.find((entry) => entry.instanceId === monster.attachedItemId);
  return `${info.name}\n${fightStats(monster, items).attack} attack, ${hpOf(monster, items)}/${fightStats(monster, items).health} health\n${info.text}${item ? `\nItem: ${cardInfo(item.cardId).name}` : ""}`;
}
