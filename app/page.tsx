"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { Button } from "@/components/ui/button";
import { calculateShellStats, isGeneration, type Generation } from "@/lib/shell";

type Shell = { name: string; generation: Generation; updated_at: string };

export default function HangarPage() {
  const [shell, setShell] = useState<Shell | null>(null);
  const [usedSp, setUsedSp] = useState<number | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/shell", { cache: "no-store" }), fetch("/api/shell/equipment", { cache: "no-store" })]).then(async ([response, equipmentResponse]) => {
      const [data, equipment] = await Promise.all([response.json(), equipmentResponse.json()]);
      if (!response.ok || !equipmentResponse.ok) throw new Error(data.error ?? "Could not load the Shell.");
      if (active && isGeneration(data.generation)) { setShell(data); setUsedSp(equipment.reduce((sum: number, item: { shell_weapon_catalog?: { sp_cost?: number } }) => sum + (item.shell_weapon_catalog?.sp_cost ?? 0), 0)); }
    }).catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Could not load the Shell."); });
    return () => { active = false; };
  }, []);

  const stats = shell ? calculateShellStats(shell.generation) : null;
  return <div className="app-shell"><AppHeader /><main id="main-content" className="page-wrap max-w-5xl">
    <div className="mb-7 flex items-end justify-between gap-4"><h1 className="text-2xl font-semibold tracking-tight">Hangar</h1><Link href="/build"><Button size="sm" disabled={!shell}>Open build <ArrowRight size={15} /></Button></Link></div>
    <div className="overflow-hidden border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-4 py-3 sm:px-5">
        <div><p className="eyebrow">Shared Shell</p><h2 className="mt-1 text-base font-semibold">{shell?.name ?? (error ? "Unavailable" : "Loading…")}</h2></div>
      </div>
      {shell && stats ? <div className="grid gap-4 px-4 py-4 sm:grid-cols-[1fr_auto] sm:items-center sm:px-5">
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4"><div><span className="text-muted-foreground">Generation</span><p className="mt-0.5 font-medium">{shell.generation}</p></div><div><span className="text-muted-foreground">SP capacity</span><p className="mt-0.5 font-medium tabular-nums">{usedSp ?? "—"} / {stats.systemPoints}</p></div><div><span className="text-muted-foreground">Structure AHP</span><p className="mt-0.5 font-medium tabular-nums">{stats.ahp} each</p></div><div><span className="text-muted-foreground">Size</span><p className="mt-0.5 font-medium">Huge · 3×3×3</p></div></div>
        <Link href="/sheet" className="text-sm font-medium text-primary hover:underline">Open sheet <ArrowRight className="ml-1 inline" size={14} /></Link>
      </div> : !error ? <div className="flex items-center gap-2 px-5 py-8 text-sm text-muted-foreground"><LoaderCircle className="animate-spin" size={16} /> Loading Shell…</div> : <p role="alert" className="px-5 py-6 text-sm text-destructive">{error}</p>}
    </div>
    <p className="mt-3 text-xs text-muted-foreground">This hangar currently has one shared Shell. Changes are visible to everyone who opens it.</p>
  </main></div>;
}
