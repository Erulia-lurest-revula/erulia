/**
 * Pure DB-row → adapter-contract mappers for the town's API routes
 * (Milestone F). No Supabase imports, no I/O — fully unit-testable. Every
 * derivation is honest: visual states come from real rows, never invented.
 */

import type {
  AgentMessage,
  AgentStatus,
  AgentVisualState,
  Gate,
  GateSection,
  GateStatus,
  LedgerEntry,
  MetricCard,
  RunSummary,
  TaskSummary,
} from "../adapter";
import type { AgentId } from "../roster";

// Minimal row shapes (subset of supabase/migrations/0001+0002).
export interface AgentRow {
  id: string;
  status: "healthy" | "attention" | "idle" | "issue";
  last_run_at: string | null;
}
export interface RunRow {
  id: string;
  agent_id: string;
  started_at: string;
  finished_at: string | null;
  status: "running" | "success" | "error";
  summary: string | null;
  approved_by: string | null;
}
export interface GateRow {
  id: string;
  agent_id: string;
  kind: string;
  summary: string;
  payload: unknown;
  state: "pending" | "approved" | "held" | "editing" | "expired" | "rejected" | "deferred";
  created_at: string;
  resolved_at: string | null;
  resolution_note: string | null;
}
export interface TaskRow {
  id: string;
  agent_id: string;
  title: string;
  state: "open" | "doing" | "blocked" | "done";
  meta: Record<string, unknown> | null;
}
export interface ReportRow {
  id: string;
  agent_id: string;
  period: string;
  created_at: string;
}

const DONE_RECENTLY_MS = 60 * 60 * 1000;

export function mapGateStatus(state: GateRow["state"]): GateStatus {
  switch (state) {
    case "pending":
    case "editing":
      return "pending"; // still awaiting a final human decision
    case "approved":
      return "approved";
    case "rejected":
      return "rejected";
    default:
      return "deferred"; // held / deferred / expired → parked, not decided-for
  }
}

export function mapRun(row: RunRow): RunSummary {
  return {
    id: row.id,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    status: row.status === "success" ? "ok" : row.status === "error" ? "error" : "running",
    summary: row.summary ?? "",
  };
}

/** The 5-state visual machine, derived from real rows only. */
export function visualState(
  agent: AgentRow,
  hasPendingGate: boolean,
  runs: RunRow[],
  now = Date.now(),
): AgentVisualState {
  if (hasPendingGate) return "awaiting_gate";
  if (agent.status === "issue") return "blocked";
  if (runs.some((r) => r.status === "running")) return "working";
  const lastFinished = runs
    .map((r) => (r.finished_at ? Date.parse(r.finished_at) : 0))
    .reduce((a, b) => Math.max(a, b), 0);
  if (lastFinished > 0 && now - lastFinished < DONE_RECENTLY_MS) return "done_recently";
  return "idle";
}

export function mapAgent(
  agent: AgentRow,
  runs: RunRow[],
  tasks: TaskRow[],
  hasPendingGate: boolean,
  now = Date.now(),
): AgentStatus {
  const recent = [...runs].sort((a, b) => b.started_at.localeCompare(a.started_at)).slice(0, 5);
  const active = tasks.find((t) => t.state === "doing") ?? tasks.find((t) => t.state === "open");
  const finished = recent.filter((r) => r.finished_at);
  return {
    id: agent.id as AgentId,
    state: visualState(agent, hasPendingGate, runs, now),
    currentTask: active?.title ?? null,
    lastRun: finished[0] ? mapRun(finished[0]) : null,
    recentRuns: recent.map(mapRun),
    logs: recent.map(
      (r) => `${r.started_at.slice(11, 16)} ${r.status}${r.summary ? ` · ${r.summary}` : ""}`,
    ),
  };
}

export function mapTask(row: TaskRow, pendingGateByTaskId: Map<string, string>): TaskSummary {
  // "gated" is driven ONLY by a link to a still-pending gate.
  const pendingGateId = pendingGateByTaskId.get(row.id);
  const requestedBy = row.meta?.requested_by as string | undefined;
  const state: TaskSummary["state"] = pendingGateId
    ? "gated"
    : row.state === "open"
      ? "queued"
      : row.state === "doing"
        ? "active"
        : row.state; // "blocked" | "done" pass through
  return {
    id: row.id,
    agentId: row.agent_id as AgentId,
    title: row.title,
    state,
    ...(pendingGateId ? { gateId: pendingGateId } : {}),
    ...(requestedBy ? { requestedBy } : {}),
  };
}

export function mapGate(row: GateRow): Gate {
  return {
    id: row.id,
    agentId: row.agent_id as AgentId,
    title: row.summary,
    payloadSummary: typeof (row.payload as { summary?: unknown })?.summary === "string"
      ? ((row.payload as { summary: string }).summary)
      : row.kind.replace(/_/g, " "),
    createdAt: row.created_at,
    status: mapGateStatus(row.state),
  };
}

