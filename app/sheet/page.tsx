"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Printer } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { GossamerVeilManager } from "@/components/gossamer-veil-manager";
import { ShellStructureManager } from "@/components/shell-structure-manager";
import { UniversalActionReference } from "@/components/universal-action-reference";
import { Button } from "@/components/ui/button";
import { calculateShellStats, isGeneration, type Generation } from "@/lib/shell";

type Equipped = { id: string; structure: string; shell_weapon_catalog: { fantasy_name: string; weight_class: string; sp_cost: number } };

export default function SheetPage() {
  const [shell, setShell] = useState<{ name: string; generation: Generation } | null>(null);
  const [equipment, setEquipment] = useState<Equipped[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/shell", { cache: "no-store" }), fetch("/api/shell/equipment", { cache: "no-store" })]).then(async ([a, b]) => {
      const [s, e] = await Promise.all([a.json(), b.json()]); if (!a.ok || !b.ok) throw new Error("Unable to load Shell sheet.");
      if (active && isGeneration(s.generation)) { setShell({ name: s.name, generation: s.generation }); setEquipment(e); }
    }).catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Unable to load Shell sheet."); });
    return () => { active = false; };
  }, []);
  const stats = useMemo(() => shell ? calculateShellStats(shell.generation) : null, [shell]);
  const used = equipment.reduce((sum, item) => sum + item.shell_weapon_catalog.sp_cost, 0);
  return <div className="app-shell"><AppHeader /><main id="main-content" className="page-wrap max-w-6xl sheet-page">
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Field sheet · Generation {shell?.generation ?? "—"}</p><h1 className="mt-1 text-2xl font-semibold">{shell?.name ?? (error || "Loading…")}</h1></div><div className="flex items-center gap-2 screen-only"><Link href="/build"><Button variant="outline" size="sm">Edit build</Button></Link><Button variant="outline" size="sm" onClick={() => window.print()}><Printer size={14} /> Print</Button></div></div>
    {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
    {shell && stats && <><section className="border-y border-border"><div className="stat-grid">{[["AC", stats.ac], ["AHP each", stats.ahp], ["Attack", `+${stats.attackBonus}`], ["Tech", `+${stats.techAttackBonus}`], ["Save", `+${stats.savingThrow}`], ["Save DC", stats.saveDc], ["Speed", `${stats.walkingSpeedFeet} ft.`], ["Sensors", stats.sensors], ["SP", `${used} / ${stats.systemPoints}`], ["Spares", stats.spares]].map(([label, value]) => <div className="stat-cell" key={label}><span className="text-xs text-muted-foreground">{label}</span><strong className="text-sm tabular-nums">{value}</strong></div>)}</div></section>
      <section className="mt-6"><h2 className="section-rule mb-3 text-sm font-semibold">Weapons</h2>{equipment.length ? <div className="divide-y divide-border border-y border-border">{equipment.map((item) => <div key={item.id} className="grid grid-cols-[1fr_auto] gap-3 py-2 text-sm sm:grid-cols-[1fr_120px_70px]"><span className="font-medium">{item.shell_weapon_catalog.fantasy_name}</span><span className="text-xs text-muted-foreground">{item.structure.replaceAll("_", " ")}</span><span className="text-right text-xs tabular-nums text-muted-foreground">{item.shell_weapon_catalog.sp_cost} SP</span></div>)}</div> : <p className="py-3 text-sm text-muted-foreground">No weapons installed.</p>}</section>
      <div className="mt-5"><ShellStructureManager generation={shell.generation} /></div>
      <details className="mt-5 border-y border-border"><summary className="cursor-pointer py-3 text-sm font-semibold">Gossamer Veil</summary><div className="pb-4"><GossamerVeilManager generation={shell.generation} /></div></details>
      <details className="mt-2 border-b border-border"><summary className="cursor-pointer py-3 text-sm font-semibold">Universal actions</summary><div className="pb-4"><UniversalActionReference /></div></details>
    </>}
  </main></div>;
}
