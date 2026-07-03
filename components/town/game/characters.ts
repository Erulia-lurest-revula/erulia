/**
 * Character system v2 (Gate UI-B.5): original generated sprite sheets —
 * 48×72 characters (1.5×2.25 tiles), 4-direction walk cycles, typing and
 * arms-crossed poses, and a distinct silhouette per roster agent (headgear +
 * carried prop anchored to the shared identity colors). Drawn once per
 * session onto canvas textures; license: original to this project (see
 * ASSETS.md). Swappable via the same keys/anims if real pack art lands.
 */

import * as Phaser from "phaser";
import { agentLook } from "@/lib/command-center/identity";
import { AGENT_ROSTER } from "@/lib/command-center/roster";
import type { HatKind, TownPrefs } from "@/lib/command-center/prefs";

export const CHAR_W = 48;
export const CHAR_H = 72;
const P = 3; // pixel size → 16×24 cell grid per frame
const FRAMES = 12; // 0-2 down, 3-5 up, 6-8 side(right), 9-10 typing, 11 crossed

export type CharFrame =
  | "down-idle" | "down-a" | "down-b"
  | "up-idle" | "up-a" | "up-b"
  | "side-idle" | "side-a" | "side-b"
  | "type-a" | "type-b" | "crossed";

export const FRAME_INDEX: Record<CharFrame, number> = {
  "down-idle": 0, "down-a": 1, "down-b": 2,
  "up-idle": 3, "up-a": 4, "up-b": 5,
  "side-idle": 6, "side-a": 7, "side-b": 8,
  "type-a": 9, "type-b": 10, crossed: 11,
};

interface CharSpec {
  color: number;
  skin: number;
  hair: number;
  /** Roster index drives headgear/prop; -1 = the player. */
  index: number;
  hat: HatKind;
}

export function charKey(id: string): string {
  return `char-${id}`;
}

const hexs = (n: number) => `#${n.toString(16).padStart(6, "0")}`;
const shade = (n: number, f: number) => {
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 0xff) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 0xff) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 0xff) * f)));
  return (r << 16) | (g << 8) | b;
};

const INK = 0x23271f;
const PANTS = 0x4a4459;
const BOOTS = 0x33302c;

export function ensureCharacter(scene: Phaser.Scene, id: string, spec: CharSpec): void {
  const key = charKey(id);
  if (!scene.textures.exists(key)) {
    const tex = scene.textures.createCanvas(key, CHAR_W * FRAMES, CHAR_H);
    if (!tex) throw new Error(`Could not create canvas texture ${key}`);
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    for (let f = 0; f < FRAMES; f++) drawFrame(ctx, f, f * CHAR_W, spec);
    tex.refresh();
    for (let f = 0; f < FRAMES; f++) tex.add(String(f), 0, f * CHAR_W, 0, CHAR_W, CHAR_H);
  }
  // Walk/typing animations (anim manager is game-global; guard each).
  const mk = (suffix: string, frames: number[], frameRate: number) => {
    const animKey = `${key}-${suffix}`;
    if (!scene.anims.exists(animKey)) {
      scene.anims.create({
        key: animKey,
        frames: frames.map((f) => ({ key, frame: String(f) })),
        frameRate,
        repeat: -1,
      });
    }
  };
  mk("walk-down", [1, 0, 2, 0], 8);
  mk("walk-up", [4, 3, 5, 3], 8);
  mk("walk-side", [7, 6, 8, 6], 8);
  mk("type", [9, 10], 4);
}

/** Player + all 10 roster agents. Call once per scene create. */
export function ensureAllCharacters(scene: Phaser.Scene, prefs: TownPrefs): void {
  ensureCharacter(scene, "player", {
    color: prefs.shirt,
    skin: 0xe8b98a,
    hair: 0x4a3323,
    index: -1,
    hat: prefs.hat,
  });
  for (const agent of AGENT_ROSTER) {
    const look = agentLook(agent.id);
    ensureCharacter(scene, agent.id, { ...look, hat: "none" });
  }
}

