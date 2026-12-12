import { BASE_SHELL, STRUCTURES, type Generation, type StructureId } from "@/lib/shell";

export const FACE_LAYOUT = [
  { id: "front", label: "Front", original: "hull" },
  { id: "left", label: "Left", original: "left_arm" },
  { id: "right", label: "Right", original: "right_arm" },
  { id: "back", label: "Back", original: "back" },
  { id: "bottom", label: "Bottom", original: "legs" },
  { id: "top", label: "Top", original: "disk" },
] as const satisfies readonly { id: string; label: string; original: StructureId }[];

export const CONDITION_RULES = {
  impaired: { label: "Disadvantage on attacks, checks, and saves", description: "Disadvantage on attack rolls, ability checks, and saving throws." },
  shredded: { label: "AC −2; no damage resistances", description: "AC is reduced by 2 and all damage resistances are removed." },
  suppressed: { label: "Suppressed", description: "The creature can only perform basic movement, basic weapon attacks, and simple physical interactions. It cannot activate special abilities, systems, or spells, or take reactions.", note: "This does not inherently remove AP, impose disadvantage, or disable passive equipment effects." },
  slowed: { label: "Slowed", description: "Movement speed is halved." },
  immobilized: { label: "Immobilized", description: "Movement speed is 0." },
  stunned: { label: "Stunned", description: "Standard D&D 5e Stunned: incapacitated, cannot move or speak except falteringly, automatically fails Strength and Dexterity saves, and attacks against it have advantage." },
  unconscious: { label: "Unconscious", description: "Shell adaptation: cannot act or move voluntarily. This condition is distinct from Core destruction." },
  prone: { label: "Prone", description: "Use standard D&D 5e Prone rules." },
  grappled: { label: "Grappled", description: "Use standard D&D 5e Grappled rules." },
  invisible: { label: "Invisible", description: "Use standard D&D 5e Invisible rules." },
  hidden: { label: "Hidden", description: "Use standard D&D 5e hiding rules." },
  ethereal: { label: "Ethereal", description: "Can only affect or be affected by other Ethereal entities." },
} as const;

export type ConditionId = keyof typeof CONDITION_RULES;
export type ConditionInstance = { id: ConditionId; duration: string };
export type StructureRecord = { ahp: number; maxAHP: number };
export type StructureState = {
  structures: Record<StructureId, StructureRecord>;
  temporaryHp: number;
  spares: number;
  maxSpares: number;
  conditions: ConditionInstance[];
  explosionEvents: ExplosionEvent[];
  gossamerVeil?: import("@/lib/gossamer-veil").GossamerVeilState | null;
  coreSystemState?: { id: string; firstActivationExpended: boolean } | null;
};
export type CoreSystemActivity = { coreIntact: boolean; coreExposed: boolean; passiveEffectsActive: boolean; exposedEffectsActive: boolean; firstActivationAvailable: boolean };
export function deriveCoreSystemActivity(state: StructureState): CoreSystemActivity {
  const coreIntact=state.structures.core.ahp>0;
  const coreExposed=deriveFaces(state).some((face)=>face.exposed==='core');
  return { coreIntact, coreExposed, passiveEffectsActive: coreIntact, exposedEffectsActive: coreIntact&&coreExposed, firstActivationAvailable: Boolean(coreIntact&&state.coreSystemState&&!state.coreSystemState.firstActivationExpended) };
}
export function resolveCoreExposureTransition(state: StructureState, wasExposed: boolean) {
  const activity=deriveCoreSystemActivity(state);
  const triggerFirstActivation=Boolean(!wasExposed&&activity.coreExposed&&state.coreSystemState&&!state.coreSystemState.firstActivationExpended);
  return { ...state, coreSystemState: triggerFirstActivation&&state.coreSystemState?{...state.coreSystemState,firstActivationExpended:true}:state.coreSystemState, coreTransition:{activated:!wasExposed&&activity.coreExposed,firstActivationTriggered:triggerFirstActivation,passiveEffectsActive:activity.passiveEffectsActive,exposedEffectsActive:activity.exposedEffectsActive} };
}
export type ExplosionEvent = {
  eventId: string;
  triggeredAt: string;
  resolveWhen: "end_of_next_turn";
  status: "pending_resolution";
  sourceProfile: { area: "Burst 2"; damage: "4d6 Explosive"; save: "Agility"; success: "half damage" };
  convertedProfile: { area: "20 ft burst"; damage: "8d6 Force"; save: "Agility"; dc: number; success: "half damage, rounded down" };
  consequences: string[];
};

