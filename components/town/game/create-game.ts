/**
 * Phaser game factory. This module (and everything it imports from ./)
 * touches `window`, so it is only ever loaded via dynamic import inside a
 * client-side effect — never at SSR time.
 */

import * as Phaser from "phaser";
import { TownScene } from "./town-scene";
import { InteriorScene } from "./interior-scene";
import { CivicScene } from "./civic-scene";

export function createGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: "#1d2418",
    pixelArt: true,
    roundPixels: true,
    physics: { default: "arcade", arcade: { debug: false } },
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: "100%",
      height: "100%",
    },
    scene: [TownScene, InteriorScene, CivicScene],
  });
}
