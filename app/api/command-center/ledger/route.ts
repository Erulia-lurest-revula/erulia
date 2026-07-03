import "server-only";
import { ownerOr401, isResponse, jsonOr500 } from "@/lib/command-center/server/route-helpers";
import * as q from "@/lib/command-center/server/queries";
import type { LedgerEntryKind, LedgerQuery } from "@/lib/command-center/adapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const KINDS = new Set<LedgerEntryKind>([
  "gate_approved",
  "gate_rejected",
  "gate_deferred",
  "run_completed",
]);

export async function GET(request: Request) {
  const owner = await ownerOr401();
  if (isResponse(owner)) return owner;
  const url = new URL(request.url);
  const query: LedgerQuery = {};
  const text = url.searchParams.get("text");
  const agentId = url.searchParams.get("agentId");
  const kind = url.searchParams.get("kind");
  const limit = url.searchParams.get("limit");
  if (text) query.text = text;
  if (agentId) query.agentId = agentId as never;
  if (kind && KINDS.has(kind as LedgerEntryKind)) query.kind = kind as LedgerEntryKind;
  if (limit && Number.isFinite(Number(limit))) query.limit = Number(limit);
  return jsonOr500(() => q.getLedger(query));
}
