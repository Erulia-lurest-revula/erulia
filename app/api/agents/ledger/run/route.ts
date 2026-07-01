import "server-only";
import { NextResponse } from "next/server";
import { requireEnv } from "@/lib/env";
import { getAdminClient } from "@/lib/supabase/server";
import { runModel } from "@/lib/anthropic";
import {
  authorizeRunSecret,
  gatherLedgerInput,
  persistLedgerRun,
  runLedger,
  weekPeriod,
} from "@/lib/agents/ledger";

// Uses node:crypto + the service-role client — must run on the Node runtime.
export const runtime = "nodejs";

/**
 * Ledger worker entrypoint (BUILD-BRIEF Milestone C). Auth via the
 * `x-agent-run-secret` header → run the read-only clustering → write one
 * `reports` row + one `agent_runs` row + flip agent health. No gate: Ledger only
 * reports.
 */
export async function POST(request: Request): Promise<NextResponse> {
  if (
    !authorizeRunSecret(
      request.headers.get("x-agent-run-secret"),
      requireEnv("AGENT_RUN_SECRET"),
    )
  ) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const startedAt = new Date();
  const admin = getAdminClient();

  try {
    const period = weekPeriod(startedAt);
    const input = await gatherLedgerInput(admin, { period, now: startedAt });
    const result = await runLedger(input, { runModel });

    const { reportId } = await persistLedgerRun(admin, {
      result,
      startedAt,
      finishedAt: new Date(),
    });

    return NextResponse.json({
      ok: true,
      status: result.status,
      period,
      report_id: reportId,
      summary: result.summary,
    });
  } catch (err) {
    // Persistence/infrastructure failure (not a bad model response — that
    // soft-fails inside runLedger). Surface loudly with a 500.
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ledger run failed" },
      { status: 500 },
    );
  }
}
