/**
 * Player preferences — the only save-game surface (localStorage, per the
 * non-goals). Pure and storage-injected so it's unit-testable without a
 * browser. Consumed by the settings panel (write) and the game (read +
 * live prefsChanged events).
 */

export const ZOOM_MIN = 0.65;
export const ZOOM_MAX = 2.4;
export const ZOOM_DEFAULT = 1.2;

export type HatKind = "none" | "cap" | "straw";
export type TimeMode = "auto" | "day" | "dusk" | "night";
export type RideKind = "walk" | "cart" | "segway";
export type MotionMode = "auto" | "reduce";
export type TextSpeed = "normal" | "fast" | "instant";

export interface TownPrefs {
  /** Camera zoom, persisted across sessions. */
  zoom: number;
  /** Audio starts muted (spec non-goal: sound optional). */
  muted: boolean;
  /** Player shirt color (hex number). Cosmetic only. */
  shirt: number;
  /** Player hat. Cosmetic only. */
  hat: HatKind;
  /** Day/night override for the town lighting ("auto" = Copenhagen time). */
  timeMode: TimeMode;
  /** Current ride, spawned from the phone. Exterior only. */
  ride: RideKind;
  /** "reduce" forces reduced motion regardless of the OS setting. */
  motion: MotionMode;
  /** Dialogue typewriter speed. */
  textSpeed: TextSpeed;
}

export const DEFAULT_PREFS: TownPrefs = {
  zoom: ZOOM_DEFAULT,
  muted: true,
  shirt: 0x3d6d8f,
  hat: "none",
  timeMode: "auto",
  ride: "walk",
  motion: "auto",
  textSpeed: "normal",
};

/** Effective reduced-motion: explicit pref OR the OS media query. */
export function isReducedMotion(prefs: Pick<TownPrefs, "motion">): boolean {
  if (prefs.motion === "reduce") return true;
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

const STORAGE_KEY = "cc-town-prefs";
const HATS: readonly HatKind[] = ["none", "cap", "straw"];
const TIME_MODES: readonly TimeMode[] = ["auto", "day", "dusk", "night"];
const RIDES: readonly RideKind[] = ["walk", "cart", "segway"];
const MOTIONS: readonly MotionMode[] = ["auto", "reduce"];
const TEXT_SPEEDS: readonly TextSpeed[] = ["normal", "fast", "instant"];

export function clampZoom(zoom: unknown): number {
  if (typeof zoom !== "number" || !Number.isFinite(zoom)) return ZOOM_DEFAULT;
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom));
}

type StorageLike = Pick<Storage, "getItem" | "setItem">;

export function loadPrefs(storage: StorageLike): TownPrefs {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<TownPrefs>;
    return {
      zoom: clampZoom(parsed.zoom),
      muted: typeof parsed.muted === "boolean" ? parsed.muted : DEFAULT_PREFS.muted,
      shirt:
        typeof parsed.shirt === "number" && Number.isInteger(parsed.shirt)
          ? parsed.shirt & 0xffffff
          : DEFAULT_PREFS.shirt,
      hat: HATS.includes(parsed.hat as HatKind) ? (parsed.hat as HatKind) : DEFAULT_PREFS.hat,
      timeMode: TIME_MODES.includes(parsed.timeMode as TimeMode)
        ? (parsed.timeMode as TimeMode)
        : DEFAULT_PREFS.timeMode,
      ride: RIDES.includes(parsed.ride as RideKind) ? (parsed.ride as RideKind) : DEFAULT_PREFS.ride,
      motion: MOTIONS.includes(parsed.motion as MotionMode)
        ? (parsed.motion as MotionMode)
        : DEFAULT_PREFS.motion,
      textSpeed: TEXT_SPEEDS.includes(parsed.textSpeed as TextSpeed)
        ? (parsed.textSpeed as TextSpeed)
        : DEFAULT_PREFS.textSpeed,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(storage: StorageLike, prefs: TownPrefs): void {
  storage.setItem(STORAGE_KEY, JSON.stringify({ ...prefs, zoom: clampZoom(prefs.zoom) }));
}
