"use client";

/**
 * World-anchored building name labels — pure DOM, projected from the
 * camera feed every animation frame (text never renders inside the
 * canvas). Hidden in interiors and while a modal is open.
 */

import { useEffect, useRef, useState } from "react";
import { buildingLabels, cameraView, type BuildingLabel } from "./camera-feed";

export function BuildingLabels() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [labels, setLabels] = useState<BuildingLabel[]>(buildingLabels.current);
  const lastListRef = useRef(buildingLabels.current);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (buildingLabels.current !== lastListRef.current) {
        lastListRef.current = buildingLabels.current;
        setLabels(buildingLabels.current);
        return; // re-render first, position next frame
      }
      const host = hostRef.current;
      if (!host) return;
      const view = cameraView.current;
      host.style.visibility = view.inTown ? "visible" : "hidden";
      if (!view.inTown) return;
      for (const child of Array.from(host.children) as HTMLElement[]) {
        const wx = Number(child.dataset.wx);
        const wy = Number(child.dataset.wy);
        const sx = (wx - view.x) * view.zoom;
        const sy = (wy - view.y) * view.zoom;
        child.style.transform = `translate(-50%, -100%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div ref={hostRef} className="town-labels" aria-hidden="true">
      {labels.map((label) => (
        <span
          key={label.id}
          className="town-label"
          data-wx={label.worldX}
          data-wy={label.worldY}
          style={{ borderBottomColor: label.color }}
        >
          <span className="town-label-icon">{label.icon}</span> {label.name}
        </span>
      ))}
    </div>
  );
}
