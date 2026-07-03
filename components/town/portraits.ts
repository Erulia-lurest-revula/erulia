/**
 * Generated 64px pixel portraits, one per roster slot, for the dialogue box.
 * Deterministic from the shared identity module (same colors as the
 * villager sprite and house roof), drawn on an offscreen canvas and cached
 * as data URLs. Client-only.
 */

import { agentLook, hex } from "@/lib/command-center/identity";

const SIZE = 64;
const P = 4; // "pixel" size → 16×16 grid

const cache = new Map<string, string>();

export function portraitFor(agentId: string): string {
  const cached = cache.get(agentId);
  if (cached) return cached;

  const look = agentLook(agentId);
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;

  const px = (color: number, x: number, y: number, w = 1, h = 1) => {
    ctx.fillStyle = hex(color);
    ctx.fillRect(x * P, y * P, w * P, h * P);
  };

  // Backdrop: soft parchment with a color band matching the agent.
  px(0xded7c4, 0, 0, 16, 16);
  px(look.color, 0, 13, 16, 3);

  // Shoulders / shirt.
  px(look.color, 3, 11, 10, 5);
  px(0x23271f, 3, 11, 10, 1); // collar shadow

  // Head.
  px(look.skin, 5, 4, 6, 6);
  px(look.skin, 6, 10, 4, 1); // neck

  // Hair variants (mirrors the sprite's hairstyles).
  px(look.hair, 5, 3, 6, 2);
  if (look.hairstyle === 1) px(look.hair, 4, 3, 2, 4); // side part
  if (look.hairstyle === 2) {
    px(look.hair, 5, 2, 1, 1); // spiky
    px(look.hair, 8, 2, 1, 1);
    px(look.hair, 10, 2, 1, 1);
  }
  if (look.hairstyle === 3) {
    px(look.hair, 4, 3, 1, 7); // long
    px(look.hair, 11, 3, 1, 7);
  }

  // Face.
  px(0x23271f, 6, 6, 1, 1); // eyes
  px(0x23271f, 9, 6, 1, 1);
  px(0x23271f, 7, 8, 2, 1); // mouth

  // Chunky pixel frame.
  px(0x23271f, 0, 0, 16, 1);
  px(0x23271f, 0, 15, 16, 1);
  px(0x23271f, 0, 0, 1, 16);
  px(0x23271f, 15, 0, 1, 16);

  const url = canvas.toDataURL();
  cache.set(agentId, url);
  return url;
}
