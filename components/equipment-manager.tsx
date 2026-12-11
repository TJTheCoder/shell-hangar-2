"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { calculateShellStats, STRUCTURES, type Generation, type StructureId } from "@/lib/shell";

type Damage = { damageType: string | null; damage: string; unresolved: string | null };
type Range = { sourceType: string; feet: number | null; reachFeet: number | null; shape: string | null };
type Weapon = {
  id: string; name: string; weightClass: string; spCost: number; damage: Damage[];
  profiles: { name: string; damage: Damage[]; ranges: Range[]; tags: { id: string; val?: number }[] }[];
  ranges: Range[]; apBonus: number | null; complexityRating: number | null;
  complexityTarget: Record<string, number> | null; description: string; pendingMechanics: boolean; sourcePack: string;
};
type Equipped = { id: string; structure: StructureId; weapon_id: string; shell_weapon_catalog: { fantasy_name: string; weight_class: string; sp_cost: number } };

function rangeLabel(range: Range) {
  if (range.reachFeet) return `Reach ${range.reachFeet} ft.`;
  if (!range.feet) return null;
  if (range.shape === "Blast" || range.shape === "Burst") return `${range.feet} ft. ${range.shape.toLowerCase()}`;
  if (range.shape) return `${range.feet} ft. ${range.shape.toLowerCase()}`;
  return `Range ${range.feet} ft.`;
}
function damageLabel(damage: Damage[]) {
  return damage.map((part) => `${part.damage}${part.damageType ? ` ${part.damageType}` : ` (${part.unresolved ?? "type pending"})`}`).join(" + ") || "No damage listed";
}
function readableTag(tag: { id: string; val?: number }) {
  const label = tag.id.replace(/^tg_/, "").replaceAll("_", " ");
  if (tag.id === "tg_ap") return `AP +${tag.val ?? 1} to attack`;
  if (tag.id === "tg_limited") return `Limited ${tag.val ?? 1}; Complexity check required`;
  return `${label}${tag.val === undefined ? "" : ` ${tag.val}`} · conversion pending`;
}

