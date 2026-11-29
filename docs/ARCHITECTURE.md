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

`resolveBattle(sideA, sideB, seed)` copies both inputs and returns `{ result, log, sideA, sideB }`. The log is the ordered event list Phaser replays. The same inputs and seed always produce the same log. Mulberry32 and FNV-1a (`hashSeed`) are written down in `src/sim/rng.ts`. Map generation uses the run seed. A node battle uses `hashSeed(runSeed, "battle", nodeId)`.

Card behavior is selected by `cardId` inside the sim. `src/data` holds names and the text the UI shows. The sim does not import it. Run flow in `src/flow` is also free of Phaser: it builds inputs, applies results, and describes choices. Flavor text never changes those results.

M1 is single-player. The battle function stays side-neutral so the later 1v1 proof can call it with two lineups and one seed. That proof is not in this milestone.

## Renderer

`src/game` is Phaser 3. Scenes draw state and, in battle, walk the log on a timer. Timing in the scene only paces the playback. It is not an input to the result.

Scenes in this milestone:

| Scene | Role |
| --- | --- |
| Boot | Loads a save, or writes a new one. |
| Menu | Title, new game, start a run, continue. |
| Roster | Pack up to 6, set the Walk, attach items, equip a trick. |
| Map | The generated route. |
| Walk | Rebuild the Walk before a fight. |
| Battle | Replays the log. It does not roll the fight. |
| Choice | Events, the kiosk, strays, and drafts. Every option shows its effect. |
| Summary | Win or loss, then back to the menu. |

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
