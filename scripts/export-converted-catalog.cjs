/* eslint-disable @typescript-eslint/no-require-imports -- This deterministic CLI is CommonJS. */
const fs = require("node:fs");
const path = require("node:path");
const weapons = require("../data/converted-weapons.json");
const destination = path.resolve(process.argv[2] ?? "data/weapon-catalog-refresh.sql");

function quote(value) { return `'${String(value).replaceAll("'", "''")}'`; }
function details(weapon) {
  return {
    profiles: weapon.profiles.map((profile) => ({
      name: profile.name,
      damage: profile.damage.map(({ damage, damageType, unresolved, damageTypeChoices }) => ({ damage, damageType, unresolved, ...(damageTypeChoices ? { damageTypeChoices } : {}) })),
      ranges: profile.ranges,
      tags: profile.tags,
      attackRollModifier: profile.attackRollModifier,
      attackAdvantage: profile.attackAdvantage,
      attackDisadvantage: profile.attackDisadvantage,
      sourceAttackRollModifier: profile.sourceAttackRollModifier,
      sourceAttackAdvantage: profile.sourceAttackAdvantage,
      sourceAttackDisadvantage: profile.sourceAttackDisadvantage,
      savingThrow: profile.savingThrow,
      thrownRangeFeet: profile.thrownRangeFeet,
      effects: profile.effects,
      effectReviewRequired: profile.effectReviewRequired,
      conditionReviewFlags: profile.conditionReviewFlags,
      actionReviewFlags: profile.actionReviewFlags,
      conversionReviewFlags: profile.conversionReviewFlags,
      instability: profile.instability,
      graze: profile.graze,
      savage: profile.savage,
      failing: profile.failing,
      specialMechanicsPending: profile.specialMechanicsPending,
    })),
    damage: weapon.profiles.flatMap((profile) => profile.damage.map(({ damage, damageType, unresolved, damageTypeChoices }) => ({ damage, damageType, unresolved, ...(damageTypeChoices ? { damageTypeChoices } : {}) }))),
    ranges: weapon.profiles.flatMap((profile) => profile.ranges),
    criticalHitRules: weapon.criticalHitRules,
    complexity: weapon.complexity,
    complexityCheck: weapon.complexityCheck,
    complexityReviewRequired: weapon.complexityReviewRequired,
    description: weapon.description,
    pendingMechanics: weapon.pendingMechanics,
  };
}
const rows = weapons.map((weapon) => `  (${quote(weapon.originalId)}, ${quote(weapon.name)}, ${quote(weapon.weightClass)}, ${weapon.spCost}, ${quote(JSON.stringify(details(weapon)))}::jsonb)`).join(",\n");
const sql = `-- Generated from data/converted-weapons.json. Existing wheel assignments are preserved by the converter.\ninsert into public.shell_weapon_catalog (weapon_id,fantasy_name,weight_class,sp_cost,details) values\n${rows}\non conflict (weapon_id) do update set fantasy_name = excluded.fantasy_name, details = excluded.details;\n`;
fs.mkdirSync(path.dirname(destination), { recursive: true });
fs.writeFileSync(destination, sql);
console.log(`Wrote converted catalog seed for ${weapons.length} weapons to ${destination}`);
