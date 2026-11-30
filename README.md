# The Night Pound

A single-player, desktop-browser auto-battler. You will collect monster cards, walk a small map, and send 4-card lineups into deterministic auto-battles. This repository is the foundation: the game shell, a deterministic battle simulator, and deploy to GitHub Pages. Combat, routes, training, and fusion rules are not designed yet.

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

`npm run dev` opens the game. From the title, start a run, pack up to 6 creatures, and open the gate. The climb runs from the gate at the bottom to a boss. The top bar shows team health, gold, floor, bag, and graveyard. A fight shows both Walks before Fight. Skip and Faster stay on the battle screen. A version 1 save is replaced, and the title says so. A save is written to `localStorage` (`night-pound-save-v1`). Reload the page to continue an active run.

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