export function EquipmentManager({ generation }: { generation: Generation }) {
  const stats = calculateShellStats(generation);
  const [catalog, setCatalog] = useState<Weapon[]>([]);
  const [items, setItems] = useState<Equipped[]>([]);
  const [selectedStructure, setSelectedStructure] = useState<StructureId>("left_arm");
  const [selectedWeapon, setSelectedWeapon] = useState("");
  const [query, setQuery] = useState("");
  const [weight, setWeight] = useState("All");
  const [damageType, setDamageType] = useState("All");
  const [spCost, setSpCost] = useState("All");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const [catalogResponse, equipmentResponse] = await Promise.all([fetch("/api/weapons"), fetch("/api/shell/equipment", { cache: "no-store" })]);
    if (!catalogResponse.ok || !equipmentResponse.ok) throw new Error("Equipment data could not be loaded.");
    const [weapons, equipped] = await Promise.all([catalogResponse.json(), equipmentResponse.json()]);
    setCatalog(weapons); setItems(equipped);
    if (!selectedWeapon && weapons.length) setSelectedWeapon(weapons[0].id);
  }, [selectedWeapon]);
  // Initial data arrives from fetch; state updates occur after that async request resolves.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void refresh().catch((e: unknown) => setStatus(e instanceof Error ? e.message : "Unable to load equipment.")); }, [refresh]);

  const availableDamageTypes = useMemo(() => [...new Set(catalog.flatMap((w) => w.damage.map((d) => d.damageType).filter((d): d is string => Boolean(d))))].sort(), [catalog]);
  const filtered = useMemo(() => catalog.filter((w) => w.name.toLowerCase().includes(query.toLowerCase()) && (weight === "All" || w.weightClass === weight) && (damageType === "All" || w.damage.some((d) => d.damageType === damageType)) && (spCost === "All" || w.spCost === Number(spCost))), [catalog, query, weight, damageType, spCost]);
  const selected = catalog.find((w) => w.id === selectedWeapon);
  const used = items.reduce((total, item) => total + item.shell_weapon_catalog.sp_cost, 0);
  const available = stats.systemPoints - used;

  async function mutate(body: Record<string, unknown>) {
    setBusy(true); setStatus("");
    try {
      const response = await fetch("/api/shell/equipment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error ?? "Equipment change failed.");
      await refresh(); setStatus("Equipment saved.");
    } catch (e) { setStatus(e instanceof Error ? e.message : "Equipment change failed."); }
    finally { setBusy(false); }
  }

  return <section className="mt-8 space-y-5" aria-labelledby="equipment-title">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm text-muted-foreground">STRUCTURES & EQUIPMENT</p><h2 id="equipment-title" className="text-xl font-semibold">Mount weapons</h2></div><p className={`rounded-lg px-3 py-2 text-sm font-semibold ${available < 0 ? "bg-destructive/10 text-destructive" : "bg-muted"}`}>System Points: {used} / {stats.systemPoints}{available < 0 ? ` · ${Math.abs(available)} over capacity` : ` · ${available} available`}</p></div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{STRUCTURES.map((structure) => {
      const mounted = structure.equipment ? items.filter((item) => item.structure === structure.id) : [];
      return <Card key={structure.id} className={`rounded-xl ${structure.equipment && selectedStructure === structure.id ? "ring-2 ring-primary" : ""}`}>
        <CardContent className="space-y-3 p-4"><div className="flex items-start justify-between gap-2"><div><h3 className="font-semibold">{structure.name}</h3><p className="text-xs text-muted-foreground">Appendage HP {stats.ahp}</p></div>{structure.equipment ? <Button type="button" size="sm" variant="outline" aria-pressed={selectedStructure === structure.id} onClick={() => setSelectedStructure(structure.id)}>Select</Button> : <span className="text-xs text-muted-foreground">No mounts</span>}</div>
          {mounted.map((item) => <div key={item.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 p-2"><span className="min-w-0 flex-1 text-sm font-medium">{item.shell_weapon_catalog.fantasy_name} <span className="text-muted-foreground">· {item.shell_weapon_catalog.sp_cost} SP</span></span><select aria-label={`Move ${item.shell_weapon_catalog.fantasy_name}`} className="max-w-28 rounded border bg-background px-2 py-1 text-xs" value={item.structure} onChange={(e) => void mutate({ action: "move", instanceId: item.id, structure: e.target.value })}>{STRUCTURES.filter((s) => s.equipment).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select><Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => void mutate({ action: "unequip", instanceId: item.id })}>Remove</Button></div>)}
          {!mounted.length && <p className="text-xs text-muted-foreground">{structure.equipment ? "No mounted weapons" : "Equipment cannot be mounted here."}</p>}
        </CardContent></Card>;
    })}</div>
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card className="rounded-xl"><CardContent className="space-y-3 p-4 sm:p-5"><h3 className="font-semibold">Converted weapon catalog <span className="text-sm font-normal text-muted-foreground">({catalog.length})</span></h3><Input aria-label="Search fantasy weapons" placeholder="Search fantasy weapon names" value={query} onChange={(e) => setQuery(e.target.value)} /><div className="grid grid-cols-2 gap-2"><select aria-label="Filter weight class" className="rounded-md border bg-background px-3 py-2 text-sm" value={weight} onChange={(e) => setWeight(e.target.value)}>{["All", "Light", "Medium", "Heavy", "Super"].map((v) => <option key={v}>{v}</option>)}</select><select aria-label="Filter damage type" className="rounded-md border bg-background px-3 py-2 text-sm" value={damageType} onChange={(e) => setDamageType(e.target.value)}><option>All damage</option>{availableDamageTypes.map((v) => <option key={v} value={v}>{v}</option>)}</select><select aria-label="Filter System Point cost" className="rounded-md border bg-background px-3 py-2 text-sm" value={spCost} onChange={(e) => setSpCost(e.target.value)}><option value="All">All SP costs</option>{[1, 2, 3, 5].map((v) => <option key={v} value={v}>{v} SP</option>)}</select></div><div className="max-h-72 space-y-1 overflow-auto" role="listbox" aria-label="Weapons">{filtered.map((weapon) => <button type="button" role="option" aria-selected={selectedWeapon === weapon.id} key={weapon.id} onClick={() => setSelectedWeapon(weapon.id)} className={`w-full rounded-lg px-3 py-2 text-left ${selectedWeapon === weapon.id ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}><span className="block text-sm font-medium">{weapon.name}</span><span className={`text-xs ${selectedWeapon === weapon.id ? "opacity-80" : "text-muted-foreground"}`}>{weapon.weightClass} · {weapon.spCost} SP</span></button>)}{!filtered.length && <p className="p-4 text-sm text-muted-foreground">No weapons match those filters.</p>}</div></CardContent></Card>
      <Card className="rounded-xl"><CardContent className="space-y-4 p-4 sm:p-5">{selected ? <><div><p className="text-xs tracking-wide text-muted-foreground">WEAPON DETAILS</p><h3 className="mt-1 text-lg font-semibold">{selected.name}</h3><p className="text-sm text-muted-foreground">{selected.weightClass} · {selected.spCost} SP</p></div><div className="space-y-2 text-sm">{selected.profiles.length > 1 ? <div><strong>Profiles:</strong>{selected.profiles.map((profile) => <p key={profile.name} className="mt-1">{profile.name}: {damageLabel(profile.damage)}{profile.ranges.length ? ` · ${[...new Set(profile.ranges.map(rangeLabel).filter(Boolean))].join(" · ")}` : ""}</p>)}</div> : <p><strong>Damage:</strong> {damageLabel(selected.damage)}</p>}<p><strong>Range:</strong> {[...new Set(selected.ranges.map(rangeLabel).filter(Boolean))].join(" · ") || "Not listed"}</p>{selected.apBonus !== null && <p><strong>Armor piercing:</strong> +{selected.apBonus} to attack</p>}{selected.complexityRating !== null && <p><strong>Complexity target:</strong> {(selected.complexityTarget?.[generation] ?? 2) <= 1 ? "Automatic success" : `${selected.complexityTarget?.[generation] ?? "—"}+ on d10`} (Gen {generation})</p>}<p><strong>Properties:</strong> {Array.from(new Map(selected.profiles.flatMap((p) => p.tags).map((tag) => [tag.id, tag])).values()).map(readableTag).join("; ") || "No tagged properties"}</p>{selected.pendingMechanics && <p className="rounded-md bg-muted p-2 text-xs text-muted-foreground">Additional source effects are preserved for review; unresolved tag and effect conversions are pending.</p>}<p className="text-muted-foreground">{selected.description}</p></div><div className="flex flex-wrap items-center gap-3"><label htmlFor="mount-to" className="text-sm">Mount on</label><select id="mount-to" className="rounded-md border bg-background px-3 py-2 text-sm" value={selectedStructure} onChange={(e) => setSelectedStructure(e.target.value as StructureId)}>{STRUCTURES.filter((s) => s.equipment).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select><Button disabled={busy || selected.spCost > available} onClick={() => void mutate({ action: "equip", weaponId: selected.id, structure: selectedStructure })}>Equip weapon</Button></div>{selected.spCost > available && <p className="text-xs text-destructive">Not enough available System Points for this weapon.</p>}</> : <p className="text-sm text-muted-foreground">Choose a weapon to inspect it.</p>}{status && <p role="status" className="text-sm text-muted-foreground">{status}</p>}</CardContent></Card>
    </div>
  </section>;
}
