/* eslint-disable @typescript-eslint/no-require-imports -- This deterministic CLI is CommonJS. */
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const source = JSON.parse(fs.readFileSync(path.join(root, "data/original-weapons.json"), "utf8"));
const { expectedLimitedValue } = require("./limited-expected-value.cjs");
const { extractEffectText, convertConditionText, conditionReviewFlags } = require("./convert-condition-text.cjs");
const { convertActionText, actionReviewFlags } = require("./convert-action-text.cjs");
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
const omniDamageTypes = ["Acid", "Bludgeoning", "Cold", "Fire", "Lightning", "Necrotic", "Piercing", "Poison", "Psychic", "Radiant", "Slashing", "Thunder"];
const criticalHitRules = {
  trigger: "natural_20",
  damageDiceMultiplier: 2,
  flatModifiersMultiplier: 1,
  grazeMinimumMultiplier: 1,
  selfDamageMultiplier: 1,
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
  if (type === "Burn") {
    const points = Number(value);
    return {
      originalType: type,
      damageType: "Force",
      damage: Number.isInteger(points) && points >= 0 ? `${points}d6` : value,
      unresolved: Number.isInteger(points) && points >= 0 ? null : `Pending Burn conversion: ${type}`,
      sourceValue: value,
      sourceComponents: [{ sourceIndex: component._componentIndex, originalType: type, sourceValue: value }],
    };
  }
  const mappedType = type === "Variable" ? "Omni" : wheels[type] ? assigned[type] : null;
  let damageType = mappedType;
  if (wheels[type] && !damageType) {
    damageType = wheels[type][counters[type] % wheels[type].length];
    counters[type] += 1;
  }
  return {
    originalType: type,
    damageType: damageType ?? null,
    damage,
    unresolved: type === "Variable" || wheels[type] ? null : `Pending conversion: ${type}`,
    sourceValue: value,
    sourceComponents: [{ sourceIndex: component._componentIndex, originalType: type, sourceValue: value }],
    ...(type === "Variable" ? { damageTypeChoices: omniDamageTypes } : {}),
  };
}

