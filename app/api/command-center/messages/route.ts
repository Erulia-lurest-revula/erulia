import "server-only";
import { ownerOr401, isResponse, jsonOr500 } from "@/lib/command-center/server/route-helpers";
import * as q from "@/lib/command-center/server/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const owner = await ownerOr401();
  if (isResponse(owner)) return owner;
  return jsonOr500(() => q.getMessages());
}
