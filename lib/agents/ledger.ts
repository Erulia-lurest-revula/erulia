import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/supabase/types";
import type { ModelRunner, RunResult, RunUsage } from "@/lib/agents/_template";

type AdminClient = SupabaseClient<Database>;

// ─── Input contract (assembled PII-stripped; see ledger-prompt-spec.md) ──────
export interface FeedbackItem {
  item_id: string;
  text: string;
  created_at: string;
  product: "lurest" | "revula" | "erulia" | null;
  rating?: number;
}
export interface SignupItem {
  item_id: string;
  created_at: string;
  referred: boolean;
  note?: string; // optional "why interested" — NEVER an email
}
export interface FunnelStep {
  step: string;
  entered: number;
  completed: number;
}
export interface PriorReport {
  dropoff_worst_step?: string;
  conversion?: number;
}
export interface LedgerInput {
  period: string;
  feedback: FeedbackItem[];
  signups: SignupItem[];
  funnel: FunnelStep[];
  prior?: PriorReport;
}

// ─── Output schema (validate model output against this before persisting) ────
export const ledgerReportSchema = z.object({
  period: z.string(),
  summary: z.string(),
  themes: z.array(
    z.object({
      label: z.string(),
      type: z.enum([
        "objection",
        "praise",
        "feature_request",
        "confusion",
        "other",
      ]),
      prevalence: z.number(),
      count: z.number().int(),
      confidence: z.enum(["high", "medium", "low"]),
      evidence: z.array(z.string()),
      note: z.string(),
    }),
  ),
  dropoff: z.object({
    worst_step: z.string().nullable(),
    conversion_at_step: z.number(),
    delta_vs_prior_period: z.number(),
    hypothesis: z.string(),
    sample_size: z.number().int(),
  }),
  // ≤200 chars is a prompt instruction, not a hard invariant — kept lenient so a
  // marginally-long quote doesn't soft-fail an otherwise good report.
  sample_quotes: z.array(
    z.object({
      quote: z.string(),
      theme: z.string(),
      source: z.enum(["feedback", "signup_note"]),
      item_id: z.string(),
    }),
  ),
  watch: z.array(z.string()),
  data_quality: z.object({
    items_analyzed: z.number().int(),
    gaps: z.array(z.string()),
  }),
});

export type LedgerReport = z.infer<typeof ledgerReportSchema>;

// ─── Prompt (system used verbatim per ledger-prompt-spec.md) ─────────────────
export const LEDGER_SYSTEM_PROMPT = `You are Ledger, the feedback-analysis agent for Erulia — a learning ecosystem (Lurest, a free capture app; Revula, a premium comprehension tool built around a verified "Readiness Score"). Audience: ambitious learners aged 18–28. The product is pre-launch; you analyze waitlist and early-feedback signal.

Your job: cluster the week's feedback and signups into themes, identify the single worst funnel drop-off, and pull representative quotes — grounded strictly in the data provided.

RULES
- Ground everything. Every theme must be supported by at least 2 items from the input. If you cannot support it, omit it. Never infer sentiment or intent beyond what the text states.
- Compute, don't estimate. prevalence and count come only from the provided items. Do not extrapolate to users you weren't given.
- Sparse input. If fewer than 10 total feedback+signup items, set every confidence to "low" and say so in data_quality. Do not manufacture themes to fill space.
- Drop-off. Pick the single step with the worst completed/entered ratio from funnel. State conversion_at_step = completed/entered. If prior is given, compute delta_vs_prior_period. Give a one-line hypothesis grounded in the theme data (e.g., confusion themes near that step) — never speculation unconnected to the input.
- Quotes are verbatim, ≤ 200 characters, chosen to represent a theme (not the most extreme). Reference every item by its item_id only.
- PII. The input is pseudonymized. If any email, full name, or phone number appears in a text field, replace it with "[redacted]" in your output and never reproduce it. Output no identifiers other than item_ids.
- Theme types: objection | praise | feature_request | confusion | other.
- confidence: high (≥5 supporting items, consistent), medium (2–4), low (sparse or mixed).

OUTPUT
Respond with a single JSON object matching the schema and NOTHING else — no markdown fences, no prose before or after. If you have no data for a field, use an empty array or null, never a guess.`;

