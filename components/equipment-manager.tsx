"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { calculateShellStats, STRUCTURES, type Generation, type StructureId } from "@/lib/shell";
import type { StructureRecord } from "@/lib/structure";

type Damage = { damageType: string | null; damage: string; unresolved: string | null; damageTypeChoices?: string[] };
type Range = { sourceType: string; feet: number | null; reachFeet: number | null; shape: string | null };
type WeaponProfile = { name: string; damage: Damage[]; ranges: Range[]; tags: { id: string; val?: number; unit?: string }[]; attackRollModifier: number; attackAdvantage: boolean; attackDisadvantage: boolean; savingThrow: { ability: string; dc: string; success: string } | null; thrownRangeFeet: number | null; effects: string[]; effectReviewRequired: boolean; instability: { value: number; trigger: string; selfDamage: string; target: string } | null; graze: number | null; savage: { rerollOn: number; selfDamage: string; target: string; selfDamageCanTriggerSavage: boolean } | null; failing: boolean; specialMechanicsPending: boolean; conditionReviewFlags?: string[]; actionReviewFlags?: string[]; conversionReviewFlags?: string[] };
type Weapon = { id: string; name: string; weightClass: string; spCost: number; damage: Damage[]; profiles: WeaponProfile[]; ranges: Range[]; complexity: number | null; complexityReviewRequired: boolean; description: string; pendingMechanics: boolean };
type Equipped = { id: string; structure: StructureId; weapon_id: string; shell_weapon_catalog: { fantasy_name: string; weight_class: string; sp_cost: number } };
const classes = ["All classes", "Light", "Medium", "Heavy", "Super"];
const tooltip: Record<string, string> = { tg_arcing: "May change direction once. Total trajectory cannot exceed range or pass through solid obstacles.", tg_homing: "May change direction any number of times. Total trajectory cannot exceed range or pass through solid obstacles.", tg_siege: "Fire before moving; cannot fire while an enemy is within melee reach.", tg_unique: "A Shell can install one copy.", tg_thrown: "Recover the weapon after throwing it.", tg_knockback: "Pushes the target by the listed distance." };
const keywordHelp: Record<string, string> = {
  Omni: "Choose a standard D&D damage type except Force. This does not advance a damage wheel.",
  Instability: "On its listed trigger, deal the stated d4 Force damage to the mounted structure.",
  Failing: "Applies when the attached structure is at or below half its maximum AHP.",
  Graze: "Minimum damage is twice this value, including on a miss or successful save.",
  Savage: "Reroll attack damage dice showing 1; each reroll deals 1d4 Force damage to the mounted structure.",
};
const omniTypes = ["Acid", "Bludgeoning", "Cold", "Fire", "Lightning", "Necrotic", "Piercing", "Poison", "Psychic", "Radiant", "Slashing", "Thunder"];

function rangeLabel(range: Range) { if (range.reachFeet) return `Reach ${range.reachFeet} ft.`; if (!range.feet) return null; return `${range.feet} ft.${range.shape ? ` ${range.shape.toLowerCase()}` : ""}`; }
function tagName(id: string) { return ({ tg_arcing: "Arcing", tg_homing: "Homing", tg_siege: "Siege", tg_unique: "Unique", tg_thrown: "Thrown", tg_knockback: "Knockback" } as Record<string, string>)[id] ?? id.replace(/^tg_/, "").replaceAll("_", " "); }

