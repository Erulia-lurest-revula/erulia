import "server-only";
import { NextResponse } from "next/server";
import { ownerOr401, isResponse, jsonOr500 } from "@/lib/command-center/server/route-helpers";
import * as q from "@/lib/command-center/server/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const owner = await ownerOr401();
  if (isResponse(owner)) return owner;
  let body: { id?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  if (typeof body.id !== "string") {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }
  const id = body.id;
  return jsonOr500(async () => {
    await q.markMessageRead(id);
    return { ok: true };
  });
}