export function buildUserMessage(input: LedgerInput): string {
  return [
    `period: ${input.period}`,
    `feedback (${input.feedback.length} items): ${JSON.stringify(input.feedback)}`,
    `signups (${input.signups.length} items): ${JSON.stringify(input.signups)}`,
    `funnel (aggregate): ${JSON.stringify(input.funnel)}`,
    `prior report: ${input.prior ? JSON.stringify(input.prior) : "none"}`,
    ``,
    `Produce the report JSON now.`,
  ].join("\n");
}

// ─── PII scrub (belt-and-suspenders; upstream already pseudonymizes) ─────────
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
// Best-effort phone: a run of 9+ digits/separators. Conservative enough not to
// clobber ordinary feedback ("40→90%", "$20").
const PHONE = /\+?\d[\d\s().-]{7,}\d/g;

function redact(value: string): string {
  return value.replace(EMAIL, "[redacted]").replace(PHONE, "[redacted]");
}

/** Returns a copy with emails/phones redacted from every text field. */
export function scrubPII(input: LedgerInput): LedgerInput {
  return {
    ...input,
    feedback: input.feedback.map((f) => ({ ...f, text: redact(f.text) })),
    signups: input.signups.map((s) =>
      s.note === undefined ? s : { ...s, note: redact(s.note) },
    ),
  };
}

// ─── Parse + validate ────────────────────────────────────────────────────────
function extractJson(text: string): string {
  const trimmed = text.trim();
  // Defensive: strip a ```json … ``` fence if the model added one anyway.
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(trimmed);
  return fenced?.[1] ?? trimmed;
}

type ParseResult =
  | { ok: true; value: LedgerReport }
  | { ok: false; error: string };

function parseReport(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(extractJson(text));
  } catch (e) {
    return { ok: false, error: `not JSON: ${(e as Error).message}` };
  }
  const parsed = ledgerReportSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => i.message).join("; ") };
  }
  return { ok: true, value: parsed.data };
}

function summarize(r: LedgerReport): string {
  const top = r.themes[0];
  const drop = r.dropoff.worst_step
    ? `worst drop-off ${r.dropoff.worst_step} (${Math.round(r.dropoff.conversion_at_step * 100)}%)`
    : "no drop-off signal";
  const head = top
    ? `${r.themes.length} theme${r.themes.length === 1 ? "" : "s"}; top "${top.label}" (${Math.round(top.prevalence * 100)}%)`
    : "no themes (sparse data)";
  return `${head}; ${drop}.`;
}

function asJson(value: unknown): Json {
  return value as Json;
}

// ─── Core: pure, deterministic, soft-failing ────────────────────────────────
/**
 * Runs Ledger: scrub PII → build message → call model → validate. Retries once
 * on invalid output; on a second failure returns a `status:"error"` result with
 * the raw text stashed in the report body — it never throws (the weekly cron
 * must survive a bad week). `runModel` is injected for testing.
 */
export async function runLedger(
  input: LedgerInput,
  deps: { runModel: ModelRunner },
): Promise<RunResult> {
  const user = buildUserMessage(scrubPII(input));
  const usage: RunUsage = { tokensIn: 0, tokensOut: 0, costUsd: 0 };
  let lastRaw = "";
  let lastError = "";

  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await deps.runModel({
      lane: "sonnet",
      system: LEDGER_SYSTEM_PROMPT,
      user,
      maxTokens: 2000,
    });
    usage.tokensIn += res.tokensIn;
    usage.tokensOut += res.tokensOut;
    usage.costUsd += res.costUsd;
    lastRaw = res.text;

    const parsed = parseReport(res.text);
    if (parsed.ok) {
      return {
        status: "success",
        report: { period: parsed.value.period, body: asJson(parsed.value) },
        usage,
        summary: summarize(parsed.value),
      };
    }
    lastError = parsed.error;
  }

  return {
    status: "error",
    report: {
      period: input.period,
      body: asJson({
        status: "error",
        error: `invalid model output after retry: ${lastError}`,
        raw: lastRaw,
      }),
    },
    usage,
    summary: "Ledger run failed: model returned invalid output twice.",
  };
}

