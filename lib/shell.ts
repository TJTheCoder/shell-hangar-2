export const GENERATIONS = ["W", "X", "Y", "Z"] as const;
export type Generation = (typeof GENERATIONS)[number];
export const STRUCTURES = [
  { id: "core", name: "Core", equipment: false },
  { id: "hull", name: "Hull", equipment: false },
  { id: "left_arm", name: "Left Arm", equipment: true },
  { id: "right_arm", name: "Right Arm", equipment: true },
  { id: "back", name: "Back", equipment: true },
  { id: "legs", name: "Legs", equipment: true },
  { id: "disk", name: "Disk", equipment: true },
] as const;
export type StructureId = (typeof STRUCTURES)[number]["id"];

export const BASE_SHELL = {
  hp: 10, armor: 0, evasion: 8, eDefense: 8, heatCapacity: 6,
  repairCapacity: 5, techAttackBonus: 0, sensors: 10, saveTarget: 10,
  systemPoints: 6, speed: 4, flyingSpeed: 0, size: 1,
} as const;

export const GENERATION_DATA: Record<Generation, { licenseLevel: number; hull: number; agility: number; systems: number; engineering: number }> = {
  W: { licenseLevel: 6, hull: 2, agility: 2, systems: 2, engineering: 2 },
  X: { licenseLevel: 10, hull: 3, agility: 3, systems: 3, engineering: 3 },
  Y: { licenseLevel: 18, hull: 5, agility: 5, systems: 5, engineering: 5 },
  Z: { licenseLevel: 22, hull: 6, agility: 6, systems: 6, engineering: 6 },
};

export function isGeneration(value: unknown): value is Generation {
  return typeof value === "string" && GENERATIONS.includes(value as Generation);
}

export function validateShellName(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.trim().length <= 100;
}

export function calculateShellStats(generation: Generation) {
  const base = BASE_SHELL;
  const { licenseLevel, hull, agility, systems, engineering } = GENERATION_DATA[generation];
  const grit = Math.ceil(licenseLevel / 2);
  const heatCapacity = base.heatCapacity + engineering;
  return {
    hase: { hull, agility, systems, engineering },
    ahp: base.hp + 2 * hull + grit,
    spares: base.repairCapacity + Math.floor(hull / 2),
    complexityBonus: Math.floor(engineering / 2),
    attackBonus: grit,
    techAttackBonus: base.techAttackBonus + systems,
    ac: base.evasion + agility + base.armor + Math.floor(heatCapacity / 2),
    savingThrow: base.eDefense + systems - 10 + Math.floor(heatCapacity / 2),
    sensors: `${base.sensors * 10} ft.`,
    sensorsFeet: base.sensors * 10,
    saveDc: base.saveTarget + grit,
    systemPoints: base.systemPoints + Math.floor(systems / 2) + grit + 7,
    speed: base.speed,
    walkingSpeedFeet: base.speed * 10,
    flyingSpeed: base.flyingSpeed,
    flyingSpeedFeet: base.flyingSpeed * 10,
    size: base.size,
    creatureSize: "Huge" as const,
    occupiedGridVolume: "3×3×3" as const,
  };
}

export const WEIGHT_CLASSES = {
  Auxiliary: { name: "Light", sp: 1 },
  Main: { name: "Medium", sp: 2 },
  Heavy: { name: "Heavy", sp: 3 },
  Superheavy: { name: "Super", sp: 5 },
} as const;

export function isEquipmentStructure(value: unknown): value is StructureId {
  return STRUCTURES.some((structure) => structure.id === value && structure.equipment);
}