/** Rebuild the player sheet after a customization change. */
export function refreshPlayerCharacter(scene: Phaser.Scene, prefs: TownPrefs): void {
  const key = charKey("player");
  if (scene.textures.exists(key)) scene.textures.remove(key);
  ensureCharacter(scene, "player", {
    color: prefs.shirt,
    skin: 0xe8b98a,
    hair: 0x4a3323,
    index: -1,
    hat: prefs.hat,
  });
}

// ─── Drawing ─────────────────────────────────────────────────────────────

type Ctx = CanvasRenderingContext2D;

function drawFrame(ctx: Ctx, frame: number, ox: number, spec: CharSpec): void {
  const cell = (color: number, x: number, y: number, w = 1, h = 1) => {
    ctx.fillStyle = hexs(color);
    ctx.fillRect(ox + x * P, y * P, w * P, h * P);
  };

  const dir: "down" | "up" | "side" = frame <= 2 || frame >= 9 ? "down" : frame <= 5 ? "up" : "side";
  const step: 0 | 1 | 2 = frame === 9 || frame === 10 || frame === 11 ? 0 : ((frame % 3) as 0 | 1 | 2);
  const typing = frame === 9 || frame === 10;
  const crossed = frame === 11;

  const { color, skin, hair } = spec;
  const dark = shade(color, 0.72);

  // ── Legs + boots (walk poses scissor them) ──
  const legL = step === 1 ? 1 : step === 2 ? -1 : 0;
  const legR = -legL;
  if (dir === "side") {
    cell(PANTS, 6, 17, 3, 4 + legL);
    cell(PANTS, 8, 17, 3, 4 + legR);
    cell(BOOTS, 6 - (step === 1 ? 1 : 0), 21 + legL, 3, 2);
    cell(BOOTS, 8 + (step === 2 ? 1 : 0), 21 + legR, 3, 2);
  } else {
    cell(PANTS, 5, 17, 3, 4 + legL);
    cell(PANTS, 9, 17, 3, 4 + legR);
    cell(BOOTS, 5, 21 + legL, 3, 2);
    cell(BOOTS, 9, 21 + legR, 3, 2);
  }

  // ── Torso ──
  if (dir === "side") {
    cell(color, 5, 10, 6, 7);
    cell(dark, 5, 10, 6, 1);
    cell(dark, 5, 16, 6, 1); // belt
  } else {
    cell(color, 4, 10, 8, 7);
    cell(dark, 4, 10, 8, 1);
    cell(dark, 4, 16, 8, 1); // belt
    cell(shade(color, 1.18), 5, 11, 2, 3); // highlight
  }

  // ── Arms ──
  const armSwing = step === 1 ? 1 : step === 2 ? -1 : 0;
  if (crossed) {
    cell(dark, 4, 12, 8, 2); // folded arms bar
    cell(skin, 5, 12, 2, 1);
    cell(skin, 9, 13, 2, 1);
  } else if (typing) {
    cell(color, 3, 10, 2, 4);
    cell(color, 11, 10, 2, 4);
    const lift = frame === 9 ? 0 : 1;
    cell(skin, 4, 13 + lift, 2, 2); // hands forward on the keys
    cell(skin, 10, 14 - lift, 2, 2);
  } else if (dir === "side") {
    cell(color, 7, 10 + armSwing, 2, 5);
    cell(skin, 7, 15 + armSwing, 2, 2);
  } else {
    cell(color, 2, 10 + armSwing, 2, 5);
    cell(color, 12, 10 - armSwing, 2, 5);
    cell(skin, 2, 15 + armSwing, 2, 2);
    cell(skin, 12, 15 - armSwing, 2, 2);
  }

  // ── Head ──
  if (dir === "side") {
    cell(skin, 5, 4, 6, 6);
    cell(skin, 7, 9, 3, 1); // jaw/neck
    cell(hair, 4, 2, 7, 3);
    cell(hair, 4, 4, 2, 4); // back of head
    cell(INK, 9, 6, 1, 1); // eye
  } else {
    cell(skin, 4, 4, 8, 6);
    cell(skin, 6, 9, 4, 1); // neck
    cell(hair, 4, 2, 8, 3);
    if (dir === "down") {
      cell(INK, 6, 6, 1, 1);
      cell(INK, 9, 6, 1, 1);
      cell(shade(skin, 0.8), 7, 8, 2, 1); // mouth
    } else {
      cell(hair, 4, 4, 8, 3); // hair covers the back of the head
    }
  }

  drawSilhouette(cell, spec, dir);
}