function normalizeProfileTags(weapon, profile) {
  const byId = new Map((weapon.tags ?? []).map((tag) => [tag.id, tag]));
  for (const tag of profile.tags ?? []) byId.set(tag.id, tag);
  const tags = [];
  let instability = null;
  let graze = null;
  let savage = false;
  let failing = false;
  let attackRollModifier = 0;
  let attackAdvantage = false;
  let attackDisadvantage = false;
  let smart = false;
  let thrownRangeFeet = null;
  let conversionReviewFlags = [];
  for (const tag of byId.values()) {
    if (tag.id === "tg_heat_self") {
      instability = Number(tag.val ?? 1);
    } else if (tag.id === "tg_danger_zone") {
      failing = true;
    } else if (tag.id === "tg_reliable") {
      graze = Number(tag.val ?? 0);
    } else if (tag.id === "tg_overkill") {
      savage = true;
    } else if (tag.id === "tg_ap") {
      attackRollModifier += Number(tag.val ?? 1);
    } else if (tag.id === "tg_accurate") {
      attackAdvantage = true;
    } else if (tag.id === "tg_inaccurate") {
      attackDisadvantage = true;
    } else if (tag.id === "tg_smart") {
      smart = true;
    } else if (tag.id === "tg_loading" || tag.id === "tg_limited" || tag.id === "tg_round") {
      // These source properties are represented as Complexity or effect frequency.
    } else if (tag.id === "tg_exotic") {
      // Availability is DM-controlled; Exotic is not exposed as a converted keyword.
    } else if (tag.id === "tg_seeking") {
      tags.push({ id: "tg_homing" });
    } else if (tag.id === "tg_ordnance") {
      tags.push({ id: "tg_siege" });
    } else if (tag.id === "tg_knockback") {
      tags.push({ id: "tg_knockback", val: Number(tag.val ?? 1) * 10, unit: "ft" });
    } else if (tag.id === "tg_thrown") {
      thrownRangeFeet = Number(tag.val ?? 0) * 10;
      tags.push({ id: "tg_thrown", val: thrownRangeFeet, unit: "ft" });
    } else if (tag.id === "tg_set_max_uses" || tag.id === "tg_set_damage_type") {
      // Omni is represented by the damage component, so the old selector tag is redundant.
      if (tag.id === "tg_set_max_uses") conversionReviewFlags.push("set_max_uses_source_effect_needs_review");
    } else {
      tags.push(tag);
    }
  }
  const textFields = [weapon.description, weapon.effect, weapon.on_attack, weapon.on_hit, weapon.on_crit, profile.effect, profile.on_attack, profile.on_hit, profile.on_crit, ...(weapon.actions ?? []).flatMap((action) => [action.trigger, action.detail]), ...(profile.actions ?? []).flatMap((action) => [action.trigger, action.detail])];
  if (textFields.some((text) => typeof text === "string" && /danger zone/i.test(text))) failing = true;
  const actionTexts = [...(weapon.actions ?? []), ...(profile.actions ?? [])].flatMap((action) => {
    if (typeof action.detail !== "string") return [];
    return [`${action.frequency ? `${action.frequency}, ` : ""}${action.detail}`];
  });
  const sourceEffects = [...new Set([weapon.effect, weapon.on_attack, weapon.on_hit, weapon.on_crit, profile.effect, profile.on_attack, profile.on_hit, profile.on_crit].flatMap(extractEffectText).concat(actionTexts))]
    .map((text) => text.replace(/(?:Additionally,\s*)?each time you perform a Full Repair,\s*reroll\s+(?:\d+)?d\d+(?:[+-]\d+)?\s+to determine this weapon[’']s Limited uses(?: and choose two)?[:,]?/i, "").replace(/\s+Additionally,\s*$/i, "").trim())
    .filter(Boolean);
  const conditionFlags = [...new Set(sourceEffects.flatMap(conditionReviewFlags))];
  const effectReviewRequired = sourceEffects.some((text) => /\b(?:heat|burn|reactor|heat capacity|limited uses?|charges?|danger zone|reliable|overkill|accuracy|smart|armor.?piercing)\b|\bAP\b/i.test(text));
  const cleanedEffects = sourceEffects.map((text) => convertConditionText(String(text).replace(/<br\s*\/?\s*>/gi, " ").replace(/<[^>]*>/g, "")).replace(/\b1\s*\/\s*round\b/gi, "Once per round"));
  const effects = cleanedEffects.map(convertActionText);
  const unresolvedActionFlags = [...new Set(cleanedEffects.flatMap(actionReviewFlags))];
  const specialMechanicsPending = sourceEffects.length > 0
    || (weapon.actions?.length ?? 0) > 0 || (profile.actions?.length ?? 0) > 0;
  return { tags, instability, graze, savage, failing, attackRollModifier, attackAdvantage, attackDisadvantage, smart, thrownRangeFeet, effects, effectReviewRequired, conditionReviewFlags: conditionFlags, actionReviewFlags: unresolvedActionFlags, conversionReviewFlags, specialMechanicsPending };
}

function mergeForceDamage(damage) {
  const forceComponents = damage.filter((component) => component.damageType === "Force" && component.unresolved === null);
  if (forceComponents.length < 2) return damage;
  const parsed = forceComponents.map((component) => {
    const matches = [...component.damage.matchAll(/(\d+)d(\d+)/g)];
    const expression = component.damage.replace(/\d+d\d+/g, "").replace(/[+\s]/g, "");
    return expression === "" && matches.length > 0 ? matches : null;
  });
  if (parsed.some((parts) => parts === null)) return damage;
  const dice = new Map();
  for (const parts of parsed) for (const [, count, sides] of parts) dice.set(sides, (dice.get(sides) ?? 0) + Number(count));
  const merged = {
    ...forceComponents[0],
    originalTypes: [...new Set(forceComponents.flatMap((component) => component.sourceComponents.map((source) => source.originalType)))],
    sourceComponents: forceComponents.flatMap((component) => component.sourceComponents),
    sourceValue: forceComponents.map((component) => component.sourceValue).join(" + "),
    damage: [...dice].map(([sides, count]) => `${count}d${sides}`).join(" + "),
  };
  const first = damage.indexOf(forceComponents[0]);
  return damage.filter((component) => component.damageType !== "Force" || component.unresolved !== null)
    .toSpliced(first, 0, merged);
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
function convertedProfile(profile, weapon, index, weaponAssignments) {
  const components = (profile.damage ?? []).map((damage, componentIndex) => {
    const oldProfile = oldById.get(weapon.id)?.profiles?.[index];
    const oldComponent = oldProfile?.damage?.find((part) => part.sourceComponents?.some((source) => source.sourceIndex === componentIndex && source.originalType === damage.type)) ?? oldProfile?.damage?.[componentIndex];
    const priorType = oldComponent?.damageType;
    if (wheels[damage.type] && !weaponAssignments.has(damage.type) && priorType) weaponAssignments.set(damage.type, priorType);
    const assignedType = weaponAssignments.get(damage.type);
    const assigned = wheels[damage.type] && assignedType ? { [damage.type]: assignedType } : {};
    const converted = convertDamageComponent({ ...damage, _weaponId: weapon.id, _componentIndex: componentIndex }, assigned);
    if (wheels[damage.type] && !weaponAssignments.has(damage.type)) weaponAssignments.set(damage.type, converted.damageType);
    return converted;
  });
  const mergedDamage = mergeForceDamage(components);
  const ranges = (profile.range ?? []).map(({ type, val }) => ({
    sourceType: type, sourceValue: val,
    feet: ["Range", "Line", "Cone", "Blast", "Burst"].includes(type) ? Number(val) * 10 : null,
    reachFeet: type === "Threat" ? Number(val) * 10 : null,
    shape: ["Blast", "Line", "Cone", "Burst"].includes(type) ? type : null,
  }));
  const rules = normalizeProfileTags(weapon, profile);
  return {
    name: `Mode ${index + 1}`,
    damage: mergedDamage,
    ranges,
    tags: rules.tags,
    attackRollModifier: rules.smart ? 0 : rules.attackRollModifier,
    attackAdvantage: rules.smart ? false : rules.attackAdvantage,
    attackDisadvantage: rules.smart ? false : rules.attackDisadvantage,
    sourceAttackRollModifier: rules.attackRollModifier,
    sourceAttackAdvantage: rules.attackAdvantage,
    sourceAttackDisadvantage: rules.attackDisadvantage,
    savingThrow: rules.smart ? { ability: "Intelligence", dc: "shell_save_dc", success: "negates_damage" } : null,
    thrownRangeFeet: rules.thrownRangeFeet,
    effects: rules.effects.map((text) => convertActionText(convertConditionText(text))),
    actionReviewFlags: rules.actionReviewFlags,
    conversionReviewFlags: rules.conversionReviewFlags,
    effectReviewRequired: rules.effectReviewRequired,
    conditionReviewFlags: rules.conditionReviewFlags,
    instability: rules.instability === null ? null : { value: rules.instability, trigger: "on_attack", selfDamage: `${rules.instability}d4 Force`, target: "attached_appendage" },
    graze: rules.graze,
    savage: rules.savage ? { rerollOn: 1, selfDamage: "1d4 Force per reroll", target: "attached_appendage", selfDamageCanTriggerSavage: false } : null,
    failing: rules.failing,
    specialMechanicsPending: rules.specialMechanicsPending,
  };
}

const ordered = [...source].sort((a, b) => a.id.localeCompare(b.id));
const names = new Set(old.filter((w) => source.some((s) => s.id === w.originalId)).map((w) => w.name));
const result = ordered.map((weapon, ordinal) => {
  const prior = oldById.get(weapon.id);
  const weaponAssignments = new Map();
  const profiles = (weapon.profiles?.length ? weapon.profiles : [weapon]).map((profile, index) => convertedProfile(profile, weapon, index, weaponAssignments));
  const firstType = profiles.flatMap((p) => p.damage).find((d) => d.damageType)?.damageType ?? "Force";
  let name = prior?.name ?? fantasyName(weapon, firstType, ordinal);
  while (names.has(name) && !prior) name = `${name} ${forms[(ordinal + names.size) % forms.length]}`;
  names.add(name);
  const mount = weapon.mount;
  const sourceTags = [...(weapon.tags ?? []), ...(weapon.profiles ?? []).flatMap((profile) => profile.tags ?? [])];
  const limitedTag = sourceTags.find((tag) => tag.id === "tg_limited");
  const loading = sourceTags.some((tag) => tag.id === "tg_loading");
  const originalLimited = limitedTag ? String(limitedTag.val ?? 1) : null;
  const expectedLimited = limitedTag ? expectedLimitedValue(originalLimited) : null;
  const unresolvedLimited = Boolean(limitedTag && expectedLimited === null);
  const complexity = unresolvedLimited ? null : (loading || limitedTag ? Math.max(loading ? 4 : 0, limitedTag ? 11 - expectedLimited : 0) : null);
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
    profiles,
    criticalHitRules,
    complexity,
    complexitySource: limitedTag ? { originalLimited, expectedLimited, loading } : loading ? { originalLimited: "7 (assumed)", expectedLimited: 7, loading } : null,
    complexityReviewRequired: unresolvedLimited,
    complexityCheck: complexity === null ? null : { formula: "1d10 + generation bonus >= Complexity", failedActionConsumed: true, autoSuccessWhenImpossibleToFail: true },
    damageTypes,
    pendingMechanics: profiles.some((profile) => profile.tags.length > 0 || profile.specialMechanicsPending || profile.damage.some((part) => part.unresolved)),
  };
});
fs.writeFileSync(outPath, JSON.stringify(result, null, 2) + "\n");
fs.writeFileSync(statePath, `${JSON.stringify({ counters, processedIds: result.map((weapon) => weapon.originalId), ...(savedState?.equipmentCounters ? { equipmentCounters: savedState.equipmentCounters } : {}) }, null, 2)}\n`);
console.log(`Converted ${result.length} weapons. Unique names: ${names.size}. Wheel state: ${JSON.stringify(counters)}`);
