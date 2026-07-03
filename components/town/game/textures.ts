/**
 * Procedural placeholder art. Draws every `TILESET_MANIFEST` entry whose
 * source is "procedural" into a Phaser texture at boot. Real CC0 art
 * replaces these by flipping manifest entries to file sources — scenes only
 * ever reference manifest keys.
 */

import * as Phaser from "phaser";
import { TILESET_MANIFEST, type TextureEntry } from "@/lib/command-center/tileset-manifest";
import { agentLook, type AgentLook } from "@/lib/command-center/identity";
import { AGENT_ROSTER } from "@/lib/command-center/roster";

// Deterministic speckle offsets so tiles look hand-placed but never shift.
const SPECKLES: ReadonlyArray<readonly [number, number]> = [
  [5, 7], [13, 3], [22, 9], [28, 5], [3, 18], [11, 23], [19, 16], [26, 21], [8, 28], [24, 29], [16, 12], [30, 26],
];

type G = Phaser.GameObjects.Graphics;

function px(g: G, color: number, x: number, y: number, w = 2, h = 2): void {
  g.fillStyle(color, 1);
  g.fillRect(x, y, w, h);
}

function fill(g: G, color: number, w: number, h: number): void {
  g.fillStyle(color, 1);
  g.fillRect(0, 0, w, h);
}

