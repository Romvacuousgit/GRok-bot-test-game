export function nodeColor(type: string): number {
  if (type === "fight") return 0xc47a2c;
  if (type === "elite") return 0xc45a4a;
  if (type === "event") return 0x3c6f8c;
  if (type === "rest") return 0x6ea86a;
  if (type === "shop") return 0xe0a24a;
  if (type === "treasure") return 0xd7c36a;
  if (type === "boss") return 0x6e3c86;
  return 0xe7d7b8;
}

export function nodeBlurb(type: string): string {
  if (type === "fight") return "A fight. Win for gold and a card.";
  if (type === "elite") return "A harder fight. Better gold and a relic.";
  if (type === "event") return "A choice. The effect is written on the button.";
  if (type === "rest") return "Heal the living team for 30%, or train one creature +1.";
  if (type === "shop") return "Spend gold on a card, an item, or removal.";
  if (type === "treasure") return "Free gold and an item.";
  if (type === "boss") return "The Street Supervisor. Win the climb.";
  return "The night gate. The climb starts here.";
}
