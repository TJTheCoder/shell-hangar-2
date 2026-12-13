"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { BookOpen, Check, ChevronDown, Crosshair, Gauge, LoaderCircle, Save, Shield, Sparkles, Swords, X } from "lucide-react";
import { EquipmentManager } from "@/components/equipment-manager";
import { GossamerVeilManager } from "@/components/gossamer-veil-manager";
import { ShellStructureManager } from "@/components/shell-structure-manager";
import { UniversalActionReference } from "@/components/universal-action-reference";
import { NonweaponManager } from "@/components/nonweapon-manager";
import { applyShellStatModifiers, calculateShellStats, GENERATIONS, isGeneration, STRUCTURES, validateShellName, type Generation, type StructureId } from "@/lib/shell";
import { deriveFaces, deriveShellStructure, type StructureState } from "@/lib/structure";

type Equipped = { id: string; structure: StructureId; shell_weapon_catalog: { fantasy_name: string; weight_class: string; sp_cost: number } };
type Panel = "armory" | "structure" | "rules" | "actions" | "customize" | null;
type Customization = { standardSystems: { id: string; structure: StructureId }[]; frameSpecs: string[]; coreSystemId: string | null };
type NonweaponCatalogRow = { id: string; kind: string; name: string | null; spCost: number; playerDescription?: string; mechanics?: Record<string, unknown> };
const Shell3DViewer = dynamic(() => import("@/components/shell-3d-viewer").then((module) => module.Shell3DViewer), { ssr: false, loading: () => <div className="workspace-loading">Preparing 3D schematic…</div> });
const statsLabels = [
  ["AC", "ac"], ["AHP", "ahp"], ["Attack", "attackBonus"], ["Tech", "techAttackBonus"],
  ["Save", "savingThrow"], ["DC", "saveDc"], ["Speed", "walkingSpeedFeet"], ["Sensors", "sensors"],
  ["Spares", "spares"], ["Complexity", "complexityBonus"],
] as const;

const ruleSections = [
  ["Generations", "Generation W, X, Y, or Z sets HASE attributes and derived statistics. Shells are Huge, occupy a 3×3×3 volume, move 40 ft., and have 100 ft. Sensors."],
  ["Structures and faces", "A Shell has seven independent AHP pools: Hull, Left Arm, Right Arm, Back, Legs, Disk, and Core. Front maps to Hull; Left and Right are from the Shell’s perspective; Rear maps to Back; Bottom to Legs; Top to Disk. When an exterior structure is destroyed, its face exposes Hull; when Hull is destroyed, that face exposes Core. Multiple faces share the same Hull or Core pool."],
  ["Damage", "Shared temporary HP absorbs incoming damage before structural modifiers. Remaining damage is divided by the Hull divisor (round down) or doubled against an exposed Core. Other exterior structures take damage normally. A single saving throw is made against area damage, which is distributed over affected faces. Core destruction triggers the recorded Force death explosion once."],
  ["SP and equipment", "Weapons and Standard Systems share the Shell’s SP capacity. There is no per-structure SP cap. Equipment can be installed on the Left Arm, Right Arm, Back, Legs, or Disk. Hull and Core are not installation locations. Destroyed equipment remains in the loadout and is restored with its structure."],
  ["Weapon properties", "Omni lets the wielder choose a standard damage type except Force and does not advance a damage wheel. Instability deals its listed d4 Force damage to the mounted structure on its trigger. Failing applies when the attached structure is at or below half AHP. Graze X sets a minimum damage floor of 2 × X, including on a miss. Savage rerolls damage dice showing 1; each reroll deals 1d4 Force damage to the attached structure."],
  ["Complexity", "Roll 1d10 + the Shell’s Complexity bonus and meet or exceed the equipment’s Complexity. A failed check consumes the associated action; a check that cannot fail succeeds automatically."],
  ["Repairs", "Repair costs 2 AP and restores a structure and attached equipment to maximum AHP. An intact structure costs 1 Spare, a destroyed non-Core structure costs 2 Spares, and a destroyed Core costs 4 Spares. Repairing an intact Core, even at maximum AHP, resets first-activation availability."],
  ["Action economy", "A turn begins with 2 AP. Movement is free. AP does not carry over. Each AP action and named ability has its own repeat limit. First Actions occur at turn start; one Reaction is available each turn."],
  ["Conditions", "Conditions apply to the Shell as a whole unless specified. Suppressed permits ordinary movement, basic weapon attacks, and simple physical interactions; it prevents special abilities, active systems, spells, and reactions. It does not inherently remove AP, impose disadvantage, or disable passive equipment."],
];

