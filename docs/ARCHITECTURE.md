# Architecture

The Night Pound keeps rules and rendering apart so a later server can resolve battles for two humans with the same code the browser uses.

```
src/data  ---> card instances ---> src/sim/resolveBattle ---> BattleLog ---> src/game
                                        |
                                        +-- no Phaser, no DOM, no clock, no unseeded randomness

src/storage  -- localStorage --> SaveData defined in src/sim
```

## Sim

`src/sim` is plain TypeScript. It does not import Phaser, the DOM, or `src/data`. A second TypeScript project, `tsconfig.sim.json`, typechecks it with the DOM library removed. Unit tests also scan those files for renderer imports, `Math.random`, and clock calls.

Everything the sim returns is JSON-serializable data: card instances, save files, and battle logs. There is no class hierarchy in the rules.

`resolveBattle(sideA, sideB, seed)` is the battle entry point. It copies both lineups, walks a seeded generator, and returns a `BattleLog`. The same seed and the same inputs always produce the same log. The generator is mulberry32; the algorithm is written down in `src/sim/rng.ts` so another process can match it.

The current resolver is a placeholder. It alternates strikes, deals attack as damage, and stops when one side has no living card or a round cap is hit. Replace it when the real rules arrive. Callers can keep the same function shape.

Stats live on the card instance. The resolver does not look up the catalog, so a server can run a battle from the instances it was given without shipping content tables.

## Renderer

`src/game` is Phaser 3. Scenes draw state and, in battle, walk the log on a timer. Timing in the scene only paces the playback. It is not an input to the result.

Scenes in this milestone:

| Scene | Role |
| --- | --- |
| Boot | Loads a save, or writes a new one, then opens the title. |
| Title | Shows "The Night Pound". |
| Map | Placeholder routes. No travel rules. |
| Battle | Resolves the stub lineup and replays the log with rectangles. |

Sides on screen are labeled Side A and Side B. The scenes do not assume which side is the person at the keyboard.

## Saves

`SaveStore` in `src/sim/save.ts` is the storage port: `load`, `save`, and `clear`. `src/storage/localStorageSave.ts` implements it with `localStorage`. Tests use an in-memory store with the same shape. Saves carry `version: 1` so a later migration has a place to start. Unknown versions are rejected.

## PvP, later

A match can stay solo on the map, then hand both lineups to the same resolver:

1. The server imports `src/sim` and runs `resolveBattle(lineupA, lineupB, agreedSeed)`.
2. It stores or broadcasts the `BattleLog`. It does not trust a winner claimed by a client.
3. Each client replays that log. Playback speed can differ; the events do not.
4. Side A and Side B are assigned by the match (bracket slot, host, and so on), not hard-coded as "player" and "enemy".

Because the result is a pure function of the lineups and the seed, lag and wall-clock time cannot change it. A bracket that pairs survivors after each map is a loop around this function. The map, training, and fusion systems can stay client-side until a match needs them on the server. They should keep producing plain card instances and lineups so the battle contract does not change.

## What this milestone does not decide

Route choices, training, fusion, card abilities, rewards, and matchmaking are out of scope. The catalog numbers are stand-ins so the shell has something to draw.