export function EquipmentManager({ generation }: { generation: Generation }) {
  const stats = calculateShellStats(generation);
  const [catalog, setCatalog] = useState<Weapon[]>([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [items, setItems] = useState<Equipped[]>([]);
  const [structureHp, setStructureHp] = useState<Record<StructureId, StructureRecord> | null>(null);
  const [selectedStructure, setSelectedStructure] = useState<StructureId>("left_arm");
  const [selectedWeapon, setSelectedWeapon] = useState("");
  const [query, setQuery] = useState("");
  const [weight, setWeight] = useState("All classes");
  const [damageType, setDamageType] = useState("All types");
  const [spCost, setSpCost] = useState("All SP");
  const [sort, setSort] = useState("Name");
  const [omniChoices, setOmniChoices] = useState<Record<string, string>>({});
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");

  const refresh = useCallback(async () => {
    const [a, b, c] = await Promise.all([fetch("/api/weapons", { cache: "no-store" }), fetch("/api/shell/equipment", { cache: "no-store" }), fetch("/api/shell/structure-state", { cache: "no-store" })]);
    if (!a.ok || !b.ok || !c.ok) throw new Error("Equipment could not be loaded. Try again.");
    const [weapons, equipped, state] = await Promise.all([a.json(), b.json(), c.json()]);
    setCatalog(weapons); setItems(equipped); setStructureHp(state.structures); setCatalogLoaded(true); setLoadError("");
    if (!selectedWeapon && weapons.length) setSelectedWeapon(weapons[0].id);
  }, [selectedWeapon]);
  // Catalog and mounted equipment are loaded asynchronously after mount.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void refresh().catch((e: unknown) => setLoadError(e instanceof Error ? e.message : "Equipment could not be loaded.")); }, [refresh]);

  const types = useMemo(() => [...new Set(catalog.flatMap((weapon) => weapon.damage.map((part) => part.damageType).filter((type): type is string => Boolean(type))))].sort(), [catalog]);
  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    const result = catalog.filter((weapon) => {
      const profiles = weapon.profiles ?? [];
      const searchable = [weapon.name, weapon.description, ...weapon.damage.map((part) => part.damageType ?? ""), ...profiles.flatMap((profile) => [...profile.tags.map((tag) => tagName(tag.id)), ...profile.effects])].join(" ").toLowerCase();
      return (!q || searchable.includes(q)) && (weight === "All classes" || weapon.weightClass === weight) && (damageType === "All types" || weapon.damage.some((part) => part.damageType === damageType)) && (spCost === "All SP" || weapon.spCost === Number(spCost));
    });
    return result.sort((a, b) => sort === "SP" ? a.spCost - b.spCost || a.name.localeCompare(b.name) : sort === "Class" ? a.weightClass.localeCompare(b.weightClass) || a.name.localeCompare(b.name) : a.name.localeCompare(b.name));
  }, [catalog, query, weight, damageType, spCost, sort]);
  const selected = catalog.find((weapon) => weapon.id === selectedWeapon);
  const used = items.reduce((sum, item) => sum + item.shell_weapon_catalog.sp_cost, 0);
  const remaining = stats.systemPoints - used;
  const currentHP = (structure: StructureId) => structureHp?.[structure]?.ahp ?? stats.ahp;
  const maxHP = (structure: StructureId) => structureHp?.[structure]?.maxAHP ?? stats.ahp;
  const destroyed = (structure: StructureId) => currentHP(structure) <= 0;

  async function mutate(body: Record<string, unknown>) {
    setBusy(true); setStatus("");
    try { const response = await fetch("/api/shell/equipment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); const data = await response.json(); if (!response.ok) throw new Error(data.error ?? "Equipment change failed."); await refresh(); window.dispatchEvent(new Event("shell-equipment-changed")); setStatus("Loadout saved."); }
    catch (e) { setStatus(e instanceof Error ? e.message : "Equipment change failed."); }
    finally { setBusy(false); }
  }

  function damage(profile: WeaponProfile) {
    return profile.damage.map((part, i) => part.damageType === "Omni" ? <span key={i} className="inline-flex items-center gap-1"><span title={keywordHelp.Omni}>Omni</span><select aria-label={`Choose Omni damage type for ${selected?.name ?? "weapon"}`} className="rounded border border-input bg-background px-1 py-0.5 text-xs" value={omniChoices[`${selectedWeapon}:${profile.name}:${i}`] ?? ""} onChange={(e) => setOmniChoices((old) => ({ ...old, [`${selectedWeapon}:${profile.name}:${i}`]: e.target.value }))}><option value="">Type</option>{omniTypes.map((type) => <option key={type}>{type}</option>)}</select> {part.damage}</span> : <span key={i}>{part.damage}{part.damageType ? ` ${part.damageType}` : ""}</span>).reduce<ReactNode[]>((arr, item, i) => i ? [...arr, " + ", item] : [item], []);
  }
  function properties(profile: WeaponProfile) {
    const values = [profile.instability && `Instability ${profile.instability.value}`, profile.failing && "Failing", profile.graze !== null && `Graze ${profile.graze}`, profile.savage && "Savage", ...profile.tags.filter((tag) => tag.id !== "tg_exotic").map((tag) => `${tagName(tag.id)}${tag.val === undefined ? "" : ` ${tag.val}${tag.unit ? ` ${tag.unit}` : ""}`}`)].filter(Boolean) as string[];
    return values.length ? <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-border pt-2">{values.map((value) => <span key={value} title={keywordHelp[value.split(" ")[0]] ?? tooltip[profile.tags.find((tag) => value.startsWith(tagName(tag.id)))?.id ?? ""] ?? value} className="text-xs text-primary">{value}</span>)}</div> : null;
  }

  return <section aria-label="Weapons" className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">Loadout</p><h1 className="mt-1 text-xl font-semibold">Weapons</h1></div><p className="text-xs text-muted-foreground">{items.length} installed</p></div>
    {loadError && <div role="alert" className="flex items-center justify-between border border-destructive/50 px-3 py-2 text-sm text-destructive">{loadError}<Button size="sm" variant="outline" onClick={() => { setCatalogLoaded(false); void refresh(); }}>Retry</Button></div>}
    <div className="grid min-w-0 gap-4 xl:grid-cols-[230px_minmax(300px,1fr)_minmax(300px,0.9fr)]">
      <aside className="min-w-0 border border-border bg-card p-3">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Install on</h2>
        <div className="flex flex-wrap gap-1 xl:flex-col">{STRUCTURES.filter((item) => item.equipment).map((structure) => <button type="button" key={structure.id} onClick={() => setSelectedStructure(structure.id)} aria-pressed={selectedStructure === structure.id} className={`flex min-h-9 flex-1 items-center justify-between gap-2 border px-2 text-left text-xs xl:flex-auto ${selectedStructure === structure.id ? "border-primary bg-primary/10 text-primary" : "border-transparent hover:border-border"}`}><span>{structure.name}</span><span className="tabular-nums text-muted-foreground">{currentHP(structure.id)}/{maxHP(structure.id)}</span></button>)}</div>
        <div className="mt-4 border-t border-border pt-3"><div className="mb-2 flex items-center justify-between"><h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Installed</h2><span className="text-[11px] tabular-nums text-muted-foreground">{items.length}</span></div>
          {items.filter((item) => item.structure === selectedStructure).map((item) => <div key={item.id} className="border-t border-border/70 py-2"><p className="text-xs font-medium">{item.shell_weapon_catalog.fantasy_name}<span className="ml-1 text-muted-foreground">· {item.shell_weapon_catalog.sp_cost} SP</span></p><div className="mt-1 flex items-center gap-1"><select aria-label={`Move ${item.shell_weapon_catalog.fantasy_name}`} className="min-w-0 flex-1 rounded border border-input bg-background px-1 py-1 text-[11px]" value={item.structure} onChange={(e) => void mutate({ action: "move", instanceId: item.id, structure: e.target.value })}>{STRUCTURES.filter((s) => s.equipment).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select><Button aria-label={`Remove ${item.shell_weapon_catalog.fantasy_name}`} title="Remove" size="icon" variant="ghost" className="size-7" disabled={busy} onClick={() => void mutate({ action: "unequip", instanceId: item.id })}><Trash2 size={13} /></Button></div></div>)}
          {!items.some((item) => item.structure === selectedStructure) && <p className="py-2 text-xs text-muted-foreground">No weapons on this structure.</p>}
        </div>
      </aside>

      <section className="min-w-0 border border-border bg-card" aria-label="Weapon catalog">
        <div className="space-y-2 border-b border-border p-3"><label className="relative block"><Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" /><Input className="h-9 pl-8" aria-label="Search weapons" placeholder="Search name, damage, property…" value={query} onChange={(e) => setQuery(e.target.value)} /></label><div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><select aria-label="Weapon class" className="h-8 min-w-0 rounded border border-input bg-background px-2 text-xs" value={weight} onChange={(e) => setWeight(e.target.value)}>{classes.map((item) => <option key={item}>{item}</option>)}</select><select aria-label="Damage type" className="h-8 min-w-0 rounded border border-input bg-background px-2 text-xs" value={damageType} onChange={(e) => setDamageType(e.target.value)}><option>All types</option>{types.map((item) => <option key={item}>{item}</option>)}</select><select aria-label="SP cost" className="h-8 min-w-0 rounded border border-input bg-background px-2 text-xs" value={spCost} onChange={(e) => setSpCost(e.target.value)}><option>All SP</option>{[1, 2, 3, 5].map((item) => <option key={item} value={item}>{item} SP</option>)}</select><select aria-label="Sort weapons" className="h-8 min-w-0 rounded border border-input bg-background px-2 text-xs" value={sort} onChange={(e) => setSort(e.target.value)}><option>Name</option><option>SP</option><option>Class</option></select></div><div className="flex items-center justify-between text-[11px] text-muted-foreground"><span>{catalogLoaded ? `${filtered.length} of ${catalog.length} weapons` : "Loading weapons…"}</span>{catalogLoaded && (weight !== "All classes" || damageType !== "All types" || spCost !== "All SP" || query) && <button className="text-primary hover:underline" onClick={() => { setWeight("All classes"); setDamageType("All types"); setSpCost("All SP"); setQuery(""); }}>Clear filters</button>}</div></div>
        <div className="max-h-[min(62vh,680px)] overflow-auto" role="listbox" aria-label="Weapons"><div className="hidden grid-cols-[minmax(0,1fr)_76px_50px] gap-2 border-b border-border px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground sm:grid"><span>Weapon</span><span>Class</span><span className="text-right">SP</span></div>
          {filtered.map((weapon) => <button key={weapon.id} type="button" role="option" aria-selected={selectedWeapon === weapon.id} onClick={() => setSelectedWeapon(weapon.id)} className={`grid w-full grid-cols-[minmax(0,1fr)_50px] items-center gap-2 border-b border-border/70 px-3 py-2 text-left hover:bg-accent sm:grid-cols-[minmax(0,1fr)_76px_50px] ${selectedWeapon === weapon.id ? "bg-primary/10" : ""}`}><span className="min-w-0"><span className={`block truncate text-xs font-medium ${selectedWeapon === weapon.id ? "text-primary" : ""}`}>{weapon.name}</span><span className="block truncate text-[11px] text-muted-foreground">{weapon.damage.map((part) => part.damageType).filter(Boolean).slice(0, 2).join(" · ") || "Damage profile"}</span></span><span className="hidden text-[11px] text-muted-foreground sm:block">{weapon.weightClass}</span><span className="text-right text-xs tabular-nums text-muted-foreground">{weapon.spCost}</span></button>)}
          {!catalogLoaded && !loadError && <p role="status" className="px-3 py-8 text-center text-xs text-muted-foreground">Loading catalog…</p>}{catalogLoaded && !filtered.length && <p className="px-3 py-8 text-center text-xs text-muted-foreground">No matching weapons.</p>}
        </div>
      </section>

      <aside className="min-w-0 border border-border bg-card xl:sticky xl:top-[7.5rem] xl:max-h-[calc(100vh-9rem)] xl:overflow-auto" aria-label="Weapon inspection">
        {selected ? <div className="p-4">
          <div className="flex items-start justify-between gap-3 border-b border-border pb-3"><div><p className="eyebrow">{selected.weightClass} weapon</p><h2 className="mt-1 text-lg font-semibold leading-tight">{selected.name}</h2></div><span className="shrink-0 text-sm font-semibold tabular-nums">{selected.spCost} SP</span></div>
          <div className="divide-y divide-border/70">{selected.profiles.map((profile) => <section key={profile.name} className="py-3"><div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="text-xs font-semibold">{selected.profiles.length > 1 ? profile.name : "Damage"}</h3><p className="text-sm font-semibold">{damage(profile)}</p></div>{profile.ranges.length > 0 && <p className="mt-1 text-xs text-muted-foreground">{[...new Set(profile.ranges.map(rangeLabel).filter(Boolean))].join(" · ")}</p>}{profile.savingThrow ? <p className="mt-2 text-xs text-muted-foreground">{profile.savingThrow.ability} save vs DC {stats.saveDc}{profile.graze !== null ? ` · Graze minimum ${2 * profile.graze}` : " · success negates damage"}</p> : <p className="mt-2 text-xs text-muted-foreground">Attack +{stats.attackBonus + profile.attackRollModifier}{profile.attackAdvantage && profile.attackDisadvantage ? " · advantage and disadvantage cancel" : profile.attackAdvantage ? " · advantage" : profile.attackDisadvantage ? " · disadvantage" : ""}</p>}{properties(profile)}{profile.effects.length > 0 && <details className="mt-2"><summary className="cursor-pointer text-xs text-primary">Special effect</summary><div className="space-y-2 pt-2">{profile.effects.map((effect, i) => <p key={i} className="text-xs leading-5 text-muted-foreground">{effect}</p>)}</div></details>}</section>)}</div>
          {selected.complexity !== null && <p className="mt-2 text-xs"><strong>Complexity {selected.complexity}</strong><span className="text-muted-foreground"> · 1d10 + {stats.complexityBonus} to succeed</span></p>}
          {selected.pendingMechanics && <p className="mt-2 border-l-2 border-primary/60 pl-2 text-[11px] leading-4 text-muted-foreground">Some effect details need review before use.</p>}
          <p className="mt-3 text-xs leading-5 text-muted-foreground">{selected.description}</p>
          <div className="mt-4 border-t border-border pt-3"><label className="mb-2 block text-xs text-muted-foreground" htmlFor="mount-destination">Mount on</label><select id="mount-destination" className="h-9 w-full rounded border border-input bg-background px-2 text-xs" value={selectedStructure} onChange={(e) => setSelectedStructure(e.target.value as StructureId)}>{STRUCTURES.filter((item) => item.equipment).map((item) => <option key={item.id} value={item.id} disabled={destroyed(item.id)}>{item.name}{destroyed(item.id) ? " · Destroyed" : ""}</option>)}</select><div className="mt-2 flex items-center justify-between gap-3"><span className="text-xs text-muted-foreground tabular-nums">{used} / {stats.systemPoints} → {used + selected.spCost} / {stats.systemPoints}</span><Button size="sm" disabled={busy || selected.spCost > remaining || destroyed(selectedStructure)} onClick={() => void mutate({ action: "equip", weaponId: selected.id, structure: selectedStructure })}>Equip</Button></div>{selected.spCost > remaining && <p className="mt-2 text-xs text-destructive">Requires {selected.spCost - remaining} more SP.</p>}</div>
        </div> : <div className="p-4 text-sm text-muted-foreground">Select a weapon to inspect it.</div>}
      </aside>
    </div>
    {status && <p role="status" className="text-xs text-muted-foreground">{status}</p>}
  </section>;
}
