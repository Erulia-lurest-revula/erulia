/**
 * Drift guard (Gate UI-A ruling, Flag 1): lib/command-center/roster.ts is a
 * verbatim copy of the §2 roster that supabase/seed.sql also encodes. Two
 * sources of the same truth may not drift — this test fails the build the
 * moment ids, names, or groups diverge.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AGENT_ROSTER } from "@/lib/command-center/roster";

interface SeedAgent {
  id: string;
  name: string;
  group: string;
}

function parseSeedAgents(): SeedAgent[] {
  const sql = readFileSync(join(__dirname, "..", "supabase", "seed.sql"), "utf8");
  const insertStart = sql.indexOf("insert into agents");
  expect(insertStart, "seed.sql must contain the agents insert").toBeGreaterThan(-1);
  const block = sql.slice(insertStart, sql.indexOf("on conflict", insertStart));

  // Row shape: ('id', 'name', 'kind', 'group', 'status', 'model', 'trigger', 'scope')
  const rows = [...block.matchAll(/\('([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)'/g)];
  return rows.map((m) => ({ id: m[1]!, name: m[2]!, group: m[4]! }));
}

describe("AGENT_ROSTER ↔ seed.sql drift guard", () => {
  const seedAgents = parseSeedAgents();

  it("seed contains exactly the 10 roster agents", () => {
    expect(seedAgents).toHaveLength(10);
    expect(AGENT_ROSTER).toHaveLength(10);
    expect(new Set(seedAgents.map((a) => a.id))).toEqual(new Set(AGENT_ROSTER.map((a) => a.id)));
  });

  it.each(AGENT_ROSTER.map((a) => [a.id, a] as const))(
    "%s matches its seed row (name + group)",
    (_id, rosterEntry) => {
      const seed = seedAgents.find((a) => a.id === rosterEntry.id);
      expect(seed, `seed.sql has no row for ${rosterEntry.id}`).toBeDefined();
      expect(seed!.name).toBe(rosterEntry.building);
      expect(seed!.group).toBe(rosterEntry.group);
    },
  );
});
