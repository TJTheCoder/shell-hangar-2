const assert = require("node:assert/strict");
const fs = require("node:fs");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");
const weapons = require("./data/converted-weapons.json");
const source = require("./data/original-weapons.json");
const sourceById = new Map(source.map((weapon) => [weapon.id, weapon]));
const byId = new Map(weapons.map((weapon) => [weapon.originalId, weapon]));
const { expectedLimitedValue } = require("./scripts/limited-expected-value.cjs");

assert.equal(weapons.length, 122);
assert.equal(source.length, 122);
assert.equal(new Set(weapons.map((weapon) => weapon.originalId)).size, weapons.length);
assert.equal(new Set(weapons.map((weapon) => weapon.name)).size, weapons.length);
assert.equal(weapons.reduce((count, weapon) => count + weapon.profiles.length, 0), 143);
assert.deepEqual(weapons.reduce((counts, weapon) => ({ ...counts, [weapon.weightClass]: (counts[weapon.weightClass] ?? 0) + 1 }), {}), {
  Heavy: 28, Super: 15, Medium: 62, Light: 17,
});
assert.deepEqual(weapons.reduce((counts, weapon) => {
  for (const profile of weapon.profiles) for (const damage of profile.damage) {
    if (damage.damageType) counts[damage.damageType] = (counts[damage.damageType] ?? 0) + 1;
  }
  return counts;
}, {}), {
  Psychic: 16, Necrotic: 14, Radiant: 18,
  Slashing: 17, Bludgeoning: 16, Piercing: 18, Poison: 20,
  Fire: 4, Cold: 5, Lightning: 3, Thunder: 4, Acid: 4, Force: 12, Omni: 4,
});

const sourceProfileList = (weapon) => weapon.profiles?.length ? weapon.profiles : [weapon];
const sourceDamage = source.flatMap((weapon) => sourceProfileList(weapon).flatMap((profile) => profile.damage ?? []));
assert.equal(sourceDamage.length, 157);
assert.equal(sourceDamage.filter((damage) => damage.type === "Burn").length, 10);
assert.equal(sourceDamage.filter((damage) => damage.type === "Variable").length, 4);
assert.equal(weapons.flatMap((weapon) => weapon.profiles.flatMap((profile) => profile.damage)).filter((damage) => damage.unresolved).length, 0);

