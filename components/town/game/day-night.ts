/**
 * Day/night cycle synced to real Copenhagen time (overridable from the
 * settings desk for previewing). The overlay tints the exterior only —
 * interiors stay lamp-lit.
 */

import type { TimeMode } from "@/lib/command-center/prefs";

export type DayPhase = "day" | "dusk" | "night";

export function currentPhase(mode: TimeMode, now = new Date()): DayPhase {
  if (mode !== "auto") return mode;
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Copenhagen",
      hour: "numeric",
      hour12: false,
    }).format(now),
  );
  if (hour >= 22 || hour < 7) return "night";
  if (hour >= 19) return "dusk";
  return "day";
}

/** MULTIPLY-blended light tint: white = neutral day, warm dusk, blue night. */
export const PHASE_OVERLAY: Record<DayPhase, { color: number; alpha: number }> = {
  day: { color: 0xffffff, alpha: 0 },
  dusk: { color: 0xe8a878, alpha: 1 }, // warm evening
  night: { color: 0x4a5890, alpha: 1 },
};

/** Window-glow alpha per phase — lit windows read across the map at night. */
export const WINDOW_GLOW_ALPHA: Record<DayPhase, number> = {
  day: 0,
  dusk: 0.75,
  night: 1,
};
