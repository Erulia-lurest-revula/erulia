import "server-only";

/**
 * Supabase-backed data layer for the town's API routes (Milestone F). Reads
 * go through the owner session (anon key + RLS); this module never touches
 * the service-role client. All shaping is delegated to the pure mappers in
 * ./mapping so the honesty rules stay unit-tested.
 */

import { getServerClient } from "@/lib/supabase/server";
import type {
  AgentMessage,
  AgentStatus,
  Gate,
  GateDetail,
  GateFilter,
  LedgerEntry,
  LedgerQuery,
  MetricCard,
  TaskRequest,
  TaskRequestReceipt,
  TaskSummary,
} from "../adapter";
import { AGENT_ROSTER } from "../roster";
import {
  buildLedger,
  deriveMessages,
  deriveMetrics,
  mapAgent,
  mapGate,
  mapGateStatus,
  mapTask,
  payloadToSections,
  type AgentRow,
  type GateRow,
  type ReportRow,
  type RunRow,
  type TaskRow,
} from "./mapping";

type SupabaseClient = Awaited<ReturnType<typeof getServerClient>>;

async function client(): Promise<SupabaseClient> {
  return getServerClient();
}

/** Every pending gate → the task it blocks (via payload.task_id), if any. */
function pendingGateByTask(gates: GateRow[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const g of gates) {
    if (g.state !== "pending") continue;
    const taskId = (g.payload as { task_id?: unknown })?.task_id;
    if (typeof taskId === "string") map.set(taskId, g.id);
  }
  return map;
}

async function fetchRows(sb: SupabaseClient) {
  const [agents, runs, gates, tasks] = await Promise.all([
    sb.from("agents").select("id, status, last_run_at"),
    sb
      .from("agent_runs")
      .select("id, agent_id, started_at, finished_at, status, summary, approved_by")
      .order("started_at", { ascending: false })
      .limit(300),
    sb
      .from("gates")
      .select("id, agent_id, kind, summary, payload, state, created_at, resolved_at, resolution_note")
      .order("created_at", { ascending: false }),
    sb.from("tasks").select("id, agent_id, title, state, meta"),
  ]);
  const firstErr = agents.error ?? runs.error ?? gates.error ?? tasks.error;
  if (firstErr) throw new Error(firstErr.message);
  return {
    agents: (agents.data ?? []) as AgentRow[],
    runs: (runs.data ?? []) as RunRow[],
    gates: (gates.data ?? []) as GateRow[],
    tasks: (tasks.data ?? []) as TaskRow[],
  };
}

export async function getAgents(): Promise<AgentStatus[]> {
  const sb = await client();
  const { agents, runs, gates, tasks } = await fetchRows(sb);
  const pending = new Set(gates.filter((g) => g.state === "pending").map((g) => g.agent_id));
  const runsByAgent = groupBy(runs, (r) => r.agent_id);
  const tasksByAgent = groupBy(tasks, (t) => t.agent_id);
  // Roster order is the source of truth for which villagers exist.
  return AGENT_ROSTER.map((entry) => {
    const row = agents.find((a) => a.id === entry.id) ?? {
      id: entry.id,
      status: "idle" as const,
      last_run_at: null,
    };
    return mapAgent(
      row,
      runsByAgent.get(entry.id) ?? [],
      tasksByAgent.get(entry.id) ?? [],
      pending.has(entry.id),
    );
  });
}

export async function getTasks(): Promise<TaskSummary[]> {
  const sb = await client();
  const { gates, tasks } = await fetchRows(sb);
  const map = pendingGateByTask(gates);
  return tasks.map((t) => mapTask(t, map));
}

export async function getGates(filter?: GateFilter): Promise<Gate[]> {
  const sb = await client();
  const { data, error } = await sb
    .from("gates")
    .select("id, agent_id, kind, summary, payload, state, created_at, resolved_at, resolution_note")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  let gates = (data ?? []) as GateRow[];
  if (filter?.agentId) gates = gates.filter((g) => g.agent_id === filter.agentId);
  const mapped = gates.map(mapGate);
  return filter?.status ? mapped.filter((g) => g.status === filter.status) : mapped;
}

export async function getGate(id: string): Promise<GateDetail> {
  const sb = await client();
  const { data, error } = await sb
    .from("gates")
    .select("id, agent_id, kind, summary, payload, state, created_at, resolved_at, resolution_note")
    .eq("id", id)
    .single();
  if (error || !data) throw new Error(error?.message ?? "gate not found");
  const row = data as GateRow;
  const payload = row.payload as { artifacts?: Array<{ name: string; description: string }> } | null;
  const artifacts = Array.isArray(payload?.artifacts)
    ? payload.artifacts.filter(
        (a): a is { name: string; description: string } =>
          typeof a?.name === "string" && typeof a?.description === "string",
      )
    : [];
  return {
    ...mapGate(row),
    sections: payloadToSections(stripMeta(row.payload)),
    artifacts,
  };
}

/** Drop keys the section renderer shouldn't show as content. */
function stripMeta(payload: unknown): unknown {
  if (payload === null || typeof payload !== "object") return payload;
  const { artifacts: _a, task_id: _t, summary: _s, ...rest } = payload as Record<string, unknown>;
  return rest;
}

