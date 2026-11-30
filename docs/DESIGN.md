# The Night Pound — Implementation Spec

Self-contained build spec for a coding agent. Implement against this file, not against the design Page. Do not invent rules that contradict this document. First build is a single-player desktop-browser game. No phone layout. No live or async PvP in this version, but the battle sim must stay side-neutral so PvP can slot in later.

Working title: The Night Pound. Framing: a holding house at the edge of town, open only after dark. You keep found creatures, play their cards in the streets, and bring them home. The building is still and slightly wrong, and it does not reset when a run ends. Host: Lark, the keeper of the house — seldom seen clearly, seldom speaking, never a clerk and never a comic foil. Tone: PG-13, in Inscryption's register: eerie, dry, understated, sparse dialogue, dark atmosphere, with the occasional bone-dry line rather than a stream of jokes. No quippy, self-aware, or sarcastic workplace humor; no crude gags; no Mewgenics-like tone. No slurs, no sexual content, no gore. Art direction for later milestones: early-2000s Flash / Newgrounds vector look (thick ink outlines, flat fills, no soft gradients). M1 may use placeholder art.

Inspiration (atmosphere and loop shape only; do not copy names, characters, or distinctive mechanics): Inscryption informs the quiet host and the room that does not reset. The send-out / come-home loop is a common roguelite structure; Mewgenics is not a tone or humor reference. Battle-rule ideas: Super Auto Pets, Hearthstone Battlegrounds, Backpack Battles. Graveyard structure is in the spirit of a Yu-Gi-Oh graveyard pile (face-up, ordered, revive / consume / count) but uses original names and effects only.

## Flavor and agency

**Flavor never changes rules, outcomes, or available choices.**

- Host lines, card flavor, room descriptions, and event prose are cosmetic only.
- Every player choice must show its mechanical effect and cost before the player commits. Disabled options stay visible and state why they are unavailable.
- Lark's dialogue is never a gate, never an unskippable interruption, and never alters the available options. A line may appear beside or after an action; the player can always proceed without waiting on it.
- There are no hidden or joke rolls after a choice is made. If an event is selected by the run seed, that happens before the player sees the event. The chosen option does exactly what its UI said.

## Climb (current play loop)

The game now climbs one map, bottom to top, instead of the 6-column route. Combat rules later in this file still apply. The 6-column generator remains in the sim so its tests stay valid. Play uses `generateClimb`.

- 15 floors, indexed 0 at the bottom through 14 at the top. Floor 0 is the gate. Floor 14 is one boss. Floor 13 is a camp. The other floors branch across three lanes. Acts are floors 0–4, 5–9, and 10–14. The player sees the whole map and can only step to a connected node above.
- Node types: Fight, Elite, Event, Camp (rest), Shop, Treasure, Boss. Each icon's tooltip states the reward or the cost.
- A fight is turn-based. You draw 5 cards, gain 3 energy, play cards onto enemies, then end the turn. Enemies then act on the intent that was already showing. A win pays 12 gold and offers 1 of 3 rewards: two action cards and one creature, or skip. An elite pays 25 gold, an item, and the same offer. A loss ends the climb.
- Up to 3 living creatures stand in the fight. Order does not matter. Each one adds its own action cards to the deck. A creature at 0 HP faints into the Graveyard and its cards leave the deck for the rest of the climb. Hit points carry between fights. Camp can heal the team, train a creature, or upgrade one action (its main number rises by 3).
- The shop sells creatures, an action card, and an item, and can remove a creature or a deck card for 25 gold. Treasure is 20 gold and one item. The climb starts with 50 gold.
- A boss win pays 40 gold and adds Redacted Hound.
- Save version is 3. A version 1 or 2 save is discarded and the game starts fresh, with a notice on the title.

## Turn-based combat

`openCombat` and `applyCombat` in `src/sim/combat.ts` are a pure state machine: `CombatState` plus a `play` or `end` action returns a new state. Shuffles and ordinary enemy intents use `hashSeed` and Mulberry32. Elites and the boss use a fixed pattern. Nothing in the machine reads the clock or `Math.random`.

A turn draws 5, refills 3 energy, and clears your Block at the start. Cards cost 0, 1, or 2. Attacks need a living enemy. Block, Strength, and draw need no target. Weak makes damage 75%. Vulnerable makes damage 150%. Strength adds to damage. Poison ticks at end of turn and then falls by 1. Block absorbs damage and does not carry through your next turn. A base of 0, or an attacker at 0 HP, deals 0. A fighter at 0 HP never acts and is not a legal target. Soft Brick's cards are Brace and Sit, both Block, and a 0-attack enemy's intent is always Block.

The state is side-neutral: fighters are side A or side B, and damage does not care which side is "the player." Today side A plays cards and side B acts from intents. A later PvP match can submit the same `play` action for side B instead of an intent, because the action is only a card id and a target id. The state stays serializable JSON.

Each creature's cards:

| Creature | Cards |
| --- | --- |
| Bin Cat | Scratch (1, deal 6), Hiss (1, Weak 2) |
| Drainpipe Hound | Bite (1, deal 8), Guard (1, Block 7) |
| Alley Moth | Flutter (1, deal 5), Dust (1, deal 3 and Weak 1) |
| Filing Imp | Paperwork (0, draw 1), Red Ink (1, deal 4) |
| Soft Brick | Brace (1, Block 10), Sit (0, Block 5). Neither deals damage. |
| Gutter Choir | Chorus (1, deal 5), Wail (1, Vulnerable 1 to all) |
| Claim Stub | Stub (0, Block 4), Claim (1, draw 2) |
| Tooth Jar | Gnash (1, deal 7), Rattle (1, Strength 1) |
| Night Stench | Reek (1, deal 4 and Weak 2), Haze (1, Weak 1 to all) |
| Paper Louse | Nibble (1, deal 6), Shred (1, Poison 3) |
| Shift Lead | Order (1, Strength 2), Clock In (1, deal 7) |
| Lost-and-Found | Lucky Hit (1, deal 5), Retrieve (1, draw 2) |
| Stamp Fiend | Stamp (1, deal 9), Mark (1, Vulnerable 2) |
| Redacted Hound | Blackout (1, deal 8), Redact (1, Block 6) |
| Overtime Bat | Dive (1, deal 5), Clock Out (1, Block 6) |
| Missed Shift | Late Strike (2, deal 12), Nap (1, Block 8) |
| Street Supervisor | Write Up (1, deal 10), Overtime (2, deal 14) |

Items and tricks are also one playable card each: Paper Collar, Day-Old Chow, Claim Ticket, Splint Stamp, Mute Muzzle, Lights Out, Roll Call, False Alarm, Inventory Error.

## Stack and layout