export function createReactorMeltdownEvent(generation: Generation, eventId = globalThis.crypto.randomUUID(), triggeredAt = new Date().toISOString()): ExplosionEvent {
  const grit = ({ W: 3, X: 5, Y: 9, Z: 11 } as const)[generation];
  return {
    eventId,
    triggeredAt,
    resolveWhen: "end_of_next_turn",
    status: "pending_resolution",
    sourceProfile: { area: "Burst 2", damage: "4d6 Explosive", save: "Agility", success: "half damage" },
    convertedProfile: { area: "20 ft burst", damage: "8d6 Force", save: "Agility", dc: 10 + grit, success: "half damage, rounded down" },
    consequences: ["Original Reactor Meltdown annihilates the mech wreck and kills any pilot inside. The Shell is already shut down by Core destruction."],
  };
}

export function applyStructuralDamage(state: StructureState, target: StructureId, incomingDamage: number, generation: Generation, eventId?: string, triggeredAt?: string) {
  const resolution = resolveStructuralDamage(state, target, incomingDamage);
  target = resolution.target;
  const structures = { ...state.structures, [target]: { ...state.structures[target], ahp: resolution.resultingAHP } };
  const destroyedCoreNow = target === "core" && state.structures.core.ahp > 0 && resolution.resultingAHP === 0;
  return {
    ...state,
    structures,
    temporaryHp: resolution.temporaryHpRemaining,
    gossamerVeil: (target === "core" || target === "disk") && resolution.resultingAHP === 0 ? null : state.gossamerVeil,
    explosionEvents: destroyedCoreNow ? [...state.explosionEvents, createReactorMeltdownEvent(generation, eventId, triggeredAt)] : state.explosionEvents,
    resolution,
  };
}

export function createInitialStructureState(maxAHP: number, maxSpares: number): StructureState {
  const structures = Object.fromEntries(STRUCTURES.map(({ id }) => [id, { ahp: maxAHP, maxAHP }])) as Record<StructureId, StructureRecord>;
  return { structures, temporaryHp: 0, spares: maxSpares, maxSpares, conditions: [], explosionEvents: [], gossamerVeil: null, coreSystemState: null };
}

export function deriveFaces(state: Pick<StructureState, "structures">) {
  const hullIntact = state.structures.hull.ahp > 0;
  return FACE_LAYOUT.map((face) => {
    const originalIntact = state.structures[face.original].ahp > 0;
    const exposed: StructureId = originalIntact ? face.original : hullIntact ? "hull" : "core";
    return { ...face, exposed };
  });
}

export type ExteriorFaceId = (typeof FACE_LAYOUT)[number]["id"];
export const FACE_ADJACENCY: Record<ExteriorFaceId, ExteriorFaceId[]> = {
  front: ["left", "right", "bottom", "top"],
  back: ["left", "right", "bottom", "top"],
  left: ["front", "back", "bottom", "top"],
  right: ["front", "back", "bottom", "top"],
  bottom: ["front", "back", "left", "right"],
  top: ["front", "back", "left", "right"],
};

export function deriveDirectionalTargets(directFaces: ExteriorFaceId[], options: { attackRollBased?: boolean; groundAccessible?: boolean; elevatedAccessible?: boolean } = {}) {
  const direct = new Set(directFaces);
  if(options.groundAccessible)direct.add('bottom');
  if(options.elevatedAccessible)direct.add('top');
  const adjacent = new Set([...direct].flatMap((face) => FACE_ADJACENCY[face]));
  for (const face of direct) adjacent.delete(face);
  return FACE_LAYOUT.map(({ id }) => ({ face: id, accessible: direct.has(id) || adjacent.has(id), attackDisadvantage: options.attackRollBased!==false&&!direct.has(id)&&adjacent.has(id), requiresTargetingReview: options.attackRollBased===false&&!direct.has(id)&&adjacent.has(id), direct: direct.has(id) }));
}

export function resolveFaceStructure(state: Pick<StructureState, "structures">, face: ExteriorFaceId): StructureId {
  return deriveFaces(state).find((entry) => entry.id === face)!.exposed;
}

export function resolveStructureSubstitution(state: Pick<StructureState, "structures">, target: StructureId): StructureId {
  if (target === "core") return target;
  if (target === "hull") return state.structures.hull.ahp > 0 ? "hull" : "core";
  const face = FACE_LAYOUT.find((entry) => entry.original === target);
  return face ? resolveFaceStructure(state, face.id) : target;
}

export function applyInternalDamageToFace(state: StructureState, face: ExteriorFaceId, damage: number, generation: Generation = "W") {
  if (!Number.isInteger(damage) || damage < 0) throw new Error("Damage must be a non-negative whole number.");
  const target = resolveFaceStructure(state, face);
  return applyInternalStructuralDamage(state, target, damage, generation);
}

