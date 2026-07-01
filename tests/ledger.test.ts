import { describe, expect, it, vi } from "vitest";
import type { ModelRunner, RunResult } from "@/lib/agents/_template";
import {
  authorizeRunSecret,
  ledgerReportSchema,
  persistLedgerRun,
  runLedger,
  weekPeriod,
  type LedgerInput,
} from "@/lib/agents/ledger";

// Canonical example output from ledger-prompt-spec.md — the shared fixture.
const FIXTURE = {
  period: "2026-06-24/2026-07-01",
  summary:
    "Strongest signal is doubt about whether the Readiness Score can be trusted; the email-confirmation step is the clear funnel leak.",
  themes: [
    {
      label: "Is the score trustworthy?",
      type: "objection",
      prevalence: 0.31,
      count: 12,
      confidence: "high",
      evidence: ["fb_0442", "fb_0451", "fb_0460", "fb_0473", "fb_0488"],
      note: "Users want to know how the score is computed before trusting it.",
    },
    {
      label: "Wants group / shared study",
      type: "feature_request",
      prevalence: 0.18,
      count: 7,
      confidence: "medium",
      evidence: ["su_1204", "fb_0455", "su_1219"],
      note: "Interest in shared note pools across study groups.",
    },
  ],
  dropoff: {
    worst_step: "email_confirm",
    conversion_at_step: 0.62,
    delta_vs_prior_period: -0.05,
    hypothesis:
      "Confusion between Lurest and Revula clusters right before confirmation.",
    sample_size: 340,
  },
  sample_quotes: [
    {
      quote: "how do you actually know i'm 'ready'? feels like it could just be guessing",
      theme: "Is the score trustworthy?",
      source: "feedback",
      item_id: "fb_0451",
    },
  ],
  watch: [],
  data_quality: { items_analyzed: 84, gaps: ["No referral-step events this period"] },
} as const;

const okResult = (text: string) =>
  vi.fn<ModelRunner>(async () => ({
    text,
    tokensIn: 10,
    tokensOut: 20,
    costUsd: 0.001,
    model: "claude-sonnet-4-6",
  }));

const emptyInput = (): LedgerInput => ({
  period: "2026-06-24/2026-07-01",
  feedback: [],
  signups: [],
  funnel: [],
});

describe("ledgerReportSchema", () => {
  it("validates the canonical fixture", () => {
    expect(ledgerReportSchema.safeParse(FIXTURE).success).toBe(true);
  });

  it("rejects output missing required fields", () => {
    expect(ledgerReportSchema.safeParse({ period: "x" }).success).toBe(false);
  });
});

describe("runLedger", () => {
  it("returns a success report when the model returns valid JSON (one call)", async () => {
    const runModel = okResult(JSON.stringify(FIXTURE));
    const result = await runLedger(emptyInput(), { runModel });

    expect(runModel).toHaveBeenCalledTimes(1);
    expect(result.status).toBe("success");
    expect(result.report?.body).toEqual(FIXTURE);
    expect(result.usage).toEqual({ tokensIn: 10, tokensOut: 20, costUsd: 0.001 });
    expect(result.summary.length).toBeGreaterThan(0);
  });

  it("retries once on invalid output, then succeeds", async () => {
    const runModel = vi
      .fn<ModelRunner>()
      .mockResolvedValueOnce({
        text: "not json at all",
        tokensIn: 5,
        tokensOut: 1,
        costUsd: 0.0001,
        model: "claude-sonnet-4-6",
      })
      .mockResolvedValueOnce({
        text: JSON.stringify(FIXTURE),
        tokensIn: 10,
        tokensOut: 20,
        costUsd: 0.001,
        model: "claude-sonnet-4-6",
      });

    const result = await runLedger(emptyInput(), { runModel });

    expect(runModel).toHaveBeenCalledTimes(2);
    expect(result.status).toBe("success");
    // usage accumulates across both attempts
    expect(result.usage?.tokensIn).toBe(15);
  });

  it("soft-fails (status:error) after two invalid outputs, without throwing", async () => {
    const runModel = okResult("still not json");
    const result = await runLedger(emptyInput(), { runModel });

    expect(runModel).toHaveBeenCalledTimes(2);
    expect(result.status).toBe("error");
    const body = result.report?.body as { status?: string; raw?: string };
    expect(body.status).toBe("error");
    expect(body.raw).toBe("still not json");
  });

  it("never sends a raw email to the model (PII scrub)", async () => {
    const runModel = okResult(JSON.stringify(FIXTURE));
    const input: LedgerInput = {
      period: "2026-06-24/2026-07-01",
      feedback: [
        {
          item_id: "fb_1",
          text: "reach me at jane.doe@example.com about study groups",
          created_at: "2026-06-25T10:00:00Z",
          product: "revula",
        },
      ],
      signups: [],
      funnel: [],
    };

    await runLedger(input, { runModel });

    const sentUser = runModel.mock.calls[0]![0].user;
    expect(sentUser).not.toContain("jane.doe@example.com");
    expect(sentUser).toContain("[redacted]");
  });
});

describe("persistLedgerRun", () => {
  it("writes exactly one reports row and one agent_runs row, then flips health", async () => {
    const calls = { reportsInsert: 0, runsInsert: 0, agentsUpdate: 0 };

    const admin = {
      from(table: string) {
        return {
          insert() {
            if (table === "reports") calls.reportsInsert++;
            if (table === "agent_runs") calls.runsInsert++;
            const chain: {
              select: () => { single: () => Promise<unknown> };
              then: (resolve: (v: unknown) => void) => void;
            } = {
              select: () => ({
                single: async () => ({ data: { id: "rep_test_1" }, error: null }),
              }),
              then: (resolve) => resolve({ data: null, error: null }),
            };
            return chain;
          },
          update() {
            return {
              eq() {
                if (table === "agents") calls.agentsUpdate++;
                return Promise.resolve({ error: null });
              },
            };
          },
        };
      },
    };

    const result: RunResult = {
      status: "success",
      // a plain JSON clone, as a persisted row body would be
      report: { period: FIXTURE.period, body: JSON.parse(JSON.stringify(FIXTURE)) },
      usage: { tokensIn: 10, tokensOut: 20, costUsd: 0.001 },
      summary: "ok",
    };

    const { reportId } = await persistLedgerRun(
      admin as unknown as Parameters<typeof persistLedgerRun>[0],
      { result, startedAt: new Date(), finishedAt: new Date() },
    );

    expect(reportId).toBe("rep_test_1");
    expect(calls.reportsInsert).toBe(1);
    expect(calls.runsInsert).toBe(1);
    expect(calls.agentsUpdate).toBe(1);
  });
});

describe("authorizeRunSecret", () => {
  it("accepts the exact secret", () => {
    expect(authorizeRunSecret("s3cret-value", "s3cret-value")).toBe(true);
  });
  it("rejects a wrong, absent, or empty secret", () => {
    expect(authorizeRunSecret("wrong", "s3cret-value")).toBe(false);
    expect(authorizeRunSecret(null, "s3cret-value")).toBe(false);
    expect(authorizeRunSecret("", "s3cret-value")).toBe(false);
  });
});

describe("weekPeriod", () => {
  it("formats a 7-day window as YYYY-MM-DD/YYYY-MM-DD", () => {
    expect(weekPeriod(new Date("2026-07-01T05:00:00Z"))).toBe(
      "2026-06-24/2026-07-01",
    );
  });
});