- Language: TypeScript
- Bundler: Vite, with `base: "./"` so a GitHub Pages project site works
- Engine: Phaser 3
- Saves: `localStorage`
- Hosting target: GitHub Pages, desktop browser

Source layout already expected by the repo:

- `src/sim/` — pure deterministic TypeScript. No Phaser, no DOM, no `Date.now()`, no `Math.random()`. Seeded PRNG only. Exports `resolveBattle(sideA, sideB, seed) => BattleLog`.
- `src/data/` — cards, encounters, events, map tables, and Lark lines as data (JSON or TS modules). No behavior beyond data and simple derived getters (base stats, text).
- `src/game/` — Phaser 3 scenes that present the house, map, collection, and roster, and that **replay** a `BattleLog`. Scenes must not re-implement combat math.

The same two sides and seed must always produce the same log, including across machines. That is a hard requirement for later PvP verification.

## Seeded PRNG

Use Mulberry32. Treat `seed` as an unsigned 32-bit integer.

```ts
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
```

Helpers, all of which must go through this generator — never `Math.random()`:

- `nextFloat(rng)` — already the generator's `0..1` output, 1 exclusive
- `nextInt(rng, n)` — `Math.floor(rng() * n)` for `n > 0`, range `0..n-1`
- `pick(rng, arr)` — `arr[nextInt(rng, arr.length)]`
- `pickN(rng, arr, n)` — shuffle a copy with Fisher–Yates using `rng`, take the first `n`

A run has a `runSeed`. Derive child seeds with a fixed hash so two systems can re-derive them:

- `hashSeed(...parts: (string | number)[]): number` — convert parts to a string with a `|` delimiter, then a 32-bit string hash (e.g. FNV-1a or a documented djb2), unsigned.
- Map generation uses `runSeed`.
- The battle at a node uses `hashSeed(runSeed, "battle", nodeId)`.
- Reward drafts at a node use `hashSeed(runSeed, "reward", nodeId)`.
- Event option tables are authored. Which event appears is chosen with `hashSeed(runSeed, "event", nodeId)` before the player sees it. After a choice is shown, do not roll again; apply the listed effect only.

Starter battle abilities do not use the RNG. Still pass and store the battle seed. If a later ability says "random," pick uniformly among valid targets in slot order `0..3` using the next `nextInt`.

## Core types

Sides are `"A"` and `"B"`. Never name them player/enemy inside `src/sim/`. In single-player, the human is side A and the encounter is side B.

```ts
type SideId = "A" | "B";

type CardType = "monster" | "item" | "trick";

interface MonsterInstance {
  instanceId: string;      // unique, stable, e.g. "m_" + increment or uuid
  cardId: string;
  attack: number;          // permanent: base + training + fusion
  health: number;          // permanent max health
  trainCount: number;      // 0..3
  fusionGeneration: number; // 0 = not a fusion result; cap 2
  fusedFrom?: [string, string]; // input cardIds, primary first
  attachedItemId?: string; // item instance id, if any
  runAttackMod?: number;   // this run only, from kiosk etc., default 0
  runHealthMod?: number;   // this run only, default 0
}

interface ItemInstance {
  instanceId: string;
  cardId: string;
}

interface TrickInstance {
  instanceId: string;
  cardId: string;
}

interface BattleMonster {
  // Copy of a MonsterInstance plus fight-only fields. Sim works on this.
  instanceId: string;
  cardId: string;
  attack: number;          // current clash attack, including temporary buffs
  health: number;          // current health
  maxHealth: number;       // this-fight max (permanent + runHealthMod + item + temp)
  itemCardId?: string;
  flags: {
    hasBeenFront: boolean;
    lostAndFoundUsed?: boolean;
    splintUsed?: boolean;
    // other once-per-fight flags as needed
  };
  tempAttack: number;      // this fight only, default 0, added to clash attack
  tempHealthBonus: number; // already applied into health/maxHealth when granted
}

interface SideState {
  walk: (BattleMonster | null)[]; // length 4, index 0 = Front
  graveyard: BattleMonster[];     // index 0 = oldest / bottom; last = top
  bag?: BattleMonster[];          // side A in a run; used when a revive has no Walk slot
  trickCardId?: string | null;    // consumed at start of fight
}

interface BattleInput {
  walk: (MonsterInstance | null)[]; // length 4
  graveyard: MonsterInstance[];     // persisted run GY, may be non-empty
  bag?: MonsterInstance[];
  trickCardId?: string | null;
  // Items are already referenced from MonsterInstance.attachedItemId;
  // the caller passes enough data to apply item effects (item cardId per monster).
}

type BattleResult = "A" | "B" | "draw";
```

`resolveBattle` must deep-copy inputs. It never mutates the caller's objects. It returns `{ result, log, sideA, sideB }` where `sideA` / `sideB` are the final walks, graveyards, and bags after the fight (for the run to persist).

### BattleLog

An ordered array of discriminated events. Phaser replays these in order and must be able to show why each faint happened. Required event kinds:

- `{ type: "start", seed, sideA, sideB }` — snapshot after items are applied, before tricks
- `{ type: "trick", side, cardId, text }`
- `{ type: "ability", side, instanceId, cardId, trigger, text }`
- `{ type: "swap", side, fromSlot, toSlot }`
- `{ type: "becomeFront", side, instanceId, slot }`
- `{ type: "clash", exchange, atkA, atkB, skipA, skipB }`
- `{ type: "hit", exchange, sourceSide, sourceId, targetSide, targetId, damage, remainingHealth }`
- `{ type: "faint", side, instanceId, cardId }`
- `{ type: "sentToGraveyard", side, instanceId, cardId }`
- `{ type: "revive", side, instanceId, cardId, toSlot, health }`
- `{ type: "consumeGraveyard", side, instanceId, consumedCardId }` — `side` is the GY that lost the card
- `{ type: "compact", side, walkInstanceIds: (string | null)[] }`
- `{ type: "statChange", side, instanceId, attack?, health?, maxHealth?, tempAttack? }`
- `{ type: "stall", exchange }`
- `{ type: "end", result, exchanges }`

Log text should be short and player-facing where `text` is present ("Alley Moth fainted. The new Front gets +1 attack.").

## Zones and a run of play