export function ShellWorkspace() {
  const [name, setName] = useState("");
  const [generation, setGeneration] = useState<Generation>("W");
  const [items, setItems] = useState<Equipped[]>([]);
  const [customization, setCustomization] = useState<Customization>({ standardSystems: [], frameSpecs: [], coreSystemId: null });
  const [nonweaponNames, setNonweaponNames] = useState<Record<string, NonweaponCatalogRow>>({});
  const [structural, setStructural] = useState<StructureState | null>(null);
  const [selected, setSelected] = useState<StructureId>("hull");
  const [panel, setPanel] = useState<Panel>(null);
  const [lastPanel, setLastPanel] = useState<Exclude<Panel, null>>("rules");
  const [visited, setVisited] = useState({ armory: false, structure: false, rules: false, actions: false, customize: false });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveState, setSaveState] = useState<"saved" | "dirty" | "error">("saved");
  const [error, setError] = useState("");
  const [renderMode, setRenderMode] = useState<"construct" | "faces" | "lailah">("lailah");
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const refreshEquipment = useCallback(async () => {
    const [equipmentResponse, structureResponse] = await Promise.all([
      fetch("/api/shell/equipment", { cache: "no-store" }), fetch("/api/shell/structure-state", { cache: "no-store" }),
    ]);
    const [equipment, structure] = await Promise.all([equipmentResponse.json(), structureResponse.json()]);
    if (!equipmentResponse.ok || !structureResponse.ok) throw new Error(equipment.error ?? structure.error ?? "Could not load Shell state.");
    setItems(equipment);
    setStructural(structure);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/shell", { cache: "no-store" }), fetch("/api/shell/equipment", { cache: "no-store" }), fetch("/api/shell/structure-state", { cache: "no-store" }), fetch("/api/shell/customization", { cache: "no-store" }), fetch("/api/catalog?summary=1", { cache: "no-store" })])
      .then(async ([a, b, c, d, e]) => {
        const [s, equipment, integrity, selected, catalog] = await Promise.all([a.json(), b.json(), c.json(), d.json(), e.json()]);
        if (!a.ok || !b.ok || !c.ok || !d.ok || !e.ok || !isGeneration(s.generation)) throw new Error(s.error ?? selected.error ?? catalog.error ?? "Could not load the shared Shell.");
        if (active) {
          setName(s.name); setGeneration(s.generation); setItems(equipment); setStructural(integrity); setCustomization(selected);
          setNonweaponNames(Object.fromEntries([...catalog.standardSystems, ...catalog.frameSpecs, ...catalog.coreSystems].map((item: NonweaponCatalogRow) => [item.id, item])));
        }
      }).catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Could not load the shared Shell."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const handler = () => { void refreshEquipment().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Could not refresh equipment.")); };
    window.addEventListener("shell-equipment-changed", handler);
    return () => window.removeEventListener("shell-equipment-changed", handler);
  }, [refreshEquipment]);

  useEffect(() => {
    if (!panel) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setPanel(null); return; }
      if (event.key === "Tab") {
        const dialog = document.querySelector<HTMLElement>(".foundry-dialog[aria-modal='true']");
        const focusable = dialog ? [...dialog.querySelectorAll<HTMLElement>("button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex='-1'])")].filter((element) => element.offsetParent !== null && getComputedStyle(element).visibility !== "hidden") : [];
        if (!focusable.length) return;
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => { document.removeEventListener("keydown", closeOnEscape); previouslyFocused?.focus(); };
  }, [panel]);

  const baseStats = useMemo(() => calculateShellStats(generation), [generation]);
  const derived = structural ? deriveShellStructure(structural, baseStats) : null;
  const stats = useMemo(() => {
    const frameEffects = customization.frameSpecs.map((id) => ({ mechanics: nonweaponNames[id]?.mechanics, active: true }));
    const systemEffects = customization.standardSystems.map((item) => ({
      mechanics: nonweaponNames[item.id]?.mechanics,
      active: Boolean(structural && structural.structures[item.structure].ahp > 0),
    }));
    const coreEffect = customization.coreSystemId ? [{ mechanics: nonweaponNames[customization.coreSystemId]?.mechanics, active: Boolean(derived?.coreExposed && !derived.coreDestroyed) }] : [];
    return applyShellStatModifiers(baseStats, [...frameEffects, ...systemEffects, ...coreEffect], Boolean(derived?.coreExposed && !derived.coreDestroyed));
  }, [baseStats, customization, derived, nonweaponNames, structural]);
  const usedSp = items.reduce((sum, item) => sum + item.shell_weapon_catalog.sp_cost, 0) + customization.standardSystems.reduce((sum, item) => sum + Number(nonweaponNames[item.id]?.spCost ?? 0), 0);
  const selectedStructure = STRUCTURES.find((structure) => structure.id === selected)!;
  const selectedAHP = structural?.structures[selected];
  const selectedItems = items.filter((item) => item.structure === selected);
  const saveIdentity = async (nextName = name, nextGeneration = generation) => {
    if (!validateShellName(nextName)) { setError("Shell name must contain 1–100 characters."); setSaveState("error"); return; }
    setSaving(true); setError("");
    try {
      const response = await fetch("/api/shell", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: nextName.trim(), generation: nextGeneration }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Save failed.");
      setName(data.name); setGeneration(data.generation); setSaveState("saved");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Save failed."); setSaveState("error"); }
    finally { setSaving(false); }
  };

  const showPanel = (next: Panel) => {
    if (next) {
      setLastPanel(next);
      setVisited((old) => ({ ...old, [next]: true }));
    }
    setPanel(next);
  };
  const visiblePanel = panel ?? lastPanel;
  const modalTitle = visiblePanel === "armory" ? "Weapon Armory" : visiblePanel === "structure" ? "Structure and field state" : visiblePanel === "rules" ? "Rules reference" : visiblePanel === "actions" ? "Universal actions" : "Systems and Frame Specs";

  return <div className="foundry-app">
    <a className="skip-link" href="#main-content">Skip to Shell</a>
    <header className="foundry-header">
      <div className="foundry-brand"><span className="foundry-emblem" aria-hidden="true"><svg viewBox="0 0 36 36"><path d="M18 3 30 10v16L18 33 6 26V10z"/><path d="m18 9 7 4v10l-7 4-7-4V13z"/><path d="M18 9v18m-7-14 14 8m0-8-14 8"/></svg></span><span>Shell Hangar</span><i>Arcane Foundry</i></div>
      <div className="foundry-header-actions">
        <span className={`save-indicator ${saveState}`} aria-live="polite">{saving ? <><LoaderCircle size={14} className="spin"/> Saving</> : saveState === "saved" ? <><Check size={14}/> Saved</> : saveState === "error" ? "Save failed" : "Unsaved"}</span>
        <button className="header-button save-button" type="button" onClick={() => void saveIdentity()} disabled={saving || loading || saveState === "saved"}><Save size={15}/><span>Save</span></button>
        <button className="header-button" type="button" onClick={() => showPanel("rules")} aria-label="Open rules reference"><BookOpen size={16}/><span>Rules</span></button>
      </div>
    </header>

    <main id="main-content" className="foundry-main">
      <section className="identity-bar" aria-label="Shell identity">
        <label className="shell-name-label"><span>Shell</span><input aria-label="Shell name" value={name} maxLength={100} onChange={(event) => { setName(event.target.value); setSaveState("dirty"); }} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void saveIdentity(); } }} placeholder={loading ? "Loading…" : "Shell name"}/></label>
        <div className="identity-divider" aria-hidden="true"/>
        <fieldset className="generation-control"><legend>Generation</legend>{GENERATIONS.map((item) => <button key={item} type="button" aria-pressed={generation === item} onClick={() => { setGeneration(item); setSaveState("dirty"); void saveIdentity(name, item); }} disabled={loading || saving}>{item}</button>)}</fieldset>
        <div className={`sp-display ${usedSp > stats.systemPoints ? "over" : ""}`} aria-label={`System points ${usedSp} of ${stats.systemPoints}`}><span>SP</span><strong>{usedSp}<small> / {stats.systemPoints}</small></strong><div className="sp-meter"><i style={{ width: `${Math.min(100, (usedSp / stats.systemPoints) * 100)}%` }}/></div><em>{usedSp > stats.systemPoints ? `${usedSp - stats.systemPoints} over` : `${stats.systemPoints - usedSp} free`}</em></div>
      </section>

      {error && <div className="foundry-error" role="alert">{error}<button onClick={() => setError("")} aria-label="Dismiss error"><X size={14}/></button></div>}
      {loading ? <div className="workspace-loading"><LoaderCircle className="spin"/>Opening Shell…</div> : <div className="foundry-grid">
        <aside className="stats-rail" aria-label="Shell statistics">
          <div className="rail-heading"><Shield size={15}/><h2>Readout</h2></div>
          <div className="primary-stats">
            {[statsLabels[0], statsLabels[1], statsLabels[2], statsLabels[3]].map(([label, key]) => <div className="primary-stat" key={key}><span>{label}</span><strong>{statValue(stats, key)}</strong></div>)}
          </div>
          <dl className="secondary-stats">{statsLabels.slice(4).map(([label, key]) => <div key={key}><dt>{label}</dt><dd>{statValue(stats, key)}</dd></div>)}</dl>
          <div className="hase-block"><h3>Attributes</h3>{Object.entries(stats.hase).map(([key, value]) => <div key={key}><span>{key}</span><b>+{value}</b></div>)}</div>
          <button className="field-state-button" type="button" onClick={() => showPanel("structure")}><span><Gauge size={15}/> Field state</span><ChevronDown size={15}/></button>
          <div className="state-summary"><span>Integrity</span><strong>{derived?.coreDestroyed ? "Core destroyed" : derived?.coreExposed ? "Core exposed" : "Operational"}</strong><span>Temporary HP</span><b>{structural?.temporaryHp ?? "—"}</b><span>Spares</span><b>{structural?.spares ?? stats.spares}</b></div>
        </aside>

        <section className="schematic-stage" aria-label="Interactive Shell schematic">
          <div className="stage-topline"><div><span className="instrument-kicker">CHASSIS / {generation}</span><h1>{name || "Unnamed Shell"}</h1></div><div className="view-switch" role="group" aria-label="Schematic view"><button type="button" aria-pressed={renderMode === "lailah"} onClick={() => setRenderMode("lailah")}>3D Schematic</button><button type="button" aria-pressed={renderMode === "construct"} onClick={() => setRenderMode("construct")}>Construct</button><button type="button" aria-pressed={renderMode === "faces"} onClick={() => setRenderMode("faces")}>Faces</button></div></div>
          <div className="schematic-wrap">
            <div className="schematic-crosshair" aria-hidden="true"><span/><i/><b/></div>
            {renderMode === "construct" ? <ConstructSchematic selected={selected} onSelect={setSelected} structural={structural}/>
              : renderMode === "faces" ? <FaceSchematic selected={selected} onSelect={setSelected} structural={structural}/>
                : <Shell3DViewer selected={selected} onSelect={setSelected} structural={structural} coreExposed={Boolean(derived?.coreExposed && !derived.coreDestroyed)} onFallback={() => setRenderMode("construct")}/>}
            {renderMode !== "lailah" && <div className="diagram-caption"><span><i className="legend-brass"/>Selected</span><span><i className="legend-red"/>Destroyed</span><span><i className="legend-line"/>Shared pool</span></div>}
          </div>
          <div className="selected-readout"><div><span>Selected structure</span><strong>{selectedStructure.name}</strong></div><div><span>Integrity</span><strong className={selectedAHP && selectedAHP.ahp <= 0 ? "integrity-dead" : ""}>{selectedAHP ? `${selectedAHP.ahp} / ${selectedAHP.maxAHP} AHP` : "Loading"}</strong></div><div><span>Mounted</span><strong>{selectedItems.length} {selectedItems.length === 1 ? "item" : "items"}</strong></div><button type="button" onClick={() => setPanel("structure")}>Inspect <span aria-hidden="true">↗</span></button></div>
          <p className="perspective-note">Left and Right are named from the Shell’s perspective. The Faces view shows the six abstract exterior faces and their current shared structure pools.</p>
        </section>

        <aside className="loadout-rail" aria-label="Shell loadout">
          <div className="rail-heading"><Swords size={15}/><h2>Loadout</h2><span>{items.length} installed</span></div>
          <section className="loadout-section"><div className="loadout-section-head"><h3>Weapons</h3><button type="button" onClick={() => showPanel("armory")}>Armory <span>＋</span></button></div>
            {items.length ? <ul className="installed-list">{items.map((item) => <li key={item.id} className={selected === item.structure ? "current" : ""}><button type="button" onClick={() => setSelected(item.structure)}><span className="equipment-glyph">⌁</span><span className="installed-name">{item.shell_weapon_catalog.fantasy_name}<small>{STRUCTURES.find((s) => s.id === item.structure)?.name} · {item.shell_weapon_catalog.weight_class}</small></span><b>{item.shell_weapon_catalog.sp_cost} SP</b></button></li>)}</ul> : <p className="quiet-empty">No weapons installed</p>}
          </section>
          <section className="loadout-section"><div className="loadout-section-head"><h3>Systems <small>{customization.standardSystems.length} mounted</small></h3><button type="button" onClick={() => showPanel("customize")}>Configure</button></div>{customization.standardSystems.length ? <ul className="installed-list">{customization.standardSystems.map((item, index) => {
            const host = structural?.structures[item.structure];
            const status = !host ? "Checking structure" : host.ahp <= 0 ? "Offline · structure destroyed" : "Operational";
            return <li key={`${item.id}:${item.structure}:${index}`}><button type="button" onClick={() => setSelected(item.structure)}><span className="equipment-glyph">⌘</span><span className="installed-name">{nonweaponNames[item.id]?.name ?? item.id}<small>{STRUCTURES.find((part) => part.id === item.structure)?.name} · {status}{nonweaponNames[item.id]?.playerDescription ? ` · ${nonweaponNames[item.id].playerDescription}` : ""}</small></span><b>{nonweaponNames[item.id]?.spCost ?? 0} SP</b></button></li>;
          })}</ul> : <p className="quiet-empty">No systems installed</p>}</section>
          <section className="loadout-section"><div className="loadout-section-head"><h3>Frame Specs <small>{customization.frameSpecs.length}/4</small></h3><button type="button" onClick={() => showPanel("customize")}>Select</button></div>{customization.frameSpecs.map((id) => <p className="quiet-empty" key={id}><b>{nonweaponNames[id]?.name ?? id}</b>{nonweaponNames[id]?.playerDescription ? ` — ${nonweaponNames[id].playerDescription}` : ""}</p>)}</section>
          <section className="core-module"><div className="core-orbit" aria-hidden="true"><Sparkles size={19}/></div><div className="core-copy"><span>Core System</span><strong>{customization.coreSystemId ? nonweaponNames[customization.coreSystemId]?.name ?? customization.coreSystemId : "Unassigned"}</strong><small>{customization.coreSystemId ? nonweaponNames[customization.coreSystemId]?.playerDescription ?? "Selected" : "None selected"}</small></div><button type="button" aria-label="Select Core System" onClick={() => showPanel("customize")}>＋</button></section>
          <div className="loadout-footnote">Equipment on a destroyed structure remains installed and returns when the structure is repaired.</div>
        </aside>
      </div>}
    </main>

    {Object.values(visited).some(Boolean) && <div className={`foundry-overlay ${panel ? "" : "is-hidden"}`} aria-hidden={!panel} onMouseDown={(event) => { if (event.target === event.currentTarget) setPanel(null); }}>
      <section className={`foundry-dialog ${visiblePanel === "armory" || visiblePanel === "customize" ? "armory-dialog" : visiblePanel === "rules" || visiblePanel === "actions" ? "reference-dialog" : ""}`} role="dialog" aria-modal="true" aria-label={modalTitle}>
        <header className="dialog-header"><div><span className="instrument-kicker">{visiblePanel === "armory" ? "SHELL HANGAR / ARMORY" : visiblePanel === "structure" ? "SHELL HANGAR / FIELD STATE" : "SHELL HANGAR / REFERENCE"}</span><h2>{modalTitle}</h2></div><button ref={closeButtonRef} type="button" className="icon-close" onClick={() => setPanel(null)} aria-label="Close"><X size={18}/></button></header>
        <div className="dialog-content">
          {visited.armory && <div className={`panel-view ${panel !== "armory" ? "inactive" : ""}`} aria-hidden={panel !== "armory"}><EquipmentManager generation={generation}/></div>}
          {visited.structure && <div className={`panel-view ${panel !== "structure" ? "inactive" : ""}`} aria-hidden={panel !== "structure"}><ShellStructureManager generation={generation}/><div className="context-gameplay"><GossamerVeilManager generation={generation}/><UniversalActionReference/></div></div>}
          {visited.rules && <div className={`panel-view ${panel !== "rules" ? "inactive" : ""}`} aria-hidden={panel !== "rules"}><RulesReference onActions={() => showPanel("actions")}/></div>}
          {visited.actions && <div className={`panel-view ${panel !== "actions" ? "inactive" : ""}`} aria-hidden={panel !== "actions"}><UniversalActionReference/></div>}
          {visited.customize && <div className={`panel-view ${panel !== "customize" ? "inactive" : ""}`} aria-hidden={panel !== "customize"}><NonweaponManager onSaved={(next) => setCustomization(next)}/></div>}
        </div>
      </section>
    </div>}
  </div>;
}