let burnComponents = 0;
let attackModifiers = 0;
const keywordCounts = { Instability: 0, Failing: 0, Graze: 0, Savage: 0, Omni: 0 };
const propertyCounts = { Loading: 0, Limited: 0, Accurate: 0, Inaccurate: 0, Smart: 0, Arcing: 0, Seeking: 0, Knockback: 0, Ordnance: 0, Thrown: 0, Round: 0 };
for (const sourceWeapon of source) {
  const converted = byId.get(sourceWeapon.id);
  assert.ok(converted, `${sourceWeapon.id} is converted`);
  const rawProfiles = sourceProfileList(sourceWeapon);
  const sourceTypeAssignment = new Map();
  for (let profileIndex = 0; profileIndex < rawProfiles.length; profileIndex++) {
    const raw = rawProfiles[profileIndex];
    const profile = converted.profiles[profileIndex];
    assert.ok(profile, `${sourceWeapon.id} mode ${profileIndex + 1} exists`);
    const rawTags = new Map((sourceWeapon.tags ?? []).map((tag) => [tag.id, tag]));
    for (const tag of raw.tags ?? []) rawTags.set(tag.id, tag);
    const convertedAP=Number(rawTags.get("tg_ap")?.val ?? (rawTags.has("tg_ap") ? 1 : 0));
    assert.equal(profile.attackRollModifier, rawTags.has("tg_smart") ? 0 : convertedAP, `${sourceWeapon.id} AP conversion`);
    if(rawTags.has("tg_smart")) assert.equal(profile.sourceAttackRollModifier,convertedAP,"save-based weapons retain AP internally without applying it to attack rolls");
    const rawTagIds = new Set([...rawTags.keys()]);
    if (rawTagIds.has("tg_loading")) propertyCounts.Loading++;
    if (rawTagIds.has("tg_limited")) propertyCounts.Limited++;
    if (rawTagIds.has("tg_accurate")) propertyCounts.Accurate++;
    if (rawTagIds.has("tg_inaccurate")) propertyCounts.Inaccurate++;
    if (rawTagIds.has("tg_smart")) { propertyCounts.Smart++; assert.deepEqual(profile.savingThrow, { ability: "Intelligence", dc: "shell_save_dc", success: "negates_damage" }); } else assert.equal(profile.savingThrow, null);
    if (rawTagIds.has("tg_arcing")) { propertyCounts.Arcing++; assert.ok(profile.tags.some((tag) => tag.id === "tg_arcing")); }
    if (rawTagIds.has("tg_seeking")) { propertyCounts.Seeking++; assert.ok(profile.tags.some((tag) => tag.id === "tg_homing")); }
    if (rawTagIds.has("tg_ordnance")) { propertyCounts.Ordnance++; assert.ok(profile.tags.some((tag) => tag.id === "tg_siege")); }
    if (rawTagIds.has("tg_thrown")) { propertyCounts.Thrown++; const raw = rawTags.get("tg_thrown"); assert.equal(profile.thrownRangeFeet, Number(raw.val ?? 0) * 10); assert.ok(profile.tags.some((tag) => tag.id === "tg_thrown" && tag.val === Number(raw.val ?? 0) * 10)); }
    if (rawTagIds.has("tg_knockback")) { propertyCounts.Knockback++; const raw = rawTags.get("tg_knockback"); assert.ok(profile.tags.some((tag) => tag.id === "tg_knockback" && tag.val === Number(raw.val ?? 1) * 10)); }
    if (rawTagIds.has("tg_round")) { propertyCounts.Round++; assert.ok(profile.effects.some((effect) => /once per round/i.test(effect)) || profile.effectReviewRequired); }
    assert.equal(profile.tags.some((tag) => ["tg_accurate", "tg_inaccurate", "tg_smart", "tg_seeking", "tg_ordnance", "tg_loading", "tg_limited", "tg_round", "tg_ap"].includes(tag.id)), false, `${sourceWeapon.id} has no obsolete converted tags`);
    assert.equal(profile.attackAdvantage, !rawTagIds.has("tg_smart") && rawTagIds.has("tg_accurate"));
    assert.equal(profile.attackDisadvantage, !rawTagIds.has("tg_smart") && rawTagIds.has("tg_inaccurate"));
    assert.equal(profile.effects.some((effect) => /\b(?:Limited|Loading|Accurate|Inaccurate|Smart|Seeking|Ordnance)\b/i.test(effect)), false, `${sourceWeapon.id} has no obsolete property terminology in UI effects`);
    if (profile.attackRollModifier) attackModifiers++;
    if (profile.instability) keywordCounts.Instability++;
    if (profile.failing) keywordCounts.Failing++;
    if (profile.graze !== null) keywordCounts.Graze++;
    if (profile.savage) keywordCounts.Savage++;
    for (let damageIndex = 0; damageIndex < (raw.damage ?? []).length; damageIndex++) {
      const original = raw.damage[damageIndex];
      const mapped = profile.damage.find((part) => part.sourceComponents?.some((component) => component.sourceIndex === damageIndex));
      assert.ok(mapped, `${sourceWeapon.id} source damage ${profileIndex + 1}:${damageIndex + 1} maps to a catalog component`);
      if (["Kinetic", "Explosive", "Energy", "Heat"].includes(original.type)) {
        if (sourceTypeAssignment.has(original.type)) assert.equal(mapped.damageType, sourceTypeAssignment.get(original.type), `${sourceWeapon.id} keeps ${original.type} consistent across modes`);
        else sourceTypeAssignment.set(original.type, mapped.damageType);
      }
      if (original.type === "Burn") {
        burnComponents++;
        assert.equal(mapped.damageType, "Force");
        assert.equal(mapped.unresolved, null);
        assert.ok(mapped.damage.includes(`${Number(original.val)}d6`), `${sourceWeapon.id} converts Burn to immediate d6 Force dice`);
      }
      if (original.type === "Variable") {
        keywordCounts.Omni++;
        assert.equal(mapped.damageType, "Omni");
        assert.equal(mapped.unresolved, null);
        assert.ok(mapped.damageTypeChoices.includes("Thunder"));
        assert.equal(mapped.damageTypeChoices.includes("Force"), false);
      }
    }
    assert.equal(profile.tags.some((tag) => ["tg_ap", "tg_heat_self", "tg_danger_zone", "tg_reliable", "tg_overkill", "tg_set_damage_type"].includes(tag.id)), false, `${sourceWeapon.id} exposes no obsolete keyword tags`);
    assert.deepEqual(converted.criticalHitRules, { trigger: "natural_20", damageDiceMultiplier: 2, flatModifiersMultiplier: 1, grazeMinimumMultiplier: 1, selfDamageMultiplier: 1 });
  }
}
assert.equal(burnComponents, 10);
assert.deepEqual(propertyCounts, { Loading: 16, Limited: 9, Accurate: 16, Inaccurate: 13, Smart: 14, Arcing: 9, Seeking: 6, Knockback: 17, Ordnance: 12, Thrown: 4, Round: 1 });
const sourceTagsFor = (weapon) => [...(weapon.tags ?? []), ...(weapon.profiles ?? []).flatMap((profile) => profile.tags ?? [])];
for (const original of source) {
  const tags = sourceTagsFor(original);
  const limited = tags.find((tag) => tag.id === "tg_limited");
  const loading = tags.some((tag) => tag.id === "tg_loading");
  const expectedLimited = limited ? expectedLimitedValue(limited.val ?? 1) : null;
  const expected = limited && expectedLimited === null ? null : (limited || loading ? Math.max(loading ? 4 : 0, limited ? 11 - expectedLimited : 0) : null);
  const item = byId.get(original.id);
  assert.equal(item.complexity, expected, `${original.id} Complexity comes from original Limited and Loading`);
  assert.equal(item.complexityReviewRequired, Boolean(limited && expectedLimited === null), `${original.id} flags variable Limited values`);
}
assert.equal(byId.get("mw_daisy_cutter").complexity, 9, "Limited 2 becomes Complexity 9");
assert.equal(byId.get("mw_anti_materiel_rifle").complexity, 4, "Loading becomes Complexity 4");
assert.equal(weapons.flatMap((weapon) => weapon.profiles).filter((profile) => profile.attackRollModifier !== 0).length, 20);
assert.equal(weapons.flatMap((weapon) => weapon.profiles).filter((profile) => profile.savingThrow).length, 14);
assert.equal(expectedLimitedValue("1d6+2"), 6);
assert.equal(expectedLimitedValue("2d6"), 7);
assert.equal(expectedLimitedValue("d6 + 2d4 - 1"), 8);
assert.equal(expectedLimitedValue("1d6/2"), null);
assert.equal(byId.get("mw_prototype_1").complexity, 5);
assert.equal(byId.get("mw_prototype_2").complexity, 5);
assert.equal(byId.get("mw_prototype_3").complexity, 4);
assert.equal(byId.get("mw_prototype_1").complexityReviewRequired, false);
assert.equal(byId.get("mw_prototype_2").complexityReviewRequired, false);
assert.equal(byId.get("mw_prototype_3").complexityReviewRequired, false);
assert.equal(byId.get("mw_prototype_1").profiles[0].effectReviewRequired, false, "the resolved use-count clause is not left as an effect review");
assert.equal(byId.get("mw_prototype_1").profiles[0].effects.some((effect) => /Limited uses/i.test(effect)), false, "finite use counts are omitted from the player-facing effect");
assert.equal(attackModifiers, 20, "Smart profiles do not apply attack-roll modifiers");
assert.deepEqual(keywordCounts, { Instability: 28, Failing: 3, Graze: 21, Savage: 18, Omni: 4 });
assert.equal(byId.get("mw_cutter_mkii_plasma_torch").profiles[0].damage.some((part) => part.damageType === "Force" && part.damage.includes("1d4") && part.damage.includes("1d6")), true, "Burn combines with same-profile Force damage");
assert.equal(byId.get("mw_gravity_gun").profiles[0].damage.length, 0);
assert.equal(byId.get("mw_lancaster_integrated").profiles[0].damage.length, 0);

