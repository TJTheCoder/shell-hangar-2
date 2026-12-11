/* eslint-disable @typescript-eslint/no-require-imports -- This deterministic CLI is CommonJS. */
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const source = JSON.parse(fs.readFileSync(path.join(root, "data/original-weapons.json"), "utf8"));
const outPath = path.join(root, "data/converted-weapons.json");
const statePath = path.join(root, "data/damage-wheel-state.json");
const old = fs.existsSync(outPath) ? JSON.parse(fs.readFileSync(outPath, "utf8")) : [];
const oldById = new Map(old.map((weapon) => [weapon.originalId, weapon]));
const wheels = {
  Kinetic: ["Slashing", "Bludgeoning", "Piercing", "Poison"],
  Explosive: ["Fire", "Cold", "Lightning", "Thunder", "Acid"],
  Energy: ["Psychic", "Necrotic", "Radiant"],
  Heat: ["Force"],
};
const savedState = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, "utf8")) : null;
const counters = Object.fromEntries(Object.keys(wheels).map((key) => [key, savedState?.counters?.[key] ?? 0]));
if (!savedState) for (const weapon of old) for (const [type, index] of Object.entries(weapon.wheelAfter ?? {})) counters[type] = Math.max(counters[type] ?? 0, index);

function convertDamageComponent(component, assigned) {
  const value = String(component.val ?? "0");
  const type = component.type;
  const match = value.match(/^(\d+)d(\d+)(?:\+(\d+))?$/i);
  let damage;
  if (match) {
    const count = Number(match[1]);
    const sides = Number(match[2]);
    const flat = Number(match[3] ?? 0);
    damage = `${sides === 3 ? count : count * 2}d${sides === 3 ? 6 : sides}${flat ? ` + ${flat}d4` : ""}`;
  } else if (/^\d+$/.test(value)) {
    damage = `${Number(value)}d4`;
  } else {
    damage = value;
  }
  const mappedType = wheels[type]
    ? (assigned[type] ?? (oldById.get(component._weaponId)?.damageTypes?.[component._componentIndex]))
    : null;
  let damageType = mappedType;
  if (wheels[type] && !damageType) {
    damageType = wheels[type][counters[type] % wheels[type].length];
    counters[type] += 1;
  }
  return { originalType: type, damageType: damageType ?? null, damage, unresolved: !wheels[type] ? `Pending conversion: ${type}` : null, sourceValue: value };
}