function statValue(stats: ReturnType<typeof applyShellStatModifiers>, key: typeof statsLabels[number][1]) {
  const value = stats[key];
  if (key === "sensors") return value;
  if (key === "walkingSpeedFeet") return `${value} ft.`;
  if (key === "attackBonus") return stats.rangedAttackBonus === value ? `+${value}` : `+${value} / +${stats.rangedAttackBonus} ranged`;
  if (key === "techAttackBonus" || key === "savingThrow" || key === "complexityBonus") return `+${value}`;
  return value;
}

function ConstructSchematic({ selected, onSelect, structural }: { selected: StructureId; onSelect: (id: StructureId) => void; structural: StructureState | null }) {
  const specs: { id: StructureId; name: string; path: string; secondary?: string }[] = [
    { id: "back", name: "Back", path: "M238 154 280 127 322 154 316 234 244 234Z", secondary: "M252 162 280 143 308 162 304 220 252 220Z" },
    { id: "disk", name: "Disk", path: "M260 75 280 60 300 75 296 125 264 125Z", secondary: "M265 86 280 75 295 86 292 113 268 113Z" },
    { id: "left_arm", name: "Left Arm", path: "M190 159 223 170 220 264 201 293 177 278 180 213Z", secondary: "M187 205 216 213 214 260 201 278 186 269Z" },
    { id: "right_arm", name: "Right Arm", path: "M337 159 370 171 379 237 372 279 348 293 332 264Z", secondary: "M344 205 373 213 370 266 355 278 341 260Z" },
    { id: "hull", name: "Hull", path: "M235 145 280 126 325 145 338 217 316 268 280 286 244 268 222 217Z", secondary: "M244 156 280 141 316 156 326 213 308 251 280 265 252 251 234 213Z" },
    { id: "core", name: "Core", path: "M260 188 280 175 300 188 298 220 280 233 262 220Z", secondary: "M268 192 280 185 292 192 291 216 280 223 269 216Z" },
    { id: "legs", name: "Legs", path: "M241 268 277 280 273 364 255 411 224 399 231 341Z M283 280 319 268 329 341 336 399 305 411 287 364Z" },
  ];
  const ahp = (id: StructureId) => structural?.structures[id];
  return <svg className="construct-svg" viewBox="0 0 560 480" role="group" aria-label="Select a Shell structure">
    <defs><linearGradient id="plate" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#343b40"/><stop offset=".55" stopColor="#20262a"/><stop offset="1" stopColor="#15191c"/></linearGradient><linearGradient id="plateSel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5c5445"/><stop offset=".55" stopColor="#36332d"/><stop offset="1" stopColor="#252522"/></linearGradient><pattern id="etch" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8 8 0" stroke="#c8b187" strokeOpacity=".1" strokeWidth=".5"/></pattern></defs>
    <g className="blueprint-grid" aria-hidden="true">{Array.from({length: 13}, (_, i) => <path key={`v${i}`} d={`M${65+i*36} 28V440`}/>)}{Array.from({length: 11}, (_, i) => <path key={`h${i}`} d={`M54 ${40+i*38}H506`}/>)}</g>
    <g className="blueprint-rings" aria-hidden="true"><circle cx="280" cy="242" r="183"/><circle cx="280" cy="242" r="170"/><path d="M280 30v42M280 412v39M67 242h37M456 242h38"/></g>
    {specs.map((part) => {
      const destroyed = (ahp(part.id)?.ahp ?? 1) <= 0;
      const active = selected === part.id;
      return <g key={part.id} className={`mech-part ${active ? "selected" : ""} ${destroyed ? "destroyed" : ""} ${part.id === "core" && structural && deriveFaces(structural).some((face) => face.exposed === "core") ? "exposed-core" : ""}`} role="button" tabIndex={0} aria-label={`${part.name}, ${ahp(part.id)?.ahp ?? "—"} of ${ahp(part.id)?.maxAHP ?? "—"} AHP${destroyed ? ", destroyed" : ""}`} aria-pressed={active} onClick={() => onSelect(part.id)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(part.id); } }}>
        <path className="mech-shadow" d={part.path}/><path className="mech-metal" d={part.path}/><path className="mech-etch" d={part.path}/>{part.secondary && <path className="mech-detail" d={part.secondary}/>}
        {part.id === "core" && <><path className="core-gem" d="m280 190 10 12-10 20-10-20z"/><path className="core-gem-cut" d="m280 190v32m-10-20h20"/></>}
        <path className="mech-edge" d={part.path}/><title>{part.name}</title>
      </g>;
    })}
    <g className="schematic-annotation" aria-hidden="true"><path d="M365 133h56l24-24h41"/><circle cx="365" cy="133" r="2"/><text x="430" y="100">SENSOR ARRAY</text><path d="M329 188h58l23-25h72"/><circle cx="329" cy="188" r="2"/><text x="414" y="156">PRIMARY HULL</text><path d="M280 206h-86l-18 20h-38"/><circle cx="280" cy="206" r="2"/><text x="73" y="231">ARCANE CORE</text><path d="M312 340h60l20 22h50"/><circle cx="312" cy="340" r="2"/><text x="396" y="378">MOBILITY FRAME</text></g>
    <g className="view-mark" aria-hidden="true"><path d="M492 49v27m-13-13h27"/><text x="471" y="91">FRONT</text></g>
  </svg>;
}

