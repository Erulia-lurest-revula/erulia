import "server-only";
import { NextResponse } from "next/server";
import { ownerOr401, isResponse, jsonOr500 } from "@/lib/command-center/server/route-helpers";
import * as q from "@/lib/command-center/server/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const owner = await ownerOr401();
  if (isResponse(owner)) return owner;
  return jsonOr500(() => q.getTasks());
}

/** Founder outbox — assign a queued task. Never executes anything. */
export async function POST(request: Request) {
  const owner = await ownerOr401();
  if (isResponse(owner)) return owner;
  let body: { agentId?: unknown; title?: unknown; note?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  if (typeof body.agentId !== "string" || typeof body.title !== "string") {
    return NextResponse.json({ error: "agentId and title are required" }, { status: 400 });
  }
  return jsonOr500(() =>
    q.requestTask({
      agentId: body.agentId as never,
      title: body.title as string,
      note: typeof body.note === "string" ? body.note : "",
    }),
  );
}
