"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, LoaderCircle, Shell as ShellIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { EquipmentManager } from "@/components/equipment-manager";
import { calculateShellStats, GENERATIONS, isGeneration, type Generation, validateShellName } from "@/lib/shell";

const labels: Record<string, string> = {
  ahp: "Appendage HP", spares: "Spares", complexityBonus: "Complexity Bonus",
  attackBonus: "Attack Bonus", techAttackBonus: "Tech Attack Bonus", ac: "AC",
  savingThrow: "Saving Throw", sensors: "Sensors", saveDc: "Save DC",
  systemPoints: "System Points", speed: "Speed", size: "Size",
};
const signed = new Set(["complexityBonus", "attackBonus", "techAttackBonus", "savingThrow"]);

export default function Home() {
  const [name, setName] = useState("Unnamed Shell");
  const [generation, setGeneration] = useState<Generation>("W");
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const stats = useMemo(() => calculateShellStats(generation), [generation]);
  const displayStats = [
    ["ahp", stats.ahp], ["spares", stats.spares], ["complexityBonus", stats.complexityBonus],
    ["attackBonus", stats.attackBonus], ["techAttackBonus", stats.techAttackBonus],
    ["ac", stats.ac], ["savingThrow", stats.savingThrow], ["sensors", stats.sensors],
    ["saveDc", stats.saveDc], ["systemPoints", stats.systemPoints], ["speed", stats.speed], ["size", stats.size],
  ] as const;

  useEffect(() => {
    let active = true;
    fetch("/api/shell", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load the shared Shell.");
        if (active && validateShellName(data.name) && isGeneration(data.generation)) {
          setName(data.name); setGeneration(data.generation);
        }
      })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Could not load the shared Shell."); })
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);

  async function save() {
    if (!validateShellName(name)) { setError("Name must contain 1–100 characters."); return; }
    setSaving(true); setSaved(false); setError("");
    try {
      const response = await fetch("/api/shell", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name.trim(), generation }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save the shared Shell.");
      setName(data.name); setGeneration(data.generation); setSaved(true);
      window.setTimeout(() => setSaved(false), 2200);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save the shared Shell."); }
    finally { setSaving(false); }
  }

  return <main className="min-h-screen px-4 py-10 sm:px-8 sm:py-16">
    <div className="mx-auto max-w-5xl">
      <header className="mb-10 flex items-center gap-3">
        <div className="grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground"><ShellIcon aria-hidden="true" /></div>
        <div><p className="text-sm text-muted-foreground">SHELL HANGAR</p><h1 className="text-2xl font-semibold tracking-tight">Shell creator</h1></div>
      </header>
      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <Card className="h-fit rounded-2xl shadow-sm"><CardContent className="space-y-8 p-6 sm:p-8">
          <div><label htmlFor="shell-name" className="mb-2 block text-sm font-medium">Shell name</label><Input id="shell-name" maxLength={100} value={name} onChange={e => { setName(e.target.value); setSaved(false); }} onKeyDown={e => { if (e.key === "Enter") void save(); }} placeholder="Unnamed Shell" /></div>
          <fieldset><legend className="mb-3 text-sm font-medium">Generation</legend><div className="grid grid-cols-4 gap-2" role="group" aria-label="Select generation">{GENERATIONS.map(option => <Button key={option} type="button" variant={generation === option ? "default" : "outline"} aria-pressed={generation === option} onClick={() => { setGeneration(option); setSaved(false); }} className="h-12">{option}</Button>)}</div></fieldset>
          <div className="space-y-3"><Button className="w-full" onClick={() => void save()} disabled={!loaded || saving}>{saving ? <><LoaderCircle className="animate-spin" /> Saving…</> : saved ? <><Check /> Saved</> : "Save shared Shell"}</Button><p className="text-center text-xs text-muted-foreground">Changes are shared with everyone using this hangar.</p>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}</div>
        </CardContent></Card>
        <Card className="overflow-hidden rounded-2xl shadow-sm"><div className="border-b bg-muted/40 px-6 py-5 sm:px-8"><p className="text-sm text-muted-foreground">CURRENT BUILD</p><h2 className="mt-1 text-xl font-semibold">{name.trim() || "Unnamed Shell"}</h2><p className="mt-1 text-sm text-muted-foreground">Generation {generation}</p></div><CardContent className="p-6 sm:p-8"><div className="grid grid-cols-2 gap-x-8">{displayStats.map(([key, value]) => <div key={key} className="flex items-center justify-between gap-3 border-b py-3"><span className="text-sm text-muted-foreground">{labels[key]}</span><span className="font-medium tabular-nums">{signed.has(key) ? `+${value}` : value}</span></div>)}</div><div className="mt-6 rounded-xl bg-muted/50 p-4"><h3 className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground">HASE</h3><div className="grid grid-cols-4 gap-2">{([['Hull', stats.hase.hull], ['Agility', stats.hase.agility], ['Systems', stats.hase.systems], ['Engineering', stats.hase.engineering]] as const).map(([key, value]) => <div key={key} className="rounded-lg bg-background p-3 text-center"><p className="text-xs text-muted-foreground">{key}</p><p className="mt-1 font-semibold">+{value}</p></div>)}</div></div></CardContent></Card>
      </div>
      <EquipmentManager generation={generation} />
      <footer className="mt-10 text-center text-xs text-muted-foreground">A shared workshop for building better Shells.</footer>
    </div>
  </main>;
}