// ─── Route helpers (server-side; admin client injected) ─────────────────────
export const LEDGER_AGENT_ID = "ledger";

/** Constant-time check of the trigger→route shared secret. */
export function authorizeRunSecret(
  provided: string | null,
  expected: string,
): boolean {
  if (!provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function weekPeriod(now: Date): string {
  const start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const day = (d: Date) => d.toISOString().slice(0, 10);
  return `${day(start)}/${day(now)}`;
}

/**
 * Assembles the PII-stripped Ledger input. `prior` comes from the last Ledger
 * report (real, using this schema). feedback/signups/funnel come from the
 * product tables + PostHog, which the human connects in BUILD-BRIEF §8 step 3 —
 * until then this returns empty arrays, so Ledger honestly reports sparse/low
 * confidence rather than inventing data.
 */
export async function gatherLedgerInput(
  admin: AdminClient,
  opts: { period: string; now: Date },
): Promise<LedgerInput> {
  const { data: last } = await admin
    .from("reports")
    .select("body")
    .eq("agent_id", LEDGER_AGENT_ID)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let prior: PriorReport | undefined;
  const body = last?.body;
  if (body && typeof body === "object" && !Array.isArray(body)) {
    const dropoff = (body as Record<string, unknown>)["dropoff"];
    if (dropoff && typeof dropoff === "object" && !Array.isArray(dropoff)) {
      const d = dropoff as Record<string, unknown>;
      prior = {
        dropoff_worst_step:
          typeof d["worst_step"] === "string" ? d["worst_step"] : undefined,
        conversion:
          typeof d["conversion_at_step"] === "number"
            ? d["conversion_at_step"]
            : undefined,
      };
    }
  }

  return { period: opts.period, feedback: [], signups: [], funnel: [], prior };
}

/**
 * Persists one Ledger run: exactly one `reports` row + one `agent_runs` row,
 * then flips the agent's health. The worker uses the service-role client, which
 * bypasses RLS (so `approved_by` stays null — this is a run record, not a gated
 * approval).
 */
export async function persistLedgerRun(
  admin: AdminClient,
  args: { result: RunResult; startedAt: Date; finishedAt: Date },
): Promise<{ reportId: string }> {
  const { result, startedAt, finishedAt } = args;
  const report = result.report;
  if (!report) throw new Error("Ledger result has no report to persist");

  const rep = await admin
    .from("reports")
    .insert({ agent_id: LEDGER_AGENT_ID, period: report.period, body: report.body })
    .select("id")
    .single();
  if (rep.error) throw new Error(`reports insert failed: ${rep.error.message}`);

  const run = await admin.from("agent_runs").insert({
    agent_id: LEDGER_AGENT_ID,
    started_at: startedAt.toISOString(),
    finished_at: finishedAt.toISOString(),
    status: result.status,
    summary: result.summary,
    tokens_in: result.usage?.tokensIn ?? null,
    tokens_out: result.usage?.tokensOut ?? null,
    cost_usd: result.usage?.costUsd ?? null,
  });
  if (run.error) throw new Error(`agent_runs insert failed: ${run.error.message}`);

  const agent = await admin
    .from("agents")
    .update({
      last_run_at: finishedAt.toISOString(),
      status: result.status === "success" ? "healthy" : "issue",
    })
    .eq("id", LEDGER_AGENT_ID);
  if (agent.error) throw new Error(`agents update failed: ${agent.error.message}`);

  return { reportId: rep.data.id };
}