const adjectives = {
  Slashing: ["Kingsfall", "Razorwind", "Oathcleaver", "Silver Verdict", "Thornwake", "Red Harvest", "Bright Edge", "Vowbreaker"],
  Bludgeoning: ["Stonewake", "Iron Psalm", "Thunderhead", "Gravemarch", "Anvilheart", "Crownbreaker", "Deep Bell", "Giant's Due"],
  Piercing: ["Dawnneedle", "Starflight", "Kingspear", "Horizon Fang", "Nightskein", "Trueflight", "Glasswing", "Pale Lancer"],
  Poison: ["Viper's Due", "Adderkiss", "Widow's Promise", "Venomwake", "Blackthorn", "Serpent's Grin", "Nightshade", "Quiet Fang"],
  Fire: ["Cinderwake", "Sunscar", "Emberfall", "Pyreheart", "Ashen Crown", "Flameward", "Coalbright", "Burning Oath"],
  Cold: ["Winter's Grasp", "Frostvein", "Rimefall", "Pale Season", "Glacier's Edge", "Snowblind", "Icebound", "White Silence"],
  Lightning: ["Stormspindle", "Thunderlace", "Skyshiver", "Tempest's Eye", "Cloudsplitter", "Stormglass", "Forked Sky", "Bright Tempest"],
  Thunder: ["Belltower", "Sonic Requiem", "Drum of Ruin", "Roar of Kings", "Stormbell", "Crack of Dawn", "War Chorus", "Shattercall"],
  Acid: ["Bilethorn", "Vitriol Bloom", "Green Ruin", "Caustic Mercy", "Meltwater", "Witch's Brine", "Hollowing Dew", "Corrode's Kiss"],
  Psychic: ["Mindthorn", "Whisper Crown", "Dreampiercer", "Thought's End", "Oracle's Rebuke", "Sleepwalker", "The Unspoken", "Glass Thought"],
  Necrotic: ["Gravewhisper", "Morrow's Toll", "Pallbearer", "Last Harvest", "Hollow Saint", "Black Requiem", "Dirge Engine", "Mourning Star"],
  Radiant: ["Dawnpiercer", "Sunlit Vow", "Halo of Wrath", "Daybreak Oath", "Gilded Mercy", "The First Light", "Saint's Answer", "Aurora Lance"],
  Force: ["Aether Ram", "Voidhammer", "World's Reply", "Unmaking Bell", "Seventh Wall", "Starfall Engine", "The Firmament", "Weight of Heaven"],
};
const forms = ["Arbalest", "Repeater", "Trebuchet", "Scorpion", "Glaive", "Maul", "Lance", "Scepter", "Chakram", "Mangonel", "Longbow", "Pike", "Censer", "Ballista", "Wand", "Flail"];
function fantasyName(weapon, firstType, ordinal) {
  const pool = adjectives[firstType] ?? adjectives.Force;
  const name = pool[ordinal % pool.length];
  const words = weapon.name.toLowerCase();
  const form = /rifle|gun|launcher|missile|cannon|mortar|projector|nexus|rack|rail|laser|beam|rocket|artillery/.test(words)
    ? ["Arbalest", "Repeater", "Trebuchet", "Scorpion", "Longbow", "Ballista", "Mangonel"][ordinal % 7]
    : /blade|sword|knife|saber|claw|drill|whip|lance|axe|maul|hammer|staff/.test(words)
      ? ["Glaive", "Maul", "Lance", "Chakram", "Pike", "Flail"][ordinal % 6]
      : forms[ordinal % forms.length];
  return `${name} ${form}`;
}
function convertedProfile(profile, weapon, index) {
  const components = (profile.damage ?? []).map((damage, componentIndex) => {
    const oldProfile = oldById.get(weapon.id)?.profiles?.[index];
    const assigned = oldProfile?.damage?.[componentIndex]?.damageType ? { [damage.type]: oldProfile.damage[componentIndex].damageType } : {};
    return convertDamageComponent({ ...damage, _weaponId: weapon.id, _componentIndex: componentIndex }, assigned);
  });
  const ranges = (profile.range ?? []).map(({ type, val }) => ({
    sourceType: type, sourceValue: val,
    feet: ["Range", "Line", "Cone", "Blast", "Burst"].includes(type) ? Number(val) * 10 : null,
    reachFeet: type === "Threat" ? Number(val) * 10 : null,
    shape: ["Blast", "Line", "Cone", "Burst"].includes(type) ? type : null,
  }));
  const tagsById = new Map((weapon.tags ?? []).map((tag) => [tag.id, tag]));
  for (const tag of profile.tags ?? []) tagsById.set(tag.id, tag);
  return {
    name: `Mode ${index + 1}`,
    damage: components,
    ranges,
    tags: [...tagsById.values()],
    specialMechanicsPending: Boolean(profile.effect || profile.on_attack || profile.on_hit || profile.on_crit),
  };
}

