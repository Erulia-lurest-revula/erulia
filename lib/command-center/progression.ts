/**
 * The progression layer — Town XP, agent friendship hearts, and the
 * unblocked streak. Everything here DERIVES from real adapter data (ledger
 * history + agent snapshots); nothing is simulated and nothing writes.
 * Pure functions, unit-tested, no Phaser.
 */

import type { AgentStatus, LedgerEntry } from "./adapter";

/** Every human-approved gate grants XP. Display-only. */
export const XP_PER_APPROVAL = 20;

/** XP required to REACH town level 1, 2, 3 (level 3 is the cap). */
export const LEVEL_THRESHOLDS = [40, 120, 240] as const;

export function townXp(entries: LedgerEntry[]): number {
  return entries.filter((e) => e.kind === "gate_approved").length * XP_PER_APPROVAL;
}

export function townLevel(xp: number): number {
  let level = 0;
  for (const threshold of LEVEL_THRESHOLDS) {
    if (xp >= threshold) level += 1;
  }
  return level;
}

/** XP needed for the next level, or null at the cap. */
export function nextLevelXp(xp: number): number | null {
  for (const threshold of LEVEL_THRESHOLDS) {
    if (xp < threshold) return threshold;
  }
  return null;
}

/** Friendship hearts: approvals granted to this agent, capped at 5. */
export function hearts(entries: LedgerEntry[], agentId: string): number {
  return Math.min(
    5,
    entries.filter((e) => e.kind === "gate_approved" && e.agentId === agentId).length,
  );
}

export interface StreakInfo {
  days: number;
  /** Set when the streak is broken right now. */
  blockedBy: string | null;
}

const DAY_MS = 86_400_000;
const STREAK_CAP_DAYS = 30;

/**
 * Consecutive days with all agents unblocked. If anything is blocked now the
 * streak is 0; otherwise it's the days since the most recent errored run
 * (the best evidence of a past blockage the adapter exposes), capped.
 */
export function unblockedStreak(agents: AgentStatus[], now = Date.now()): StreakInfo {
  const blocked = agents.find((a) => a.state === "blocked");
  if (blocked) return { days: 0, blockedBy: blocked.id };

  let lastErrorAt = 0;
  for (const agent of agents) {
    for (const run of agent.recentRuns) {
      if (run.status === "error") {
        const at = Date.parse(run.finishedAt ?? run.startedAt);
        if (Number.isFinite(at)) lastErrorAt = Math.max(lastErrorAt, at);
      }
    }
  }
  if (lastErrorAt === 0) return { days: STREAK_CAP_DAYS, blockedBy: null };
  return {
    days: Math.min(STREAK_CAP_DAYS, Math.max(0, Math.floor((now - lastErrorAt) / DAY_MS))),
    blockedBy: null,
  };
}
