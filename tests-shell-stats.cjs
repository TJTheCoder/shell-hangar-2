const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const source = fs.readFileSync('lib/shell.ts', 'utf8');
const js = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 });
const Module = module.constructor;
const mod = new Module('shell.ts', module);
mod._compile(js, 'shell.ts');
const { calculateShellStats } = mod.exports;
const expected = {
  W: { hase: 2, ahp: 17, spares: 6, complexityBonus: 1, attackBonus: 3, techAttackBonus: 2, ac: 14, savingThrow: 4, sensors: '100 ft.', saveDc: 13, systemPoints: 17 },
  X: { hase: 3, ahp: 21, spares: 6, complexityBonus: 1, attackBonus: 5, techAttackBonus: 3, ac: 15, savingThrow: 5, sensors: '100 ft.', saveDc: 15, systemPoints: 19 },
  Y: { hase: 5, ahp: 29, spares: 7, complexityBonus: 2, attackBonus: 9, techAttackBonus: 5, ac: 18, savingThrow: 8, sensors: '100 ft.', saveDc: 19, systemPoints: 24 },
  Z: { hase: 6, ahp: 33, spares: 8, complexityBonus: 3, attackBonus: 11, techAttackBonus: 6, ac: 20, savingThrow: 10, sensors: '100 ft.', saveDc: 21, systemPoints: 27 },
};
for (const [generation, want] of Object.entries(expected)) {
 const got = calculateShellStats(generation);
 assert.deepEqual(got.hase, { hull: want.hase, agility: want.hase, systems: want.hase, engineering: want.hase });
 for (const [key, value] of Object.entries(want)) if (key !== 'hase') assert.equal(got[key], value, `${generation}.${key}`);
 console.log(`Generation ${generation}: passed`);
}
