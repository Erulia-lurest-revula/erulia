import { redirect } from "next/navigation";
import { getServerClient } from "@/lib/supabase/server";
import { CommandCenter } from "@/components/command-center/CommandCenter";
import {
  toAgentVMs,
  toFeedVMs,
  toGateVMs,
  toRunHours,
} from "@/components/command-center/view";
import type { CommandCenterData, Status } from "@/components/command-center/types";
import "@/components/command-center/command-center.css";

// Always reflect the live DB + current session.
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await getServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [agentsRes, gatesRes, runsRes, reportsRes] = await Promise.all([
    supabase.from("agents").select("*").order("group").order("name"),
    supabase
      .from("gates")
      .select("*")
      .eq("state", "pending")
      .order("created_at", { ascending: false }),
    supabase
      .from("agent_runs")
      .select("*")
      .order("started_at", { ascending: false })
      .limit(12),
    supabase
      .from("reports")
      .select("agent_id, body, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const agents = agentsRes.data ?? [];
  const gates = gatesRes.data ?? [];
  const runs = runsRes.data ?? [];
  const reports = reportsRes.data ?? [];

  const nameById: Record<string, string> = {};
  const statusById: Record<string, Status> = {};
  for (const a of agents) {
    nameById[a.id] = a.name;
    statusById[a.id] = a.status;
  }

  // latest report summary per agent (reports are newest-first)
  const latestOutput: Record<string, string | null> = {};
  for (const r of reports) {
    if (r.agent_id in latestOutput) continue;
    const body = r.body;
    const summary =
      body && typeof body === "object" && !Array.isArray(body)
        ? (body as Record<string, unknown>)["summary"]
        : null;
    latestOutput[r.agent_id] = typeof summary === "string" ? summary : null;
  }

  const data: CommandCenterData = {
    agents: toAgentVMs(agents, latestOutput),
    gates: toGateVMs(gates, nameById),
    feed: toFeedVMs(runs, nameById),
    runHours: toRunHours(runs, statusById),
    ownerEmail: user.email ?? null,
  };

  return <CommandCenter data={data} />;
}
