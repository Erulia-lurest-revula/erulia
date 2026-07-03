import "server-only";
import { ownerOr401, isResponse, jsonOr500 } from "@/lib/command-center/server/route-helpers";
import * as q from "@/lib/command-center/server/queries";
import type { GateFilter, GateStatus } from "@/lib/command-center/adapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUSES = new Set<GateStatus>(["pending", "approved", "rejected", "deferred"]);

export async function GET(request: Request) {
  const owner = await ownerOr401();
  if (isResponse(owner)) return owner;
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const agentId = url.searchParams.get("agentId");
  const filter: GateFilter = {};
  if (status && STATUSES.has(status as GateStatus)) filter.status = status as GateStatus;
  if (agentId) filter.agentId = agentId as never;
  return jsonOr500(() => q.getGates(filter));
}