const wheelState = require("./data/damage-wheel-state.json");
assert.deepEqual(wheelState.counters, { Kinetic: 71, Explosive: 20, Energy: 48, Heat: 4 });
const before = crypto.createHash("sha256").update(fs.readFileSync("data/converted-weapons.json")).digest("hex");
execFileSync(process.execPath, ["scripts/convert-weapons.cjs"]);
const after = crypto.createHash("sha256").update(fs.readFileSync("data/converted-weapons.json")).digest("hex");
assert.equal(after, before, "repeated conversion must preserve names, damage assignments, and mechanics");
const wheelStateAfter = JSON.parse(fs.readFileSync("data/damage-wheel-state.json", "utf8"));
assert.deepEqual(wheelStateAfter.counters, wheelState.counters, "weapon conversion preserves the established weapon wheel counters");
assert.deepEqual(wheelStateAfter.equipmentCounters, wheelState.equipmentCounters, "weapon conversion preserves independent equipment wheel counters");
for (const weapon of weapons) {
  assert.equal(weapon.spCost, ({ Light: 1, Medium: 2, Heavy: 3, Super: 5 })[weapon.weightClass]);
  assert.ok(sourceById.has(weapon.originalId), `${weapon.originalId} links to its retained source record`);
  assert.equal("originalName" in weapon, false, "source names stay out of the converted catalog");
  assert.equal("manufacturer" in weapon, false, "manufacturer text stays out of the converted catalog");
  assert.equal("apBonus" in weapon, false, "the old AP field is not exposed alongside attackRollModifier");
}
console.log("Approved weapon mechanic conversion checks passed.");
