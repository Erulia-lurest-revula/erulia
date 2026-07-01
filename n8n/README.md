# n8n — Ledger weekly trigger

Fires the read-only **Ledger** worker once a week. Two nodes:

```
Schedule Trigger (weekly · Sun 05:00 CET)  →  HTTP Request (POST /api/agents/ledger/run)
```

The workflow carries **no secret**. Auth is a **Header Auth credential** you attach
after import, so the shared secret never lives in the committed JSON.

> **Node versions / credentials are environment-specific — import is a human
> step.** Claude Code generated the workflow but does not import it, attach
> credentials, or run it. That's Gate D.

---

## Import

1. n8n → **Workflows** → **Import from File** → select
   [`ledger.workflow.json`](./ledger.workflow.json).
2. It imports **inactive** (`active: false`) and with an unresolved credential —
   both are expected; you wire them below.

## 1 · Create the Header Auth credential

n8n → **Credentials** → **New** → **Header Auth**:

| Field | Value |
|---|---|
| **Name** (credential name) | `Erulia Agent Run Secret` |
| **Name** (the header) | `x-agent-run-secret` |
| **Value** | the same `AGENT_RUN_SECRET` you set in the app's env |

Save. The workflow's HTTP node references this credential **by name**, so once it
exists the red "credential missing" marker clears (re-select it on the node if
n8n doesn't auto-match by name).

## 2 · Set the URL

Open **POST · Ledger run** and replace the placeholder host in the URL:

```
https://YOUR-ERULIA-APP.example.com/api/agents/ledger/run
```

- **Vercel preview/prod:** use the deployment URL.
- **Local app + self-hosted n8n:** `http://localhost:3000/api/agents/ledger/run`
  works only if n8n can reach your machine. **n8n Cloud cannot reach
  `localhost`** — use a tunnel (`ngrok`, `cloudflared`) or run n8n locally
  (`npx n8n`) for the dry-run.

## 3 · Dry-run (do this before activating)

1. Open the workflow → **Test workflow** (or click **POST · Ledger run** →
   **Execute step**). This fires immediately, ignoring the schedule.
2. Expect **HTTP 200** with body `{ "ok": true, "status": "success",
   "report_id": "...", "summary": "..." }`.
   - **401** → the header credential is missing/wrong (Name must be exactly
     `x-agent-run-secret`; Value must match the app's `AGENT_RUN_SECRET`).
   - **500** → app/DB/Anthropic error — check the app logs; the JSON `error`
     field names the cause.
3. Confirm a new `reports` + `agent_runs` row landed (same SQL checks as Gate C).

## 4 · Activate

Toggle the workflow **Active**. It now runs the schedule below. Screenshot a green
execution for Gate D.

---

## Schedule & timezone

- Cron `0 5 * * 0` = **Sunday 05:00**, evaluated in the workflow's timezone
  (`settings.timezone: "Europe/Berlin"`).
- Europe/Berlin is **CET in winter / CEST in summer**, so "05:00 CET" tracks
  wall-clock 05:00 local across DST — which is the intended weekly cadence. If you
  need a fixed UTC instant instead, set the timezone to `UTC` and adjust the hour.
- Ledger is idempotent-*safe* but not idempotent: each fire writes a new
  `reports` + `agent_runs` row. That's intended (one report per weekly cycle) —
  don't add retries that would double-write.

---

## Alternative: Vercel Cron (skip n8n for this one route)

If you'd rather not run n8n just for Ledger, Vercel Cron can hit the route on a
schedule. **It works differently from n8n** and needs one small route change:

- Vercel Cron sends a **GET** (not POST) and injects `Authorization: Bearer
  $CRON_SECRET` automatically — it **cannot** send a custom `x-agent-run-secret`
  header. So the route would need a `GET` handler that checks
  `Authorization: Bearer ${process.env.CRON_SECRET}` instead of the current
  POST + `x-agent-run-secret`.

`vercel.json` (illustrative — not committed, since it would activate a prod cron
on deploy):

```json
{
  "crons": [
    { "path": "/api/agents/ledger/run", "schedule": "0 5 * * 0" }
  ]
}
```

> Vercel Cron schedules are **UTC only** (no timezone field) and, on Hobby, are
> limited/approximate. n8n with `Europe/Berlin` is the better fit for a
> DST-aware "05:00 CET" cadence — hence n8n is the primary and this is the
> documented fallback. Say the word and I'll add the `GET` handler + `vercel.json`
> as its own milestone with its own gate.
