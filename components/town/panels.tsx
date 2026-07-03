"use client";

/**
 * DOM overlay panels. Everything reads through the adapter; UI-B panels are
 * read-only — approve/reject/defer with typed confirmation, archive search,
 * metrics, mailbox, and settings land at Gates UI-C/D.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import type {
  AgentMessage,
  AgentStatus,
  Gate,
  GateDecisionReceipt,
  GateDetail,
  LedgerEntry,
  LedgerEntryKind,
  MetricCard,
  RoadmapItem,
  RoadmapStatus,
  TaskRequestReceipt,
  TaskSummary,
} from "@/lib/command-center/adapter";
import { getAdapter } from "@/lib/command-center/adapter";
import { AGENT_ROSTER, rosterAgent } from "@/lib/command-center/roster";
import { AGENT_PALETTE, hex } from "@/lib/command-center/identity";
import {
  DEFAULT_PREFS,
  loadPrefs,
  savePrefs,
  ZOOM_DEFAULT,
  type HatKind,
  type TimeMode,
  type TownPrefs,
} from "@/lib/command-center/prefs";
import {
  nextLevelXp,
  townLevel,
  townXp,
  unblockedStreak,
} from "@/lib/command-center/progression";
import { townAudio } from "./audio";
import { townEvents } from "./event-bus";
import { worldState, type WorldSnapshot } from "./world-state";

// ─── Shell ───────────────────────────────────────────────────────────────

export function Panel({
  title,
  sub,
  onClose,
  children,
  footer = "Esc to close",
}: {
  title: string;
  sub?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: string;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => closeRef.current?.focus(), []);
  return (
    <div className="town-panel-backdrop">
      <section className="town-panel" role="dialog" aria-modal="true" aria-label={title}>
        <header className="town-panel-header">
          <h2>
            {title} {sub && <span className="town-panel-sub">· {sub}</span>}
          </h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close (Esc)">
            ✕
          </button>
        </header>
        {children}
        <footer className="town-panel-footer">{footer}</footer>
      </section>
    </div>
  );
}

function StateChip({ state }: { state: AgentStatus["state"] }) {
  return <span className={`town-state town-state-${state}`}>{state.replace("_", " ")}</span>;
}

// ─── Terminal (agent house) ──────────────────────────────────────────────

export function TerminalPanel({ agentId, onClose }: { agentId: string; onClose: () => void }) {
  const roster = rosterAgent(agentId);
  const [agent, setAgent] = useState<AgentStatus | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const adapter = await getAdapter();
      const agents = await adapter.getAgents();
      if (!cancelled) setAgent(agents.find((a) => a.id === agentId) ?? null);
    })();
    return () => {
      cancelled = true;
    };
  }, [agentId]);

  return (
    <Panel title={roster.building} sub={roster.agent} onClose={onClose}>
      {!agent && <p className="town-panel-dim">Reading terminal…</p>}
      {agent && (
        <div className="town-panel-body">
          <dl>
            <dt>Status</dt>
            <dd>
              <StateChip state={agent.state} />
              {agent.state === "awaiting_gate" && " — queueing at the Gate House"}
            </dd>
            <dt>Current task</dt>
            <dd>{agent.currentTask ?? "—"}</dd>
            <dt>Recent runs</dt>
            <dd>
              {agent.recentRuns.length === 0 && "—"}
              {agent.recentRuns.map((run) => (
                <div key={run.id}>
                  {run.status} · {run.summary}
                </div>
              ))}
            </dd>
            <dt>Job</dt>
            <dd>{roster.job}</dd>
            <dt>Scope</dt>
            <dd>
              {roster.scope}
              {roster.hardGate !== "—" && ` · hard gate: ${roster.hardGate}`}
            </dd>
          </dl>
          <h3>Log</h3>
          <pre className="town-panel-log">{agent.logs.join("\n")}</pre>
        </div>
      )}
    </Panel>
  );
}

// ─── Briefing (Town Hall) ────────────────────────────────────────────────

export function BriefingPanel({ onClose }: { onClose: () => void }) {
  const [snapshot, setSnapshot] = useState<WorldSnapshot | null>(worldState.snapshot);
  useEffect(() => worldState.subscribe(setSnapshot), []);

  return (
    <Panel title="Town Hall" sub="cross-agent briefing" onClose={onClose}>
      <div className="town-panel-body">
        {!snapshot && <p className="town-panel-dim">Convening…</p>}
        {snapshot && (
          <table className="town-table">
            <thead>
              <tr>
                <th>Agent</th>
                <th>Status</th>
                <th>Active task / blocker</th>
                <th>Gates</th>
              </tr>
            </thead>
            <tbody>
              {AGENT_ROSTER.map((entry) => {
                const agent = snapshot.agents.find((a) => a.id === entry.id);
                const gates = snapshot.pendingGates.filter((g) => g.agentId === entry.id);
                return (
                  <tr key={entry.id}>
                    <td>{entry.building}</td>
                    <td>{agent ? <StateChip state={agent.state} /> : "—"}</td>
                    <td>{agent?.currentTask ?? "—"}</td>
                    <td>{gates.length > 0 ? `⏳ ${gates.length} pending` : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        <p className="town-panel-note">Full briefing actions arrive at Gate UI-C.</p>
      </div>
    </Panel>
  );
}

// ─── Gate queue + read-only gate detail (Gate House) ─────────────────────

export function GateListPanel({
  onClose,
  onOpenGate,
}: {
  onClose: () => void;
  onOpenGate: (gateId: string) => void;
}) {
  const [gates, setGates] = useState<Gate[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const adapter = await getAdapter();
      const pending = await adapter.getGates({ status: "pending" });
      if (!cancelled) setGates(pending);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Panel title="Gate House" sub="pending approvals" onClose={onClose}>
      <div className="town-panel-body">
        {!gates && <p className="town-panel-dim">Sorting the desk…</p>}
        {gates && gates.length === 0 && <p className="town-panel-dim">The desk is clear.</p>}
        {gates && gates.length > 0 && (
          <ul className="town-doc-list">
            {gates.map((gate) => (
              <li key={gate.id}>
                <button type="button" onClick={() => onOpenGate(gate.id)}>
                  <strong>📜 {gate.title}</strong>
                  <span>
                    {rosterAgent(gate.agentId).building} · {gate.payloadSummary}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="town-panel-note">
          Open a document to review it. Decisions require typed confirmation and are logged to the
          Archive ledger — nothing resolves without you.
        </p>
      </div>
    </Panel>
  );
}

type DecisionMode = "approve" | "reject" | "defer";

const DECISION_WORD: Record<DecisionMode, string> = {
  approve: "APPROVE",
  reject: "REJECT",
  defer: "DEFER",
};

export function GateDetailPanel({
  gateId,
  onClose,
  onBack,
  onDecided,
}: {
  gateId: string;
  onClose: () => void;
  onBack: () => void;
  onDecided: (receipt: GateDecisionReceipt) => void;
}) {
  const [gate, setGate] = useState<GateDetail | null>(null);
  const [mode, setMode] = useState<DecisionMode | null>(null);
  const [typed, setTyped] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<GateDecisionReceipt | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const adapter = await getAdapter();
      const detail = await adapter.getGate(gateId);
      if (!cancelled) setGate(detail);
    })();
    return () => {
      cancelled = true;
    };
  }, [gateId]);

  const confirmReady =
    mode !== null && typed === DECISION_WORD[mode] && note.trim().length > 0 && !busy;

  const decide = async () => {
    if (!mode || !confirmReady) return;
    setBusy(true);
    setError(null);
    try {
      const adapter = await getAdapter();
      const call =
        mode === "approve"
          ? adapter.approveGate(gateId, note.trim())
          : mode === "reject"
            ? adapter.rejectGate(gateId, note.trim())
            : adapter.deferGate(gateId, note.trim());
      const result = await call;
      setReceipt(result);
      setMode(null);
      setGate(await (await getAdapter()).getGate(gateId));
      void worldState.refresh(); // queue villagers leave, XP/hearts update
      if (mode === "approve") {
        townAudio.play("chime");
        townEvents.emit("shake", undefined);
      }
      onDecided(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel
      title={gate ? gate.title : "Gate"}
      sub={gate ? rosterAgent(gate.agentId).building : undefined}
      onClose={onClose}
      footer="Esc to close · every decision writes a ledger entry in the Archive"
    >
      <div className="town-panel-body">
        <button type="button" className="town-back" onClick={onBack}>
          ← Back to the queue
        </button>
        {!gate && <p className="town-panel-dim">Unfolding the document…</p>}
        {gate && (
          <>
            <p>{gate.payloadSummary}</p>
            {gate.sections.map((section) => (
              <section key={section.heading}>
                <h3>{section.heading}</h3>
                {section.kind === "text" &&
                  section.content.map((line, i) => <p key={i}>{line}</p>)}
                {section.kind === "list" && (
                  <ul>
                    {section.content.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                )}
                {section.kind === "diff" && (
                  <pre className="town-panel-log town-diff">
                    {section.content.map((line, i) => (
                      <div
                        key={i}
                        className={
                          line.startsWith("+") ? "diff-add" : line.startsWith("-") ? "diff-del" : ""
                        }
                      >
                        {line}
                      </div>
                    ))}
                  </pre>
                )}
              </section>
            ))}
            {gate.artifacts.length > 0 && (
              <>
                <h3>Artifacts</h3>
                <ul>
                  {gate.artifacts.map((a) => (
                    <li key={a.name}>
                      <code>{a.name}</code> — {a.description}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <h3>Status</h3>
            <p>
              <span className={`town-state town-gate-${gate.status}`}>{gate.status}</span>
            </p>

            {receipt && (
              <div className="town-receipt" role="status">
                <strong>Receipt</strong>
                <span>
                  {receipt.decision} by {receipt.decidedBy} ·{" "}
                  {new Date(receipt.decidedAt).toLocaleString()} · ledger entry{" "}
                  <code>{receipt.ledgerEntryId}</code> · “{receipt.note}”
                </span>
              </div>
            )}

            {gate.status === "pending" && !receipt && (
              <div className="town-decision">
                {!mode && (
                  <div className="town-decision-buttons">
                    <button type="button" className="town-btn-approve" onClick={() => { setMode("approve"); setTyped(""); }}>
                      Approve…
                    </button>
                    <button type="button" className="town-btn-reject" onClick={() => { setMode("reject"); setTyped(""); }}>
                      Reject…
                    </button>
                    <button type="button" className="town-btn-defer" onClick={() => { setMode("defer"); setTyped(""); }}>
                      Defer…
                    </button>
                  </div>
                )}
                {mode && (
                  <div className="town-confirm">
                    <p>
                      This is a logged human decision. Type <code>{DECISION_WORD[mode]}</code> and
                      leave a note to confirm.
                    </p>
                    <input
                      type="text"
                      value={typed}
                      onChange={(e) => setTyped(e.target.value)}
                      placeholder={DECISION_WORD[mode]}
                      aria-label={`Type ${DECISION_WORD[mode]} to confirm`}
                      autoFocus
                    />
                    <textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Decision note (required — lands in the ledger)"
                      aria-label="Decision note"
                      rows={2}
                    />
                    <div className="town-decision-buttons">
                      <button
                        type="button"
                        className={`town-btn-${mode}`}
                        disabled={!confirmReady}
                        onClick={() => void decide()}
                      >
                        {busy ? "Logging…" : `Confirm ${DECISION_WORD[mode]}`}
                      </button>
                      <button type="button" onClick={() => { setMode(null); setTyped(""); }}>
                        Cancel
                      </button>
                    </div>
                    {error && <p className="town-panel-error">{error}</p>}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </Panel>
  );
}

// ─── Archive (read-only history; search at UI-C) ─────────────────────────

export function ArchivePanel({ onClose }: { onClose: () => void }) {
  const [entries, setEntries] = useState<LedgerEntry[] | null>(null);
  const [text, setText] = useState("");
  const [agentId, setAgentId] = useState("");
  const [kind, setKind] = useState("");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const adapter = await getAdapter();
      const ledger = await adapter.getLedger({
        text: text || undefined,
        agentId: (agentId || undefined) as LedgerEntry["agentId"] | undefined,
        kind: (kind || undefined) as LedgerEntryKind | undefined,
        limit: 25,
      });
      if (!cancelled) setEntries(ledger);
    })();
    return () => {
      cancelled = true;
    };
  }, [text, agentId, kind]);

  const icon: Record<LedgerEntry["kind"], string> = {
    gate_approved: "✅",
    gate_rejected: "🚫",
    gate_deferred: "⏸",
    run_completed: "📗",
  };

  return (
    <Panel title="Archive" sub="gate & run history" onClose={onClose}>
      <div className="town-panel-body">
        <div className="town-archive-filters">
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search titles, notes, agents…"
            aria-label="Search the archive"
          />
          <select value={agentId} onChange={(e) => setAgentId(e.target.value)} aria-label="Filter by agent">
            <option value="">All agents</option>
            {AGENT_ROSTER.map((a) => (
              <option key={a.id} value={a.id}>
                {a.building}
              </option>
            ))}
          </select>
          <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Filter by kind">
            <option value="">All kinds</option>
            <option value="gate_approved">Approved</option>
            <option value="gate_rejected">Rejected</option>
            <option value="gate_deferred">Deferred</option>
            <option value="run_completed">Runs</option>
          </select>
        </div>
        {!entries && <p className="town-panel-dim">Dusting off the shelves…</p>}
        {entries && entries.length === 0 && <p className="town-panel-dim">Nothing on that shelf.</p>}
        {entries && (
          <ul className="town-ledger-list">
            {entries.map((entry) => (
              <li key={entry.id}>
                <span>{icon[entry.kind]}</span>
                <div>
                  <strong>
                    {rosterAgent(entry.agentId).building} — {entry.title}
                  </strong>
                  <span>
                    {entry.note} · {entry.actor} · {new Date(entry.at).toLocaleString()}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}

// ─── Notice board: progression + streak (metric cards land at UI-C) ──────

export function NoticePanel({ onClose }: { onClose: () => void }) {
  const [snapshot, setSnapshot] = useState<WorldSnapshot | null>(worldState.snapshot);
  const [metrics, setMetrics] = useState<MetricCard[] | null>(null);
  useEffect(() => worldState.subscribe(setSnapshot), []);
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const adapter = await getAdapter();
      const cards = await adapter.getMetrics();
      if (!cancelled) setMetrics(cards);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const xp = snapshot ? townXp(snapshot.ledger) : 0;
  const level = townLevel(xp);
  const next = nextLevelXp(xp);
  const streak = snapshot ? unblockedStreak(snapshot.agents) : null;

  return (
    <Panel title="Notice board" sub="town square" onClose={onClose}>
      <div className="town-panel-body">
        {!snapshot && <p className="town-panel-dim">Reading the pinned notes…</p>}
        {metrics && (
          <>
            <h3>Route metrics vs kill criteria</h3>
            <div className="town-metrics">
              {metrics.map((card) => (
                <div key={card.id} className={`town-metric town-metric-${card.status}`}>
                  <span className="town-metric-name">{card.name}</span>
                  <span className="town-metric-value">{card.value}</span>
                  <span className="town-metric-threshold">target: {card.threshold}</span>
                  {card.killCriteria && (
                    <span className="town-metric-kill">{card.killCriteria}</span>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
        {snapshot && (
          <>
            <h3>Town level {level}</h3>
            <div
              className="town-xp-bar"
              role="progressbar"
              aria-valuenow={xp}
              aria-valuemax={next ?? xp}
            >
              <div
                className="town-xp-fill"
                style={{ width: next ? `${Math.min(100, (xp / next) * 100)}%` : "100%" }}
              />
            </div>
            <p className="town-panel-dim">
              {xp} XP from approved gates{next ? ` · next level at ${next} XP` : " · max level"}.
              Level perks are cosmetic: flowers → banners → fountain sparkle.
            </p>
            <h3>Unblocked streak</h3>
            <p>
              {streak?.blockedBy
                ? `0 days — ${rosterAgent(streak.blockedBy).building} is blocked right now.`
                : `${streak?.days ?? 0} day${streak?.days === 1 ? "" : "s"} with every agent unblocked.`}
            </p>
          </>
        )}
      </div>
    </Panel>
  );
}

// ─── Settings (player's house desk) ──────────────────────────────────────

const SHIRT_CHOICES = [DEFAULT_PREFS.shirt, ...AGENT_PALETTE];
const HAT_CHOICES: Array<{ value: HatKind; label: string }> = [
  { value: "none", label: "No hat" },
  { value: "cap", label: "Red cap" },
  { value: "straw", label: "Straw hat" },
];
const TIME_CHOICES: Array<{ value: TimeMode; label: string }> = [
  { value: "auto", label: "Copenhagen time" },
  { value: "day", label: "Day" },
  { value: "dusk", label: "Dusk" },
  { value: "night", label: "Night" },
];
const MOTION_CHOICES: Array<{ value: TownPrefs["motion"]; label: string }> = [
  { value: "auto", label: "Follow system" },
  { value: "reduce", label: "Reduce motion" },
];
const SPEED_CHOICES: Array<{ value: TownPrefs["textSpeed"]; label: string }> = [
  { value: "normal", label: "Normal" },
  { value: "fast", label: "Fast" },
  { value: "instant", label: "Instant" },
];

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const [prefs, setPrefs] = useState<TownPrefs>(() => loadPrefs(window.localStorage));

  const apply = (next: TownPrefs) => {
    setPrefs(next);
    savePrefs(window.localStorage, next);
    townEvents.emit("prefsChanged", next);
  };

  return (
    <Panel title="Settings" sub="your house" onClose={onClose}>
      <div className="town-panel-body">
        <h3>Sound</h3>
        <label className="town-setting-row">
          <input
            type="checkbox"
            checked={!prefs.muted}
            onChange={(e) => apply({ ...prefs, muted: !e.target.checked })}
          />
          Enable sound effects (procedural blips — no assets)
        </label>

        <h3>Time of day</h3>
        <div className="town-setting-options" role="radiogroup" aria-label="Time of day">
          {TIME_CHOICES.map((choice) => (
            <button
              key={choice.value}
              type="button"
              role="radio"
              aria-checked={prefs.timeMode === choice.value}
              className={prefs.timeMode === choice.value ? "is-selected" : ""}
              onClick={() => apply({ ...prefs, timeMode: choice.value })}
            >
              {choice.label}
            </button>
          ))}
        </div>

        <h3>Your shirt</h3>
        <div className="town-swatches" role="radiogroup" aria-label="Shirt color">
          {SHIRT_CHOICES.map((color) => (
            <button
              key={color}
              type="button"
              role="radio"
              aria-checked={prefs.shirt === color}
              aria-label={`Shirt ${hex(color)}`}
              className={`town-swatch ${prefs.shirt === color ? "is-selected" : ""}`}
              style={{ background: hex(color) }}
              onClick={() => apply({ ...prefs, shirt: color })}
            />
          ))}
        </div>

        <h3>Your hat</h3>
        <div className="town-setting-options" role="radiogroup" aria-label="Hat">
          {HAT_CHOICES.map((choice) => (
            <button
              key={choice.value}
              type="button"
              role="radio"
              aria-checked={prefs.hat === choice.value}
              className={prefs.hat === choice.value ? "is-selected" : ""}
              onClick={() => apply({ ...prefs, hat: choice.value })}
            >
              {choice.label}
            </button>
          ))}
        </div>

        <h3>Motion</h3>
        <div className="town-setting-options" role="radiogroup" aria-label="Motion">
          {MOTION_CHOICES.map((choice) => (
            <button
              key={choice.value}
              type="button"
              role="radio"
              aria-checked={prefs.motion === choice.value}
              className={prefs.motion === choice.value ? "is-selected" : ""}
              onClick={() => apply({ ...prefs, motion: choice.value })}
            >
              {choice.label}
            </button>
          ))}
        </div>
        <p className="town-panel-dim">
          Reduce motion disables camera lerp, typewriter, particles and ambient animation. Scene
          effects apply when you next change rooms.
        </p>

        <h3>Text speed</h3>
        <div className="town-setting-options" role="radiogroup" aria-label="Text speed">
          {SPEED_CHOICES.map((choice) => (
            <button
              key={choice.value}
              type="button"
              role="radio"
              aria-checked={prefs.textSpeed === choice.value}
              className={prefs.textSpeed === choice.value ? "is-selected" : ""}
              onClick={() => apply({ ...prefs, textSpeed: choice.value })}
            >
              {choice.label}
            </button>
          ))}
        </div>

        <h3>Camera</h3>
        <button
          type="button"
          className="town-back"
          onClick={() => apply({ ...prefs, zoom: ZOOM_DEFAULT })}
        >
          Reset zoom (mouse wheel zooms · M toggles the overview)
        </button>
        <p className="town-panel-note">
          All settings persist in localStorage only. The data provider stays env-controlled
          (fail-closed) — there is deliberately no in-game toggle.
        </p>
      </div>
    </Panel>
  );
}

// ─── HQ: planning board ──────────────────────────────────────────────────

const ROADMAP_COLUMNS: Array<{ status: RoadmapStatus; heading: string; icon: string }> = [
  { status: "done", heading: "Done", icon: "✅" },
  { status: "in_flight", heading: "In flight", icon: "🛠" },
  { status: "ahead", heading: "Ahead", icon: "🧭" },
];

export function PlanningPanel({ onClose }: { onClose: () => void }) {
  const [roadmap, setRoadmap] = useState<RoadmapItem[] | null>(null);
  const [snapshot, setSnapshot] = useState<WorldSnapshot | null>(worldState.snapshot);
  useEffect(() => worldState.subscribe(setSnapshot), []);
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const adapter = await getAdapter();
      const items = await adapter.getRoadmap();
      if (!cancelled) setRoadmap(items);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const pending = snapshot?.pendingGates.length ?? 0;
  const blocked = snapshot?.agents.filter((a) => a.state === "blocked").length ?? 0;
  const working = snapshot?.agents.filter((a) => a.state === "working").length ?? 0;

  return (
    <Panel title="Planning board" sub="where we are, at a glance" onClose={onClose}>
      <div className="town-panel-body">
        {snapshot && (
          <p className="town-planning-pulse">
            Right now: {working} working · {pending} awaiting your decision · {blocked} blocked
          </p>
        )}
        {!roadmap && <p className="town-panel-dim">Pinning up the plan…</p>}
        {roadmap && (
          <div className="town-planning-columns">
            {ROADMAP_COLUMNS.map((column) => (
              <div key={column.status} className={`town-planning-col town-planning-${column.status}`}>
                <h3>
                  {column.icon} {column.heading}
                </h3>
                <ul>
                  {roadmap
                    .filter((item) => item.status === column.status)
                    .map((item) => (
                      <li key={item.id}>
                        <strong>{item.title}</strong>
                        <span>{item.detail}</span>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        )}
        <p className="town-panel-note">
          The board reads from the adapter (`getRoadmap`) — when the HttpProvider is wired it can
          derive from real briefings instead of the fixture.
        </p>
      </div>
    </Panel>
  );
}

// ─── HQ: founder's outbox (assign ≠ execute) ─────────────────────────────

export function OutboxPanel({
  onClose,
  onAssigned,
}: {
  onClose: () => void;
  onAssigned: (receipt: TaskRequestReceipt) => void;
}) {
  const [agentId, setAgentId] = useState(AGENT_ROSTER[0]!.id);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<TaskRequestReceipt | null>(null);
  const [mine, setMine] = useState<TaskSummary[] | null>(null);

  const loadMine = async () => {
    const adapter = await getAdapter();
    const tasks = await adapter.getTasks();
    setMine(tasks.filter((t) => t.requestedBy === "founder"));
  };
  useEffect(() => {
    void loadMine();
  }, []);

  const submit = async () => {
    if (title.trim().length === 0 || busy) return;
    setBusy(true);
    setError(null);
    try {
      const adapter = await getAdapter();
      const result = await adapter.requestTask({ agentId, title: title.trim(), note: note.trim() });
      setReceipt(result);
      setTitle("");
      setNote("");
      await loadMine();
      onAssigned(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel
      title="Your outbox"
      sub="assign work to the fleet"
      onClose={onClose}
      footer="Esc to close · assigning queues a task — it never executes anything"
    >
      <div className="town-panel-body">
        <div className="town-outbox-form">
          <label>
            To
            <select value={agentId} onChange={(e) => setAgentId(e.target.value as typeof agentId)}>
              {AGENT_ROSTER.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.building} — {a.agent}
                </option>
              ))}
            </select>
          </label>
          <label>
            Task
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Draft a comparison page for spaced-repetition apps"
            />
          </label>
          <label>
            Note (optional)
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="Context the agent should have"
            />
          </label>
          <button
            type="button"
            className="town-btn-approve"
            disabled={title.trim().length === 0 || busy}
            onClick={() => void submit()}
          >
            {busy ? "Filing…" : "📌 Assign task"}
          </button>
          {error && <p className="town-panel-error">{error}</p>}
        </div>

        {receipt && (
          <div className="town-receipt" role="status">
            <strong>Filed</strong>
            <span>
              {receipt.title} → {rosterAgent(receipt.agentId).building} · queued{" "}
              {new Date(receipt.requestedAt).toLocaleTimeString()} · picked up on the
              Orchestrator&apos;s next dispatch
            </span>
          </div>
        )}

        {mine && mine.length > 0 && (
          <>
            <h3>Your assignments</h3>
            <ul className="town-ledger-list">
              {mine.map((task) => (
                <li key={task.id}>
                  <span>📌</span>
                  <div>
                    <strong>{task.title}</strong>
                    <span>
                      {rosterAgent(task.agentId).building} · {task.state}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="town-panel-note">
          Assigning is an instruction, not an action: the task waits in the queue for the
          Orchestrator&apos;s normal heartbeat. Agents still only run on their triggers and still
          can&apos;t touch the outside world without a gate.
        </p>
      </div>
    </Panel>
  );
}

// ─── Mailbox ─────────────────────────────────────────────────────────────

export function MailboxPanel({
  onClose,
  onOpenGate,
}: {
  onClose: () => void;
  onOpenGate: (gateId: string) => void;
}) {
  const [snapshot, setSnapshot] = useState<WorldSnapshot | null>(worldState.snapshot);
  const [openId, setOpenId] = useState<string | null>(null);
  useEffect(() => worldState.subscribe(setSnapshot), []);

  const open = async (message: AgentMessage) => {
    setOpenId(openId === message.id ? null : message.id);
    if (!message.read) {
      const adapter = await getAdapter();
      await adapter.markMessageRead(message.id);
      void worldState.refresh();
    }
  };

  return (
    <Panel title="Mailbox" sub="agent messages" onClose={onClose}>
      <div className="town-panel-body">
        {!snapshot && <p className="town-panel-dim">Fetching the post…</p>}
        {snapshot && snapshot.messages.length === 0 && (
          <p className="town-panel-dim">The mailbox is empty.</p>
        )}
        {snapshot && (
          <ul className="town-mail-list">
            {snapshot.messages.map((message) => (
              <li key={message.id} className={message.read ? "" : "is-unread"}>
                <button type="button" onClick={() => void open(message)}>
                  <strong>
                    {message.read ? "📖" : "✉️"} {message.subject}
                  </strong>
                  <span>
                    {rosterAgent(message.agentId).building} ·{" "}
                    {new Date(message.sentAt).toLocaleString()}
                  </span>
                </button>
                {openId === message.id && (
                  <div className="town-mail-body">
                    <p>{message.body}</p>
                    {message.gateId && (
                      <button
                        type="button"
                        className="town-back"
                        onClick={() => onOpenGate(message.gateId!)}
                      >
                        📜 Open this gate at the Gate House
                      </button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}

// ─── Quest log (Tab) ─────────────────────────────────────────────────────

const QUEST_ORDER: TaskSummary["state"][] = ["gated", "blocked", "active", "queued", "done"];

export function QuestLogPanel({
  onClose,
  onOpenGate,
  onTrack,
}: {
  onClose: () => void;
  onOpenGate: (gateId: string) => void;
  /** Click a quest → get guided to its building in the world. */
  onTrack: (quest: { title: string; buildingKey: string }) => void;
}) {
  const [tasks, setTasks] = useState<TaskSummary[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const adapter = await getAdapter();
      const all = await adapter.getTasks();
      if (!cancelled) {
        setTasks(
          [...all].sort((a, b) => QUEST_ORDER.indexOf(a.state) - QUEST_ORDER.indexOf(b.state)),
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Panel title="Quest log" sub="active tasks across the fleet" onClose={onClose} footer="Tab or Esc to close">
      <div className="town-panel-body">
        {!tasks && <p className="town-panel-dim">Unrolling the scroll…</p>}
        {tasks && (
          <ul className="town-quest-list">
            {tasks.map((task) => {
              const buildingKey = task.state === "gated" ? "gate-house" : task.agentId;
              const destination =
                task.state === "gated" ? "Gate House" : rosterAgent(task.agentId).building;
              return (
                <li key={task.id} className={`town-quest-${task.state}`}>
                  <button
                    type="button"
                    className="town-quest-main"
                    title={`Guide me to ${destination}`}
                    onClick={() => onTrack({ title: task.title, buildingKey })}
                  >
                    <strong>
                      {task.requestedBy === "founder" && "📌 "}
                      {task.title}
                    </strong>
                    <span>
                      {rosterAgent(task.agentId).building} ·{" "}
                      <span className={`town-state town-state-q-${task.state}`}>{task.state}</span>
                      {" · "}📍 {destination}
                      {task.requestedBy === "founder" && " · assigned by you"}
                    </span>
                  </button>
                  {task.gateId && task.state === "gated" && (
                    <button type="button" className="town-quest-gate" onClick={() => onOpenGate(task.gateId!)}>
                      ⏳ Approve →
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <p className="town-panel-note">
          Click a quest to get guided to its building; the gold button jumps straight to the
          approval.
        </p>
      </div>
    </Panel>
  );
}

// ─── Phone (bottom-right) — rides, and the future home of more HUD ───────

const RIDES: Array<{ value: TownPrefs["ride"]; icon: string; label: string; blurb: string }> = [
  { value: "walk", icon: "👟", label: "On foot", blurb: "The classic. Dusty boots." },
  { value: "segway", icon: "🛴", label: "Segway", blurb: "1.4× speed. Glide with dignity." },
  { value: "cart", icon: "🛺", label: "Golf cart", blurb: "1.9× speed. Founder chariot." },
];

export function PhonePanel({ onClose }: { onClose: () => void }) {
  const [prefs, setPrefs] = useState<TownPrefs>(() => loadPrefs(window.localStorage));

  const pick = (ride: TownPrefs["ride"]) => {
    const next = { ...prefs, ride };
    setPrefs(next);
    savePrefs(window.localStorage, next);
    townEvents.emit("prefsChanged", next);
    onClose();
  };

  return (
    <div className="town-phone" role="dialog" aria-modal="true" aria-label="Phone">
      <div className="town-phone-notch" aria-hidden="true" />
      <header className="town-phone-header">
        <span>📱 Rides</span>
        <button type="button" onClick={onClose} aria-label="Close phone (Esc)">
          ✕
        </button>
      </header>
      <ul className="town-phone-rides">
        {RIDES.map((ride) => (
          <li key={ride.value}>
            <button
              type="button"
              className={prefs.ride === ride.value ? "is-selected" : ""}
              onClick={() => pick(ride.value)}
            >
              <span className="town-phone-ride-icon">{ride.icon}</span>
              <span>
                <strong>{ride.label}</strong>
                <em>{ride.blurb}</em>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="town-phone-note">Rides work outdoors and park themselves inside. More apps move in here over time.</p>
    </div>
  );
}
