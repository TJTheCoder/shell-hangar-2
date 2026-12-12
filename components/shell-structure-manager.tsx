"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { calculateShellStats, type Generation, STRUCTURES, type StructureId } from "@/lib/shell";
import { CONDITION_RULES, deriveShellStructure, type ConditionId, type StructureState } from "@/lib/structure";

type StateResponse = StructureState & { generation: Generation; updatedAt: string };
const FACE_GRID: Record<string, string> = {
  top: "col-start-2 row-start-1", left: "col-start-1 row-start-2", front: "col-start-2 row-start-2",
  right: "col-start-3 row-start-2", back: "col-start-4 row-start-2", bottom: "col-start-2 row-start-3",
};

export function ShellStructureManager({ generation }: { generation: Generation }) {
  const stats = calculateShellStats(generation);
  const [state, setState] = useState<StateResponse | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState<StructureId>("hull");
  const [incomingDamage, setIncomingDamage] = useState("10");
  const [areaFaces, setAreaFaces] = useState<string[]>(["front", "left", "right", "back", "bottom", "top"]);
  const [areaComponents, setAreaComponents] = useState<{ damageType: string; amount: string }[]>([{ damageType: "Fire", amount: "30" }]);
  const [temporaryHpValue, setTemporaryHpValue] = useState("0");
  const [condition, setCondition] = useState<ConditionId>("impaired");
  const [conditionDuration, setConditionDuration] = useState("Until removed");
  const [externalAssistance, setExternalAssistance] = useState(false);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/shell/structure-state", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Unable to load structural state.");
    setState(data);
    setTemporaryHpValue(String(data.temporaryHp));
  }, []);
  // Load persisted structural values after the component mounts.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void refresh().catch((error: unknown) => setStatus(error instanceof Error ? error.message : "Unable to load structural state.")); }, [refresh]);

  const derived = useMemo(() => state ? deriveShellStructure(state, stats) : null, [state, stats]);

  async function post(body: Record<string, unknown>, successMessage: string) {
    setBusy(true); setStatus("");
    try {
      const response = await fetch("/api/shell/structure-state", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Structural update failed.");
      await refresh(); setStatus(successMessage);
    } catch (error) { setStatus(error instanceof Error ? error.message : "Structural update failed."); }
    finally { setBusy(false); }
  }

  async function updateConditions(next: StateResponse["conditions"]) {
    await post({ action: "configure", conditions: next }, "Shell conditions saved.");
  }

  if (!state || !derived) return <section className="mt-8 text-sm text-muted-foreground" aria-label="Shell structure">{status || "Loading Shell integrity…"}</section>;

  const coreFaces = derived.faces.filter((face) => face.exposed === "core").map((face) => face.label);
  const currentStructure = (id: StructureId) => state.structures[id];
  const repairCost = (id: StructureId) => currentStructure(id).ahp <= 0 ? id === "core" ? 4 : 2 : 1;
  const requiresExternal = () => derived.unableToAct;
  const equippedRepairHelp = state.explosionEvents.some((event) => event.status === "pending_resolution") && state.structures.core.ahp <= 0;

  return <section className="mt-6 space-y-4" aria-labelledby="structure-title">
    <div><p className="eyebrow">Sheet</p><h2 id="structure-title" className="mt-1 text-xl font-semibold">Structure</h2></div>
    <div className="grid grid-cols-2 border-y border-border sm:grid-cols-4">
      <div className="py-2 pr-3"><p className="text-[11px] text-muted-foreground">Hull divisor</p><p className="font-semibold tabular-nums">÷ {derived.hullDamageDivisor}</p></div>
      <div className="py-2 pr-3"><p className="text-[11px] text-muted-foreground">Core</p><p className={`font-semibold ${derived.coreExposed ? "text-destructive" : ""}`}>{derived.coreDestroyed ? "Destroyed" : derived.coreExposed ? `Exposed · ${coreFaces.join(", ")}` : "Protected"}</p></div>
      <div className="py-2 pr-3"><p className="text-[11px] text-muted-foreground">Shell</p><p className="font-semibold">{derived.coreDestroyed ? "Shutdown" : "Operational"}</p></div>
      <div className="py-2"><p className="text-[11px] text-muted-foreground">Temporary HP</p><p className="font-semibold tabular-nums">{state.temporaryHp} shared</p></div>
    </div>

      <div><h3 className="mb-2 text-sm font-semibold">Exterior faces</h3><div className="grid grid-cols-4 grid-rows-3 gap-1.5 sm:max-w-4xl">
        {derived.faces.map((face) => {
          const hp = currentStructure(face.exposed);
          const isShared = derived.faces.filter((item) => item.exposed === face.exposed).length > 1;
          return <div key={face.id} className={`${FACE_GRID[face.id]} min-h-20 border p-2 ${face.exposed === "core" ? "border-destructive bg-destructive/10" : "bg-card"}`}>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{face.label}</p>
            <p className="mt-1 text-xs font-semibold">{STRUCTURES.find((item) => item.id === face.exposed)?.name}</p>
            <p className="text-[10px] tabular-nums text-muted-foreground">{hp.ahp}/{hp.maxAHP}{isShared ? " · shared" : ""}</p>
          </div>;
        })}</div><p className="mt-2 text-xs text-muted-foreground">Left and right are from the Shell’s perspective. Faces reference one structure AHP pool; repeated faces never create extra AHP.</p></div>

      <div className="divide-y divide-border border-y border-border">{STRUCTURES.map((structure) => {
        const item = currentStructure(structure.id);
        const destroyed = item.ahp <= 0;
        const faceNames = derived.faces.filter((face) => face.exposed === structure.id).map((face) => face.label);
        return <div key={structure.id} className={`flex flex-wrap items-center gap-x-4 gap-y-1 py-2 ${destroyed ? "text-destructive" : ""}`}>
          <strong className="w-24 text-sm">{structure.name}</strong>
          <span className="w-20 text-sm tabular-nums">{item.ahp}/{item.maxAHP} AHP</span>
          <span className="min-w-0 flex-1 text-xs text-muted-foreground">{destroyed ? "Destroyed" : faceNames.length ? faceNames.join(", ") : "No face"}{structure.id === "legs" ? ` · Walk ${derived.walkingSpeedFeet} ft.` : ""}{structure.id === "disk" ? ` · Sensors ${derived.sensorsFeet} ft.` : ""}</span>
          <Button size="sm" variant="outline" disabled={busy || state.spares < repairCost(structure.id) || (requiresExternal() && !externalAssistance)} title={requiresExternal() ? "An external repairer is required." : undefined} onClick={() => void post({ action: "repair", target: structure.id, externalAssistance }, `Repaired ${structure.name} to ${item.maxAHP} AHP.`)}>
            Repair · 2 AP · {repairCost(structure.id)} Spare{repairCost(structure.id) === 1 ? "" : "s"}
          </Button>
        </div>;
      })}</div>

      {requiresExternal() && <label className="flex items-center gap-2 py-2 text-xs text-muted-foreground"><input type="checkbox" checked={externalAssistance} onChange={(event) => setExternalAssistance(event.target.checked)} />External repairer available</label>}
      {equippedRepairHelp && <p className="border-l-2 border-primary px-3 py-2 text-xs text-muted-foreground">Core destruction triggered a death explosion. A Core repair resets its first-activation effect.</p>}

      <details className="border-b border-border py-2"><summary className="cursor-pointer text-sm font-semibold">Damage tools · {state.temporaryHp} temporary HP</summary><div className="space-y-3 py-3"><div className="grid gap-3 lg:grid-cols-2">
        <div className="space-y-2 rounded-lg border p-3"><h3 className="font-semibold">Apply structural damage</h3><p className="text-xs text-muted-foreground">Resolve order: temporary HP first, then Hull division or Core ×2, then AHP. Hull damage rounds down with no minimum.</p>
          <div className="flex flex-wrap gap-2"><label className="text-xs">Target<select className="ml-1 rounded border bg-background p-1" value={target} onChange={(event) => setTarget(event.target.value as StructureId)}>{STRUCTURES.filter((item) => item.id !== "core" || derived.coreExposed).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="text-xs">Incoming damage<input type="number" min={0} step={1} className="ml-1 w-20 rounded border bg-background p-1" value={incomingDamage} onChange={(event) => setIncomingDamage(event.target.value)} /></label><Button size="sm" disabled={busy || !Number.isInteger(Number(incomingDamage)) || Number(incomingDamage) < 0} onClick={() => void post({ action: "damage", target, incomingDamage: Number(incomingDamage) }, "Damage applied using the current face configuration.")}>Apply damage</Button></div>
        </div>
        <div className="space-y-2 rounded-lg border p-3"><h3 className="font-semibold">Shared temporary HP</h3><p className="text-xs text-muted-foreground">Replace the shared pool with a newly granted amount. Temporary HP does not stack; this control replaces the prior pool.</p><div className="flex gap-2"><input aria-label="Replacement temporary HP" type="number" min={0} step={1} className="w-24 rounded border bg-background p-1" value={temporaryHpValue} onChange={(event) => setTemporaryHpValue(event.target.value)} /><Button size="sm" disabled={busy || !Number.isInteger(Number(temporaryHpValue)) || Number(temporaryHpValue) < 0} onClick={() => void post({ action: "configure", temporaryHp: Number(temporaryHpValue) }, "Shared temporary HP replaced.")}>Replace pool</Button></div></div>
      </div>

      <div className="space-y-3 rounded-lg border p-3"><div><h3 className="font-semibold">Resolve area damage</h3><p className="text-xs text-muted-foreground">Make the Shell&apos;s single saving throw first. Enter each damage type after the save; temporary HP is absorbed once before the remainder is distributed.</p></div>
        <div className="grid gap-2 sm:grid-cols-3">{derived.faces.map((face) => <label key={face.id} className="flex items-center gap-2 rounded border p-2 text-sm"><input type="checkbox" checked={areaFaces.includes(face.id)} onChange={(event) => setAreaFaces((current) => event.target.checked ? [...current, face.id] : current.filter((item) => item !== face.id))} />{face.label} → {STRUCTURES.find((item) => item.id === face.exposed)?.name}</label>)}</div>
        {areaComponents.map((component, index) => <div key={index} className="flex flex-wrap items-end gap-2"><label className="text-xs">Damage type<select className="mt-1 block rounded border bg-background p-2" value={component.damageType} onChange={(event) => setAreaComponents((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, damageType: event.target.value } : row))}>{["Acid","Bludgeoning","Cold","Fire","Force","Lightning","Necrotic","Piercing","Poison","Psychic","Radiant","Slashing","Thunder"].map((type) => <option key={type}>{type}</option>)}</select></label><label className="text-xs">Post-save damage<input type="number" min={0} step={1} className="mt-1 block w-28 rounded border bg-background p-2" value={component.amount} onChange={(event) => setAreaComponents((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, amount: event.target.value } : row))} /></label>{areaComponents.length > 1 && <Button size="sm" variant="ghost" onClick={() => setAreaComponents((current) => current.filter((_, rowIndex) => rowIndex !== index))}>Remove</Button>}</div>)}
        <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => setAreaComponents((current) => [...current, { damageType: "Cold", amount: "0" }])}>Add damage type</Button><Button size="sm" disabled={busy || !areaFaces.length || areaComponents.some((row) => !Number.isInteger(Number(row.amount)) || Number(row.amount) < 0)} onClick={() => void post({ action: "area-damage", affectedFaces: areaFaces, components: areaComponents.map((row) => ({ damageType: row.damageType, amount: Number(row.amount) })) }, "Area damage distributed across the selected faces.")}>Apply area damage</Button></div>
      </div></div></details>

      <details className="border-b border-border py-2"><summary className="cursor-pointer text-sm font-semibold">Spares · {state.spares}/{state.maxSpares}</summary><div className="grid gap-3 py-3 lg:grid-cols-2">
        <div className="space-y-2"><h3 className="text-sm font-semibold">Repair costs · 2 AP</h3><p className="text-xs text-muted-foreground">Intact: 1 Spare · Destroyed structure: 2 Spares · Destroyed Core: 4 Spares. Repairs restore maximum AHP and attached equipment.</p></div>
        <div className="space-y-2"><h3 className="text-sm font-semibold">Core destruction</h3>{state.explosionEvents.length ? state.explosionEvents.map((event) => <div key={event.eventId} className="border-l-2 border-primary px-3 py-2 text-xs"><strong>Death explosion · {event.resolveWhen.replaceAll("_", " ")}</strong><p className="mt-1 text-muted-foreground">{event.convertedProfile.area} · {event.convertedProfile.damage} Force · DC {event.convertedProfile.dc} Dexterity save for half.</p><p className="mt-1 text-muted-foreground">This event is recorded once. Resolve its effect on nearby creatures at the table.</p></div>) : <p className="text-xs text-muted-foreground">No Core destruction event.</p>}</div>
      </div></details>

    <details className="border-b border-border py-2"><summary className="cursor-pointer text-sm font-semibold">Conditions · {state.conditions.length}</summary><div className="space-y-3 py-3"><p className="text-xs text-muted-foreground">Conditions apply to the whole Shell. Durations are recorded manually.</p>
      <div className="flex flex-wrap items-end gap-2"><label className="text-xs">Condition<select className="ml-1 rounded border bg-background p-2" value={condition} onChange={(event) => setCondition(event.target.value as ConditionId)}>{Object.entries(CONDITION_RULES).map(([id, rule]) => <option key={id} value={id}>{rule.label}</option>)}</select></label><label className="text-xs">Duration / expiration<input className="ml-1 rounded border bg-background p-2" maxLength={200} value={conditionDuration} onChange={(event) => setConditionDuration(event.target.value)} /></label><Button size="sm" disabled={busy || state.conditions.some((entry) => entry.id === condition)} onClick={() => void updateConditions([...state.conditions, { id: condition, duration: conditionDuration.trim() || "Until removed" }])}>Add condition</Button></div>
      <div className="grid gap-2 sm:grid-cols-2">{state.conditions.map((entry) => { const rule = CONDITION_RULES[entry.id]; return <div key={entry.id} className="flex items-start gap-2 rounded-lg bg-muted p-3"><div className="min-w-0 flex-1"><strong>{rule.label}</strong><p className="text-xs">{rule.description}</p>{"note" in rule && rule.note && <p className="text-xs text-muted-foreground">{rule.note}</p>}{entry.id === "suppressed" && <p className="text-xs text-amber-800">Special weapon profiles may need a classification decision; Repair is not in Suppressed’s permitted action list.</p>}<p className="text-xs text-muted-foreground">Duration: {entry.duration}</p></div><Button size="sm" variant="outline" disabled={busy} onClick={() => void updateConditions(state.conditions.filter((current) => current.id !== entry.id))}>Remove</Button></div>; })}{!state.conditions.length && <p className="text-sm text-muted-foreground">No active conditions.</p>}</div>
    </div></details>
    {status && <p role="status" className="text-sm text-muted-foreground">{status}</p>}
  </section>;
}