export function applyInternalStructuralDamage(state: StructureState, originalTarget: StructureId, damage: number, generation: Generation = "W") {
  if (!Number.isInteger(damage) || damage < 0) throw new Error("Damage must be a non-negative whole number.");
  const target = resolveStructureSubstitution(state, originalTarget);
  if (target === "core" && !deriveShellStructure(state, { ac: 0, speed: 0, flyingSpeed: 0, sensors: "0" }).coreExposed) throw new Error("The Core is not exposed.");
  const derived = deriveShellStructure(state, { ac: 0, speed: 0, flyingSpeed: 0, sensors: "0" });
  const modifier = target === "hull" ? derived.hullDamageDivisor : target === "core" ? 2 : 1;
  const structuralDamage = target === "hull" ? Math.floor(damage / derived.hullDamageDivisor) : target === "core" ? damage * 2 : damage;
  const oldAHP = state.structures[target].ahp;
  const newAHP = Math.max(0, oldAHP - structuralDamage);
  const structures = { ...state.structures, [target]: { ...state.structures[target], ahp: newAHP } };
  const coreDestroyedNow = target === "core" && oldAHP > 0 && newAHP === 0;
  return {
    ...state,
    structures,
    temporaryHp: state.temporaryHp,
    gossamerVeil: target === "disk" || target === "core" ? null : state.gossamerVeil,
    explosionEvents: coreDestroyedNow ? [...state.explosionEvents, createReactorMeltdownEvent(generation)] : state.explosionEvents,
    resolution: { originalTarget, target, incomingDamage: damage, structuralModifier: modifier, structuralDamage, resultingAHP: newAHP, bypassesTemporaryHp: true },
  };
}

export type AreaDamageComponent = { damageType: string; amount: number };
export function resolveAreaDamage(state: StructureState, affectedFaces: ExteriorFaceId[], components: AreaDamageComponent[], generation: Generation = "W") {
  if (!affectedFaces.length || new Set(affectedFaces).size !== affectedFaces.length) throw new Error("Choose one or more distinct affected faces.");
  if (!components.length || components.some(({ amount }) => !Number.isInteger(amount) || amount < 0)) throw new Error("Area damage components must be non-negative whole numbers.");
  const incoming = components.reduce((sum, item) => sum + item.amount, 0);
  const absorbed = Math.min(state.temporaryHp, incoming);
  let barrierToAssign = absorbed;
  const postBarrier = components.map((item) => {
    const soak = Math.min(item.amount, barrierToAssign);
    barrierToAssign -= soak;
    return { ...item, amount: item.amount - soak };
  });
  const perFaceTypes = affectedFaces.map((face) => ({ face, target: resolveFaceStructure(state, face), components: postBarrier.map((part) => ({ damageType: part.damageType, amount: Math.floor(part.amount / affectedFaces.length) })) }));
  const grouped = new Map<StructureId, { amount: number; faces: ExteriorFaceId[]; byDamageType: Record<string, number> }>();
  for (const entry of perFaceTypes) {
    const group = grouped.get(entry.target) ?? { amount: 0, faces: [], byDamageType: {} };
    group.faces.push(entry.face);
    for (const part of entry.components) { group.amount += part.amount; group.byDamageType[part.damageType] = (group.byDamageType[part.damageType] ?? 0) + part.amount; }
    grouped.set(entry.target, group);
  }
  const derived = deriveShellStructure(state, { ac: 0, speed: 0, flyingSpeed: 0, sensors: "0" });
  const structures = { ...state.structures };
  const damageResults: Record<string, unknown>[] = [];
  let explosionEvents = state.explosionEvents;
  for (const [target, group] of grouped) {
    if (target === "core" && !derived.coreExposed) throw new Error("AoE resolution selected a Core that was not exposed at event start.");
    const modifier = target === "hull" ? derived.hullDamageDivisor : target === "core" ? 2 : 1;
    const damage = target === "hull" ? Math.floor(group.amount / derived.hullDamageDivisor) : target === "core" ? group.amount * 2 : group.amount;
    const oldAHP = structures[target].ahp;
    const newAHP = Math.max(0, oldAHP - damage);
    structures[target] = { ...structures[target], ahp: newAHP };
    damageResults.push({ target, faces: group.faces, byDamageType: group.byDamageType, allocatedDamage: group.amount, structuralModifier: modifier, structuralDamage: damage, oldAHP, resultingAHP: newAHP });
    if (target === "core" && oldAHP > 0 && newAHP === 0) explosionEvents = [...explosionEvents, createReactorMeltdownEvent(generation)];
  }
  const gossamerVeil = structures.disk.ahp <= 0 || structures.core.ahp <= 0 ? null : state.gossamerVeil;
  return { ...state, structures, temporaryHp: state.temporaryHp - absorbed, explosionEvents, gossamerVeil, areaResolution: { savingThrowCount: 1, affectedFaces, incomingDamage: incoming, temporaryHpAbsorbed: absorbed, temporaryHpRemaining: state.temporaryHp - absorbed, discardedByRounding: postBarrier.reduce((total, item) => total + item.amount % affectedFaces.length, 0), damageResults } };
}

