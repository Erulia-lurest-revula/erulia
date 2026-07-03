/**
 * Real backend provider (Milestone F). Talks only to the town's own Next.js
 * API routes under /api/command-center — never to Supabase or n8n directly.
 * Each route is owner-gated server-side and enforces RLS, so gate discipline
 * (audited approvals, no executor) lives in the route layer, not the client.
 *
 * Selected by NEXT_PUBLIC_CC_PROVIDER=http.
 */

import type {
  AgentMessage,
  AgentStatus,
  CommandCenterAdapter,
  Gate,
  GateDecisionReceipt,
  GateDetail,
  GateFilter,
  GateStatus,
  LedgerEntry,
  LedgerQuery,
  MetricCard,
  RoadmapItem,
  SeasonInfo,
  TaskRequest,
  TaskRequestReceipt,
  TaskSummary,
} from "./adapter";

const BASE = "/api/command-center";

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { headers: { accept: "application/json" } });
  return unwrap<T>(res);
}

async function sendJson<T>(path: string, method: "POST", body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return unwrap<T>(res);
}

async function unwrap<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `${res.status} ${res.statusText}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) message = body.error;
    } catch {
      // non-JSON error body — keep the status line
    }
    if (res.status === 401) message = "Not signed in — the town needs an owner session in http mode.";
    throw new Error(message);
  }
  return (await res.json()) as T;
}

function query(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const s = search.toString();
  return s ? `?${s}` : "";
}

export class HttpProvider implements CommandCenterAdapter {
  getAgents(): Promise<AgentStatus[]> {
    return getJson<AgentStatus[]>("/agents");
  }

  getTasks(): Promise<TaskSummary[]> {
    return getJson<TaskSummary[]>("/tasks");
  }

  getGates(filter?: GateFilter): Promise<Gate[]> {
    return getJson<Gate[]>(`/gates${query({ status: filter?.status, agentId: filter?.agentId })}`);
  }

  getGate(id: string): Promise<GateDetail> {
    return getJson<GateDetail>(`/gates/${encodeURIComponent(id)}`);
  }

  approveGate(id: string, note: string): Promise<GateDecisionReceipt> {
    return this.decide(id, "approve", note);
  }

  rejectGate(id: string, note: string): Promise<GateDecisionReceipt> {
    return this.decide(id, "reject", note);
  }

  deferGate(id: string, note: string): Promise<GateDecisionReceipt> {
    return this.decide(id, "defer", note);
  }

  private async decide(
    id: string,
    decision: "approve" | "reject" | "defer",
    note: string,
  ): Promise<GateDecisionReceipt> {
    const result = await sendJson<{
      gateId: string;
      status: Exclude<GateStatus, "pending">;
      ledgerEntryId: string;
      decidedBy: string;
      decidedAt: string;
    }>(`/gates/${encodeURIComponent(id)}/decision`, "POST", { decision, note });
    return {
      gateId: result.gateId,
      decision: result.status,
      note,
      decidedBy: result.decidedBy,
      decidedAt: result.decidedAt,
      ledgerEntryId: result.ledgerEntryId,
    };
  }

  getLedger(q: LedgerQuery): Promise<LedgerEntry[]> {
    return getJson<LedgerEntry[]>(
      `/ledger${query({ text: q.text, agentId: q.agentId, kind: q.kind, limit: q.limit })}`,
    );
  }

  getMetrics(): Promise<MetricCard[]> {
    return getJson<MetricCard[]>("/metrics");
  }

  getMessages(): Promise<AgentMessage[]> {
    return getJson<AgentMessage[]>("/messages");
  }

  async markMessageRead(id: string): Promise<void> {
    await sendJson<{ ok: true }>("/messages/read", "POST", { id });
  }

  async getSeason(): Promise<SeasonInfo> {
    const meta = await getJson<{ season: string }>("/meta");
    return { label: meta.season };
  }

  async getRoadmap(): Promise<RoadmapItem[]> {
    const meta = await getJson<{ roadmap: RoadmapItem[] }>("/meta");
    return meta.roadmap;
  }

  requestTask(request: TaskRequest): Promise<TaskRequestReceipt> {
    return sendJson<TaskRequestReceipt>("/tasks", "POST", request);
  }
}
