import type { BuildingType, Group, Status } from "./types";

/**
 * Static map placement per agent id. Coordinates + building shape are
 * presentation, not agent state — the agent *data* (status/model/scope/…) comes
 * from the DB. Ids match supabase/seed.sql (IMPLEMENTATION-PLAN §2).
 */
export const LAYOUT: Record<string, { x: number; y: number; type: BuildingType }> = {
  "command-center": { x: 50, y: 47, type: "hall" },
  "signal-post": { x: 19, y: 22, type: "post" },
  studio: { x: 34, y: 15, type: "tower" },
  beacon: { x: 19, y: 46, type: "tower" },
  chronicle: { x: 34, y: 46, type: "house" },
  ledger: { x: 71, y: 22, type: "house" },
  workshop: { x: 83, y: 44, type: "lab" },
  chamber: { x: 71, y: 60, type: "hall" },
  archive: { x: 40, y: 76, type: "house" },
  watchtower: { x: 61, y: 76, type: "tower" },
};

/** The hub every path radiates from. */
export const HUB_ID = "command-center";

/** Fallback placement for any agent id not in LAYOUT (future agents). */
export function placement(id: string, index: number) {
  return LAYOUT[id] ?? { x: 10 + (index % 5) * 20, y: 88, type: "house" as BuildingType };
}

export function statusClass(status: Status): string {
  return status === "healthy"
    ? "is-healthy"
    : status === "attention"
      ? "is-attention"
      : status === "issue"
        ? "is-issue"
        : "is-idle";
}

export function districtClass(group: Group): string {
  return `brd-${group}`;
}

/** Building silhouette, ported verbatim from the mockup's svg() (static, no user input). */
export function buildingSvg(type: BuildingType): string {
  const ink = "#23271F";
  const roof = "#4A5142";
  const roof2 = "#565E4C";
  const body = "#F3EFE4";
  const win = "#C0C9AC";
  const dark = "#3E4437";
  const rect = (x: number, y: number, w: number, h: number, f: string) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="${ink}" stroke-width="1.5"/>`;

  let r = `<svg class="ec-bldg__svg" width="62" height="50" viewBox="0 0 62 50" xmlns="http://www.w3.org/2000/svg">`;
  if (type === "hall") {
    r += `<polygon points="6,24 31,10 56,24" fill="${roof}" stroke="${ink}" stroke-width="1.5"/>`;
    r += rect(10, 24, 42, 22, body);
    r += rect(17, 32, 7, 14, dark) + rect(38, 32, 7, 9, win) + rect(28, 32, 6, 6, win);
  } else if (type === "tower") {
    r += `<polygon points="20,16 31,6 42,16" fill="${roof}" stroke="${ink}" stroke-width="1.5"/>`;
    r += rect(22, 16, 18, 30, body);
    r += rect(27, 21, 8, 7, win) + rect(27, 32, 8, 14, dark);
  } else if (type === "post") {
    r += `<line x1="31" y1="4" x2="31" y2="16" stroke="${ink}" stroke-width="1.5"/>`;
    r += `<circle cx="31" cy="4" r="3" fill="${roof}" stroke="${ink}" stroke-width="1.5"/>`;
    r += `<polygon points="19,20 31,12 43,20" fill="${roof2}" stroke="${ink}" stroke-width="1.5"/>`;
    r += rect(22, 20, 18, 26, body) + rect(28, 30, 7, 16, dark) + rect(26, 24, 10, 4, win);
  } else if (type === "lab") {
    r += rect(44, 12, 5, 10, dark);
    r += `<polygon points="8,26 31,12 54,26" fill="${roof}" stroke="${ink}" stroke-width="1.5"/>`;
    r += rect(12, 26, 38, 20, body) + rect(17, 31, 9, 9, win) + rect(35, 31, 9, 9, win) + rect(27, 37, 7, 9, dark);
  } else {
    r += `<polygon points="10,24 31,11 52,24" fill="${roof}" stroke="${ink}" stroke-width="1.5"/>`;
    r += rect(14, 24, 34, 22, body) + rect(19, 31, 9, 15, dark) + rect(33, 31, 9, 8, win);
  }
  return r + `</svg>`;
}
