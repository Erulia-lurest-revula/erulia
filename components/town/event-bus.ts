/**
 * Tiny typed emitter bridging Phaser ↔ React. Deliberately has no Phaser
 * import so React components can subscribe without pulling the engine into
 * the module graph (Phaser is loaded dynamically, client-only).
 */

/** Everything an in-game interactable can ask React to open. */
export type PanelRequest =
  | { kind: "terminal"; agentId: string }
  | { kind: "briefing" }
  | { kind: "gates" }
  | { kind: "gate-peek"; gateId: string }
  | { kind: "ledger" }
  | { kind: "notice" }
  | { kind: "mailbox" }
  | { kind: "settings" }
  | { kind: "quests" }
  | { kind: "phone" }
  | { kind: "planning" }
  | { kind: "outbox" };

export interface TownEvents {
  /** Interaction prompt to float over the canvas ("E — Enter …"), null to hide. */
  prompt: string | null;
  /** A game interactable asked React to open a DOM panel. */
  openPanel: PanelRequest;
  /** The player pressed E on a villager — open the dialogue box. */
  openDialogue: { agentId: string };
  /** React tells the game a modal panel/dialogue is open — game input pauses. */
  panelOpen: boolean;
  /** Settings changed — game re-applies zoom/lighting/mute/player look live. */
  prefsChanged: import("@/lib/command-center/prefs").TownPrefs;
  /** Brief camera shake (gate approval feedback). No-op under reduced motion. */
  shake: void;
  /** Track a quest: guide the player to a building (null = stop tracking). */
  trackQuest: { title: string; buildingKey: string } | null;
  /** The player reached the tracked quest's target. */
  questArrived: { title: string };
}

type Handler<K extends keyof TownEvents> = (payload: TownEvents[K]) => void;

class TownEventBus {
  private handlers = new Map<keyof TownEvents, Set<Handler<never>>>();

  on<K extends keyof TownEvents>(event: K, handler: Handler<K>): () => void {
    let set = this.handlers.get(event);
    if (!set) {
      set = new Set();
      this.handlers.set(event, set);
    }
    set.add(handler as Handler<never>);
    return () => set.delete(handler as Handler<never>);
  }

  emit<K extends keyof TownEvents>(event: K, payload: TownEvents[K]): void {
    const set = this.handlers.get(event);
    if (!set) return;
    for (const handler of set) (handler as Handler<K>)(payload);
  }
}

export const townEvents = new TownEventBus();
