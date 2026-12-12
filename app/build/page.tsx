"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, LoaderCircle, TriangleAlert } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { EquipmentManager } from "@/components/equipment-manager";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { calculateShellStats, GENERATIONS, isGeneration, validateShellName, type Generation } from "@/lib/shell";

type Tab = "overview" | "weapons" | "systems" | "frame-specs" | "core-system";
const tabs: { id: Tab; label: string }[] = [{ id: "overview", label: "Overview" }, { id: "weapons", label: "Weapons" }, { id: "systems", label: "Systems" }, { id: "frame-specs", label: "Frame Specs" }, { id: "core-system", label: "Core System" }];

function BuildWorkspace() {
  const search = useSearchParams();
  const router = useRouter();
  const initialTab = tabs.some((tab) => tab.id === search.get("tab")) ? search.get("tab") as Tab : "overview";
  const tab = initialTab;
  const [name, setName] = useState("Unnamed Shell");
  const [generation, setGeneration] = useState<Generation>("W");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(true);
  const [error, setError] = useState("");
  const [usedSp, setUsedSp] = useState<number | null>(null);
  const stats = useMemo(() => calculateShellStats(generation), [generation]);

  useEffect(() => {
    let active = true;
    fetch("/api/shell", { cache: "no-store" }).then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.error ?? "Unable to load Shell."); if (active && isGeneration(d.generation)) { setName(d.name); setGeneration(d.generation); } }).catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : "Unable to load Shell."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const refreshSp = useCallback(async () => {
    try { const r = await fetch("/api/shell/equipment", { cache: "no-store" }); const items = await r.json(); if (r.ok) setUsedSp(items.reduce((sum: number, item: { shell_weapon_catalog?: { sp_cost?: number } }) => sum + (item.shell_weapon_catalog?.sp_cost ?? 0), 0)); } catch { setUsedSp(null); }
  }, []);
  // Initial SP data is fetched after mount and then refreshed on equipment changes.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void refreshSp(); window.addEventListener("shell-equipment-changed", refreshSp); return () => window.removeEventListener("shell-equipment-changed", refreshSp); }, [refreshSp]);

  function selectTab(next: Tab) {
    router.push(next === "overview" ? "/build" : `/build?tab=${next}`, { scroll: false });
  }
  async function saveIdentity(nextName = name, nextGeneration = generation) {
    if (!validateShellName(nextName)) { setError("Enter a name between 1 and 100 characters."); return; }
    setSaving(true); setError("");
    try { const r = await fetch("/api/shell", { method: "PATCH", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: nextName.trim(), generation: nextGeneration }) }); const d = await r.json(); if (!r.ok) throw new Error(d.error ?? "Unable to save Shell."); setName(d.name); setGeneration(d.generation); setSaved(true); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to save Shell."); }
    finally { setSaving(false); }
  }

  const values = [["AC", stats.ac], ["AHP / structure", stats.ahp], ["Attack", `+${stats.attackBonus}`], ["Tech attack", `+${stats.techAttackBonus}`], ["Save", `+${stats.savingThrow}`], ["Save DC", stats.saveDc], ["Speed", `${stats.walkingSpeedFeet} ft.`], ["Sensors", stats.sensors], ["Spares", stats.spares], ["Complexity", `+${stats.complexityBonus}`]];
  return <div className="app-shell"><AppHeader /><main id="main-content" className="page-wrap">
    <div className="workspace-head">
      <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-x-3 gap-y-1"><Input aria-label="Shell name" className="h-auto max-w-sm border-0 bg-transparent px-0 py-0 text-xl font-semibold shadow-none focus-visible:ring-1" maxLength={100} value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} onBlur={() => { if (name.trim() && !saved) void saveIdentity(); }} />{!saved && <span className="text-xs text-primary">Unsaved</span>}{saved && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Check size={13} /> Saved</span>}</div><p className="mt-1 text-xs text-muted-foreground">Build workspace · Shared Shell</p></div>
      <div className="flex items-center gap-3"><label className="text-xs text-muted-foreground">Generation<select aria-label="Generation" className="ml-2 h-9 rounded border border-input bg-card px-2 text-sm text-foreground" value={generation} onChange={(e) => { const next = e.target.value as Generation; setGeneration(next); setSaved(false); void saveIdentity(name, next); }} disabled={loading || saving}>{GENERATIONS.map((g) => <option key={g}>{g}</option>)}</select></label><Button size="sm" disabled={loading || saving || saved} onClick={() => void saveIdentity()}>{saving ? <LoaderCircle size={15} className="animate-spin" /> : "Save"}</Button></div>
    </div>
    <div className="sticky top-12 z-30 -mx-4 border-y border-border bg-background/95 px-4 backdrop-blur-sm sm:top-14 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <div className="flex min-h-12 items-center justify-between gap-2"><nav className="flex min-w-0 gap-1 overflow-x-auto" aria-label="Build sections">{tabs.map((item) => <button key={item.id} type="button" onClick={() => selectTab(item.id)} aria-current={tab === item.id ? "page" : undefined} className={`whitespace-nowrap border-b-2 px-3 py-3 text-xs font-medium ${tab === item.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>{item.label}</button>)}</nav><div className="shrink-0 text-right"><span className="text-xs font-semibold tabular-nums">SP {usedSp === null ? "—" : `${usedSp} / ${stats.systemPoints}`}</span><span className="ml-1 hidden text-[11px] text-muted-foreground md:inline">{usedSp !== null ? `${stats.systemPoints - usedSp} left` : ""}</span></div></div>
    </div>
    {error && <p role="alert" className="mt-4 flex items-center gap-2 text-sm text-destructive"><TriangleAlert size={15} />{error}</p>}
    {loading ? <p className="py-12 text-sm text-muted-foreground">Loading build…</p> : tab === "overview" ? <section className="mx-auto max-w-5xl py-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><p className="eyebrow">Generation {generation}</p><h1 className="mt-1 text-2xl font-semibold">Build overview</h1></div></div>
      <section className="border-y border-border" aria-label="Shell statistics"><div className="stat-grid">{values.map(([label, value]) => <div key={label} className="stat-cell"><span className="text-xs text-muted-foreground">{label}</span><span className="text-sm font-semibold tabular-nums">{value}</span></div>)}</div></section>
      <section className="mt-6 grid gap-8 md:grid-cols-[1fr_1.4fr]"><div><h2 className="section-rule text-sm font-semibold">Attributes</h2><dl className="mt-2 grid grid-cols-2 gap-x-5">{Object.entries(stats.hase).map(([key, value]) => <div key={key} className="stat-cell"><dt className="text-sm capitalize text-muted-foreground">{key}</dt><dd className="font-semibold tabular-nums">+{value}</dd></div>)}</dl></div><div><h2 className="section-rule text-sm font-semibold">Loadout</h2><p className="mt-3 text-sm text-muted-foreground">Weapons, installed structures, selected Frame Specs, and Core System.</p><div className="mt-3 flex flex-wrap gap-2">{tabs.slice(1).map((item) => <button key={item.id} className="border border-border px-3 py-2 text-xs hover:border-primary hover:text-primary" onClick={() => selectTab(item.id)}>{item.label}</button>)}</div></div></section>
    </section> : tab === "weapons" ? <div className="py-4"><EquipmentManager generation={generation} /></div> : <section className="mx-auto max-w-3xl py-16 text-center"><p className="eyebrow">{tabs.find((item) => item.id === tab)?.label}</p><h1 className="mt-2 text-xl font-semibold">Not available yet</h1><p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted-foreground">This equipment selection is not available in the current Shell Hangar release.</p></section>}
  </main></div>;
}

export default function BuildPage() {
  return <Suspense fallback={<div className="app-shell"><AppHeader /><main className="page-wrap text-sm text-muted-foreground">Loading build…</main></div>}><BuildWorkspace /></Suspense>;
}
