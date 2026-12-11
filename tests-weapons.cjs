const assert = require("node:assert/strict");
const fs = require("node:fs");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");
const weapons = require("./data/converted-weapons.json");
const source = require("./data/original-weapons.json");
const sourceById = new Map(source.map((weapon) => [weapon.id, weapon]));

assert.equal(weapons.length, source.length);
assert.equal(weapons.length, 122);
assert.equal(new Set(weapons.map((weapon) => weapon.originalId)).size, weapons.length);
assert.equal(new Set(weapons.map((weapon) => weapon.name)).size, weapons.length);
assert.deepEqual(weapons.map((weapon) => weapon.name), [...weapons.map((weapon) => weapon.name)].sort((a, b) => {
  const idA = weapons.find((item) => item.name === a).originalId;
  const idB = weapons.find((item) => item.name === b).originalId;
  return idA.localeCompare(idB);
}));
assert.deepEqual(weapons.reduce((counts, weapon) => ({ ...counts, [weapon.weightClass]: (counts[weapon.weightClass] ?? 0) + 1 }), {}), {
  Heavy: 28, Super: 15, Medium: 62, Light: 17,
});
assert.deepEqual(weapons.reduce((counts, weapon) => {
  for (const profile of weapon.profiles) for (const damage of profile.damage) {
    if (damage.damageType) counts[damage.damageType] = (counts[damage.damageType] ?? 0) + 1;
  }
  return counts;
}, {}), {
  Psychic: 16, Necrotic: 16, Radiant: 16,
  Slashing: 18, Bludgeoning: 18, Piercing: 18, Poison: 17,
  Fire: 4, Cold: 4, Lightning: 4, Thunder: 4, Acid: 4, Force: 4,
});

const byId = new Map(weapons.map((weapon) => [weapon.originalId, weapon]));
for (const [id, expected] of Object.entries({
  mw_anti_materiel_rifle: "4d6",
  mw_pistol: "1d6",
  mw_missile_rack: "1d6 + 1d4",
  mw_smartgun: "4d4",
})) {
  assert.equal(byId.get(id).profiles[0].damage[0].damage, expected, `${id} damage conversion`);
}
const wheelState = require("./data/damage-wheel-state.json");
assert.deepEqual(wheelState.counters, { Kinetic: 71, Explosive: 20, Energy: 48, Heat: 4 });
const before = crypto.createHash("sha256").update(fs.readFileSync("data/converted-weapons.json")).digest("hex");
execFileSync(process.execPath, ["scripts/convert-weapons.cjs"]);
const after = crypto.createHash("sha256").update(fs.readFileSync("data/converted-weapons.json")).digest("hex");
assert.equal(after, before, "repeated conversion must preserve names and assigned damage types");
for (const weapon of weapons) {
  assert.equal(weapon.spCost, ({ Light: 1, Medium: 2, Heavy: 3, Super: 5 })[weapon.weightClass]);
  assert.ok(sourceById.has(weapon.originalId), `${weapon.originalId} links to its retained source record`);
  assert.equal("originalName" in weapon, false, "source names stay out of the converted catalog");
  assert.equal("manufacturer" in weapon, false, "manufacturer text stays out of the converted catalog");
}
console.log("Official weapon catalog checks passed.");
