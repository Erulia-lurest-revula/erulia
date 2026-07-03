"use client";

/**
 * Stardew-style dialogue: bottom-anchored box, generated pixel portrait,
 * typewriter text (skippable; disabled under prefers-reduced-motion), and a
 * keyboard-driven vertical choice menu. Content is built from the adapter
 * snapshot: current task → last result → "anything you need from me?"
 * (that agent's pending gates, deep-linking to the Gate House panel).
 */

import { useEffect, useMemo, useRef, useState } from "react";
import type { AgentStatus, Gate } from "@/lib/command-center/adapter";
import { rosterAgent } from "@/lib/command-center/roster";
import { hex, agentLook } from "@/lib/command-center/identity";
import { hearts } from "@/lib/command-center/progression";
import { isReducedMotion, loadPrefs } from "@/lib/command-center/prefs";
import { townAudio } from "./audio";
import { portraitFor } from "./portraits";
import { worldState, type WorldSnapshot } from "./world-state";

interface Choice {
  label: string;
  action: () => void;
}

interface Node {
  text: string;
  choices: Choice[];
}

export function DialogueBox({
  agentId,
  onClose,
  onOpenGate,
}: {
  agentId: string;
  onClose: () => void;
  onOpenGate: (gateId: string) => void;
}) {
  const roster = rosterAgent(agentId);
  const [snapshot, setSnapshot] = useState<WorldSnapshot | null>(worldState.snapshot);
  const [node, setNode] = useState<Node | null>(null);
  const [selected, setSelected] = useState(0);
  const [shown, setShown] = useState("");
  const nodeRef = useRef<Node | null>(null);
  const doneRef = useRef(false);
  const selectedRef = useRef(0);

  // Prefs decide typewriter behavior: instant under reduced motion or the
  // "instant" text-speed setting; otherwise the chosen chars-per-tick pace.
  const { instant, tickMs } = useMemo(() => {
    const prefs = loadPrefs(window.localStorage);
    return {
      instant: isReducedMotion(prefs) || prefs.textSpeed === "instant",
      tickMs: prefs.textSpeed === "fast" ? 8 : 18,
    };
  }, []);

  useEffect(() => worldState.subscribe(setSnapshot), []);

  const heartCount = snapshot ? hearts(snapshot.ledger, agentId) : 0;

  // Build the intro node once agent data is available.
  useEffect(() => {
    if (!snapshot || node) return;
    const agent = snapshot.agents.find((a) => a.id === agentId) ?? null;
    const gates = snapshot.pendingGates.filter((g) => g.agentId === agentId);
    setNode(
      buildIntro(heartCount, agent, gates, roster.trigger, setNodeAndReset, onClose, onOpenGate),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot]);

  function setNodeAndReset(next: Node) {
    setNode(next);
    setSelected(0);
    setShown("");
  }

  nodeRef.current = node;
  selectedRef.current = selected;
  doneRef.current = node !== null && shown.length >= node.text.length;

  // Typewriter.
  useEffect(() => {
    if (!node) return;
    if (instant) {
      setShown(node.text);
      return;
    }
    setShown("");
    let i = 0;
    let tick = 0;
    const timer = setInterval(() => {
      i += 2;
      if (tick++ % 4 === 0) townAudio.play("blip");
      setShown(node.text.slice(0, i));
      if (i >= node.text.length) clearInterval(timer);
    }, tickMs);
    return () => clearInterval(timer);
  }, [node, instant, tickMs]);

  // Keyboard: skip → select → confirm; Esc closes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const current = nodeRef.current;
      if (!current) return;
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (["ArrowUp", "w", "W"].includes(e.key)) {
        e.preventDefault();
        setSelected((s) => (s + current.choices.length - 1) % current.choices.length);
      } else if (["ArrowDown", "s", "S"].includes(e.key)) {
        e.preventDefault();
        setSelected((s) => (s + 1) % current.choices.length);
      } else if (["Enter", "e", "E", " "].includes(e.key)) {
        e.preventDefault();
        if (!doneRef.current) {
          setShown(current.text); // first press skips the typewriter
        } else {
          current.choices[selectedRef.current]?.action();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const look = agentLook(agentId);

  return (
    <div className="town-dialogue" role="dialog" aria-modal="true" aria-label={`Talking to ${roster.building}`}>
      <img
        className="town-dialogue-portrait"
        src={portraitFor(agentId)}
        alt=""
        width={96}
        height={96}
      />
      <div className="town-dialogue-body">
        <div className="town-dialogue-name" style={{ borderColor: hex(look.color) }}>
          {roster.building} <span>· {roster.agent}</span>
          <span className="town-hearts" aria-label={`Friendship: ${heartCount} of 5 hearts`}>
            {"♥".repeat(heartCount)}
            <span className="town-hearts-empty">{"♥".repeat(5 - heartCount)}</span>
          </span>
        </div>
        <p className="town-dialogue-text">
          {node ? shown : "…"}
          {node && !doneRef.current && <span className="town-dialogue-caret">▌</span>}
        </p>
        {node && doneRef.current && (
          <ul className="town-dialogue-choices" role="menu">
            {node.choices.map((choice, i) => (
              <li key={choice.label} role="menuitem" aria-selected={i === selected}>
                <button
                  type="button"
                  className={i === selected ? "is-selected" : ""}
                  onMouseEnter={() => setSelected(i)}
                  onClick={choice.action}
                >
                  {i === selected ? "▶ " : ""}
                  {choice.label}
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="town-dialogue-hint">↑↓ choose · E confirm · Esc leave</div>
      </div>
    </div>
  );
}

function buildIntro(
  heartCount: number,
  agent: AgentStatus | null,
  gates: Gate[],
  trigger: string,
  go: (node: Node) => void,
  onClose: () => void,
  onOpenGate: (gateId: string) => void,
): Node {
  const goodbye: Choice = { label: "That's all — thanks.", action: onClose };

  // Friendship flavor: warmer greeting once you've approved their work.
  const greeting =
    heartCount >= 4 ? "Chief! Always a good day when you stop by. " : heartCount >= 2 ? "Good to see you again. " : "";

  const intro: Node = {
    text: agent?.currentTask
      ? `${greeting}Right now I'm on: ${agent.currentTask}`
      : `${greeting}Recharging between runs ☕ — my next trigger is: ${trigger}.`,
    choices: [],
  };

  const lastNode: Node = {
    text: agent?.lastRun
      ? `Last run ${agent.lastRun.status === "ok" ? "went fine" : agent.lastRun.status === "error" ? "failed" : "is still going"}: ${agent.lastRun.summary}`
      : "I haven't finished a run yet.",
    choices: [],
  };

  const needsNode: Node = {
    text:
      gates.length > 0
        ? `Yes — ${gates.length === 1 ? "one thing is" : `${gates.length} things are`} waiting on your sign-off at the Gate House.`
        : agent?.state === "blocked"
          ? `I'm blocked: ${agent.currentTask ?? "see my terminal for details"}`
          : "All good here — nothing needed from you.",
    choices: [],
  };

  const backTo = (node: Node): Choice => ({ label: "Back.", action: () => go(node) });

  intro.choices = [
    { label: "What did you last finish?", action: () => go(lastNode) },
    { label: "Anything you need from me?", action: () => go(needsNode) },
    goodbye,
  ];
  lastNode.choices = [backTo(intro), goodbye];
  needsNode.choices = [
    ...gates.map((g) => ({
      label: `Show me: ${g.title}`,
      action: () => onOpenGate(g.id),
    })),
    backTo(intro),
    goodbye,
  ];

  return intro;
}
