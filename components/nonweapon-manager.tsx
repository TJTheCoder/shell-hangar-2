"use client";

import { useEffect, useMemo, useState } from "react";
import { STRUCTURES, type StructureId } from "@/lib/shell";

type CatalogItem = { id: string; kind: string; name: string | null; playerDescription?: string; mechanics?: Record<string, unknown>; spCost?: number; reviewFlags?: string[] };
type InstalledSystem = { id: string; structure: StructureId };
type Catalog = { standardSystems: CatalogItem[]; frameSpecs: CatalogItem[]; coreSystems: CatalogItem[]; deployables: { id: string; sourceOwnerId: string; original: Record<string, unknown>; converted: Record<string, unknown> }[] };
type Customization = { standardSystems: InstalledSystem[]; frameSpecs: string[]; coreSystemId: string | null };
const emptyCatalog: Catalog = { standardSystems: [], frameSpecs: [], coreSystems: [], deployables: [] };
const emptyCustomization: Customization = { standardSystems: [], frameSpecs: [], coreSystemId: null };
const tabs = ["Systems", "Frame Specs", "Core System"] as const;

export function NonweaponManager({ onSaved }: { onSaved: (customization: Customization) => void }) {
  const [catalog, setCatalog] = useState<Catalog>(emptyCatalog);
  const [customization, setCustomization] = useState<Customization>(emptyCustomization);
  const [tab, setTab] = useState<(typeof tabs)[number]>("Systems");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [mounts, setMounts] = useState<Record<string, StructureId>>({});

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/catalog", { cache: "force-cache" }), fetch("/api/shell/customization", { cache: "no-store" })])
      .then(async ([catalogResponse, customizationResponse]) => {
        const [nextCatalog, nextCustomization] = await Promise.all([catalogResponse.json(), customizationResponse.json()]);
        if (!catalogResponse.ok || !customizationResponse.ok) throw new Error(nextCatalog.error ?? nextCustomization.error ?? "Could not load customization.");
        if (active) { setCatalog(nextCatalog); setCustomization(nextCustomization); }
      }).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Could not load customization."))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const activeList = tab === "Systems" ? catalog.standardSystems : tab === "Frame Specs" ? catalog.frameSpecs : catalog.coreSystems;
  const visible = useMemo(() => activeList.filter((item) => Boolean(item.name && !(item.reviewFlags?.length))).filter((item) => `${item.name ?? ""} ${String(item.playerDescription ?? "")}`.toLowerCase().includes(query.toLowerCase())), [activeList, query]);
  const titleFor = (item: CatalogItem) => item.name ?? "";
  const toggleSystem = (item: CatalogItem, structure: StructureId) => setCustomization((current) => {
    const existing = current.standardSystems.findIndex((entry) => entry.id === item.id);
    return { ...current, standardSystems: existing < 0 ? [...current.standardSystems, { id: item.id, structure }] : current.standardSystems.filter((_, index) => index !== existing) };
  });
  const save = async () => {
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/shell/customization", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(customization) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not save customization.");
      setCustomization(data); onSaved(data); setNotice("Saved and reloaded from the shared Shell.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save customization."); }
    finally { setSaving(false); }
  };

  return <section className="nonweapon-manager">
    <nav className="nonweapon-tabs" aria-label="Customization category">{tabs.map((item) => <button key={item} type="button" aria-pressed={tab === item} onClick={() => { setTab(item); setQuery(""); }}>{item}</button>)}</nav>
    <div className="nonweapon-toolbar"><label>Search catalog<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${tab.toLowerCase()}…`}/></label><button type="button" onClick={() => void save()} disabled={loading || saving}>{saving ? "Saving…" : "Save Loadout"}</button></div>
    {error && <p role="alert" className="nonweapon-error">{error}</p>}{notice && <p role="status" className="nonweapon-notice">{notice}</p>}
    {loading ? <p>Loading catalogs…</p> : visible.length === 0 ? <p className="quiet-empty">No {tab.toLowerCase()} are available.</p> : <div className="nonweapon-list">{visible.map((item) => {
      const selected = tab === "Systems" ? customization.standardSystems.some((entry) => entry.id === item.id) : tab === "Frame Specs" ? customization.frameSpecs.includes(item.id) : customization.coreSystemId === item.id;
      const effect = String(item.playerDescription ?? "").replace(/<[^>]*>/g, " ");
      return <article key={item.id} className={`nonweapon-card ${selected ? "selected" : ""}`}>
        <div className="nonweapon-card-head"><div><span>{item.kind.replaceAll("-", " ")}</span><h3>{titleFor(item)}</h3></div><strong>{tab === "Systems" ? `${item.spCost ?? 0} SP` : tab === "Frame Specs" ? "0 SP · Spec" : "0 SP · Core"}</strong></div>
        <p>{effect}</p>
        {tab === "Systems" && <div className="nonweapon-controls">{selected ? <span>Mounted on {STRUCTURES.find((part) => part.id === customization.standardSystems.find((entry) => entry.id === item.id)?.structure)?.name}</span> : <label>Mount<select value={mounts[item.id] ?? "left_arm"} onChange={(event) => setMounts((current) => ({ ...current, [item.id]: event.target.value as StructureId }))}><option value="left_arm">Left Arm</option><option value="right_arm">Right Arm</option><option value="back">Back</option><option value="legs">Legs</option><option value="disk">Disk</option></select></label>}<button type="button" onClick={() => toggleSystem(item, mounts[item.id] ?? "left_arm")}>{selected ? "Uninstall" : "Install"}</button></div>}
        {tab === "Frame Specs" && <button type="button" onClick={() => setCustomization((current) => ({ ...current, frameSpecs: selected ? current.frameSpecs.filter((id) => id !== item.id) : current.frameSpecs.length < 4 ? [...current.frameSpecs, item.id] : current.frameSpecs }))}>{selected ? "Remove Spec" : customization.frameSpecs.length >= 4 ? "Four Specs Selected" : "Select Spec"}</button>}
        {tab === "Core System" && <button type="button" onClick={() => setCustomization((current) => ({ ...current, coreSystemId: selected ? null : item.id }))}>{selected ? "Selected · Remove" : "Select Core"}</button>}
      </article>;
    })}</div>}
  </section>;
}
