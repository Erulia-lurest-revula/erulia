# Ledger Agent — Clustering Prompt Spec (Milestone C)

Drop this next to `BUILD-BRIEF.md`. `lib/agents/ledger.ts` uses the system prompt
verbatim, injects the assembled data via the user template, validates the
response against the schema, and writes a `reports` row. The example output at
the end is the fixture for `tests/ledger.test.ts` — mock the model with it.

## Design guarantees (why it's built this way)

- **PII never reaches the model.** `ledger.ts` strips upstream: emails/names/phones
  are dropped, users become pseudonymous `item_id`s, and funnel data is passed as
  aggregate counts only (no user rows). The prompt also instructs the model to
  redact anything that slips through — belt and suspenders for GDPR.
- **Deterministic.** Temperature 0, rigid JSON-only output, fixed schema. Same
  input → same report, so the weekly diff is meaningful.
- **Grounded, not generative.** Every theme must be backed by ≥2 real items or
  it's omitted. Sparse input → low confidence, not invented findings.
- **Read-only, no gate.** Ledger reports; it never proposes an action. That's why
  it's the safe first agent.

## Input contract (assembled by `ledger.ts`, PII pre-stripped)

```ts
{
  period: string;            // "2026-06-24/2026-07-01"
  feedback: { item_id: string; text: string; created_at: string;
              product: "lurest"|"revula"|"erulia"|null; rating?: number }[];
  signups:  { item_id: string; created_at: string; referred: boolean; note?: string }[]; // note = optional "why interested"; NO email
  funnel:   { step: string; entered: number; completed: number }[];  // aggregate PostHog counts, zero PII
  prior?:   { dropoff_worst_step?: string; conversion?: number };     // last report, for deltas
}
```

## System prompt (use verbatim)

```
You are Ledger, the feedback-analysis agent for Erulia — a learning ecosystem (Lurest, a free capture app; Revula, a premium comprehension tool built around a verified "Readiness Score"). Audience: ambitious learners aged 18–28. The product is pre-launch; you analyze waitlist and early-feedback signal.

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
Respond with a single JSON object matching the schema and NOTHING else — no markdown fences, no prose before or after. If you have no data for a field, use an empty array or null, never a guess.
```

## User message template (`ledger.ts` fills the braces)

```
period: {period}
feedback ({feedback.length} items): {feedback JSON}
signups ({signups.length} items): {signups JSON}
funnel (aggregate): {funnel JSON}
prior report: {prior JSON or "none"}

Produce the report JSON now.
```

## Output schema (validate against this before writing the row)

```json
{
  "period": "string",
  "summary": "string — 1–2 sentence headline of the week",
  "themes": [
    {
      "label": "string",
      "type": "objection|praise|feature_request|confusion|other",
      "prevalence": 0.0,
      "count": 0,
      "confidence": "high|medium|low",
      "evidence": ["item_id"],
      "note": "string — one-line interpretation"
    }
  ],
  "dropoff": {
    "worst_step": "string|null",
    "conversion_at_step": 0.0,
    "delta_vs_prior_period": 0.0,
    "hypothesis": "string",
    "sample_size": 0
  },
  "sample_quotes": [
    { "quote": "string ≤200 chars", "theme": "string", "source": "feedback|signup_note", "item_id": "string" }
  ],
  "watch": ["string — optional, e.g. a distribution kill-criterion tripping"],
  "data_quality": { "items_analyzed": 0, "gaps": ["string"] }
}
```

`watch` guidance: if the numbers touch a threshold from
`distribution-portfolio-plan.md`, surface it here — e.g. referral share under the
Route 1 floor (~15%), or a citation/engagement signal below a route's `KILL IF`.
Only when the provided data actually shows it; otherwise `[]`.

## Runtime settings (`ledger.ts`)

- Model Sonnet (`claude-sonnet-4-6`), temperature 0, `max_tokens` ~2000.
- Parse the JSON; validate against the schema (zod). On invalid output: retry
  once. On a second failure, write a `reports` row with `status:"error"` and the
  raw text stashed in `body`, set `agents.status = "issue"`, log the `agent_runs`
  row — do not throw (the cron must survive a bad week).
- On success: write the `reports` row, an `agent_runs` row (tokens/cost), set
  `agents.last_run_at` and `status = "healthy"`.

## Example output (canonical — use as the `tests/ledger.test.ts` fixture)

```json
{
  "period": "2026-06-24/2026-07-01",
  "summary": "Strongest signal is doubt about whether the Readiness Score can be trusted; the email-confirmation step is the clear funnel leak.",
  "themes": [
    { "label": "Is the score trustworthy?", "type": "objection", "prevalence": 0.31, "count": 12, "confidence": "high",
      "evidence": ["fb_0442","fb_0451","fb_0460","fb_0473","fb_0488"], "note": "Users want to know how the score is computed before trusting it." },
    { "label": "Wants group / shared study", "type": "feature_request", "prevalence": 0.18, "count": 7, "confidence": "medium",
      "evidence": ["su_1204","fb_0455","su_1219"], "note": "Interest in shared note pools across study groups." },
    { "label": "Loves the 'am I ready?' framing", "type": "praise", "prevalence": 0.15, "count": 6, "confidence": "medium",
      "evidence": ["fb_0448","fb_0466","su_1211"], "note": "The readiness question resonates as the core hook." },
    { "label": "Confused about Lurest vs Revula", "type": "confusion", "prevalence": 0.12, "count": 5, "confidence": "medium",
      "evidence": ["fb_0470","su_1222","fb_0481"], "note": "Two products read as unclear at signup — near the confirm step." }
  ],
  "dropoff": {
    "worst_step": "email_confirm",
    "conversion_at_step": 0.62,
    "delta_vs_prior_period": -0.05,
    "hypothesis": "Confusion between Lurest and Revula clusters right before confirmation — the wedge may be unclear at the moment users decide to confirm.",
    "sample_size": 340
  },
  "sample_quotes": [
    { "quote": "cool idea but how do you actually know i'm 'ready'? feels like it could just be guessing", "theme": "Is the score trustworthy?", "source": "feedback", "item_id": "fb_0451" },
    { "quote": "would love to share notes with my study group, that's the part i'd actually pay for", "theme": "Wants group / shared study", "source": "feedback", "item_id": "fb_0455" },
    { "quote": "wait is Lurest the same thing as Revula or", "theme": "Confused about Lurest vs Revula", "source": "signup_note", "item_id": "su_1222" }
  ],
  "watch": [],
  "data_quality": { "items_analyzed": 84, "gaps": ["No funnel events for the referral step this period"] }
}
```
