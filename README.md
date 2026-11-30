# The Night Pound

A single-player, desktop-browser card game. You search the Night Pound for creatures, climb a map, and fight by playing their cards at the enemies you choose.

## Play

Hosted game (after the first successful deploy):

https://romvacuousgit.github.io/GRok-bot-test-game/

Publishing does not happen until GitHub Pages is switched to GitHub Actions. That is a one-time repository setting. See [GitHub Pages](#github-pages).

## Requirements

- Node.js 22 or newer
- npm

## Scripts

```bash
npm ci
npm run dev
npm test
npm run typecheck
npm run build
npm run preview
```

| Command | What it does |
| --- | --- |
| `npm ci` | Installs the lockfile. |
| `npm run dev` | Opens the game at http://localhost:5173. |
| `npm test` | Runs the unit tests. |
| `npm run typecheck` | Typechecks the game and the DOM-free sim project. |
| `npm run build` | Typechecks, then writes `dist/`. |
| `npm run preview` | Serves the production build. |

`npm run dev` opens the game on the main menu. Continue resumes a saved run. New run searches the Pound. Settings, How to Play, and Credits are on that menu. Settings (volume, animation speed, hints) are stored separately from the run, in `localStorage` (`night-pound-settings-v1`).

Esc opens the pause menu during a run: Resume, How to Play, Settings, Abandon Run, and Quit to Main Menu. Esc closes it. F9 opens the debug panel (labeled DEBUG) in any scene. It can change gold, the party, the deck, the map, the seed, and the open fight. Those changes go through the sim. A version 1 or 2 save is replaced, and the title says so. The run itself is `night-pound-save-v1`. Reload the page to return to the main menu.

The battle rules, map, and card list are in [docs/DESIGN.md](docs/DESIGN.md). Training, fusion, and the 1v1 room are later milestones.

## GitHub Pages

Pushes to `main` run [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). The workflow builds the game and publishes `dist/` with the official GitHub Pages actions (`configure-pages`, `upload-pages-artifact`, `deploy-pages`).

**Manual step, once:** in this repository open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**. Until that source is selected, the Deploy workflow cannot publish, and the URL above will 404.

The Vite `base` is `"./"`, so scripts and styles load from the repository subpath instead of the domain root.

Pull requests run [`.github/workflows/ci.yml`](.github/workflows/ci.yml): typecheck, test, and build.

## Layout

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the sim / render split and the later PvP plan.

```
src/sim/       pure battle and save logic
src/data/      card definitions and the stub lineup
src/game/      Phaser scenes
src/storage/   localStorage adapter
```
