/**
 * Typed stub for the real backend. Every method carries its intended
 * endpoint as a TODO — nothing here is wired yet, and calling any method
 * throws loudly rather than silently returning fake data.
 *
 * When wiring: all endpoints are Next.js API routes that enforce the
 * Supabase session server-side; the game never talks to Supabase or n8n
 * directly.
 */

import type {
  AgentMessage,
  AgentStatus,
  CommandCenterAdapter,
  Gate,
  GateDecisionReceipt,
  GateDetail,
  GateFilter,
  LedgerEntry,
  LedgerQuery,
  MetricCard,
  RoadmapItem,
  SeasonInfo,
  TaskRequest,
  TaskRequestReceipt,
  TaskSummary,
} from "./adapter";

class NotWiredError extends Error {
  constructor(method: string) {
    super(`HttpProvider.${method} is not wired yet — set NEXT_PUBLIC_CC_PROVIDER=mock`);
    this.name = "NotWiredError";
  }
}

export class HttpProvider implements CommandCenterAdapter {
  async getAgents(): Promise<AgentStatus[]> {
    // TODO: wire endpoint — GET /api/command-center/agents (agents + agent_runs join)
    throw new NotWiredError("getAgents");
  }

  async getTasks(): Promise<TaskSummary[]> {
    // TODO: wire endpoint — GET /api/command-center/tasks
    throw new NotWiredError("getTasks");
  }

  async getGates(_filter?: GateFilter): Promise<Gate[]> {
    // TODO: wire endpoint — GET /api/command-center/gates?status=&agentId=
    throw new NotWiredError("getGates");
  }

  async getGate(_id: string): Promise<GateDetail> {
    // TODO: wire endpoint — GET /api/command-center/gates/[id]
    throw new NotWiredError("getGate");
  }

  async approveGate(_id: string, _note: string): Promise<GateDecisionReceipt> {
    // TODO: wire endpoint — POST /api/gates/[id]/resolve { action: "approve", note }
    // (existing route; must write the agent_runs audit row with approved_by)
    throw new NotWiredError("approveGate");
  }

  async rejectGate(_id: string, _note: string): Promise<GateDecisionReceipt> {
    // TODO: wire endpoint — POST /api/gates/[id]/resolve { action: "hold", note }
    throw new NotWiredError("rejectGate");
  }

  async deferGate(_id: string, _note: string): Promise<GateDecisionReceipt> {
    // TODO: wire endpoint — POST /api/gates/[id]/resolve { action: "defer", note }
    throw new NotWiredError("deferGate");
  }

  async getLedger(_query: LedgerQuery): Promise<LedgerEntry[]> {
    // TODO: wire endpoint — GET /api/command-center/ledger?text=&agentId=&kind=&limit=
    throw new NotWiredError("getLedger");
  }

  async getMetrics(): Promise<MetricCard[]> {
    // TODO: wire endpoint — GET /api/command-center/metrics (route metrics vs KILL IF)
    throw new NotWiredError("getMetrics");
  }

  async getMessages(): Promise<AgentMessage[]> {
    // TODO: wire endpoint — GET /api/command-center/messages
    throw new NotWiredError("getMessages");
  }

  async markMessageRead(_id: string): Promise<void> {
    // TODO: wire endpoint — POST /api/command-center/messages/[id]/read
    throw new NotWiredError("markMessageRead");
  }

  async getSeason(): Promise<SeasonInfo> {
    // TODO: wire endpoint — GET /api/command-center/season (sprint label)
    throw new NotWiredError("getSeason");
  }

  async getRoadmap(): Promise<RoadmapItem[]> {
    // TODO: wire endpoint — GET /api/command-center/roadmap (or derive from a
    // roadmap table / briefings; static file acceptable for v1)
    throw new NotWiredError("getRoadmap");
  }

  async requestTask(_request: TaskRequest): Promise<TaskRequestReceipt> {
    // TODO: wire endpoint — POST /api/command-center/tasks { agentId, title, note }
    // Writes a `tasks` row (state=queued, meta.requested_by=founder). The
    // Orchestrator dispatches on its normal heartbeat — this endpoint must
    // NEVER trigger agent execution directly.
    throw new NotWiredError("requestTask");
  }
}
