"use client";

import { useEffect, useState } from "react";
import type { UniversalAction } from "@/lib/actions";

function costLabel(action: UniversalAction) {
  if (action.costType === "ap") return `${action.ap} AP`;
  if (action.costType === "variable") return "1 or 2 AP";
  if (action.costType === "zero_ap") return "0 AP";
  if (action.costType === "first_action") return "First Action";
  if (action.costType === "reaction") return "Reaction";
  if (action.costType === "per-ability") return "As specified";
  return "Free Action";
}

export function UniversalActionReference() {
  const [actions, setActions] = useState<UniversalAction[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    fetch("/api/actions", { cache: "no-store" }).then(async (response) => {
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Universal actions are unavailable.");
      if (active) setActions(body);
    }).catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Universal actions are unavailable."); });
    return () => { active = false; };
  }, []);

  return <section className="mt-6 space-y-3" aria-labelledby="universal-actions-title">
    <div><p className="eyebrow">Reference</p><h2 id="universal-actions-title" className="mt-1 text-lg font-semibold">Universal actions</h2></div>
    <p className="max-w-3xl text-sm leading-6 text-muted-foreground">A turn begins with 2 AP. Movement is free. AP does not carry over. Each AP action and each named ability has its own repeat limit. First Actions occur at turn start; one Reaction is available each turn.</p>
    {error && <p role="status" className="text-sm text-destructive">{error}</p>}
    <div className="divide-y divide-border border-y border-border">{actions.map((action) => <details key={action.id} className="group"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3"><span className="text-sm font-medium">{action.name}</span><span className="shrink-0 text-xs tabular-nums text-primary">{costLabel(action)}</span></summary><div className="max-w-3xl pb-3 text-sm leading-6 text-muted-foreground">{action.id === "gossamer-veil" ? "Bind one target within Sensors when it fails a Charisma save. The Veil ends when dismissed as a Free Action or when the Disk or Core is destroyed. Participants can affect each other; outside effects cannot interact with either participant." : action.description}{action.id === "gossamer-veil" && <p className="mt-2">Bludgeoning, Piercing, Poison, and Slashing are negated; Force passes unchanged; other supported damage is halved per component, rounding down. Damage transfers to Disk after shared temporary HP. Disk or Core destruction ends the Veil.</p>}{action.id === "prepare" && <p className="mt-2">The Shell can take one Reaction each turn, subject to that ability’s own frequency.</p>}</div></details>)}</div>
  </section>;
}
