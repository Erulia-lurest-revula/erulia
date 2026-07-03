/** Gate UI-B.5: camera-zoom persistence (directive §5). */

import { describe, expect, it } from "vitest";
import {
  clampZoom,
  DEFAULT_PREFS,
  loadPrefs,
  savePrefs,
  ZOOM_DEFAULT,
  ZOOM_MAX,
  ZOOM_MIN,
} from "@/lib/command-center/prefs";

function fakeStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  };
}

describe("town prefs", () => {
  it("round-trips zoom through storage", () => {
    const storage = fakeStorage();
    savePrefs(storage, { ...DEFAULT_PREFS, zoom: 1.8 });
    expect(loadPrefs(storage).zoom).toBe(1.8);
  });

  it("clamps zoom to bounds on save and load", () => {
    expect(clampZoom(0.1)).toBe(ZOOM_MIN);
    expect(clampZoom(99)).toBe(ZOOM_MAX);
    expect(clampZoom(Number.NaN)).toBe(ZOOM_DEFAULT);
    expect(clampZoom("2" as unknown)).toBe(ZOOM_DEFAULT);
    const storage = fakeStorage();
    savePrefs(storage, { ...DEFAULT_PREFS, zoom: 99 });
    expect(loadPrefs(storage).zoom).toBe(ZOOM_MAX);
  });

  it("survives corrupt or missing storage", () => {
    expect(loadPrefs(fakeStorage())).toEqual(DEFAULT_PREFS);
    expect(loadPrefs(fakeStorage({ "cc-town-prefs": "not-json{{" }))).toEqual(DEFAULT_PREFS);
    const partial = fakeStorage({ "cc-town-prefs": JSON.stringify({ hat: "wizard", zoom: 2 }) });
    const prefs = loadPrefs(partial);
    expect(prefs.hat).toBe("none"); // unknown hat rejected
    expect(prefs.zoom).toBe(2);
    expect(prefs.muted).toBe(true);
  });
});
