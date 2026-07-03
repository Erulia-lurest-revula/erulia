/**
 * All art lives behind this manifest. Every texture the game uses is listed
 * here with its source; swapping the procedural placeholders for real
 * CC0 pixel art later means changing `source` entries to sprite-sheet URLs
 * and adding the license to ASSETS.md — no scene code changes.
 */

export const TILE_SIZE = 32;

export type TextureSource =
  | { kind: "procedural" } // drawn at boot by components/town/game/textures.ts
  | { kind: "file"; url: string; license: string }; // real art, credited in ASSETS.md

export interface TextureEntry {
  /** Phaser texture key. */
  key: string;
  width: number;
  height: number;
  source: TextureSource;
  description: string;
}

const t = (key: string, description: string, width = TILE_SIZE, height = TILE_SIZE): TextureEntry => ({
  key,
  width,
  height,
  source: { kind: "procedural" },
  description,
});

export const TILESET_MANIFEST = {
  grass: t("tile-grass", "Base ground, warm green with speckle"),
  grassDark: t("tile-grass-dark", "Grass variant for subtle checker pattern"),
  path: t("tile-path", "Dirt path"),
  tree: t("tile-tree", "Tree — collidable, borders the map", 32, 48),
  wall: t("tile-wall", "Exterior house wall"),
  roof: t("tile-roof", "House roof (tinted per roster index at runtime)"),
  door: t("tile-door", "House door — the enter interactable"),
  sign: t("tile-sign", "House sign post"),
  floor: t("tile-floor", "Interior wood floor"),
  wallInterior: t("tile-wall-int", "Interior wall"),
  desk: t("tile-desk", "Interior desk", 64, 32),
  terminal: t("tile-terminal", "Interactable terminal on the desk"),
  rug: t("tile-rug", "Interior door mat / exit rug"),
  player: t("player", "The founder player character", 32, 40),
  villager: t("villager", "Villager base — per-agent variants generated as `villager-<agentId>` with roster-derived colors", 32, 40),
  bubbleDots: t("bubble-dots", "Working '…' thought bubble", 24, 20),
  bubbleGold: t("bubble-gold", "Awaiting-gate gold ! bubble", 24, 20),
  bubbleRed: t("bubble-red", "Blocked red ! bubble", 24, 20),
  sparkle: t("sparkle", "Done-recently celebration sparkle", 12, 12),
  fountain: t("tile-fountain", "Town-square fountain", 64, 64),
  board: t("tile-board", "Notice board", 48, 40),
  mailbox: t("tile-mailbox", "Player mailbox", 32, 32),
  table: t("tile-table", "Meeting-table segment"),
  chair: t("tile-chair", "Chair"),
  bookshelf: t("tile-bookshelf", "Archive bookshelf", 32, 48),
  bed: t("tile-bed", "Bed", 32, 48),
  papers: t("tile-papers", "Gate documents on the approval desk"),
  flowers: t("tile-flowers", "Town-XP level 1 cosmetic flower tufts"),
  banner: t("tile-banner", "Town-XP level 2 celebratory banner pole", 32, 48),
  windowGlow: t("window-glow", "Warm lit-window glow (working agents, dusk/night)", 16, 20),
  ring: t("interact-ring", "Pulsing highlight under the nearest interactable", 48, 24),
  dust: t("fx-dust", "Footstep / arrival dust puff", 12, 8),
  firefly: t("fx-firefly", "Night ambient firefly", 6, 6),
  leaf: t("fx-leaf", "Day ambient drifting leaf", 8, 8),
  cart: t("vehicle-cart", "Golf cart ride (phone-spawned)", 56, 40),
  segway: t("vehicle-segway", "Segway ride (phone-spawned)", 24, 40),
  guideArrow: t("guide-arrow", "Quest-tracking pointer above the player", 28, 22),
  coffeeMachine: t("tile-coffee", "HQ coffee machine (idle agents recharge here)", 32, 44),
  gymRack: t("tile-gym", "HQ gym rack (real self-improvement runs show here)", 48, 40),
  plant: t("tile-plant", "Office plant", 24, 36),
} as const;

export type TextureId = keyof typeof TILESET_MANIFEST;
