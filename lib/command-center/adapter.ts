/**
 * The single boundary between the game UI and the backend. Every panel, HUD
 * badge, villager state, and gate action reads/writes exclusively through
 * `CommandCenterAdapter` — no component talks to Supabase, n8n, or any API
 * directly.
 *
 * Providers:
 *  - MockProvider (default) — deterministic in-memory fixture, no network.
 *  - HttpProvider — typed stub, wired to the real API later (Gate UI-D+).
 *
 * Selected via NEXT_PUBLIC_CC_PROVIDER=mock|http (defaults to mock).
 */

import type { AgentId } from "./roster";

// ─── Shapes ──────────────────────────────────────────────────────────────

/** Visual state machine driven entirely by backend data — never simulated. */
export type AgentVisualState =
  | "idle"
  | "working"
  | "blocked"
  | "awaiting_gate"
  | "done_recently";

export interface RunSummary {
  id: string;
  startedAt: string; // ISO
  finishedAt: string | null;
  status: "ok" | "error" | "running";
  summary: string;
}

export interface AgentStatus {
  /** Roster key — see lib/command-center/roster.ts. */
  id: AgentId;
  state: AgentVisualState;
  currentTask: string | null;
  lastRun: RunSummary | null;
  /** Recent runs + log lines for the in-house terminal. */
  recentRuns: RunSummary[];
  logs: string[];
}

export type TaskState = "queued" | "active" | "blocked" | "gated" | "done";

export interface TaskSummary {
  id: string;
  agentId: AgentId;
  title: string;
  state: TaskState;
  /** Set when the task is waiting on a human gate decision. */
  gateId?: string;
  /** Set when a human assigned this task from the HQ outbox ("founder"). */
  requestedBy?: string;
}

export type GateStatus = "pending" | "approved" | "rejected" | "deferred";

export interface GateFilter {
  status?: GateStatus;
  agentId?: AgentId;
}

export interface Gate {
  id: string;
  agentId: AgentId;
  title: string;
  payloadSummary: string;
  createdAt: string; // ISO
  status: GateStatus;
}

export interface GateSection {
  heading: string;
  kind: "text" | "list" | "diff";
  /** Text body, list items, or unified-diff lines depending on `kind`. */
  content: string[];
}

export interface GateDetail extends Gate {
  sections: GateSection[];
  artifacts: { name: string; description: string }[];
}

export interface GateDecisionReceipt {
  gateId: string;
  decision: Exclude<GateStatus, "pending">;
  note: string;
  decidedBy: string;
  decidedAt: string; // ISO
  /** Ledger entry id written for this decision — every decision is audited. */
  ledgerEntryId: string;
}

export interface LedgerQuery {
  text?: string;
  agentId?: AgentId;
  kind?: LedgerEntryKind;
  limit?: number;
}

export type LedgerEntryKind =
  | "gate_approved"
  | "gate_rejected"
  | "gate_deferred"
  | "run_completed";

export interface LedgerEntry {
  id: string;
  kind: LedgerEntryKind;
  agentId: AgentId;
  title: string;
  note: string;
  actor: string; // "founder" for gate decisions, agent id for runs
  at: string; // ISO
}

export type MetricStatus = "green" | "amber" | "red";

export interface MetricCard {
  id: string;
  name: string;
  value: string;
  threshold: string;
  status: MetricStatus;
  /** KILL IF criterion the threshold derives from, when there is one. */
  killCriteria?: string;
}

export interface AgentMessage {
  id: string;
  agentId: AgentId;
  subject: string;
  body: string;
  sentAt: string; // ISO
  read: boolean;
  /** Deep-link target when the message is a gate request. */
  gateId?: string;
}

/** Free-text "season" label + clock context for the HUD. */
export interface SeasonInfo {
  label: string; // e.g. sprint name
}

// ─── HQ: planning board + founder outbox (Gate UI-E) ─────────────────────

export type RoadmapStatus = "done" | "in_flight" | "ahead";

export interface RoadmapItem {
  id: string;
  title: string;
  detail: string;
  status: RoadmapStatus;
}

export interface TaskRequest {
  agentId: AgentId;
  title: string;
  note: string;
}

/**
 * Receipt for a founder-assigned task. Assigning is NOT executing: the task
 * lands in the queue for the Orchestrator's normal dispatch; agents still
 * only run via their triggers and still cannot act without a gate.
 */
export interface TaskRequestReceipt {
  taskId: string;
  agentId: AgentId;
  title: string;
  requestedBy: string;
  requestedAt: string; // ISO
}

// ─── Contract ────────────────────────────────────────────────────────────

export interface CommandCenterAdapter {
  getAgents(): Promise<AgentStatus[]>;
  getTasks(): Promise<TaskSummary[]>;
  getGates(filter?: GateFilter): Promise<Gate[]>;
  getGate(id: string): Promise<GateDetail>;
  approveGate(id: string, note: string): Promise<GateDecisionReceipt>;
  rejectGate(id: string, note: string): Promise<GateDecisionReceipt>;
  deferGate(id: string, note: string): Promise<GateDecisionReceipt>;
  getLedger(query: LedgerQuery): Promise<LedgerEntry[]>;
  getMetrics(): Promise<MetricCard[]>;
  getMessages(): Promise<AgentMessage[]>;
  markMessageRead(id: string): Promise<void>;
  getSeason(): Promise<SeasonInfo>;
  /** HQ planning board: done / in flight / ahead. */
  getRoadmap(): Promise<RoadmapItem[]>;
  /** HQ outbox: founder assigns a task (queued for normal dispatch — never executes anything). */
  requestTask(request: TaskRequest): Promise<TaskRequestReceipt>;
}

// ─── Provider selection ──────────────────────────────────────────────────

export type ProviderName = "mock" | "http";

export function providerName(): ProviderName {
  const configured = process.env.NEXT_PUBLIC_CC_PROVIDER;
  // Fail closed: production never falls back to fixture data, even if the
  // env var is missing or mistyped (next.config.mjs also refuses the build).
  if (process.env.NODE_ENV === "production") {
    if (configured !== "http") {
      throw new Error(
        "NEXT_PUBLIC_CC_PROVIDER must be 'http' in production — mock mode is dev-only.",
      );
    }
    return "http";
  }
  return configured === "http" ? "http" : "mock";
}

let instance: CommandCenterAdapter | null = null;

/** Lazily constructed singleton so mock state persists across panels. */
export async function getAdapter(): Promise<CommandCenterAdapter> {
  if (instance) return instance;
  if (providerName() === "http") {
    const { HttpProvider } = await import("./http-provider");
    instance = new HttpProvider();
  } else {
    const { MockProvider } = await import("./mock-provider");
    instance = new MockProvider();
  }
  return instance;
}