const ordered = [...source].sort((a, b) => a.id.localeCompare(b.id));
const names = new Set(old.filter((w) => source.some((s) => s.id === w.originalId)).map((w) => w.name));
const result = ordered.map((weapon, ordinal) => {
  const prior = oldById.get(weapon.id);
  const profiles = (weapon.profiles?.length ? weapon.profiles : [weapon]).map((profile, index) => convertedProfile(profile, weapon, index));
  const firstType = profiles.flatMap((p) => p.damage).find((d) => d.damageType)?.damageType ?? "Force";
  let name = prior?.name ?? fantasyName(weapon, firstType, ordinal);
  while (names.has(name) && !prior) name = `${name} ${forms[(ordinal + names.size) % forms.length]}`;
  names.add(name);
  const mount = weapon.mount;
  const allTags = profiles.flatMap((profile) => profile.tags);
  const apTag = allTags.find((tag) => tag.id === "tg_ap");
  const limitedTag = allTags.find((tag) => tag.id === "tg_limited");
  const damageTypes = profiles.flatMap((p) => p.damage.map((d) => d.damageType));
  const primaryRange = profiles[0]?.ranges ?? [];
  const aoe = primaryRange.some((range) => range.shape === "Blast" || range.shape === "Cone" || range.shape === "Line" || range.shape === "Burst");
  const closeCombat = primaryRange.some((range) => range.reachFeet !== null);
  const farRange = primaryRange.some((range) => (range.feet ?? 0) >= 150);
  const roles = {
    Melee: "mounted striking weapon", Rifle: "mounted longbow", Cannon: "siege engine",
    Launcher: "alchemical mortar", CQB: "repeating crossbow", Nexus: "arcane swarm focus",
    Pistol: "hand bow", Projector: "spell-bolt projector", Ranged: "enchanted ranged arm",
  };
  const role = roles[weapon.type] ?? (closeCombat ? "mounted striking weapon" : aoe ? "enchanted siege engine" : "enchanted ranged arm");
  const reach = primaryRange.map((range) => range.reachFeet ? `with ${range.reachFeet}-foot reach` : range.shape ? `covering a ${range.feet}-foot ${range.shape.toLowerCase()}` : range.feet ? `reaching ${range.feet} feet` : null).filter(Boolean)[0];
  const typeList = [...new Set(profiles.flatMap((profile) => profile.damage.map((damage) => damage.damageType).filter(Boolean)))];
  const force = typeList.length ? `dealing ${typeList.join(" and ").toLowerCase()} harm` : "with no direct damage profile recorded";
  const purpose = closeCombat ? "for decisive close fighting" : aoe ? "for sweeping attacks" : farRange ? "for precision at a distance" : "for flexible battlefield use";
  const description = `${name} is a ${role} ${reach ?? ""} ${purpose}, ${force}.`.replaceAll("  ", " ").trim();
  return {
    originalId: weapon.id,
    weightClass: ({ Auxiliary: "Light", Main: "Medium", Heavy: "Heavy", Superheavy: "Super" })[mount], spCost: ({ Auxiliary: 1, Main: 2, Heavy: 3, Superheavy: 5 })[mount],
    name, description,
    profiles, apBonus: apTag ? Number(apTag.val ?? 1) : null, complexityRating: limitedTag ? Number(limitedTag.val ?? 1) : null,
    complexityTarget: (bonus) => limitedTag ? Math.max(1, 11 - Number(limitedTag.val ?? 1) - bonus) : null,
    damageTypes,
    pendingMechanics: profiles.some((profile) => profile.tags.length > 0 || profile.specialMechanicsPending),
  };
});
for (const weapon of result) weapon.complexityTarget = weapon.complexityRating ? { W: 11 - weapon.complexityRating - 1, X: 11 - weapon.complexityRating - 1, Y: 11 - weapon.complexityRating - 2, Z: 11 - weapon.complexityRating - 3 } : null;
fs.writeFileSync(outPath, JSON.stringify(result, null, 2) + "\n");
fs.writeFileSync(statePath, `${JSON.stringify({ counters, processedIds: result.map((weapon) => weapon.originalId) }, null, 2)}\n`);
console.log(`Converted ${result.length} weapons. Unique names: ${names.size}. Wheel state: ${JSON.stringify(counters)}`);
