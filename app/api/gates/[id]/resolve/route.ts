import "server-only";
import { NextResponse } from "next/server";
import { getServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const ACTIONS = new Set(["approve", "hold", "edit"]);

/**
 * Resolve a gate (BUILD-BRIEF §5E). Uses the owner session (anon key + RLS), so
 * the audit is attributable: `resolved_by` / `approved_by` are set to
 * auth.uid(), which the DB-level policy on agent_runs enforces.
 *
 * approve → gate 'approved' + an agent_runs approval row (approved_by,
 *           approved_at) + flip the agent to 'healthy'.
 * hold    → gate 'held'.
 * edit    → gate 'editing'.
 */
export async function POST(
  request: Request,
  ctx: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await ctx.params;

  const supabase = await getServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let action: unknown;
  try {
    action = ((await request.json()) as { action?: unknown }).action;
  } catch {
    action = undefined;
  }
  if (typeof action !== "string" || !ACTIONS.has(action)) {
    return NextResponse.json({ error: "invalid action" }, { status: 400 });
  }

  const { data: gate, error: gateErr } = await supabase
    .from("gates")
    .select("id, agent_id, summary, state")
    .eq("id", id)
    .single();
  if (gateErr || !gate) {
    return NextResponse.json({ error: "gate not found" }, { status: 404 });
  }

  const now = new Date().toISOString();

  if (action === "edit") {
    const { error } = await supabase.from("gates").update({ state: "editing" }).eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, state: "editing" });
  }

  if (action === "hold") {
    const { error } = await supabase
      .from("gates")
      .update({ state: "held", resolved_at: now, resolved_by: user.id })
      .eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, state: "held" });
  }

  // approve — the audited path
  const gateUpd = await supabase
    .from("gates")
    .update({ state: "approved", resolved_at: now, resolved_by: user.id })
    .eq("id", id);
  if (gateUpd.error) {
    return NextResponse.json({ error: gateUpd.error.message }, { status: 500 });
  }

  const runIns = await supabase.from("agent_runs").insert({
    agent_id: gate.agent_id,
    status: "success",
    summary: `Approved: ${gate.summary}`,
    finished_at: now,
    approved_by: user.id, // must equal auth.uid() — enforced by RLS WITH CHECK
    approved_at: now,
  });
  if (runIns.error) {
    return NextResponse.json({ error: runIns.error.message }, { status: 500 });
  }

  const agentUpd = await supabase
    .from("agents")
    .update({ status: "healthy" })
    .eq("id", gate.agent_id);
  if (agentUpd.error) {
    return NextResponse.json({ error: agentUpd.error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, state: "approved" });
}
