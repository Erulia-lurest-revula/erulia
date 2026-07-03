"use client";

/**
 * Client shell for the town: Phaser canvas + every DOM overlay — HUD,
 * building labels, prompts, panels, dialogue, toasts, and the phone.
 * Phaser is dynamically imported so nothing engine-related executes at SSR.
 */

import { useEffect, useRef, useState } from "react";
import type { GateDecisionReceipt, TaskRequestReceipt } from "@/lib/command-center/adapter";
import { providerName } from "@/lib/command-center/adapter";
import { rosterAgent } from "@/lib/command-center/roster";
import { townEvents, type PanelRequest } from "./event-bus";
import { trackedQuest, type TrackedQuest } from "./camera-feed";
import { worldState, type WorldSnapshot } from "./world-state";
import { BuildingLabels } from "./BuildingLabels";
import { DialogueBox } from "./DialogueBox";
import { Hud } from "./Hud";
import {
  ArchivePanel,
  BriefingPanel,
  GateDetailPanel,
  GateListPanel,
  MailboxPanel,
  NoticePanel,
  OutboxPanel,
  PhonePanel,
  PlanningPanel,
  QuestLogPanel,
  SettingsPanel,
  TerminalPanel,
} from "./panels";
import "./town.css";

interface GameHandle {
  destroy(removeCanvas: boolean): void;
}

interface Toast {
  id: number;
  text: string;
  tone: "gold" | "red" | "green" | "plain";
}

let toastSeq = 0;

