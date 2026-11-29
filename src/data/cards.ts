export type CardDefinition = {
  id: string;
  name: string;
  attack: number;
  health: number;
};

/**
 * Placeholder catalog. Names and numbers are stand-ins until the design doc
 * replaces them. Nothing in the sim reads this table during a battle.
 */
export const cardCatalog: readonly CardDefinition[] = [
  { id: "kennel-hound", name: "Kennel Hound", attack: 3, health: 6 },
  { id: "alley-cat", name: "Alley Cat", attack: 4, health: 3 },
  { id: "night-rat", name: "Night Rat", attack: 2, health: 4 },
  { id: "moth-swarm", name: "Moth Swarm", attack: 1, health: 2 },
  { id: "yard-goat", name: "Yard Goat", attack: 2, health: 7 },
  { id: "cage-crow", name: "Cage Crow", attack: 5, health: 3 },
  { id: "pound-keeper", name: "Pound Keeper", attack: 3, health: 6 },
  { id: "lantern-moth", name: "Lantern Moth", attack: 3, health: 3 },
];