export function deriveShellStructure(state: StructureState, base: { ac: number; speed: number; flyingSpeed: number; sensors: string }) {
  const faces = deriveFaces(state);
  const nonHullCoreFaces = faces.filter(({ exposed }) => exposed !== "hull" && exposed !== "core").length;
  const coreExposed = faces.some(({ exposed }) => exposed === "core");
  const coreDestroyed = state.structures.core.ahp <= 0;
  const unableByCondition = state.conditions.some(({ id }) => id === "unconscious" || id === "stunned");
  const diskDestroyed = state.structures.disk.ahp <= 0;
  const legsDestroyed = state.structures.legs.ahp <= 0;
  const backDestroyed = state.structures.back.ahp <= 0;
  const shredded = state.conditions.some(({ id }) => id === "shredded");
  const manipulation = {
    left: state.structures.left_arm.ahp > 0,
    right: state.structures.right_arm.ahp > 0,
  };
  const baseSensorsFeet = Number.parseFloat(base.sensors) || BASE_SHELL.sensors * 10;
  return {
    faces,
    coreExposed,
    coreDestroyed,
    creatureSize: "Huge" as const,
    occupiedGridVolume: "3×3×3",
    shutdown: coreDestroyed,
    unableToAct: coreDestroyed || unableByCondition,
    hullDamageDivisor: 1 + nonHullCoreFaces,
    effectiveAC: base.ac - (shredded ? 2 : 0),
    walkingSpeedFeet: legsDestroyed ? 0 : base.speed * 10,
    flyingSpeedFeet: backDestroyed ? 0 : base.flyingSpeed * 10,
    sensorsFeet: diskDestroyed || coreDestroyed ? 0 : baseSensorsFeet,
    manipulation,
  };
}

export type DamageResolution = {
  target: StructureId;
  originalTarget: StructureId;
  incomingDamage: number;
  temporaryHpAbsorbed: number;
  damageAfterBarrier: number;
  structuralModifier: number;
  structuralDamage: number;
  resultingAHP: number;
  temporaryHpRemaining: number;
};

export function resolveStructuralDamage(state: StructureState, target: StructureId, incomingDamage: number): DamageResolution {
  if (!Number.isInteger(incomingDamage) || incomingDamage < 0) throw new Error("Damage must be a non-negative whole number.");
  const originalTarget = target;
  target = resolveStructureSubstitution(state, target);
  const derived = deriveShellStructure(state, { ac: 0, speed: 0, flyingSpeed: 0, sensors: "0 ft." });
  if (target === "core" && !derived.coreExposed) throw new Error("The Core is not exposed by any face.");
  const temporaryHpAbsorbed = Math.min(state.temporaryHp, incomingDamage);
  const damageAfterBarrier = incomingDamage - temporaryHpAbsorbed;
  let structuralDamage = damageAfterBarrier;
  let structuralModifier = 1;
  if (target === "hull") {
    structuralModifier = derived.hullDamageDivisor;
    structuralDamage = Math.floor(damageAfterBarrier / structuralModifier);
  } else if (target === "core" && derived.coreExposed) {
    structuralModifier = 2;
    structuralDamage = damageAfterBarrier * 2;
  }
  return {
    target,
    originalTarget,
    incomingDamage,
    temporaryHpAbsorbed,
    damageAfterBarrier,
    structuralModifier,
    structuralDamage,
    resultingAHP: Math.max(0, state.structures[target].ahp - structuralDamage),
    temporaryHpRemaining: state.temporaryHp - temporaryHpAbsorbed,
  };
}

export function repairStructureState(state: StructureState, target: StructureId, externalAssistance = false): StructureState {
  if ((state.structures.core.ahp <= 0 || state.conditions.some(({ id }) => id === "unconscious" || id === "stunned")) && !externalAssistance) {
    throw new Error("A shut-down or unconscious Shell cannot perform its own Repair; external assistance is required.");
  }
  const cost = state.structures[target].ahp <= 0 ? target === "core" ? 4 : 2 : 1;
  if (state.spares < cost) throw new Error("Not enough Spares.");
  return {
    ...state,
    structures: { ...state.structures, [target]: { ...state.structures[target], ahp: state.structures[target].maxAHP } },
    spares: state.spares - cost,
    coreSystemState: target === "core" && state.coreSystemState ? { ...state.coreSystemState, firstActivationExpended: false } : state.coreSystemState,
  };
}

export function destroyEquipmentParent(state: StructureState, parent: StructureId): StructureState {
  return { ...state, structures: { ...state.structures, [parent]: { ...state.structures[parent], ahp: 0 } } };
}
