/**
 * Frame-synced bridge for world-anchored DOM overlays (building name labels).
 * The town scene writes the camera's world view each update; a React rAF
 * loop reads it and positions labels with CSS transforms — keeping ALL text
 * in the DOM per the no-text-in-canvas rule. Mutable refs, no events: this
 * runs at 60fps and must not allocate.
 */

export interface CameraView {
  /** cam.worldView top-left + zoom — screenX = (worldX - x) * zoom. */
  x: number;
  y: number;
  zoom: number;
  /** Labels only render on the exterior map. */
  inTown: boolean;
}

export const cameraView: { current: CameraView } = {
  current: { x: 0, y: 0, zoom: 1, inTown: false },
};

export interface BuildingLabel {
  id: string;
  name: string;
  /** CSS color chip (roof/identity color). */
  color: string;
  /** Small illustration glyph shown before the name. */
  icon: string;
  /** World-space anchor (above the roof ridge). */
  worldX: number;
  worldY: number;
}

export const buildingLabels: { current: BuildingLabel[] } = { current: [] };

/**
 * The tracked quest survives scene changes: the town scene re-reads it on
 * create (events alone would be missed while an interior is active).
 */
export interface TrackedQuest {
  title: string;
  buildingKey: string;
}

export const trackedQuest: { current: TrackedQuest | null } = { current: null };
