/**
 * Shared client-side snapshot of the fleet, polled from the adapter every
 * 15 seconds. Villager visuals (Phaser) and panels/dialogue (React) all read
 * the same snapshot — the state machine is driven entirely by adapter data,
 * never simulated locally. No Phaser import: safe on both sides.
 */

import type { AgentMessage, AgentStatus, Gate, LedgerEntry } from "@/lib/command-center/adapter";
import { getAdapter } from "@/lib/command-center/adapter";

export interface WorldSnapshot {
  agents: AgentStatus[];
  pendingGates: Gate[];
  /** Recent history — feeds the display-only progression layer (XP/hearts/streak). */
  ledger: LedgerEntry[];
  /** Mailbox contents — unread count feeds the HUD badge. */
  messages: AgentMessage[];
  /** Free-text season label for the HUD clock (e.g. sprint name). */
  season: string;
  loadedAt: number;
}

type Listener = (snapshot: WorldSnapshot) => void;

const POLL_MS = 15_000;

class WorldStateStore {
  snapshot: WorldSnapshot | null = null;
  private listeners = new Set<Listener>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private inFlight: Promise<WorldSnapshot> | null = null;

  /** Subscribe to snapshots (fires immediately if one is already loaded). */
  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    if (this.snapshot) listener(this.snapshot);
    void this.ensurePolling();
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0 && this.timer !== null) {
        clearInterval(this.timer);
        this.timer = null;
      }
    };
  }

  async refresh(): Promise<WorldSnapshot> {
    if (this.inFlight) return this.inFlight;
    this.inFlight = (async () => {
      try {
        const adapter = await getAdapter();
        const [agents, pendingGates, ledger, messages, season] = await Promise.all([
          adapter.getAgents(),
          adapter.getGates({ status: "pending" }),
          adapter.getLedger({ limit: 100 }),
          adapter.getMessages(),
          adapter.getSeason(),
        ]);
        const snapshot: WorldSnapshot = {
          agents,
          pendingGates,
          ledger,
          messages,
          season: season.label,
          loadedAt: Date.now(),
        };
        this.snapshot = snapshot;
        for (const listener of this.listeners) listener(snapshot);
        return snapshot;
      } finally {
        this.inFlight = null;
      }
    })();
    return this.inFlight;
  }

  private async ensurePolling(): Promise<void> {
    if (this.timer !== null) return;
    this.timer = setInterval(() => void this.refresh().catch(() => undefined), POLL_MS);
    await this.refresh().catch(() => undefined);
  }
}

export const worldState = new WorldStateStore();