/** Generic jsonb → renderable sections: strings → text, string[] → list, key "diff" → diff. */
export function payloadToSections(payload: unknown): GateSection[] {
  if (payload === null || typeof payload !== "object") return [];
  const sections: GateSection[] = [];
  for (const [key, value] of Object.entries(payload as Record<string, unknown>)) {
    const heading = key.replace(/_/g, " ");
    if (typeof value === "string") {
      sections.push({ heading, kind: key === "diff" ? "diff" : "text", content: value.split("\n") });
    } else if (Array.isArray(value) && value.every((v) => typeof v === "string")) {
      sections.push({ heading, kind: key === "diff" ? "diff" : "list", content: value as string[] });
    } else if (value !== null && typeof value === "object") {
      sections.push({
        heading,
        kind: "text",
        content: Object.entries(value as Record<string, unknown>).map(([k, v]) => `${k}: ${String(v)}`),
      });
    }
  }
  return sections;
}

/** Ledger = resolved gates (human decisions) + finished runs, newest first. */
export function buildLedger(gates: GateRow[], runs: RunRow[]): LedgerEntry[] {
  const decisions: LedgerEntry[] = gates
    .filter((g) => g.resolved_at && g.state !== "pending" && g.state !== "editing")
    .map((g) => ({
      id: `gate-${g.id}`,
      kind:
        g.state === "approved"
          ? ("gate_approved" as const)
          : g.state === "rejected"
            ? ("gate_rejected" as const)
            : ("gate_deferred" as const),
      agentId: g.agent_id as AgentId,
      title: g.summary,
      note: g.resolution_note ?? "",
      actor: "founder",
      at: g.resolved_at!,
    }));
  const finished: LedgerEntry[] = runs
    .filter((r) => r.finished_at && r.status !== "running" && !r.approved_by)
    .map((r) => ({
      id: `run-${r.id}`,
      kind: "run_completed" as const,
      agentId: r.agent_id as AgentId,
      title: r.summary ?? "Run",
      note: r.status,
      actor: r.agent_id,
      at: r.finished_at!,
    }));
  return [...decisions, ...finished].sort((a, b) => b.at.localeCompare(a.at));
}

/** Mailbox derived from real rows: gate requests, blockages, fresh reports. */
export function deriveMessages(
  gates: GateRow[],
  agents: AgentRow[],
  reports: ReportRow[],
  readIds: ReadonlySet<string> = new Set(),
): AgentMessage[] {
  const fromGates: AgentMessage[] = gates
    .filter((g) => g.state === "pending")
    .map((g) => ({
      id: `msg-gate-${g.id}`,
      agentId: g.agent_id as AgentId,
      subject: `Gate awaiting your decision: ${g.summary}`,
      body: "It's on the Gate House desk whenever you're ready.",
      sentAt: g.created_at,
      read: false,
      gateId: g.id,
    }));
  const fromIssues: AgentMessage[] = agents
    .filter((a) => a.status === "issue")
    .map((a) => ({
      id: `msg-issue-${a.id}`,
      agentId: a.id as AgentId,
      subject: "I'm blocked and need your help",
      body: "My last run hit an error — check my terminal for the details.",
      sentAt: a.last_run_at ?? new Date(0).toISOString(),
      read: false,
    }));
  const fromReports: AgentMessage[] = reports.slice(0, 3).map((r) => ({
    id: `msg-report-${r.id}`,
    agentId: r.agent_id as AgentId,
    subject: `New ${r.period} report is in`,
    body: "Read it from my terminal or the dashboard.",
    sentAt: r.created_at,
    read: false,
  }));
  return [...fromGates, ...fromIssues, ...fromReports]
    .map((m) => (readIds.has(m.id) ? { ...m, read: true } : m))
    .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
}

/** Only metrics honestly derivable from the schema today. */
export function deriveMetrics(gates: GateRow[], agents: AgentRow[], now = Date.now()): MetricCard[] {
  const resolved = gates.filter((g) => g.resolved_at);
  const medianHours = (() => {
    const durations = resolved
      .map((g) => Date.parse(g.resolved_at!) - Date.parse(g.created_at))
      .sort((a, b) => a - b);
    if (durations.length === 0) return null;
    return durations[Math.floor(durations.length / 2)]! / 3_600_000;
  })();
  const oldestPendingH = gates
    .filter((g) => g.state === "pending")
    .map((g) => (now - Date.parse(g.created_at)) / 3_600_000)
    .reduce((a, b) => Math.max(a, b), 0);
  const blocked = agents.filter((a) => a.status === "issue").length;
  return [
    {
      id: "m-response",
      name: "Gate response time",
      value: medianHours === null ? "no decisions yet" : `${medianHours.toFixed(1)}h median`,
      threshold: "≤ 24h",
      status: medianHours === null ? "amber" : medianHours <= 24 ? "green" : "red",
    },
    {
      id: "m-oldest",
      name: "Oldest pending gate",
      value: `${oldestPendingH.toFixed(1)}h`,
      threshold: "≤ 48h",
      status: oldestPendingH <= 24 ? "green" : oldestPendingH <= 48 ? "amber" : "red",
    },
    {
      id: "m-blocked",
      name: "Blocked agents",
      value: String(blocked),
      threshold: "0",
      status: blocked === 0 ? "green" : "red",
    },
  ];
}