export async function getLedger(query: LedgerQuery): Promise<LedgerEntry[]> {
  const sb = await client();
  const { runs, gates } = await fetchRows(sb);
  let entries = buildLedger(gates, runs);
  if (query.agentId) entries = entries.filter((e) => e.agentId === query.agentId);
  if (query.kind) entries = entries.filter((e) => e.kind === query.kind);
  if (query.text) {
    const needle = query.text.toLowerCase();
    entries = entries.filter((e) =>
      `${e.title} ${e.note} ${e.agentId}`.toLowerCase().includes(needle),
    );
  }
  return entries.slice(0, query.limit ?? 100);
}

export async function getMetrics(): Promise<MetricCard[]> {
  const sb = await client();
  const { agents, gates } = await fetchRows(sb);
  return deriveMetrics(gates, agents);
}

export async function getMessages(): Promise<AgentMessage[]> {
  const sb = await client();
  const [{ agents, gates }, reports, reads] = await Promise.all([
    fetchRows(sb),
    sb.from("reports").select("id, agent_id, period, created_at").order("created_at", { ascending: false }),
    sb.from("message_reads").select("message_id"),
  ]);
  if (reports.error) throw new Error(reports.error.message);
  const readIds = new Set(
    ((reads.data ?? []) as Array<{ message_id: string }>).map((r) => r.message_id),
  );
  return deriveMessages(gates, agents, (reports.data ?? []) as ReportRow[], readIds);
}

export async function markMessageRead(id: string): Promise<void> {
  const sb = await client();
  const { error } = await sb.from("message_reads").upsert({ message_id: id }, { onConflict: "message_id" });
  if (error) throw new Error(error.message);
}

/**
 * Founder assigns a task — a QUEUED instruction row for the Orchestrator's
 * normal dispatch. This never triggers execution (no worker call, no gate
 * side-effect); it only writes a `tasks` row tagged requested_by=founder.
 */
export async function requestTask(request: TaskRequest): Promise<TaskRequestReceipt> {
  if (!AGENT_ROSTER.some((a) => a.id === request.agentId)) {
    throw new Error(`Unknown roster agent: ${request.agentId}`);
  }
  const title = request.title.trim();
  if (title.length === 0) throw new Error("A task title is required.");
  const sb = await client();
  const requestedAt = new Date().toISOString();
  const { data, error } = await sb
    .from("tasks")
    .insert({
      agent_id: request.agentId,
      title,
      state: "open",
      meta: { requested_by: "founder", note: request.note ?? "" },
    })
    .select("id")
    .single();
  if (error || !data) throw new Error(error?.message ?? "could not file task");
  return {
    taskId: (data as { id: string }).id,
    agentId: request.agentId,
    title,
    requestedBy: "founder",
    requestedAt,
  };
}

export interface DecisionResult {
  gateId: string;
  status: "approved" | "rejected" | "deferred";
  ledgerEntryId: string;
  decidedBy: string;
  decidedAt: string;
}

/**
 * The one write that resolves a gate. Mirrors the mock's discipline against
 * the real schema: on APPROVE it writes the audited agent_runs row
 * (approved_by = auth.uid(), enforced by the RLS WITH CHECK) and flips the
 * agent to healthy. Reject/defer park the gate with the human's note. No
 * executor is invoked — approval is a record, the action stays manual/gated.
 */
export async function decideGate(
  id: string,
  decision: "approve" | "reject" | "defer",
  note: string,
  userId: string,
): Promise<DecisionResult> {
  if (note.trim().length === 0) throw new Error("A decision note is required.");
  const sb = await client();
  const { data: gate, error: gateErr } = await sb
    .from("gates")
    .select("id, agent_id, summary, state")
    .eq("id", id)
    .single();
  if (gateErr || !gate) throw new Error(gateErr?.message ?? "gate not found");
  if ((gate as { state: string }).state !== "pending") {
    throw new Error(`Gate already resolved: ${(gate as { state: string }).state}`);
  }
  const agentId = (gate as { agent_id: string }).agent_id;
  const summary = (gate as { summary: string }).summary;
  const now = new Date().toISOString();
  const nextState = decision === "approve" ? "approved" : decision === "reject" ? "rejected" : "deferred";

  const upd = await sb
    .from("gates")
    .update({ state: nextState, resolved_at: now, resolved_by: userId, resolution_note: note.trim() })
    .eq("id", id)
    .eq("state", "pending"); // guard against a concurrent double-resolve
  if (upd.error) throw new Error(upd.error.message);

  if (decision === "approve") {
    const runIns = await sb.from("agent_runs").insert({
      agent_id: agentId,
      status: "success",
      summary: `Approved: ${summary}`,
      finished_at: now,
      approved_by: userId, // == auth.uid(); RLS WITH CHECK enforces attribution
      approved_at: now,
    });
    if (runIns.error) throw new Error(runIns.error.message);
    const agentUpd = await sb.from("agents").update({ status: "healthy" }).eq("id", agentId);
    if (agentUpd.error) throw new Error(agentUpd.error.message);
  }

  return {
    gateId: id,
    status: nextState as DecisionResult["status"],
    ledgerEntryId: `gate-${id}`, // matches buildLedger()
    decidedBy: userId,
    decidedAt: now,
  };
}

// ─── helpers ──────────────────────────────────────────────────────────────

function groupBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    const bucket = map.get(k);
    if (bucket) bucket.push(item);
    else map.set(k, [item]);
  }
  return map;
}

export { mapGateStatus };