const drawers: Record<string, (g: G) => void> = {
  "tile-grass": (g) => {
    fill(g, 0x76a95e, 32, 32);
    for (const [x, y] of SPECKLES) px(g, (x + y) % 3 === 0 ? 0x83b569 : 0x6a9a54, x, y);
  },
  "tile-grass-dark": (g) => {
    fill(g, 0x71a45a, 32, 32);
    for (const [x, y] of SPECKLES) px(g, (x + y) % 3 === 0 ? 0x7dae64 : 0x659450, x, y);
  },
  "tile-path": (g) => {
    fill(g, 0xc9a26b, 32, 32);
    for (const [x, y] of SPECKLES) px(g, (x + y) % 2 === 0 ? 0xb98f57 : 0xd4b07d, x, y);
    px(g, 0xb98f57, 0, 0, 32, 1);
    px(g, 0xd4b07d, 0, 31, 32, 1);
  },
  "tile-tree": (g) => {
    // trunk
    px(g, 0x7a5230, 13, 32, 6, 14);
    px(g, 0x5f3d22, 13, 32, 2, 14);
    // canopy: stacked blocks, darker at the base
    px(g, 0x2f6330, 4, 18, 24, 12);
    px(g, 0x3e7d3a, 2, 8, 28, 14);
    px(g, 0x549a4c, 6, 4, 20, 8);
    px(g, 0x66ab5c, 10, 2, 12, 4);
    px(g, 0x66ab5c, 8, 10, 4, 4);
    px(g, 0x2f6330, 20, 22, 6, 4);
  },
  "tile-wall": (g) => {
    fill(g, 0xe8dcc0, 32, 32);
    px(g, 0xd8c9a6, 0, 0, 32, 2);
    px(g, 0x8a6d4a, 0, 30, 32, 2); // baseboard timber
    px(g, 0x8a6d4a, 0, 0, 2, 32);
    px(g, 0x8a6d4a, 30, 0, 2, 32);
  },
  // Drawn near-white so a per-house setTint gives each roof its color.
  "tile-roof": (g) => {
    fill(g, 0xf2f2f2, 32, 32);
    px(g, 0xd6d6d6, 0, 10, 32, 2);
    px(g, 0xd6d6d6, 0, 22, 32, 2);
    px(g, 0xbfbfbf, 0, 30, 32, 2);
    px(g, 0xffffff, 0, 0, 32, 2);
  },
  "tile-door": (g) => {
    fill(g, 0x5f3d22, 32, 32);
    px(g, 0x8a5a33, 3, 3, 26, 29);
    px(g, 0x6e4527, 5, 5, 22, 25);
    px(g, 0xd8b25a, 23, 17, 3, 3); // knob
  },
  "tile-sign": (g) => {
    px(g, 0x7a5230, 14, 16, 4, 16); // post
    px(g, 0xa87848, 4, 4, 24, 14); // board
    px(g, 0x5f3d22, 4, 4, 24, 2);
    px(g, 0x5f3d22, 4, 16, 24, 2);
  },
  "tile-floor": (g) => {
    fill(g, 0xc49a6c, 32, 32);
    px(g, 0xb0864f, 0, 15, 32, 1);
    px(g, 0xb0864f, 0, 31, 32, 1);
    px(g, 0xb0864f, 15, 0, 1, 16);
    px(g, 0xb0864f, 7, 16, 1, 16);
    px(g, 0xd2ab7c, 2, 4, 6, 1);
    px(g, 0xd2ab7c, 20, 20, 6, 1);
  },
  "tile-wall-int": (g) => {
    fill(g, 0x9a7b5a, 32, 32);
    px(g, 0x6e523a, 0, 26, 32, 6); // dado
    px(g, 0xa98a68, 0, 0, 32, 4);
  },
  "tile-desk": (g) => {
    px(g, 0x8a5f38, 0, 4, 64, 20); // top
    px(g, 0xa87848, 0, 4, 64, 4); // highlight
    px(g, 0x5f3d22, 2, 24, 6, 8); // legs
    px(g, 0x5f3d22, 56, 24, 6, 8);
    px(g, 0x5f3d22, 0, 22, 64, 2);
  },
  "tile-terminal": (g) => {
    px(g, 0x2c3440, 4, 2, 24, 20); // monitor
    px(g, 0x7fd4a0, 7, 5, 18, 14); // screen
    px(g, 0x2c3440, 9, 8, 14, 2); // text lines
    px(g, 0x2c3440, 9, 12, 10, 2);
    px(g, 0x2c3440, 9, 16, 12, 2);
    px(g, 0x3a4450, 13, 22, 6, 4); // stand
    px(g, 0x3a4450, 9, 26, 14, 3);
  },
  "tile-rug": (g) => {
    fill(g, 0xa4574a, 32, 32);
    px(g, 0x7d4038, 0, 0, 32, 3);
    px(g, 0x7d4038, 0, 29, 32, 3);
    px(g, 0x7d4038, 0, 0, 3, 32);
    px(g, 0x7d4038, 29, 0, 3, 32);
    px(g, 0xc07a68, 12, 13, 8, 6);
  },
  player: (g) => {
    // 32×40 founder sprite, feet at bottom
    px(g, 0x4a3323, 10, 2, 12, 6); // hair
    px(g, 0x4a3323, 8, 4, 2, 6);
    px(g, 0x4a3323, 22, 4, 2, 6);
    px(g, 0xe8b98a, 10, 8, 12, 8); // face
    px(g, 0x23271f, 12, 10, 2, 2); // eyes
    px(g, 0x23271f, 18, 10, 2, 2);
    px(g, 0x3d6d8f, 8, 16, 16, 12); // shirt
    px(g, 0xe8b98a, 6, 18, 2, 8); // arms
    px(g, 0xe8b98a, 24, 18, 2, 8);
    px(g, 0x4a4459, 10, 28, 12, 8); // pants
    px(g, 0x33302c, 10, 36, 5, 4); // boots
    px(g, 0x33302c, 17, 36, 5, 4);
  },
  villager: (g) => drawVillager(g, agentLook(AGENT_ROSTER[0]!.id)),
  "bubble-dots": (g) => {
    drawBubble(g, 0xffffff);
    px(g, 0x3e4437, 5, 7, 3, 3);
    px(g, 0x3e4437, 10, 7, 3, 3);
    px(g, 0x3e4437, 15, 7, 3, 3);
  },
  "bubble-gold": (g) => {
    drawBubble(g, 0xd8a62a);
    px(g, 0xffffff, 10, 3, 4, 8); // !
    px(g, 0xffffff, 10, 13, 4, 3);
  },
  "bubble-red": (g) => {
    drawBubble(g, 0xb5442c);
    px(g, 0xffffff, 10, 3, 4, 8); // !
    px(g, 0xffffff, 10, 13, 4, 3);
  },
  sparkle: (g) => {
    px(g, 0xf3d158, 4, 0, 4, 12); // vertical ray
    px(g, 0xf3d158, 0, 4, 12, 4); // horizontal ray
    px(g, 0xffffff, 4, 4, 4, 4); // core
  },
  "tile-fountain": (g) => {
    fill(g, 0x9a9a92, 64, 64); // stone base
    px(g, 0x7d7d76, 0, 0, 64, 4);
    px(g, 0x7d7d76, 0, 60, 64, 4);
    px(g, 0x7d7d76, 0, 0, 4, 64);
    px(g, 0x7d7d76, 60, 0, 4, 64);
    px(g, 0x4d7ba6, 10, 10, 44, 44); // pool
    px(g, 0x6e9cc4, 14, 14, 36, 8); // ripple highlights
    px(g, 0x6e9cc4, 18, 34, 28, 6);
    px(g, 0xb8c4cc, 28, 24, 8, 8); // spout splash
  },
  "tile-board": (g) => {
    px(g, 0x7a5230, 10, 30, 6, 10); // posts
    px(g, 0x7a5230, 32, 30, 6, 10);
    px(g, 0xa87848, 2, 2, 44, 30); // board
    px(g, 0x5f3d22, 2, 2, 44, 3);
    px(g, 0x5f3d22, 2, 29, 44, 3);
    px(g, 0xf3efe4, 7, 8, 12, 16); // pinned notes
    px(g, 0xf3efe4, 24, 10, 14, 12);
    px(g, 0xb5442c, 11, 7, 3, 3); // pins
    px(g, 0xb5442c, 29, 9, 3, 3);
  },
  "tile-mailbox": (g) => {
    px(g, 0x7a5230, 14, 16, 4, 16); // post
    px(g, 0x3e6e91, 6, 4, 20, 14); // box
    px(g, 0x2c5170, 6, 4, 20, 3);
    px(g, 0xd8a62a, 24, 6, 3, 8); // flag
  },
  "tile-table": (g) => {
    fill(g, 0x8a5f38, 32, 32);
    px(g, 0xa87848, 0, 0, 32, 6);
    px(g, 0x5f3d22, 0, 28, 32, 4);
  },
  "tile-chair": (g) => {
    px(g, 0x7a5230, 6, 6, 20, 6); // back
    px(g, 0x8a5f38, 6, 12, 20, 12); // seat
    px(g, 0x5f3d22, 8, 24, 4, 6); // legs
    px(g, 0x5f3d22, 20, 24, 4, 6);
  },
  "tile-bookshelf": (g) => {
    fill(g, 0x6e4527, 32, 48);
    px(g, 0x5f3d22, 0, 0, 32, 3);
    // two shelves of book spines
    const spines = [0xb5442c, 0x3e6e91, 0x8a8459, 0x2e7d5b, 0x9b5a7d, 0xc1832a];
    for (let i = 0; i < 6; i++) {
      px(g, spines[i]!, 3 + i * 5, 6, 4, 14);
      px(g, spines[(i + 3) % 6]!, 3 + i * 5, 26, 4, 14);
    }
    px(g, 0x5f3d22, 0, 21, 32, 4);
    px(g, 0x5f3d22, 0, 42, 32, 6);
  },
  "tile-bed": (g) => {
    px(g, 0x7a5230, 0, 0, 32, 48); // frame
    px(g, 0xf3efe4, 3, 3, 26, 14); // pillow area
    px(g, 0xe4ddc9, 6, 5, 20, 8); // pillow
    px(g, 0x7c8b9a, 3, 17, 26, 26); // blanket
    px(g, 0x66788a, 3, 17, 26, 4);
  },
  "tile-flowers": (g) => {
    // sparse tufts on transparent ground
    px(g, 0x4e8a44, 6, 24, 2, 6);
    px(g, 0x4e8a44, 20, 20, 2, 8);
    px(g, 0x4e8a44, 13, 27, 2, 4);
    px(g, 0xe86a8a, 4, 20, 6, 5);
    px(g, 0xf3d158, 18, 15, 6, 6);
    px(g, 0xf3efe4, 11, 23, 5, 5);
    px(g, 0xd8a62a, 6, 22, 2, 2);
    px(g, 0xb5442c, 20, 17, 2, 2);
  },
  "tile-banner": (g) => {
    px(g, 0x7a5230, 14, 6, 4, 42); // pole
    px(g, 0xd8b25a, 12, 4, 8, 3); // finial
    px(g, 0xffffff, 18, 8, 12, 14); // pennant (tinted at use)
    px(g, 0xffffff, 18, 22, 8, 4);
    px(g, 0xffffff, 18, 26, 4, 3);
  },
  "window-glow": (g) => {
    px(g, 0x5f3d22, 0, 0, 16, 20); // frame
    px(g, 0xffd98a, 2, 2, 12, 16); // warm light
    px(g, 0x5f3d22, 7, 2, 2, 16); // mullion
    px(g, 0x5f3d22, 2, 9, 12, 2);
    px(g, 0xfff2c8, 3, 3, 4, 5); // hot spot
  },
  "interact-ring": (g) => {
    // flattened ellipse ring for the ground under an interactable
    g.lineStyle(3, 0xd8a62a, 1);
    g.strokeEllipse(24, 12, 40, 18);
    g.lineStyle(1, 0xfff2c8, 1);
    g.strokeEllipse(24, 12, 32, 12);
  },
  "fx-dust": (g) => {
    px(g, 0xcbc4b2, 2, 3, 4, 3);
    px(g, 0xbdb5a2, 7, 2, 3, 3);
    px(g, 0xd8d2c2, 5, 5, 3, 2);
  },
  "fx-firefly": (g) => {
    px(g, 0xf3d158, 2, 2, 2, 2);
    g.fillStyle(0xf3d158, 0.4);
    g.fillRect(0, 0, 6, 6);
  },
  "fx-leaf": (g) => {
    px(g, 0x549a4c, 2, 2, 4, 3);
    px(g, 0x3e7d3a, 4, 4, 3, 3);
  },
  "tile-coffee": (g) => {
    px(g, 0x2c3440, 4, 4, 24, 34); // machine body
    px(g, 0x3a4450, 4, 4, 24, 6); // top
    px(g, 0x7fd4a0, 8, 12, 16, 6); // display
    px(g, 0xb5442c, 10, 22, 5, 5); // buttons
    px(g, 0xd8a62a, 17, 22, 5, 5);
    px(g, 0x8b9299, 12, 30, 8, 6); // dispenser
    px(g, 0xf3efe4, 13, 36, 6, 4); // cup
  },
  "tile-gym": (g) => {
    px(g, 0x555f66, 4, 30, 40, 6); // bench base
    px(g, 0xb5442c, 8, 22, 8, 8); // weights
    px(g, 0xb5442c, 32, 22, 8, 8);
    px(g, 0x33302c, 16, 24, 16, 4); // bar
    px(g, 0x8b9299, 2, 6, 4, 30); // rack posts
    px(g, 0x8b9299, 42, 6, 4, 30);
    px(g, 0x33302c, 2, 6, 44, 4); // top bar
    px(g, 0x3e6e91, 10, 2, 6, 10); // hanging band
  },
  "tile-plant": (g) => {
    px(g, 0xa6764f, 6, 26, 12, 10); // pot
    px(g, 0x8a5f38, 6, 26, 12, 3);
    px(g, 0x2f6330, 8, 8, 8, 18); // stem/leaves
    px(g, 0x549a4c, 2, 4, 8, 10);
    px(g, 0x549a4c, 14, 2, 8, 12);
    px(g, 0x3e7d3a, 8, 0, 8, 8);
  },
  "guide-arrow": (g) => {
    // chevron pointing right (rotated at runtime), gold with ink outline
    g.fillStyle(0x23271f, 1);
    g.fillTriangle(0, 0, 28, 11, 0, 22);
    g.fillStyle(0xd8a62a, 1);
    g.fillTriangle(3, 4, 24, 11, 3, 18);
  },
  "vehicle-cart": (g) => {
    px(g, 0x8b9299, 6, 30, 10, 8); // wheels
    px(g, 0x8b9299, 40, 30, 10, 8);
    px(g, 0x33302c, 8, 32, 6, 4);
    px(g, 0x33302c, 42, 32, 6, 4);
    px(g, 0xf3efe4, 2, 20, 52, 12); // body
    px(g, 0xd8a62a, 2, 26, 52, 3); // gold stripe
    px(g, 0x2e7d5b, 12, 14, 16, 8); // seat back
    px(g, 0x23271f, 44, 16, 8, 4); // steering column
    px(g, 0xf3efe4, 4, 2, 3, 18); // canopy posts
    px(g, 0xf3efe4, 49, 2, 3, 18);
    px(g, 0xf3efe4, 0, 0, 56, 4); // canopy
  },
  "vehicle-segway": (g) => {
    px(g, 0x33302c, 2, 32, 8, 6); // wheels
    px(g, 0x33302c, 14, 32, 8, 6);
    px(g, 0x8b9299, 0, 28, 24, 5); // platform
    px(g, 0x555f66, 10, 4, 4, 24); // column
    px(g, 0x33302c, 2, 2, 20, 4); // handlebar
    px(g, 0xb5442c, 2, 0, 4, 3); // grips
    px(g, 0xb5442c, 18, 0, 4, 3);
  },
  "tile-papers": (g) => {
    px(g, 0xe4ddc9, 4, 8, 16, 20); // back sheet
    px(g, 0xf3efe4, 10, 4, 16, 20); // front sheet
    px(g, 0x9b9e90, 13, 8, 10, 2); // text lines
    px(g, 0x9b9e90, 13, 12, 8, 2);
    px(g, 0x9b9e90, 13, 16, 10, 2);
    px(g, 0xd8a62a, 22, 18, 4, 4); // seal
  },
};

