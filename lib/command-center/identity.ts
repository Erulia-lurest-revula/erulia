/**
 * Deterministic visual identity per roster agent — roof color, sign tint,
 * villager shirt, portrait features — all derived from the agent's roster
 * index so houses and villagers are tellable-apart at a glance and never
 * change between sessions. No Phaser dependency: consumed by both the game
 * (textures, tints) and React (portraits).
 */

import { AGENT_ROSTER } from "./roster";

/** One color per roster index: roof, door-sign tint, villager shirt, portrait shirt. */
export const AGENT_PALETTE = [
  0x4a5142, // command-center — moss
  0x7c8b9a, // signal-post — slate
  0xb5442c, // studio — clay red
  0xc1832a, // beacon — amber
  0x2e7d5b, // ledger — teal green
  0xa6764f, // workshop — copper
  0x565e8c, // chronicle — indigo
  0x8a8459, // chamber — sand
  0x9b5a7d, // archive — plum
  0x3e6e91, // watchtower — steel blue
] as const;

const SKIN_TONES = [0xe8b98a, 0xd9a06e, 0xc98a5a] as const;
const HAIR_COLORS = [0x4a3323, 0x23271f, 0x8a5a33, 0x6e6e6e, 0x995522] as const;

export interface AgentLook {
  /** Roster index (stable ordering from AGENT_ROSTER). */
  index: number;
  /** Signature color: roof, shirt, sign board. */
  color: number;
  skin: number;
  hair: number;
  /** 0 flat · 1 side-part · 2 spiky · 3 long */
  hairstyle: 0 | 1 | 2 | 3;
}

export function agentIndex(agentId: string): number {
  const index = AGENT_ROSTER.findIndex((a) => a.id === agentId);
  if (index === -1) throw new Error(`Unknown roster agent: ${agentId}`);
  return index;
}

export function agentLook(agentId: string): AgentLook {
  const index = agentIndex(agentId);
  return {
    index,
    color: AGENT_PALETTE[index % AGENT_PALETTE.length]!,
    skin: SKIN_TONES[index % SKIN_TONES.length]!,
    hair: HAIR_COLORS[index % HAIR_COLORS.length]!,
    hairstyle: (index % 4) as AgentLook["hairstyle"],
  };
}

/** Civic buildings keep fixed identities outside the agent palette. */
export const CIVIC_COLORS = {
  townHall: 0x8a94a6,
  gateHouse: 0xd8a62a,
  archiveHall: 0x97906a,
  playerHouse: 0x8a5f38,
  hq: 0x37474f,
} as const;

export const hex = (n: number): string => `#${n.toString(16).padStart(6, "0")}`;
