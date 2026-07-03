import "server-only";
import { ownerOr401, isResponse, jsonOr500 } from "@/lib/command-center/server/route-helpers";
import * as q from "@/lib/command-center/server/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const owner = await ownerOr401();
  if (isResponse(owner)) return owner;
  const { id } = await ctx.params;
  return jsonOr500(() => q.getGate(id));
}
