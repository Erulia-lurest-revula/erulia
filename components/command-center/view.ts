import type { Database } from "@/lib/supabase/types";
import { placement } from "./layout";
import type { AgentVM, FeedVM, GateVM, Status } from "./types";

type AgentRow = Database["public"]["Tables"]["agents"]["Row"];
type GateRow = Database["public"]["Tables"]["gates"]["Row"];
type RunRow = Database["public"]["Tables"]["agent_runs"]["Row"];

function hhmm(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}`;
}

function relRun(iso: string | null): string | null {
  if (!iso) return null;
  const diffH = (Date.now() - new Date(iso).getTime()) / 3.6e6;
  if (diffH < 24) return hhmm(iso);
  const days = Math.floor(diffH / 24);
  return days <= 1 ? "yesterday" : `${days}d ago`;
}

export function toAgentVMs(
  agents: AgentRow[],
  latestOutput: Record<string, string | null>,
): AgentVM[] {
  return agents.map((a, i) => {
    const p = placement(a.id, i);
    return {
      id: a.id,
      name: a.name,
      kind: a.kind,
      group: a.group,
      status: a.status,
      model: a.model,
      trigger: a.trigger,
      scope: a.scope,
      lastRun: relRun(a.last_run_at),
      x: p.x,
      y: p.y,
      type: p.type,
      latestOutput: latestOutput[a.id] ?? null,
    };
  });
}

export function toGateVMs(
  gates: GateRow[],
  nameById: Record<string, string>,
): GateVM[] {
  return gates.map((g) => ({
    id: g.id,
    agentId: g.agent_id,
    agentName: nameById[g.agent_id] ?? g.agent_id,
    kind: g.kind,
    hard: g.hard,
    summary: g.summary,
  }));
}

export function toFeedVMs(
  runs: RunRow[],
  nameById: Record<string, string>,
): FeedVM[] {
  return runs.map((r) => {
    const name = nameById[r.agent_id] ?? r.agent_id;
    const summary = r.summary ?? r.status;
    const approved = r.approved_by != null;
    return {
      id: r.id,
      time: hhmm(r.started_at),
      message: approved
        ? `you approved — ${name} (${summary})`
        : r.status === "error"
          ? `${name} ⚠ ${summary}`
          : `${name} · ${summary}`,
      tone: approved ? "ok" : r.status === "error" ? "hold" : "",
    };
  });
}

export function toRunHours(
  runs: RunRow[],
  statusById: Record<string, Status>,
): { hour: number; status: Status }[] {
  return runs.slice(0, 12).map((r) => {
    const d = new Date(r.started_at);
    return {
      hour: d.getHours() + d.getMinutes() / 60,
      status: statusById[r.agent_id] ?? "idle",
    };
  });
}
