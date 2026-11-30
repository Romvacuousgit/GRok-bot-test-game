import { createGame } from "./game/createGame";

const parent = document.getElementById("app");
if (!parent) {
  throw new Error("Missing #app mount point.");
}

void (async () => {
  await Promise.all([document.fonts.load("64px Creepster"), document.fonts.load("18px Nunito")]);
  const game = createGame(parent);
  if (import.meta.hot) {
    import.meta.hot.dispose(() => {
      game.destroy(true);
    });
  }
})();
