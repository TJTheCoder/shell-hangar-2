import type { StructureState, StructureRecord } from "@/lib/structure";

export const GOSSAMER_DAMAGE_TYPES = ["Acid", "Bludgeoning", "Cold", "Fire", "Force", "Lightning", "Necrotic", "Piercing", "Poison", "Psychic", "Radiant", "Slashing", "Thunder"] as const;
export type GossamerDamageType = typeof GOSSAMER_DAMAGE_TYPES[number];
export type GossamerDamageComponent = { damageType: GossamerDamageType; amount: number };
export type GossamerVeilState = { active: true; sourceShellId: number; targetId: string; sensorRadiusFeet: number; targetDistanceFeet: number | null; activatedAt: string };
export type GossamerStructureState = Pick<StructureState, "structures" | "temporaryHp"> & { structures: StructureState["structures"]; gossamerVeil: GossamerVeilState | null };

const multiplier = (type: GossamerDamageType) => ["Bludgeoning", "Piercing", "Poison", "Slashing"].includes(type) ? 0 : type === "Force" ? 1 : 0.5;

export function calculateGossamerVeilDamage(components: GossamerDamageComponent[]) {
  if (!components.length || components.some(({ amount, damageType }) => !GOSSAMER_DAMAGE_TYPES.includes(damageType) || !Number.isInteger(amount) || amount < 0)) throw new Error("Enter valid non-negative damage components.");
  const resolved = components.map(({ damageType, amount }) => ({ damageType, incoming: amount, multiplier: multiplier(damageType), transferred: Math.floor(amount * multiplier(damageType)) }));
  return { components: resolved, transferredDamage: resolved.reduce((sum, item) => sum + item.transferred, 0) };
}

export function resolveGossamerVeilDamage(state: GossamerStructureState, components: GossamerDamageComponent[]) {
  if (!state.gossamerVeil?.active) throw new Error("Gossamer Veil is not active.");
  const resolution = calculateGossamerVeilDamage(components);
  const absorbed = Math.min(state.temporaryHp, resolution.transferredDamage);
  const disk = state.structures.disk as StructureRecord;
  const damageToDisk = resolution.transferredDamage - absorbed;
  const diskAHP = Math.max(0, disk.ahp - damageToDisk);
  return {
    ...resolution,
    temporaryHpAbsorbed: absorbed,
    temporaryHpRemaining: state.temporaryHp - absorbed,
    damageToDisk,
    diskAHP,
    gossamerVeil: diskAHP === 0 || state.structures.core.ahp <= 0 ? null : state.gossamerVeil,
    endsOnDiskDestruction: diskAHP === 0 || state.structures.core.ahp <= 0,
    usesHullDivisor: false,
    usesCoreAmplification: false,
    wheelAdvance: false,
  };
}

export function canActivateGossamerVeil(diskAHP: number, conditions: { id: string }[], active: GossamerVeilState | null, targetId: string, distanceFeet: number, sensorsFeet: number) {
  if (diskAHP <= 0) throw new Error("Gossamer Veil requires an intact Disk.");
  if (conditions.some((condition) => condition.id === "suppressed")) throw new Error("A Suppressed Shell cannot activate Gossamer Veil.");
  if (active) throw new Error("Only one Gossamer Veil target can be bound at a time.");
  if (!targetId.trim()) throw new Error("Choose a target identifier.");
  if (!Number.isFinite(distanceFeet) || distanceFeet < 0 || distanceFeet > sensorsFeet) throw new Error("Target must be within effective Sensors range.");
  return true;
}

export function validateGossamerDistance(active: GossamerVeilState, distanceFeet: number) {
  if (!Number.isFinite(distanceFeet) || distanceFeet < 0 || distanceFeet > active.sensorRadiusFeet) throw new Error("Movement cannot place the bound target outside the Shell's Sensors radius.");
  return { ...active, targetDistanceFeet: distanceFeet };
}
