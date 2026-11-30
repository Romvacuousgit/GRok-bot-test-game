import Phaser from "phaser";
import { cardInfo } from "../data";
import { hpOf, teamHp } from "../flow/climb";
import { fightStats, type ItemInstance, type MonsterInstance, type SaveData } from "../sim";
import { drawMonster } from "./art";
import { theme } from "./theme";

export function paintNight(scene: Phaser.Scene): void {
  const { width, height } = scene.scale;
  scene.add.rectangle(width / 2, height / 2, width, height, 0x12151c);
  scene.add.rectangle(width / 2, 78, width, 90, 0x1a2230);
  scene.add.circle(1180, 86, 16, 0xe7d7b8, 0.8);
  scene.add.rectangle(width / 2, height - 36, width, 90, 0x1a1612);
  scene.cameras.main.fadeIn(180, 12, 14, 20);
}

export function addTopBar(scene: Phaser.Scene, save: SaveData): void {
  const run = save.run;
  const hp = teamHp(save);
  const floor = run ? run.map.nodes.find((node) => node.id === run.currentNodeId)?.col ?? 0 : 0;
  scene.add.rectangle(640, 22, 1280, 44, 0x0c0e14, 0.92);
  const bits = [
    `Team ${hp.current}/${hp.max}`,
    `Gold ${run?.gold ?? 0}`,
    `Floor ${floor}/${14}`,
    `Bag ${run?.bag.length ?? save.collection.length}`,
    `Graveyard ${run?.graveyard.length ?? 0}`,
  ];
  bits.forEach((text, index) => {
    scene.add
      .text(24 + index * 200, 22, text, { fontFamily: theme.uiFont, fontSize: "16px", color: theme.ink })
      .setOrigin(0, 0.5);
  });
}

export function addTooltip(scene: Phaser.Scene): {
  show: (x: number, y: number, text: string) => void;
  hide: () => void;
} {
  const bg = scene.add.rectangle(0, 0, 280, 80, 0x1a140e, 0.96).setOrigin(0, 0).setVisible(false);
  const label = scene.add
    .text(8, 8, "", { fontFamily: theme.uiFont, fontSize: "14px", color: theme.ink, wordWrap: { width: 264 } })
    .setVisible(false);
  bg.setDepth(50);
  label.setDepth(51);
  return {
    show(x: number, y: number, text: string) {
      label.setText(text);
      const height = Math.max(48, label.height + 16);
      bg.setSize(280, height);
      const left = Math.min(x + 16, 980);
      const top = Math.min(y + 12, 720 - height - 8);
      bg.setPosition(left, top).setVisible(true);
      label.setPosition(left + 8, top + 8).setVisible(true);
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
  const art = scene.add.graphics();
  drawMonster(art, monster.cardId);
  art.setScale(0.55);
  art.setPosition(0, -28);
  const frame = scene.add.rectangle(0, 0, 132, 168, 0x241c16).setStrokeStyle(3, 0xe7d7b8);
  const name = scene.add
    .text(0, 28, info.name, { fontFamily: theme.uiFont, fontSize: "14px", color: theme.ink, align: "center", wordWrap: { width: 120 } })
    .setOrigin(0.5);
  const stats = scene.add
    .text(0, 52, `${fightStats(monster, items).attack} atk  ${now}/${max}`, { fontFamily: theme.uiFont, fontSize: "13px", color: theme.ink })
    .setOrigin(0.5);
  const barBack = scene.add.rectangle(-48, 70, 96, 6, 0x3a2420).setOrigin(0, 0.5);
  const bar = scene.add.rectangle(-48, 70, 96 * (max === 0 ? 0 : now / max), 6, now > 0 ? 0x6ea86a : 0x8c3d3a).setOrigin(0, 0.5);
  const root = scene.add.container(x, y, [frame, art, name, stats, barBack, bar]);
  scene.tweens.add({ targets: art, y: -24, duration: 900, yoyo: true, repeat: -1 });
  if (onClick) {
    frame.setInteractive({ useHandCursor: true });
    frame.on("pointerover", () => root.setY(y - 8));
    frame.on("pointerout", () => root.setY(y));
    frame.on("pointerup", onClick);
  }
  return root;
}

export function tipForMonster(monster: MonsterInstance, items: ItemInstance[]): string {
  const info = cardInfo(monster.cardId);
  const item = items.find((entry) => entry.instanceId === monster.attachedItemId);
  return `${info.name}\n${fightStats(monster, items).attack} attack, ${hpOf(monster, items)}/${fightStats(monster, items).health} health\n${info.text}${item ? `\nItem: ${cardInfo(item.cardId).name}` : ""}`;
}
