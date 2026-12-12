"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { calculateShellStats, type Generation, type StructureId } from "@/lib/shell";
import { GOSSAMER_DAMAGE_TYPES, type GossamerDamageType, type GossamerVeilState } from "@/lib/gossamer-veil";
import type { ConditionId, ConditionInstance, StructureRecord } from "@/lib/structure";

type SharedState = { structures: Record<StructureId, StructureRecord>; temporaryHp: number; conditions: ConditionInstance[]; gossamerVeil: GossamerVeilState | null };
type DamageRow = { damageType: GossamerDamageType; amount: string };

export function GossamerVeilManager({ generation }: { generation: Generation }) {
  const stats = calculateShellStats(generation);
  const [state, setState] = useState<SharedState | null>(null);
  const [targetId, setTargetId] = useState("");
  const [targetDistance, setTargetDistance] = useState("0");
  const [saveSucceeded, setSaveSucceeded] = useState(false);
  const [sourceActorId, setSourceActorId] = useState("");
  const [affected, setAffected] = useState<"shell" | "bound-target">("bound-target");
  const [components, setComponents] = useState<DamageRow[]>([{ damageType: "Force", amount: "10" }]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/shell/structure-state", { cache: "no-store" });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "Unable to load Gossamer Veil state.");
    setState({ structures: body.structures, temporaryHp: body.temporaryHp, conditions: body.conditions, gossamerVeil: body.gossamerVeil ?? null });
    if (body.gossamerVeil?.targetDistanceFeet !== null && body.gossamerVeil?.targetDistanceFeet !== undefined) setTargetDistance(String(body.gossamerVeil.targetDistanceFeet));
  }, []);
  // Data is loaded asynchronously after mount.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void refresh().catch((error: unknown) => setStatus(error instanceof Error ? error.message : "Unable to load Gossamer Veil.")); }, [refresh]);

  async function post(body: Record<string, unknown>, done: string) {
    setBusy(true); setStatus("");
    try {
      const response = await fetch("/api/shell/gossamer-veil", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Gossamer Veil update failed.");
      await refresh(); setStatus(result.message ?? done);
    } catch (error) { setStatus(error instanceof Error ? error.message : "Gossamer Veil update failed."); }
    finally { setBusy(false); }
  }

  if (!state) return <section className="mt-8" aria-label="Gossamer Veil"><Card className="rounded-xl"><CardContent className="p-4 text-sm">{status || "Loading Gossamer Veil…"}</CardContent></Card></section>;
  const veil = state.gossamerVeil;
  const diskHP = state.structures.disk;
  const suppressed = state.conditions.some((condition) => condition.id === "suppressed" as ConditionId);
  const sensors = diskHP.ahp > 0 && state.structures.core.ahp > 0 ? stats.sensorsFeet : 0;
  const damageRowsValid = components.length > 0 && components.every((component) => Number.isInteger(Number(component.amount)) && Number(component.amount) >= 0);

  return <section className="mt-8 space-y-4" aria-labelledby="gossamer-title">
    <div><p className="text-sm text-muted-foreground">INNATE DISK ABILITY · 0 SP</p><h2 id="gossamer-title" className="text-xl font-semibold">Gossamer Veil</h2></div>
    <Card className="rounded-xl"><CardContent className="space-y-4 p-4 sm:p-5">
      <p className="text-sm text-muted-foreground">Activation 2 AP · Range: Sensors ({sensors} ft.) · Charisma save vs. Shell Save DC {stats.saveDc} · one target · until dismissed or Disk destruction. Record the target’s save outcome; this panel does not roll against another creature.</p>
      {suppressed && <p className="rounded bg-amber-50 p-2 text-xs text-amber-900">Suppressed prevents activation and voluntary dismissal, because dismissal is a Free Action outside Suppressed’s permitted list.</p>}
      {diskHP.ahp <= 0 && <p className="rounded bg-destructive/10 p-2 text-sm text-destructive">Disk destroyed: Gossamer Veil cannot activate and any active Veil has ended.</p>}
      {!veil ? <div className="flex flex-wrap items-end gap-2 rounded-lg border p-3">
        <label className="text-xs">Target identifier<input className="mt-1 block rounded border bg-background p-2" maxLength={120} value={targetId} onChange={(event) => setTargetId(event.target.value)} placeholder="Creature or participant ID" /></label>
        <label className="text-xs">Current distance (ft.)<input className="mt-1 block w-28 rounded border bg-background p-2" type="number" min={0} value={targetDistance} onChange={(event) => setTargetDistance(event.target.value)} /></label>
        <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={saveSucceeded} onChange={(event) => setSaveSucceeded(event.target.checked)} />Target succeeded on Charisma save</label>
        <Button disabled={busy || diskHP.ahp <= 0 || suppressed || !targetId.trim() || !Number.isInteger(Number(targetDistance))} onClick={() => void post({ action: "activate", targetId, targetDistanceFeet: Number(targetDistance), saveSucceeded }, "Gossamer Veil activation resolved.")}>Resolve activation</Button>
      </div> : <div className="space-y-3 rounded-lg border p-3">
        <div className="flex flex-wrap items-start justify-between gap-2"><div><strong>Active · bound to {veil.targetId}</strong><p className="text-xs text-muted-foreground">Source Shell {veil.sourceShellId} · Sensors radius {veil.sensorRadiusFeet} ft. · bound target distance {veil.targetDistanceFeet ?? "not recorded"} ft. · activated {new Date(veil.activatedAt).toLocaleString()}</p></div><Button variant="outline" size="sm" disabled={busy || suppressed} title={suppressed ? "Suppressed prevents Free Actions." : undefined} onClick={() => void post({ action: "dismiss" }, "Gossamer Veil dismissed as a Free Action.")}>Dismiss · Free Action</Button></div>
        <div className="flex flex-wrap items-end gap-2"><label className="text-xs">Update bound target distance<input className="mt-1 block w-28 rounded border bg-background p-2" type="number" min={0} value={targetDistance} onChange={(event) => setTargetDistance(event.target.value)} /></label><Button size="sm" variant="outline" disabled={busy || !Number.isInteger(Number(targetDistance))} onClick={() => void post({ action: "distance", targetDistanceFeet: Number(targetDistance) }, "Target remains within Sensors radius.")}>Check movement</Button><span className="max-w-xl text-xs text-muted-foreground">Distance is manually recorded; there is no map or forced-movement simulator. An out-of-range position is rejected.</span></div>
        <div className="space-y-2 rounded-lg bg-muted/40 p-3"><h3 className="font-semibold">Resolve damage to Veil</h3><p className="text-xs text-muted-foreground">Enter already-rolled incoming damage components. The Veil modifies each component independently, then shared temporary HP absorbs transferred damage, then the Disk takes the remainder. The attack cannot damage either participant directly.</p>
          {components.map((component, index) => <div key={index} className="flex flex-wrap items-center gap-2"><label className="text-xs">Type<select className="ml-1 rounded border bg-background p-1" value={component.damageType} onChange={(event) => setComponents((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, damageType: event.target.value as GossamerDamageType } : row))}>{GOSSAMER_DAMAGE_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label><label className="text-xs">Rolled<input className="ml-1 w-20 rounded border bg-background p-1" type="number" min={0} value={component.amount} onChange={(event) => setComponents((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, amount: event.target.value } : row))} /></label>{components.length > 1 && <Button size="sm" variant="ghost" onClick={() => setComponents((current) => current.filter((_, rowIndex) => rowIndex !== index))}>Remove</Button>}</div>)}
          <Button size="sm" variant="outline" onClick={() => setComponents((current) => [...current, { damageType: "Fire", amount: "0" }])}>Add component</Button>
          <div className="flex flex-wrap items-end gap-2 border-t pt-2"><label className="text-xs">Attacker / source ID<input className="mt-1 block rounded border bg-background p-2" maxLength={120} value={sourceActorId} onChange={(event) => setSourceActorId(event.target.value)} /></label><label className="text-xs">Participant attacked<select className="mt-1 block rounded border bg-background p-2" value={affected} onChange={(event) => setAffected(event.target.value as "shell" | "bound-target")}><option value="shell">This Shell</option><option value="bound-target">Bound target</option></select></label><Button disabled={busy || !damageRowsValid || !sourceActorId.trim()} onClick={() => void post({ action: "damage", sourceActorId, targetParticipantId: affected === "shell" ? "shell:1" : veil.targetId, components: components.map((component) => ({ damageType: component.damageType, amount: Number(component.amount) })) }, "Damage passed through Gossamer Veil.")}>Apply to Veil</Button></div>
        </div>
      </div>}
      <div className="grid gap-3 sm:grid-cols-3"><div className="rounded bg-muted p-3"><p className="text-xs text-muted-foreground">Disk AHP</p><strong>{diskHP.ahp}/{diskHP.maxAHP}</strong></div><div className="rounded bg-muted p-3"><p className="text-xs text-muted-foreground">Shared temporary HP</p><strong>{state.temporaryHp}</strong></div><div className="rounded bg-muted p-3"><p className="text-xs text-muted-foreground">Isolation</p><strong>Only Shell ↔ bound target</strong></div></div>
      <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground"><li>A creature cannot participate in multiple Veils. Both participants can affect each other; outside attacks and effects cannot interact with them, and either participant can attack their own occupied space to damage the Veil.</li><li>Bludgeoning, Piercing, Poison, and Slashing are negated. Force passes unchanged. Each other supported damage type is halved and rounded down before summing.</li><li>Disk or Core destruction ends the Veil immediately. Repairing either does not reactivate it. Environmental damage resolves normally against the participant and does not damage the Veil.</li><li>For an external area effect that affects either or both participants, submit the Veil damage once for that effect. Range-constrained movement and teleportation must be rejected if they would put the target outside the Shell&apos;s Sensors radius; the UI records distance but has no map to calculate it.</li></ul>
    </CardContent></Card>
    {status && <p role="status" className="text-sm text-muted-foreground">{status}</p>}
  </section>;
}
