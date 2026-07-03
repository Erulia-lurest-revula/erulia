/**
 * The town plan: every building footprint, door, path, prop, and the
 * Gate House queue slots, in tile coordinates on the 60×40 map. Scenes
 * consume this — no scene hardcodes a position.
 */

import { AGENT_ROSTER } from "@/lib/command-center/roster";
import { CIVIC_COLORS } from "@/lib/command-center/identity";

export const MAP_W = 60;
export const MAP_H = 40;

export type BuildingKind =
  | "agent-house"
  | "town-hall"
  | "gate-house"
  | "archive-hall"
  | "player-house"
  | "hq";

export interface BuildingDef {
  /** Routing key: the agent id for houses, the civic id otherwise. */
  key: string;
  kind: BuildingKind;
  tx: number;
  ty: number;
  w: number;
  roofRows: number;
  wallRows: number;
  /** Absolute tile columns that render as door tiles (bottom wall row). */
  doorCols: number[];
  label: string;
  /** Roof tint for civic buildings; agent houses derive theirs from the roster. */
  color?: number;
}

const house = (agentIdx: number, tx: number, ty: number): BuildingDef => {
  const agent = AGENT_ROSTER[agentIdx]!;
  return {
    key: agent.id,
    kind: "agent-house",
    tx,
    ty,
    w: 6,
    roofRows: 3,
    wallRows: 2,
    doorCols: [tx + 2],
    label: `${agent.building} (${agent.agent})`,
  };
};

/**
 * Two residential rows flank the civic center: row A (north, doors on the
 * y=11 walkway), row B (south, doors on y=31). Town Hall crowns the main
 * street; Gate House and Archive face the cross street beside the square.
 */
export const BUILDINGS: BuildingDef[] = [
  // Row A — roster agents 0–5
  house(0, 4, 6),
  house(1, 12, 6),
  house(2, 20, 6),
  house(3, 36, 6),
  house(4, 44, 6),
  house(5, 52, 6),
  // Row B — roster agents 6–9
  house(6, 4, 26),
  house(7, 12, 26),
  house(8, 36, 26),
  house(9, 44, 26),
  {
    key: "town-hall",
    kind: "town-hall",
    tx: 26,
    ty: 4,
    w: 8,
    roofRows: 4,
    wallRows: 3,
    doorCols: [29, 30],
    label: "Town Hall (Meeting Room)",
    color: CIVIC_COLORS.townHall,
  },
  {
    key: "gate-house",
    kind: "gate-house",
    tx: 14,
    ty: 14,
    w: 6,
    roofRows: 3,
    wallRows: 2,
    doorCols: [16],
    label: "Gate House (Approvals)",
    color: CIVIC_COLORS.gateHouse,
  },
  {
    key: "archive-hall",
    kind: "archive-hall",
    tx: 40,
    ty: 14,
    w: 6,
    roofRows: 3,
    wallRows: 2,
    doorCols: [42],
    label: "Archive (Ledger)",
    color: CIVIC_COLORS.archiveHall,
  },
  {
    key: "player-house",
    kind: "player-house",
    tx: 52,
    ty: 26,
    w: 6,
    roofRows: 3,
    wallRows: 2,
    doorCols: [54],
    label: "your house",
    color: CIVIC_COLORS.playerHouse,
  },
  {
    key: "hq",
    kind: "hq",
    tx: 47,
    ty: 12,
    w: 10,
    roofRows: 3,
    wallRows: 3,
    doorCols: [51, 52],
    label: "Headquarters (Planning & Ops)",
    color: CIVIC_COLORS.hq,
  },
];

/**
 * Where awaiting_gate villagers queue: on the street in front of the Gate
 * House — but never on the door column (16), so the door interactable
 * always stays reachable.
 */
export const QUEUE_SLOTS: ReadonlyArray<readonly [number, number]> = [
  [12, 20],
  [14, 20],
  [18, 20],
  [20, 20],
  [22, 20],
  [24, 20],
  [12, 21],
  [14, 21],
  [18, 21],
  [20, 21],
];

/** Town-square props (tile coords). */
export const PROPS = {
  noticeBoard: { tx: 34, ty: 16 },
  fountain: { tx: 26, ty: 21 }, // 2×2, top-left tile
  mailbox: { tx: 56, ty: 31 }, // beside the player-house door
} as const;

export const PLAYER_SPAWN = { tx: 30, ty: 22 };

/** Pixel position just outside a building's door — quest-guidance target. */
export function doorPosition(buildingKey: string): { x: number; y: number } | null {
  const def = BUILDINGS.find((b) => b.key === buildingKey);
  if (!def) return null;
  const rows = def.roofRows + def.wallRows;
  const doorTx = def.doorCols[0]!;
  return { x: doorTx * 32 + 16, y: (def.ty + rows) * 32 + 16 };
}

export function isPath(x: number, y: number): boolean {
  if (x >= 29 && x <= 30 && y >= 11 && y <= 31) return true; // main street
  if (y === 11 && x >= 3 && x <= 56) return true; // walkway A (row-A doors)
  if (y === 31 && x >= 3 && x <= 56) return true; // walkway B (row-B doors)
  if (y >= 19 && y <= 20 && x >= 2 && x <= 57) return true; // cross street
  if (x >= 26 && x <= 33 && y >= 16 && y <= 23) return true; // town square
  if (y === 18 && x >= 51 && x <= 52) return true; // HQ door spur
  return false;
}

/** Deterministic decorative tree clumps (border ring is generated separately). */
export const TREE_CLUMPS: ReadonlyArray<readonly [number, number]> = [
  [24, 14], [35, 14], [9, 16], [9, 23], [50, 23], [24, 33], [35, 33], [2, 13], [44, 12],
];
