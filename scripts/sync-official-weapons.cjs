/* eslint-disable @typescript-eslint/no-require-imports -- This deterministic CLI is CommonJS. */
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const sources = JSON.parse(fs.readFileSync(path.join(root, "data/weapon-sources.json"), "utf8"));
const allowedMounts = new Set(["Auxiliary", "Main", "Heavy", "Superheavy"]);

async function json(url) {
  const response = await fetch(url, { headers: { "User-Agent": "Shell-Hangar-official-data-import/1.0" } });
  if (!response.ok) throw new Error(`${response.status} while fetching ${url}`);
  return response.json();
}

(async () => {
  const imported = [];
  for (const source of sources) {
    const url = `https://raw.githubusercontent.com/${source.repository}/${source.revision}/lib/weapons.json`;
    let weapons;
    try { weapons = await json(url); }
    catch (error) {
      if (source.count === 0) continue;
      throw error;
    }
    for (const weapon of weapons) {
      if (!allowedMounts.has(weapon.mount)) continue;
      imported.push({ ...weapon, _source: { ...source, repository: source.repository, revision: source.revision } });
    }
  }
  imported.sort((a, b) => a.id.localeCompare(b.id));
  const ids = new Set();
  for (const weapon of imported) {
    if (ids.has(weapon.id)) throw new Error(`Duplicate source weapon id: ${weapon.id}`);
    ids.add(weapon.id);
  }
  fs.writeFileSync(path.join(root, "data/original-weapons.json"), `${JSON.stringify(imported, null, 2)}\n`);
  console.log(`Synced ${imported.length} official player-mount weapons from pinned repositories.`);
})();