- **Collection** — persistent monsters, items, and tricks at the pound.
- **Cold Storage** — after a run, fainted monsters wait here until claimed (still owned).
- **Night Bag** — during a run, up to 8 monsters. You start a run by searching the Pound: six searches of eight hiding spots, and you keep what you find (up to 6 creatures).
- **Walk** — 4 slots, a subset of the bag, none of which may currently be in the Graveyard.
- **Graveyard** — per side, during a run. The player's Graveyard persists across fights in the same run and starts empty at the Night Gate. Face-up. Visible during fights and on the map. Oldest at the bottom (index 0), newest on top (last index). "The top of the Graveyard" means the last element.
- **Released** — a card consumed from a Graveyard this run is removed from that GY and held in a `released` list. It is not in the Walk or bag. After the run it still comes home to Cold Storage (player's cards only; encounter cards are discarded).

Start-of-run flow:

1. Auto-claim any remaining Cold Storage into the collection at base stats (no paid +1).
2. **Search the Pound.** The interior has eight hiding spots (kennels, a crate, a cage, a cubby, a shelf, a basket). The player has six searches. Each spot's card is fixed by `hashSeed(runSeed, "pound")` and the Mulberry32 helper, so the same seed always hides the same cards. Six of the eight spots are creatures from the starter monster list, so any six searches include at least four creatures. The other two spots are an item or a trick, and those two ask the player to keep or put back before the find is confirmed. Put back does not spend the search, and the spot stays empty. Every other find shows its effect, then a Take button. Found creatures join the bag. A found trick is equipped for the run. A found item can be attached before the gate; the effect is written on the button.
3. The player chooses a party of up to 3 creatures. Order does not matter. Each creature adds its two action cards to the deck. Then the climb map is generated from `runSeed`.
4. Player stands on the start node and chooses a path.

**Trick use:** the equipped trick fires once, at the start of the next fight after it is equipped, then is spent for the rest of the run (it remains in the collection after the run). The player may re-equip a different unused trick only if they find one mid-run.

Between fights:

- Survivors in the Walk return to the bag at **max health**. Temporary fight buffs (`tempAttack`, this-fight max health from Tooth Jar, etc.) clear. `runAttackMod` / `runHealthMod` stay.
- Graveyard persists. Monsters in the GY are not assignable to the Walk unless an effect returns them to the bag first.
- Before each fight the player may freely rearrange the 4 Walk slots from bag monsters that are not in the GY. Empty slots are allowed. A fight may start with 1 to 4 monsters. If the player has 0 bag monsters outside the GY, and no start-of-fight effect will revive one before the first exchange, the run ends as a loss ("called home").

End of a run:

- **Win:** defeat the boss. Player keeps all bag cards (including GY and released), all tokens earned, and the boss reward, then returns to the pound. GY and released player monsters go to Cold Storage; surviving (non-GY, non-released) bag monsters go straight to the collection.
- **Loss:** lose the boss fight, or be unable to field a Walk. Player keeps all cards already added to the bag and all tokens already earned. No boss reward. Same split: GY + released go to Cold Storage; survivors to the collection.
- Losing a **normal** (non-boss, non-elite? no: non-boss) fight does **not** end the run. Fainted go to the GY, survivors stay, no node reward on a loss, and the player still advances to choose the next column (they already paid in bodies). A **draw** on a normal fight is the same: no reward, run continues. A **draw** on the boss is a loss of the run (called home, no boss reward).
- Elite fights follow the same continue-on-loss rule as normal fights, but rewards on a win are better.

## Battle rules

The climb plays the turn-based machine above. The exchange rules in this section are the older auto-resolve log, still in `resolveBattle` so its tests stay valid.

Walk length is 4. Index `0` is the Front, drawn closest to the center of the screen. Index `3` is the back.

Permanent attack minimum is 0. Current health is clamped to a minimum of 0. A monster with `health <= 0` is dying.

Item bonuses are applied when the fight copy is built, before tricks:

- Stat items change the fight copy's `attack` and/or `maxHealth` and set `health = maxHealth`.
- Soft Brick (`soft_brick`) always has clash attack 0. Training or items cannot raise its attack. Its health may be raised.

### `resolveBattle(sideA, sideB, seed)` procedure

Build both `SideState`s as deep copies. Apply items. Set every `flags.hasBeenFront = false`. `exchange = 0`. `stall = 0`. Log `start`.

**Start-of-fight phase**

1. Resolve side A's trick if present, then side B's. Log each. Clear `trickCardId` on that side (consumed for this fight; see run-level trick rule for whether the player still has it equipped — after it fires once in a run, the run state marks it spent).
2. Resolve start-of-fight monster abilities: slots `0..3` of A, then slots `0..3` of B, skipping empty slots. Log each. If a start-of-fight revive adds a monster to a slot, later SOF abilities in already-passed slots do not re-run; a newly revived monster does **not** run a start-of-fight ability this fight unless its card text says it does (starter cards do not).

**Compact** (used often): filter the walk to living monsters (`health > 0`) in existing order, then pad with `null` to length 4. Log `compact` if the slot order changed.

**Combat loop** while both walks have at least one living monster and `exchange < 99`:

1. Compact both walks. If either walk is empty, exit the loop.
2. **Guardian (Soft Brick):** for side A, then side B: if a living `soft_brick` is in the walk and not in slot 0, swap it with slot 0. Log `swap`. (If several Soft Bricks exist, the one in the lowest index that is not already Front is swapped; starter encounters should not need two.)
3. **Becomes Front:** for side A, then side B: if `walk[0]` exists and `flags.hasBeenFront` is false, set it true, log `becomeFront`. Drainpipe Hound uses this (see cards).
4. Increment `exchange` (first clash is exchange 1).
5. Snapshot both Fronts' **outgoing damage** while both are still alive:
   - If the Front has a skip-exchange flag (Lights Out), outgoing = 0 and the flag clears.
   - Else if the card is Soft Brick, or its clash attack is 0, outgoing = 0. A 0 outgoing does **not** log a `hit`.
   - Else outgoing = current clash attack (`attack + tempAttack`, plus Gutter Choir's graveyard bonus, minimum 0).
   - If Drainpipe Hound has just become Front, it strikes twice: two hits of that snapshot. The second hit is skipped if the target is already at 0 health.
6. Log `clash` with those snapshots. Then side A strikes, and if it is still alive and dealt at least 1, it runs on-strike. Then side B strikes **only if its health is still above 0**. A Front that has already fainted, or that is already in the Graveyard, does not deal clash damage, does not run on-strike, and is not used as the attacker. On-strike never fires for a monster at 0 health, and never damages a target already at 0 health.
7. **On-faint abilities:** collect every monster still in a walk with `health <= 0`. Resolve in passes, max 16 passes. In a pass, scan side A slots `0..3`, then side B slots `0..3`, and run on-faint for each dying monster that has not yet run on-faint this exchange. An on-faint may deal the fixed damage its card text names (Paper Louse's 2, Overtime Bat's 1 and 1), and only to a living target. It may also consume a Graveyard card, or **revive** the fainter (set health to the value in the card text, set a once-per-fight flag, it will not be sent to the GY). On-faint cannot "save" a monster unless the card explicitly revives. Log `faint` when on-faint is committed for a monster that will not be revived, or log `revive` when it is.
8. **Send to Graveyard:** scan side A slots `0..3`, then side B, and for each remaining dying, non-revived monster: remove it from the walk, append it to that side's `graveyard` (it becomes the new top), log `sentToGraveyard`. When a **player** (side A in SP) monster is sent, also fire "when an allied monster enters your Graveyard" triggers on living allies still in that side's walk (health > 0), in slot order. A dying ally does not get this trigger. Encounter (side B) cards that have the same trigger should also fire, so the sim is side-neutral: "allied" means "same side."
9. Compact both walks.
10. **Stall:** if this exchange's total damage was 0 and no ability, swap, revive, consume, or stat change occurred, `stall += 1` and log `stall`. Otherwise `stall = 0`. If `stall >= 2`, end the battle as a `draw`.
11. If `exchange == 99` and both sides still have a living monster, end as a `draw`.

**Result:** If both walks empty, `draw`. If only A has a living monster, `A`. If only B has a living monster, `B`. Log `end`.

### Ability targeting

- "The Front" means slot 0 of the referenced side **at the moment the ability resolves**.
- "The last empty Walk slot" means the highest index in `0..3` that is `null` after any removal the ability already did. If the Walk has no empty slot, a mid-fight revive goes to that side's bag instead and does not enter this fight; log the revive with `toSlot: -1`.
- "The top of the Graveyard" is the last element. If the GY is empty, a revive or consume that needs a top card does nothing (unless the card text gives a fallback).
- There is no random targeting in starter cards.
- Damage to a back slot means the last occupied slot (highest index with a living monster). If only the Front is present, it hits the Front.

### Lights Out

Sets a skip-exchange flag on **both** current Fronts at the moment the trick resolves (start of fight, after items, before SOF abilities). Those Fronts deal 0 in exchange 1. If a Guardian swap changes the Front before exchange 1, the **new** Front is the one that clashes; the skip flag is on the monster it was applied to, not on the slot. So Lights Out should apply at the **start of exchange 1**, not as a per-monster flag set at trick time — otherwise Soft Brick swapping in would not skip. Rule: Lights Out sets `side.skipNextExchange = true` on **both sides**. At the start of the next exchange (step 5), if that side flag is set, that side's outgoing is 0 and the flag clears. This is slot-agnostic and works with Guardian.

## The map

6 columns, indexes `0..5`.

| Column | Nodes | Allowed / forced types |
|--------|-------|------------------------|
| 0 | 1, id `c0n0` | `start` only |
| 1 | 2 | `fight` or `stray` only. At least one `fight`. |
| 2 | 3 | `fight`, `stray`, or `event`. |
| 3 | 2 | `fight`, `elite`, `event`, or `kiosk`. |
| 4 | 2 | `fight`, `elite`, `event`, or `kiosk`. |
| 5 | 1, id `c5n0` | `boss` only |

Rows live on a 3-row grid (`0`, `1`, `2`).

### Generation (`runSeed`)

`rng = mulberry32(runSeed)`.

1. Create `c0n0` (row 1) and `c5n0` (row 1).
2. For each of columns 1..4, let `n` be the node count (2, 3, 2, 2). Choose `n` distinct rows from `{0,1,2}`:
   - If `n == 3`, use all three rows.
   - If `n == 2`, pick two rows with `pickN(rng, [0,1,2], 2)` and sort ascending.
   - Node ids are `c{col}n{row}`. Default type is `fight`.
3. Place guarantees, each time choosing uniformly among nodes that are still `fight` and are in the allowed columns. Order of placement is fixed:
   1. One `stray` in column 1 or 2. If column 1 already has a fight (it will, after this we may need to force a fight in col 1). First: set both col 1 nodes to `fight`. Then place one `stray` by converting a **column 2** fight, or, with `nextInt(rng, 2) === 0`, convert exactly one column 1 node to `stray` (the other stays `fight`).
   2. One `event` in column 2 or 3 (eligible fight nodes only).
   3. One `elite` in column 3 or 4 (eligible fight nodes only).
   4. One `kiosk` in column 3 or 4 (eligible fight nodes only, not the elite node).
4. Remaining nodes stay `fight`.

### Edges

- `c0n0` connects to every column 1 node.
- Every column 4 node connects to `c5n0`.
- For a node in column `c` (1..3) at row `r`, connect to each node in column `c+1` whose row is in `{r-1, r, r+1}`. If that set is empty (should not happen), connect to the next-column node with the nearest row, breaking ties toward the lower row.

The player always has at least one outgoing edge; from the start they have two.

### Resolving nodes

- `start` — no encounter. Player chooses an edge.
- `fight` — pick one authored encounter from the column's fight pool with `pick(rngNode, pool)` where `rngNode = mulberry32(hashSeed(runSeed, "enc", nodeId))`. Then `resolveBattle`. On a win: gain **2 tokens** and a draft of **1 of 3** cards from the reward pool (`pickN` of 3 distinct card ids the player does not already have in the bag if possible; if the pool is exhausted, duplicates are allowed). On a loss or draw: no reward, run continues.
- `elite` — same, from the elite pool. On a win: **4 tokens** and a 1-of-3 draft from the elite reward pool (rarer cards included). Loss or draw: no reward, run continues.
- `stray` — offer 3 monster card ids from the stray pool (`pickN`). Player picks one. It is created as a new instance at base stats and added to the bag if `bag.length < 8`; if the bag is full, the player must release (send to this run's `released` list — comes home after) one bag or GY monster first, or decline the stray. Gain **1 token**.
- `event` — pick one authored event from the event pool with the node seed, show its text and 2–3 choices, apply the scripted effect. See Events below.
- `kiosk` — player chooses exactly one: (a) **Claim** one monster of their choice from their GY back to the bag at max health (if GY is empty, this option is disabled); (b) **Enrich** one bag monster that is not in the GY with `runAttackMod += 1` or `runHealthMod += 1` (player's choice; this is not Training and does not increment `trainCount`); (c) **Petty cash:** gain **2 tokens**.
- `boss` — the authored boss encounter. On a win: **6 tokens**, one authored boss reward card (see Boss), run ends in a win. On a loss or draw: run ends in a loss, no boss reward.

Map UI: a desktop-width node graph, current node highlighted, reachable next nodes clickable, completed path visible. Do not require phone layout.

## Training

House only, Training Yard, not during a run. The UI must show the token cost and the resulting attack or health before the player confirms.

- Cost: **1 token**.
- Effect: the player chooses +1 permanent attack **or** +1 permanent max health on one collection monster.
- Each instance has `trainCount`. Maximum **3** trainings per instance, in any mix of attack and health.
- Soft Brick: attack training is not allowed (the +1 attack option is disabled); health training is allowed and counts toward the 3.
- Cannot train a monster that is still unclaimed in Cold Storage (claim it first).

## Fusion

Pound only, Binding Room, not during a run. This is in the first version.

- Inputs: exactly two different instances from the collection (claimed). Same `cardId` is allowed. Both must have `fusionGeneration < 2`.
- Cost: **2 tokens**.
- Attached items on either input are unattached and returned to the item inventory before the inputs are removed.
- Inputs are removed from the collection and cease to exist as instances.
- Output is a new instance:
  - `cardId`: the **primary** (first selected) `cardId`.
  - Ability: the primary's ability (looked up from data by `cardId`).
  - `attack = max(input1.attack, input2.attack) + 1`, except if the primary is `soft_brick`, `attack = 0`.
  - `health = max(input1.health, input2.health) + 1`.
  - `trainCount = 0` (the new body can be trained up to 3 times).
  - `fusionGeneration = max(input1.fusionGeneration, input2.fusionGeneration) + 1` (will be 1 or 2).
  - `fusedFrom = [primary.cardId, secondary.cardId]`.
  - No item attached.
- The output goes to the collection, stamped CONSOLIDATED in UI (keep the primary's name).
- No undo.
- Cannot fuse unclaimed Cold Storage monsters (claim first).

## Graveyard and Cold Storage

During a fight and run: as in Battle rules and Zones.

After a run, all player monsters that ended in the GY or in `released` are moved to **Cold Storage**. Survivors go to the collection.

Cold Storage (pound station):

- The player may **Claim** any one monster into the collection at current permanent stats, free.
- **Claim All** does that for every monster in Cold Storage, free.
- When claiming, the player may optionally spend **2 tokens** on that monster to add **+1 max health** (once per monster per stay at the pound). This is not a Training and does not increment `trainCount`.
- If the player starts a new run with any monster still in Cold Storage, those remaining auto-claim at base (current) stats with no paid +1. Nothing is ever deleted.

Mid-run retrieval: kiosk Claim, plus card and trick revives described in the card list. Revived mid-run monsters return to the bag (and Walk if a slot is given) at the health the effect states, or at max health for a kiosk Claim.

Consumed / released cards are not in the GY for the rest of the run (they cannot be revived mid-run) but still go to Cold Storage afterward. Fun, not punishing: the collection is not permanently reduced by fainting or consuming.

## Starting inventory

Give the player these collection instances at new game, all `trainCount 0`, `fusionGeneration 0`, base stats:

Monsters: `alley_moth`, `drainpipe_hound`, `soft_brick`, `filing_imp`, `overtime_bat`, `bin_cat`, `night_stench`, `tooth_jar`.

Items: `paper_collar`, `day_old_chow`.

Tricks: `lights_out`.

Tokens: **3**.

`unlockedCardIds` should include all starter card ids plus every id in this spec (so drafts can award them). A future lock is optional; M1 may treat the whole list as unlocked for drafts.

## Card data

Clash attack is `attack + tempAttack` unless the card says otherwise. All ability numbers are integers. "This fight" buffs clear when the fight ends.

### Monsters (16)

| id | Name | Atk | HP | Ability |
|----|------|-----|----|---------|
| `alley_moth` | Alley Moth | 2 | 3 | **On faint:** your new Front (the monster that is in slot 0 after the following compact, if any) gets `tempAttack += 1` for the rest of this fight. If no ally remains, this does nothing. |
| `drainpipe_hound` | Drainpipe Hound | 3 | 4 | **The first time this becomes Front:** it strikes twice that exchange (two hits of its snapshot attack, simultaneous with the enemy snapshot). |
| `filing_imp` | Filing Imp | 1 | 2 | **Start of fight:** set this monster's clash attack equal to the enemy Front's clash attack at this moment (copy into a this-fight override, replacing its own `attack + tempAttack` base for the rest of the fight, not including later enemy buffs). If there is no enemy Front, do nothing. |
| `soft_brick` | Soft Brick | 0 | 7 | **Guardian.** Clash outgoing is always 0. At the start of each exchange, after compact, if this is in the Walk and not in slot 0, swap with slot 0. Attack cannot be raised. |
| `gutter_choir` | Gutter Choir | 2 | 4 | **Grow.** At clash snapshot, this has `+1` temp attack for each card in **your** Graveyard, to a maximum of `+3`. Recalculate from current GY length at each snapshot (faints from the current exchange are not in the GY yet). |
| `claim_stub` | Claim Stub | 1 | 3 | **Start of fight:** if your Graveyard has at least one card, revive the top card to the last empty Walk slot at its max health. If the Walk is full, send it to the bag instead (not in this fight). |
| `tooth_jar` | Tooth Jar | 2 | 3 | **When an allied monster enters your Graveyard:** this gains `+1` current and max health for the rest of this fight, if this is still living in the Walk. |
| `night_stench` | Night Stench | 3 | 2 | **On strike:** the enemy Front gets `tempAttack -= 1` (clash attack minimum 0) for the rest of this fight. |
| `paper_louse` | Paper Louse | 2 | 2 | **On faint:** if the enemy Graveyard has at least one card, consume its top card (to that side's released list for the fight/run; encounter cards are simply gone) and deal 2 damage to the current enemy Front. If the enemy GY is empty, do nothing else. This consume happens before this-exchange enemy faints are sent to the GY. |
| `shift_lead` | Shift Lead | 3 | 3 | **Start of fight:** if this is not in slot 0, swap with slot 0. Then this gets `tempAttack += 1` for the rest of this fight. |
| `lost_and_found` | Lost-and-Found | 1 | 5 | **On faint, once per fight:** instead of going to the Graveyard, this is revived to the last empty Walk slot at 2 health (`flags.lostAndFoundUsed = true`). A second faint in the same fight is a normal faint. |
| `stamp_fiend` | Stamp Fiend | 4 | 2 | **On strike:** if your Graveyard has at least 2 cards, deal 1 additional damage to the enemy Front (a third log hit if Drainpipe also doubled; this extra hit is after the clash hits and uses the Front at on-strike time). |
| `bin_cat` | Bin Cat | 2 | 3 | **After an allied monster is sent to your Graveyard:** if this is living, in the Walk, and not in slot 0, swap with the ally immediately in front of it (slot `i-1`). One slot only, per trigger. |
| `redacted_hound` | Redacted Hound | 2 | 5 | **Start of fight:** if `fusionGeneration >= 1`, this gets `tempAttack += 2` this fight. (A non-fusion copy still functions as a 2/5 body.) |
| `overtime_bat` | Overtime Bat | 1 | 4 | **On faint:** deal 1 damage to the enemy Front, then 1 damage to the next living enemy behind it (slot 1 if occupied after considering current health; if that slot is empty or already 0, skip the second hit). |
| `missed_shift` | Missed Shift | 3 | 5 | **Start of fight:** if your Graveyard is empty, `tempAttack -= 1` this fight. If your Graveyard has 3 or more cards, `tempAttack += 2` this fight. |

### Items (5)

Items attach to one monster in the roster / bag. At most one item per monster. Applied at fight-copy time.

| id | Name | Effect |
|----|------|--------|
| `paper_collar` | Paper Collar | `+1` max health (and current, at fight start). Flavor: stamped Property of the Pound. |
| `day_old_chow` | Day-Old Chow | `+2` attack while attached. |
| `claim_ticket` | Claim Ticket | **Start of fight** (as an item ability on the wearer, after tricks, in the wearer's slot order among SOF abilities): if your GY has a card, revive the top card to the last empty Walk slot at max health, or to the bag if the Walk is full. |
| `splint_stamp` | Splint Stamp | The first time the wearer would be sent to the GY this fight, it is instead revived in the **same slot** at 1 health (`flags.splintUsed = true`) and is not sent. This is a revive during on-faint, before send. |
| `mute_muzzle` | Mute Muzzle | `-1` attack (minimum 0) and `+3` max health while attached. |

### Tricks (4)

Equipped on the run, fire at the start of one fight (see trick use rule), side of the owner, before SOF monster abilities.

| id | Name | Effect |
|----|------|--------|
| `lights_out` | Lights Out | Both sides get `skipNextExchange = true`. The next exchange, both Fronts deal 0. |
| `roll_call` | Roll Call | If your GY has a card, revive the top card to the last empty Walk slot at max health `+ 1` this fight (set current and max to max+1), or to the bag at max health if the Walk is full. |
| `false_alarm` | False Alarm | Swap your slot 0 with your last occupied slot (no-op if only one monster). Then your new Front gets `tempAttack += 1` this fight. |
| `inventory_error` | Inventory Error | If your GY has a card, consume the top card and give your Front `tempAttack += 2` and `+2` current and max health this fight. If your GY is empty, give your Front `tempAttack += 1` instead. |

## Encounters

Enemy walks are authored `MonsterInstance`-like objects at the listed stats (do not pull from the player's collection). Fill unused slots with `null`. Enemy GY starts empty in each fight (encounter sides do not persist a GY across nodes).

### Fight pool, column 1

- `c1_a`: Filing Imp 1/2, Alley Moth 2/3
- `c1_b`: Bin Cat 2/3, Overtime Bat 1/4

### Fight pool, column 2

- `c2_a`: Night Stench 3/2, Alley Moth 2/3, Paper Louse 2/2
- `c2_b`: Soft Brick 0/7, Filing Imp 1/2
- `c2_c`: Drainpipe Hound 3/4, Bin Cat 2/3

### Fight pool, column 3

- `c3_a`: Gutter Choir 2/4, Tooth Jar 2/3, Alley Moth 2/3
- `c3_b`: Shift Lead 3/3, Night Stench 3/2, Overtime Bat 1/4

### Fight pool, column 4

- `c4_a`: Stamp Fiend 4/2, Missed Shift 3/5, Paper Louse 2/2
- `c4_b`: Lost-and-Found 1/5, Drainpipe Hound 3/4, Night Stench 3/2

### Elite pool

- `elite_a`: Soft Brick 0/8, Stamp Fiend 4/3, Gutter Choir 2/5, Claim Stub 1/3
- `elite_b`: Redacted Hound 2/6, Missed Shift 3/6, Tooth Jar 2/4

### Boss

Id: `street_supervisor`. Name shown: The Street Supervisor.

Walk:

- `supervisor` (unique, not in the player collectible set for M1; may be awarded as a cosmetic / collectible copy after a win — see reward) 4/9, ability: **On faint, once per fight:** revive to the last empty Walk slot at 3 health (same pattern as Lost-and-Found).
- Night Stench 3/3
- Soft Brick 0/8
- Stamp Fiend 4/3

Boss reward on a win: a new player instance of `redacted_hound` at base 2/5, plus the 6 tokens. If the player already has two or more Redacted Hounds, award `missed_shift` instead (base 3/5). Also add `supervisor` to `unlockedCardIds` for later use if desired; do not put the 4/9 boss body in the collection in M1.

`supervisor` card data (for the encounter and log text):

- id: `supervisor`
- name: Street Supervisor
- 4/9
- On faint, once per fight: revive to the last empty Walk slot at 3 health.

## Reward and stray pools

**Normal reward pool** (1 of 3 after a fight win): any of the 16 monster ids, 5 item ids, and 4 trick ids, weighted equally as card ids, excluding a pick that would be a fourth copy of the same `cardId` already in the bag+collection+Cold Storage if other options exist.

**Elite reward pool:** same list, but prefer (pick from a filtered list first if non-empty) `claim_stub`, `gutter_choir`, `lost_and_found`, `stamp_fiend`, `missed_shift`, `redacted_hound`, `claim_ticket`, `splint_stamp`, `roll_call`, `inventory_error`. If you cannot fill 3, backfill from the normal pool.

**Stray pool:** the 16 monster ids only.

## Events

Pick one authored event per event node, without replacement across the run if possible (track used event ids on the run). Four events. Event titles and Lark lines are flavor only. Each option's button or row must show the full mechanical effect (and cost, and the named card or monster it will touch) before the player commits. Unless a section below says otherwise, a "Leave" option is available and does nothing. Disabled options stay visible and say why.

1. **the_jar** — Title: "A jar, half full, on a shelf." Lark, optional: "Leave it, or do not."
   - "Release the top of your Graveyard for the rest of this run. Gain 3 tokens." Shows the named top card. Moves it to `released`. Disabled if the GY is empty ("Graveyard is empty").
   - "Give one creature +1 attack for the rest of this run." The player picks a bag monster that is not in the GY; then `runAttackMod += 1` on that instance. The option lists eligible monsters by name and current attack. Disabled if none are eligible.
   - "Leave." No effect.
2. **unsigned_form** — Title: "A blank card is pinned to the door."
   - "Take the card." Gain a new `claim_ticket` item instance. Show the item's effect: at the start of a fight, revive the top of your Graveyard to the back of the Walk (or to the bag if the Walk is full).
   - "Take 2 tokens." Gain 2 tokens.
   - "Leave." No effect.
3. **noise_after_hours** — Title: "Something in the alley is watching the door."
   - "Fight." Immediate fight vs encounter `c2_a`. Show the enemy Walk. Win: 2 tokens and a normal 1-of-3 draft. Loss or draw: no reward, the event ends, the run continues.
   - "Spend 2 tokens and walk on." No fight. Disabled if the player has fewer than 2 tokens ("Need 2 tokens").
   - "Leave" is omitted here because walking on without paying would skip a fight for free; the two options above are the only choices, both fully labeled.
4. **wrong_bin** — Title: "A closed stall. Something moves inside."
   - "Take the creature." Add a new `paper_louse` at base stats (2/2; on faint: if the enemy Graveyard has a card, consume it and deal 2 to the enemy Front) to the bag. If the bag is full, the player must first choose a bag or GY monster to release for the rest of the run (it still comes home after), or cancel this option.
   - "Bring one creature back from your Graveyard, at full health." The player chooses which GY monster. Disabled if the GY is empty ("Graveyard is empty").
   - "Leave." No effect.

## Lark lines

Show at most one short line at a time, from the contextual list below, without immediate repeats if possible (a rotating index stored on the save is enough). Do not ad-lib. Do not add jokes. Lines are flavor only: they never change rules, outcomes, or available choices, and they must be skippable. Fifteen lines, and no others, for M1–M3:

1. `arrival` — "You can leave them here. The house will keep them." (first arrival)
2. `desk` — "The pens are down the hall. I will be here." (Front Hall)
3. `training` — "They will come back heavier. Or they will not." (Training Yard)
4. `binding` — "Two go in. One returns." (Binding Room, after the result is already shown)
5. `cold` — "They are not gone. They are waiting in the quiet." (Cold Storage)
6. `claim` — "Take them when you are ready." (Cold Storage, on claim)
7. `gate` — "The gate is open." (Night Gate, leaving)
8. `win_empty` — "You brought them all back." (won a run with an empty Graveyard)
9. `win_gy` — "Some of them are in the quiet. They can be taken home." (won a run with a non-empty Graveyard)
10. `loss` — "The street does not keep what you send. Come in." (lost a run)
11. `gy` — "The pile is only a place to wait." (first time the player opens the run Graveyard)
12. `boss` — "Something at the end of the street is waiting." (entering the boss node)
13. `stray` — "If it followed you, it stays." (after taking a stray)
14. `idle` — "I am still here." (occasional Front Hall idle, rare)
15. `night` — "It is late. That is when this house is for." (returning from a run, if no more specific win/loss line applies)

Do not rotate extra idle jokes through the desk. If no contextual line fits, show nothing.

## Save data

Key: `night-pound-save-v1`. JSON only. No `Map`, no class instances, no functions.

```ts
interface SaveData {
  version: 1;
  collection: MonsterInstance[];
  items: ItemInstance[];
  tricks: TrickInstance[];
  tokens: number;
  coldStorage: MonsterInstance[];
  unlockedCardIds: string[];
  nextInstanceSeq: number;
  larkLineIndex?: number;
  settings: {
    volume?: number;
  };
  run: null | RunState;
}

interface RunState {
  seed: number;
  map: {
    nodes: MapNode[];
    edges: { from: string; to: string }[];
    usedEventIds: string[];
  };
  currentNodeId: string;
  visitedNodeIds: string[];
  bag: MonsterInstance[];
  graveyard: MonsterInstance[];
  released: MonsterInstance[];
  walk: (string | null)[]; // instance ids, length 4
  equippedTrickId: string | null;
  trickSpent: boolean;
  tokensEarnedThisRun: number;
  status: "active" | "won" | "lost";
}

interface MapNode {
  id: string;
  col: number;
  row: number;
  type: "start" | "fight" | "elite" | "event" | "stray" | "kiosk" | "boss";
  encounterId?: string; // assigned when generated or when first entered
  eventId?: string;
  cleared: boolean;
}
```

Write the save after every node resolution, after every pound action, and on start / end of a run. On boot, if `run.status === "active"`, offer Continue.

## Phaser scenes (suggested)

`Boot`, `Menu`, `Pound` (house hub), `Pens` (collection inspect), `Training`, `Binding`, `ColdStorage`, `Roster`, `Map`, `Battle` (replay log, then continue), `Event`, `Draft`, `RunSummary`, `PvpLobby`, `PvpResult`.

Battle scene: play the log with readable numbers, step-up motion, and a visible GY pile for both sides. Allow a skip/fast-forward control for playtest. Do not let the player input during the replay.

Desktop layout only (a comfortable 1280×720 or similar game size, letterboxed if needed). `base: "./"` in Vite.

## Multiplayer

M1 is single-player only. **M2 includes a proof-of-concept 1v1 browser PvP**, described in the section of that name below. Keep these invariants in `src/sim/` for that PoC and for a later mode that can add "a two-player fight after every map until one remains":

- `resolveBattle(sideA, sideB, seed)` is side-neutral and deterministic.
- `BattleLog` and `SaveData` / a future `RosterSnapshot` are JSON-serializable.
- After a later full mode, a player could submit `{ walk, graveyard, bag, trickCardId }` plus the map seed. A shared fight seed would resolve the 1v1. Loser is eliminated; winners play another map, then fight again, until one remains.
- The M2 PoC is a single live fight from saved lineups, not that tournament. No matchmaking, player accounts, or ranking in M1–M3.

## PvP proof of concept (M2)

Scope: two desktop browsers, one lobby joined by a room code, one battle using each player's saved lineup, a result screen. No matchmaking, accounts, ranking, or map-then-fight bracket.

### Transport

The game is a static site on GitHub Pages, so the PoC must not require our own backend or player accounts.

**Chosen: PeerJS (npm `peerjs`, 1.5.5 as of June 2025; docs at https://peerjs.com) over WebRTC data channels.** A static Pages build can include the client library and open a `DataConnection` between two browsers. This pattern is in current use on GitHub Pages sites.

Signaling uses the **public PeerJS Cloud broker at `0.peerjs.com`** (default host, port 443). Players do not create accounts there. It is a third-party signaling service, not a game server: it only brokers the WebRTC handshake. After the connection opens, lineup commits, reveals, and log hashes travel peer-to-peer. Default ICE includes Google's public STUN server `stun:stun.l.google.com:19302`. The PoC does **not** ship a TURN server; two browsers on the same machine or a typical home NAT should connect, but some symmetric NATs or locked-down networks may fail. If the public broker is down, the lobby cannot form. Document this limitation on the lobby screen in one short line.

Options considered and not chosen:

- **Self-hosted PeerServer** — no player accounts, but needs a host we do not have on GitHub Pages.
- **Trystero** (public Nostr / MQTT / BitTorrent relays, no accounts) — also works from a static site; a room-by-name API is a fine later swap, but PeerJS maps more directly onto "host makes a code, guest enters it."
- **Firebase, Supabase, PartyKit, or a custom socket server** — need a project or account we would operate; rejected for this PoC.
- **Manual copy of SDP offers** — no third party, unusable UX.

### Lobby

1. The host clicks Create Room. The client requests a Peer id of the form `np-XXXXXX` (six characters from a clear alphabet: `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`). If the id is taken, retry with a new code. Show the code and a Copy control. The host waits.
2. The guest clicks Join Room, types the code (case-insensitive, ignore spaces and the `np-` prefix if pasted), and connects with `peer.connect("np-XXXXXX")`.
3. Either player may leave; the other sees that the connection closed and returns to the lobby. No reconnect logic beyond "make or join a new room" is required for the PoC.
4. Each player picks a **saved lineup** from their local collection: a Walk of 1 to 4 monsters (with attached items), and an optional trick. Graveyards start empty. Show the Walk and each card's stats and ability text before Ready. A player can change the lineup until they click Ready. Ready is not a hidden lock: the UI says "your lineup will be committed and cannot be changed for this fight."

### Commit-reveal and seed

Use `crypto.subtle.digest("SHA-256", ...)` in both browsers.

Canonical JSON: UTF-8, object keys sorted, no insignificant whitespace, numbers as integers. A lineup payload is `{ walk: [...], trickCardId: string | null, nonce: string }` where `nonce` is 16 random bytes as lowercase hex from `crypto.getRandomValues`, and each walk slot is `null` or `{ cardId, attack, health, fusionGeneration, trainCount, itemCardId, runAttackMod, runHealthMod }` in that key order.

1. After both players are Ready, each client computes `commitHash = hex(SHA-256(canonical JSON of payload))` and sends `{ type: "commit", hash: commitHash }` only. Do not send the lineup or nonce yet.
2. When both commits are in, each client sends `{ type: "reveal", payload }`.
3. Each client checks `hex(SHA-256(canonical JSON of the other's payload)) === their commit hash`. On mismatch, abort with "Lineup check failed" and return to the lobby. Neither fight starts.
4. Side assignment is deterministic and not chosen by either player: the lexicographically smaller `commitHash` is side A; the other is side B. If hashes are equal (astronomically unlikely), abort and ask them to ready again.
5. `sharedSeed` is the first 32 bits (unsigned) of `SHA-256` of the UTF-8 string `commitA + "|" + commitB` with the two hashes in lexicographic order.

This order means neither player can change a lineup after seeing the other's.

### Resolve and desync check

1. Both clients build `BattleInput`s from the revealed payloads (empty graveyards, bag unused) and run `resolveBattle(sideA, sideB, sharedSeed)` from `src/sim/`. Phaser does not re-implement the fight.
2. `logHash = hex(SHA-256(canonical JSON of the BattleLog))`. Exchange `{ type: "logHash", hash }`.
3. If the hashes differ, show "The two games did not agree. This fight is void." and do not display a winner. If they match, both clients replay the same log (reuse the single-player battle replay) and then show a result screen: win, loss, or draw, with both final Walks and Graveyards visible.
4. Flavor: no extra Lark lines are required in PvP. If any line is shown, it is skippable and does not change the result.

Suggested scenes: `PvpLobby`, reuse `Battle`, `PvpResult`.


## Milestones

### M1 — First playable

Map with route choices, battles, collection and lineup builder, Graveyard, placeholder art.

Includes:

- Project boots in a desktop browser (`npm run dev` and a Vite production build).
- New game grants the home collection. Starting a run opens Search the Pound instead of a roster grid: six searches, keep or put back on the item and trick finds, then set the Walk.
- A seeded 6-column map is generated and shown. The player can choose routes and resolve fight, elite, stray, event, kiosk, and boss nodes as specified (kiosk Claim and events that need it should already talk to the GY).
- `resolveBattle` in `src/sim/` with unit tests for: simultaneous faint, Soft Brick swap, Drainpipe double strike, Lights Out skip, Lost-and-Found once-per-fight revive, stall draw, Gutter Choir cap, and "same inputs + seed ⇒ identical log."
- Battle scene replays the log with visible damage, step-up, and both Graveyards.
- Fainted player monsters persist in the run GY; the player cannot put them in the next Walk unless revived or claimed at a kiosk.
- Rewards and strays add instances to the bag / collection as specified.
- `localStorage` save and continue.

**Done when:** Rom can start a run from the starting collection, pick routes on a generated map, watch deterministic auto-battles, see fainted monsters go to a visible Graveyard, collect rewards or strays, rebuild the Walk between fights, finish or fail a run, and reload the save.

### M2 — Base and PvP proof of concept

Training, fusion, Graveyard retrieval, sparse Lark lines, and a 1v1 browser PvP proof of concept.

Includes:

- House hub with the Front Hall, Pens, Training Yard, Binding Room, Cold Storage, Roster Board, Night Gate.
- Training and fusion at the token costs and limits in this spec. Training, fusion, Cold Storage claims, kiosk picks, event options, and drafts all show the effect and cost before the player confirms.
- After a run, GY / released monsters appear in Cold Storage. Claim, Claim All, and the optional 2-token +1 max health work. Unclaimed monsters auto-claim at the next Night Gate.
- Lark lines from the list in this spec may fire in the listed contexts (Front Hall, Binding Room, Training Yard, Cold Storage, run win, run loss, Night Gate). They are skippable and never block or change a choice. Do not add further joke lines.
- A full single-player loop — map, house actions, next run — needs no debug jumps.
- PvP PoC as specified in "PvP proof of concept (M2)": PeerJS room code, commit-reveal lineups from each player's saved collection, shared seed, both clients run `resolveBattle`, log-hash desync check, replay, result screen.

**Done when:** Rom can play a full single-player loop without debug jumps, including train, fuse, and claim; and when two desktop browsers can join a room by code, each commit a saved lineup, watch the same deterministic fight, and see the same result (or a clear desync or commit-failure message).

### M3 — Art, boss, and polish

Flash-style SVG art pass, boss, polish.

Includes:

- Code-authored SVG (thick outlines, 2–4 flat colors) for all 16 collectible monsters, items, tricks, the Street Supervisor, the map chrome, and the pound.
- The boss node is a distinct, readable fight with its own art and Lark line.
- Production build deploys to GitHub Pages and plays in a desktop browser.
- Pass over log readability, fast-forward, and obvious playtest bugs.

**Done when:** Rom can open the GitHub Pages URL in a desktop browser and play the MVP in the finished Flash-style look, including the boss.

## Out of scope for M1–M3

Phone layout, citations, music as a must, matchmaking, player accounts, ranking, a full map-then-fight PvP tournament, a TURN server, and any permanent loss of collection monsters from fainting. The M2 1v1 room-code PoC is in scope.
