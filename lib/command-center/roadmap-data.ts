/**
 * Roadmap + season shown on the HQ planning board when running against the
 * real backend. Edited like config — a future milestone can derive it from
 * `briefings` instead. Shared by the API route (http mode); the mock keeps
 * its own copy so fixtures stay deterministic.
 */

import type { RoadmapItem } from "./adapter";

export const SEASON_LABEL = "Phase 0 · Hub Launch Sprint";

export const ROADMAP: RoadmapItem[] = [
  { id: "rm-01", status: "done", title: "Backend spine (Milestones A–E)", detail: "Supabase schema + RLS, Ledger read-only worker, n8n weekly trigger, dashboard + gate mechanic" },
  { id: "rm-02", status: "done", title: "Town frontend (Gates UI-A → UI-E)", detail: "Walkable town, 5-state villagers, typed-confirmation approvals, HUD, quests, HQ planning & outbox" },
  { id: "rm-03", status: "in_flight", title: "Wire HttpProvider (Milestone F)", detail: "Real API routes behind the Supabase session; apply migration 0002; set NEXT_PUBLIC_CC_PROVIDER=http" },
  { id: "rm-04", status: "in_flight", title: "Human infra steps", detail: "Apply migrations to Supabase EU, import n8n workflow + credentials, promote preview deploy" },
  { id: "rm-05", status: "ahead", title: "Phase 1 agents live", detail: "Studio (Higgsfield clips), Beacon (GEO drafts), Workshop (regression triage) — each behind its own gate" },
  { id: "rm-06", status: "ahead", title: "Phase 2 flywheel", detail: "Chamber briefs, Watchtower monthly re-balance, Archive full skill library" },
];
