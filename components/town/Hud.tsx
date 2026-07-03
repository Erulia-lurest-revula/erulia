"use client";

/**
 * Always-visible HUD (DOM overlay): clock + real date + season label
 * top-left; pending-gates / blocked / mailbox badges top-right — each badge
 * deep-links straight to its panel (walking is flavor, never a requirement).
 * The phone button (bottom-right) opens the rides phone.
 */

import { useEffect, useState } from "react";
import type { PanelRequest } from "./event-bus";
import { worldState, type WorldSnapshot } from "./world-state";

export function Hud({ onOpen }: { onOpen: (panel: PanelRequest) => void }) {
  const [snapshot, setSnapshot] = useState<WorldSnapshot | null>(worldState.snapshot);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => worldState.subscribe(setSnapshot), []);
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(timer);
  }, []);

  const clock = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Copenhagen",
    hour: "2-digit",
    minute: "2-digit",
  }).format(now);
  const date = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(now);

  const pending = snapshot?.pendingGates.length ?? 0;
  const blocked = snapshot?.agents.filter((a) => a.state === "blocked").length ?? 0;
  const unread = snapshot?.messages.filter((m) => !m.read).length ?? 0;

  return (
    <>
      <div className="town-hud-left" aria-label="Clock and season">
        <span className="town-hud-clock">🕐 {clock}</span>
        <span className="town-hud-date">{date}</span>
        {snapshot && <span className="town-hud-season">{snapshot.season}</span>}
      </div>
      <div className="town-hud-right">
        <button
          type="button"
          className="town-badge town-badge-gates"
          onClick={() => onOpen({ kind: "gates" })}
          aria-label={`${pending} pending gates`}
          title="Pending gates — Gate House"
        >
          📜 {pending}
        </button>
        <button
          type="button"
          className="town-badge town-badge-blocked"
          onClick={() => onOpen({ kind: "briefing" })}
          aria-label={`${blocked} blocked agents`}
          title="Blocked agents — briefing"
        >
          ⛔ {blocked}
        </button>
        <button
          type="button"
          className="town-badge town-badge-mail"
          onClick={() => onOpen({ kind: "mailbox" })}
          aria-label={`${unread} unread messages`}
          title="Mailbox"
        >
          ✉️ {unread}
        </button>
        <button
          type="button"
          className="town-badge"
          onClick={() => onOpen({ kind: "quests" })}
          aria-label="Quest log (Tab)"
          title="Quest log (Tab)"
        >
          📖
        </button>
      </div>
      <button
        type="button"
        className="town-phone-button"
        onClick={() => onOpen({ kind: "phone" })}
        aria-label="Open phone (P)"
        title="Phone (P) — rides"
      >
        📱
      </button>
    </>
  );
}