export default function TownGame() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [booted, setBooted] = useState(false);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [panel, setPanel] = useState<PanelRequest | null>(null);
  const [dialogue, setDialogue] = useState<{ agentId: string } | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [tracked, setTracked] = useState<TrackedQuest | null>(null);
  const [tooSmall, setTooSmall] = useState(false);
  const prevSnapshotRef = useRef<WorldSnapshot | null>(null);
  const panelRef = useRef<PanelRequest | null>(null);
  const dialogueRef = useRef<{ agentId: string } | null>(null);
  panelRef.current = panel;
  dialogueRef.current = dialogue;

  const pushToast = (text: string, tone: Toast["tone"] = "plain") => {
    const id = ++toastSeq;
    setToasts((list) => [...list.slice(-3), { id, text, tone }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 6000);
  };

  useEffect(() => {
    let disposed = false;
    let game: GameHandle | null = null;
    void (async () => {
      const { createGame } = await import("./game/create-game");
      if (disposed || !hostRef.current) return;
      game = createGame(hostRef.current);
      setBooted(true);
    })();
    const offPrompt = townEvents.on("prompt", setPrompt);
    const offPanel = townEvents.on("openPanel", setPanel);
    const offDialogue = townEvents.on("openDialogue", setDialogue);
    return () => {
      disposed = true;
      offPrompt();
      offPanel();
      offDialogue();
      game?.destroy(true);
    };
  }, []);

  // Toasts from adapter polling: new gates, finished work, new blockages.
  useEffect(
    () =>
      worldState.subscribe((snapshot) => {
        const prev = prevSnapshotRef.current;
        prevSnapshotRef.current = snapshot;
        if (!prev) return;
        const prevGates = new Set(prev.pendingGates.map((g) => g.id));
        for (const gate of snapshot.pendingGates) {
          if (!prevGates.has(gate.id)) {
            pushToast(`📜 New gate at the Gate House: ${gate.title}`, "gold");
          }
        }
        for (const agent of snapshot.agents) {
          const before = prev.agents.find((a) => a.id === agent.id);
          if (!before || before.state === agent.state) continue;
          const name = rosterAgent(agent.id).building;
          if (agent.state === "done_recently") {
            pushToast(`✅ ${name} finished: ${agent.lastRun?.summary ?? "a task"}`, "green");
          } else if (agent.state === "blocked") {
            pushToast(`⛔ ${name} is blocked: ${agent.currentTask ?? "see terminal"}`, "red");
          }
        }
      }),
    [],
  );

  // Quest arrival → toast + clear the tracker chip.
  useEffect(
    () =>
      townEvents.on("questArrived", ({ title }) => {
        setTracked(null);
        pushToast(`📍 You've arrived — "${title}". Press E.`, "gold");
      }),
    [],
  );

  // Graceful "best on desktop" screen under 900px (game pauses via panelOpen).
  useEffect(() => {
    const query = window.matchMedia("(max-width: 899px)");
    const update = () => setTooSmall(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const modalOpen = panel !== null || dialogue !== null || tooSmall;

  // Global keys: Esc closes panels; Tab toggles quest log; P toggles phone.
  useEffect(() => {
    townEvents.emit("panelOpen", modalOpen);
    const onKey = (e: KeyboardEvent) => {
      if (dialogueRef.current) return; // dialogue handles its own keys
      const current = panelRef.current;
      if (e.key === "Escape" && current) {
        setPanel(null);
      } else if (e.key === "Tab") {
        // Tab toggles the quest log — but inside any other panel it stays
        // the browser's focus-navigation key (keyboard-only audit).
        if (!current) {
          e.preventDefault();
          setPanel({ kind: "quests" });
        } else if (current.kind === "quests") {
          e.preventDefault();
          setPanel(null);
        }
      } else if ((e.key === "p" || e.key === "P") && (!current || current.kind === "phone")) {
        e.preventDefault();
        setPanel(current?.kind === "phone" ? null : { kind: "phone" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  const closePanel = () => setPanel(null);
  const openGate = (gateId: string) => {
    setDialogue(null);
    setPanel({ kind: "gate-peek", gateId });
  };
  const trackQuest = (quest: TrackedQuest | null) => {
    setTracked(quest);
    trackedQuest.current = quest;
    townEvents.emit("trackQuest", quest);
    if (quest) {
      setPanel(null);
      pushToast(`🧭 Tracking "${quest.title}" — follow the arrow.`, "gold");
    }
  };
  const onDecided = (receipt: GateDecisionReceipt) => {
    const tone = receipt.decision === "approved" ? "green" : receipt.decision === "rejected" ? "red" : "gold";
    pushToast(
      `🧾 ${receipt.decision.toUpperCase()} logged · ledger ${receipt.ledgerEntryId} · "${receipt.note}"`,
      tone,
    );
  };

  return (
    <div className="town-root">
      <div ref={hostRef} className="town-canvas" aria-label="Erulia town" />
      {!booted && <div className="town-boot">Waking up the town…</div>}
      <BuildingLabels />
      <Hud onOpen={setPanel} />
      <div className="town-hint" aria-hidden="true">
        WASD — move · E — interact · Tab — quests · M — map · P — phone · Esc — close · provider:{" "}
        {providerName()}
      </div>
      {tracked && (
        <div className="town-tracker" role="status">
          🧭 {tracked.title}
          <button type="button" onClick={() => trackQuest(null)} aria-label="Stop tracking">
            ✕
          </button>
        </div>
      )}
      {tooSmall && (
        <div className="town-fallback">
          <div>
            <h1>Erulia Command Center</h1>
            <p>
              The town is built for desktop — keyboard, mouse-wheel zoom, and a window at least
              900px wide. Stretch the window (or switch machines) and the town will wake right
              up.
            </p>
          </div>
        </div>
      )}
      {prompt && !modalOpen && (
        <div className="town-prompt" role="status">
          {prompt}
        </div>
      )}

      <div className="town-toasts" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`town-toast town-toast-${toast.tone}`}>
            {toast.text}
          </div>
        ))}
      </div>

      {panel?.kind === "terminal" && <TerminalPanel agentId={panel.agentId} onClose={closePanel} />}
      {panel?.kind === "briefing" && <BriefingPanel onClose={closePanel} />}
      {panel?.kind === "gates" && <GateListPanel onClose={closePanel} onOpenGate={openGate} />}
      {panel?.kind === "gate-peek" && (
        <GateDetailPanel
          gateId={panel.gateId}
          onClose={closePanel}
          onBack={() => setPanel({ kind: "gates" })}
          onDecided={onDecided}
        />
      )}
      {panel?.kind === "ledger" && <ArchivePanel onClose={closePanel} />}
      {panel?.kind === "notice" && <NoticePanel onClose={closePanel} />}
      {panel?.kind === "mailbox" && <MailboxPanel onClose={closePanel} onOpenGate={openGate} />}
      {panel?.kind === "quests" && (
        <QuestLogPanel onClose={closePanel} onOpenGate={openGate} onTrack={trackQuest} />
      )}
      {panel?.kind === "settings" && <SettingsPanel onClose={closePanel} />}
      {panel?.kind === "phone" && <PhonePanel onClose={closePanel} />}
      {panel?.kind === "planning" && <PlanningPanel onClose={closePanel} />}
      {panel?.kind === "outbox" && (
        <OutboxPanel
          onClose={closePanel}
          onAssigned={(receipt: TaskRequestReceipt) =>
            pushToast(
              `📌 Assigned to ${rosterAgent(receipt.agentId).building}: "${receipt.title}" — queued for dispatch.`,
              "gold",
            )
          }
        />
      )}

      {dialogue && (
        <DialogueBox
          agentId={dialogue.agentId}
          onClose={() => setDialogue(null)}
          onOpenGate={openGate}
        />
      )}
    </div>
  );
}
