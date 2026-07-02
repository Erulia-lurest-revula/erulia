"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/supabase/client";
import type { CommandCenterData } from "./types";
import { TickRule } from "./TickRule";
import { AgentMap } from "./AgentMap";
import { GateList } from "./GateList";
import { AgentDetail } from "./AgentDetail";
import { Feed } from "./Feed";

export type GateAction = "approve" | "hold" | "edit";

const pad = (n: number) => String(n).padStart(2, "0");

export function CommandCenter({ data }: { data: CommandCenterData }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Live updates: any change to the queue / fleet / activity re-runs the server
  // fetch. Realtime respects RLS, so the owner session only sees its own rows.
  useEffect(() => {
    const supabase = getBrowserClient();
    const channel = supabase
      .channel("command-center")
      .on("postgres_changes", { event: "*", schema: "public", table: "gates" }, () =>
        router.refresh(),
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "agents" }, () =>
        router.refresh(),
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "agent_runs" }, () =>
        router.refresh(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [router]);

  async function onResolve(id: string, action: GateAction) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/gates/${id}/resolve`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error(`resolve failed: ${res.status}`);
      router.refresh();
    } catch (err) {
      console.error(err);
    } finally {
      setBusyId(null);
    }
  }

  const selectedAgent = selected
    ? (data.agents.find((a) => a.id === selected) ?? null)
    : null;
  const healthy = data.agents.filter((a) => a.status === "healthy").length;
  const issues = data.agents.filter((a) => a.status === "issue").length;
  const now = new Date();

  return (
    <div className="ec-shell">
      <div className="ec-top">
        <div className="ec-brand">
          <div className="ec-brand__name">ERULIA</div>
          <div className="ec-brand__sub">COMMAND CENTER · ops</div>
        </div>
        <div className="ec-readout">
          CYCLE <b>{`${pad(now.getHours())}:${pad(now.getMinutes())}`}</b> · SYSTEM{" "}
          <span className="ok">OK</span>
          <br />
          AGENTS <b>{data.agents.length}</b> · HEALTHY <b>{healthy}</b> · NEEDS YOU{" "}
          <b>{data.gates.length}</b> · ISSUES <b>{issues}</b>
          {data.ownerEmail && (
            <>
              <br />
              <SignOut email={data.ownerEmail} />
            </>
          )}
        </div>
      </div>

      <TickRule runs={data.runHours} />

      <div className="ec-main">
        <AgentMap agents={data.agents} selected={selected} onSelect={setSelected} />
        <div className="ec-side">
          {selectedAgent ? (
            <AgentDetail agent={selectedAgent} onBack={() => setSelected(null)} />
          ) : (
            <GateList gates={data.gates} busyId={busyId} onResolve={onResolve} />
          )}
          <Feed items={data.feed} />
        </div>
      </div>
    </div>
  );
}

function SignOut({ email }: { email: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className="ec-signout"
      onClick={async () => {
        await getBrowserClient().auth.signOut();
        router.push("/login");
      }}
    >
      {email} · sign out
    </button>
  );
}