function drawBubble(g: G, bg: number): void {
  g.fillStyle(0x23271f, 1);
  g.fillRect(1, 0, 22, 16); // border
  g.fillStyle(bg, 1);
  g.fillRect(3, 2, 18, 12);
  px(g, 0x23271f, 8, 16, 6, 2); // tail
  px(g, bg, 10, 16, 2, 2);
};

/** Same silhouette as the player, colored per roster look. */
function drawVillager(g: G, look: AgentLook): void {
  const { hair, skin, color, hairstyle } = look;
  // hair variants
  px(g, hair, 10, 2, 12, 6);
  if (hairstyle === 1) px(g, hair, 8, 4, 4, 8); // side part
  if (hairstyle === 2) {
    px(g, hair, 8, 0, 4, 4); // spiky
    px(g, hair, 14, 0, 4, 4);
    px(g, hair, 20, 0, 4, 4);
  }
  if (hairstyle === 3) {
    px(g, hair, 8, 4, 2, 14); // long
    px(g, hair, 22, 4, 2, 14);
  }
  px(g, skin, 10, 8, 12, 8); // face
  px(g, 0x23271f, 12, 10, 2, 2); // eyes
  px(g, 0x23271f, 18, 10, 2, 2);
  px(g, color, 8, 16, 16, 12); // shirt in signature color
  px(g, skin, 6, 18, 2, 8); // arms
  px(g, skin, 24, 18, 2, 8);
  px(g, 0x4a4459, 10, 28, 12, 8); // pants
  px(g, 0x33302c, 10, 36, 5, 4); // boots
  px(g, 0x33302c, 17, 36, 5, 4);
}

export function villagerTextureKey(agentId: string): string {
  return `villager-${agentId}`;
}

export function generateTextures(scene: Phaser.Scene): void {
  for (const entry of Object.values(TILESET_MANIFEST) as TextureEntry[]) {
    if (scene.textures.exists(entry.key)) continue;
    if (entry.source.kind !== "procedural") continue; // file sources load via loader instead
    const draw = drawers[entry.key];
    if (!draw) throw new Error(`No procedural drawer for texture: ${entry.key}`);
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    draw(g);
    g.generateTexture(entry.key, entry.width, entry.height);
    g.destroy();
  }
  // Per-agent villager variants, colored from the shared identity module.
  for (const agent of AGENT_ROSTER) {
    const key = villagerTextureKey(agent.id);
    if (scene.textures.exists(key)) continue;
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    drawVillager(g, agentLook(agent.id));
    g.generateTexture(key, 32, 40);
    g.destroy();
  }
}