/** Headgear + carried prop per roster index — the Mario-Kart-roster hook. */
function drawSilhouette(
  cell: (color: number, x: number, y: number, w?: number, h?: number) => void,
  spec: CharSpec,
  dir: "down" | "up" | "side",
): void {
  const { color, index, hat } = spec;
  const dark = shade(color, 0.72);
  switch (index) {
    case 0: // command-center — peaked officer cap + epaulettes
      cell(dark, 3, 1, 10, 2);
      cell(color, 3, 3, 10, 1);
      if (dir === "down") cell(0xd8b25a, 7, 1, 2, 1);
      cell(0xd8b25a, 3, 10, 2, 1);
      cell(0xd8b25a, 11, 10, 2, 1);
      break;
    case 1: // signal-post — antenna
      cell(0x555f66, 8, 0, 1, 3);
      cell(0xd8a62a, 7, 0, 3, 1);
      break;
    case 2: // studio — beret + camera on strap
      cell(dark, 3, 1, 9, 2);
      cell(dark, 11, 2, 2, 1);
      if (dir !== "up") {
        cell(0x2c3440, 9, 12, 3, 2);
        cell(0x7fd4a0, 10, 12, 1, 1);
      }
      break;
    case 3: // beacon — wide-brim hat
      cell(dark, 2, 2, 12, 1);
      cell(color, 5, 0, 6, 2);
      break;
    case 4: // ledger — green visor + book under arm
      cell(color, 3, 3, 10, 1);
      if (dir === "down") cell(shade(color, 1.3), 4, 4, 8, 1);
      if (dir !== "up") cell(0xf3efe4, 12, 13, 2, 3);
      break;
    case 5: // workshop — hard hat + wrench at belt
      cell(0xd8a62a, 3, 0, 10, 3);
      cell(0xb9882a, 3, 2, 10, 1);
      if (dir !== "up") cell(0x8b9299, 3, 15, 1, 3);
      break;
    case 6: // chronicle — quill feather
      cell(0xf3efe4, 11, 0, 1, 3);
      cell(0xd8a62a, 11, 2, 1, 1);
      break;
    case 7: // chamber — top hat
      cell(dark, 4, 2, 8, 1);
      cell(dark, 5, 0, 6, 2) /* crown */;
      cell(dark, 3, 3, 10, 1);
      break;
    case 8: // archive — hood + satchel strap
      cell(dark, 3, 1, 10, 3);
      cell(dark, 3, 3, 2, 4);
      cell(dark, 11, 3, 2, 4);
      if (dir !== "up") cell(0x8a5f38, 4, 10, 1, 7);
      break;
    case 9: // watchtower — bandana + spyglass on shoulder
      cell(dark, 3, 2, 10, 2);
      cell(dark, 12, 3, 2, 2); // knot
      if (dir !== "up") cell(0x8b9299, 10, 9, 4, 1);
      break;
    default: // player — chosen hat
      if (hat === "cap") {
        cell(0xb5442c, 3, 1, 10, 2);
        if (dir !== "up") cell(0xb5442c, 3, 3, 4, 1); // brim forward
      } else if (hat === "straw") {
        cell(0xd8c06a, 2, 2, 12, 1);
        cell(0xd8c06a, 5, 0, 6, 2);
        cell(0xb5442c, 5, 1, 6, 1);
      }
      break;
  }
}
