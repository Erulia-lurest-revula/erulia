import "server-only";
import { ownerOr401, isResponse, jsonOr500 } from "@/lib/command-center/server/route-helpers";
import { ROADMAP, SEASON_LABEL } from "@/lib/command-center/roadmap-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Planning-board roadmap + HUD season label. Static for now; a later
 *  milestone can derive the roadmap from `briefings`. */
export async function GET() {
  const owner = await ownerOr401();
  if (isResponse(owner)) return owner;
  return jsonOr500(async () => ({ roadmap: ROADMAP, season: SEASON_LABEL }));
}