const faceMap: { face: "front"|"left"|"right"|"back"|"top"|"bottom"; label: string; target: StructureId; x: number; y: number; d: string }[] = [
  { face: "front", label: "Front", target: "hull", x: 180, y: 125, d: "M180 125h105v105H180z" },
  { face: "left", label: "Left", target: "left_arm", x: 65, y: 125, d: "M65 125h105v105H65z" },
  { face: "right", label: "Right", target: "right_arm", x: 295, y: 125, d: "M295 125h105v105H295z" },
  { face: "back", label: "Rear", target: "back", x: 410, y: 125, d: "M410 125h105v105H410z" },
  { face: "top", label: "Top", target: "disk", x: 180, y: 10, d: "M180 10h105v105H180z" },
  { face: "bottom", label: "Bottom", target: "legs", x: 180, y: 240, d: "M180 240h105v105H180z" },
];

function FaceSchematic({ selected, onSelect, structural }: { selected: StructureId; onSelect: (id: StructureId) => void; structural: StructureState | null }) {
  const faces = structural ? deriveFaces(structural) : [];
  return <svg className="face-svg" viewBox="35 0 510 365" role="group" aria-label="Six exterior Shell faces">
    {faceMap.map((item) => {
      const exposed = faces.find((face) => face.id === item.face)?.exposed ?? item.target;
      const hp = structural?.structures[exposed];
      const active = selected === item.target || (item.target === "hull" && selected === exposed) || (item.target === "core" && exposed === "core");
      const destroyed = (hp?.ahp ?? 1) <= 0;
      return <g key={item.face} className={`face-tile ${active ? "selected" : ""} ${destroyed ? "destroyed" : ""}`} role="button" tabIndex={0} aria-label={`${item.label} face exposes ${STRUCTURES.find((s) => s.id === exposed)?.name}, ${hp?.ahp ?? "—"} AHP`} aria-pressed={active} onClick={() => onSelect(exposed)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(exposed); } }}>
        <path d={item.d}/><text x={item.x+52} y={item.y+38} textAnchor="middle" className="face-name">{item.label.toUpperCase()}</text><text x={item.x+52} y={item.y+60} textAnchor="middle" className="face-target">{STRUCTURES.find((s) => s.id === exposed)?.name.toUpperCase()}</text><text x={item.x+52} y={item.y+84} textAnchor="middle" className="face-ahp">{hp ? `${hp.ahp}/${hp.maxAHP} AHP` : "— / — AHP"}</text>
        {destroyed && <path className="face-cross" d={`M${item.x+20} ${item.y+20}l65 65m0-65-65 65`}/>}<title>{item.label}: {STRUCTURES.find((s) => s.id === exposed)?.name}</title>
      </g>;
    })}
  </svg>;
}

function RulesReference({ onActions }: { onActions: () => void }) {
  const [search, setSearch] = useState("");
  const matching = ruleSections.filter(([title, body]) => `${title} ${body}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="rules-reference"><label className="rules-search"><BookOpen size={15}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search rules" aria-label="Search rules"/></label>
    <div className="rules-groups">{matching.map(([title, body]) => <details key={title} open={Boolean(search)}><summary>{title}<span>⌄</span></summary><p>{body}</p></details>)}{!matching.length && <p className="quiet-empty">No matching rules.</p>}</div>
    <button className="actions-reference-link" type="button" onClick={onActions}><Crosshair size={15}/>Universal actions <span>↗</span></button>
  </div>;
}
