import "server-only";
import { NextResponse } from "next/server";
import { ownerOr401, isResponse } from "@/lib/command-center/server/route-helpers";
import { decideGate } from "@/lib/command-center/server/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DECISIONS = new Set(["approve", "reject", "defer"]);

/**
 * The town's gate decision endpoint. approve → audited agent_runs row +
 * agent flip; reject/defer → parked with the note. Owner-gated; the note is
 * required. Nothing here executes an agent action — approval is a record.
 */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const owner = await ownerOr401();
  if (isResponse(owner)) return owner;
  const { id } = await ctx.params;

  let body: { decision?: unknown; note?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  if (typeof body.decision !== "string" || !DECISIONS.has(body.decision)) {
    return NextResponse.json({ error: "decision must be approve | reject | defer" }, { status: 400 });
  }
  if (typeof body.note !== "string" || body.note.trim().length === 0) {
    return NextResponse.json({ error: "a decision note is required" }, { status: 400 });
  }

  try {
    const result = await decideGate(
      id,
      body.decision as "approve" | "reject" | "defer",
      body.note,
      owner.id,
    );
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const status = message.includes("not found") ? 404 : message.includes("already resolved") ? 409 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
