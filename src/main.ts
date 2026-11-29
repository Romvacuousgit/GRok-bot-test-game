import { createGame } from "./game/createGame";

const parent = document.getElementById("app");
if (!parent) {
  throw new Error("Missing #app mount point.");
}

const game = createGame(parent);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    game.destroy(true);
  });
}
