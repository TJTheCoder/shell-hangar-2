# Weapon catalog and conversion

## Imported sources

The import uses pinned, structured `weapons.json` files from Massif Press repositories. The immutable source revisions and per-pack counts are recorded in [`data/weapon-sources.json`](../data/weapon-sources.json); `data/original-weapons.json` retains the complete source records for audit and later conversion work. The source archive is server-side project data and is never returned by the site API. The public converted catalog contains only fantasy names, converted values, source IDs needed to equip an item, and converted property data.

The official [Massif Press Lancer catalog](https://massif-press.itch.io/) and the [COMP/CON content-pack guide](https://github.com/massif-press/compcon/wiki/A-Guide-to-COMP-CON-%3D-Content-Manager) describe the official player-facing LCP sources. The import is limited to the public Massif Press structured repositories below; no third-party homebrew, NPC-only gear, paid-only file, or unreleased playtest data was used.

| Source repository | Imported weapons |
| --- | ---: |
| [Core data](https://github.com/massif-press/lancer-data) | 84 |
| [The Long Rim](https://github.com/massif-press/long-rim-data) | 11 |
| [No Room for a Wallflower](https://github.com/massif-press/wallflower-data) | 6 |
| [Karrakin Trade Baronies](https://github.com/massif-press/ktb-data) | 4 |
| [Dustgrave](https://github.com/massif-press/dustgrave-data) | 7 |
| [Siren's Song: A Mountain's Remorse](https://github.com/massif-press/ssmr-data) | 1 |
| [Operation Winter Scar](https://github.com/massif-press/ows-data) | 7 |
| [Operation Solstice Rain](https://github.com/massif-press/osr-data) | 2 |
| **Total** | **122** |

The public [Shadow of the Wolf data repository](https://github.com/massif-press/sotw-data) was checked and has no `weapons.json`, so it contributes no weapon records. All 122 imported entries have one of the four player mount classes. Two structured entries have no damage component: `mw_gravity_gun` and `mw_lancaster_integrated`; their absence is retained rather than inferred.

## Converted catalog

| Shell class | Source mount | SP cost | Count |
| --- | --- | ---: | ---: |
| Light | Auxiliary | 1 | 17 |
| Medium | Main | 2 | 62 |
| Heavy | Heavy | 3 | 28 |
| Super | Superheavy | 5 | 15 |

All 122 weapon names were written individually and are unique. Their short descriptions retain the converted form, range, and damage information. When a weapon has several modes with the same source damage category, those modes share one fantasy damage type, selected from that category’s existing rotating wheel assignment.

The source contains 157 structured damage components; the catalog has 155 profile components after same-profile Force dice were combined in two cases. The catalog keeps alternate modes consistent within each original wheel category. Direct Burn and Omni conversion does not advance wheel counters; the saved counters remain unchanged. Force components in a profile are combined when their dice can be represented together:

| D&D type | Components |
| --- | ---: |
| Slashing | 17 |
| Bludgeoning | 16 |
| Piercing | 18 |
| Poison | 20 |
| Fire | 4 |
| Cold | 5 |
| Lightning | 3 |
| Thunder | 4 |
| Acid | 4 |
| Psychic | 16 |
| Necrotic | 14 |
| Radiant | 18 |
| Force | 12 |
| Omni | 4 |

Each point of source Burn becomes immediate 1d6 Force damage. The four Variable components become Omni, allowing any standard D&D 5e damage type except Force; Omni choices do not advance a wheel. Original type and source value mappings remain in the local converted records, and complete source records remain in the audit archive. Range, threat, and area measurements use 10 feet per source space while retaining the original category in the converted data.

Armor-Piercing adds its converted bonus directly to the weapon attack roll. Accurate and Inaccurate become advantage and disadvantage; Smart profiles call for an Intelligence save against the Shell Save DC. Arcing remains Arcing; Seeking becomes Homing; Ordnance becomes Siege. Knockback and Thrown distances are shown in feet. Loading becomes Complexity 4, while numeric Limited N becomes Complexity 11 − N; the check is `1d10 + generation bonus ≥ Complexity`. A failed check consumes the attempted action. Variable Limited formulas remain flagged for review. Round restrictions are included in the effect text.

Shells receive 2 Action Points per turn plus normal movement. Action costs and timing are described in the equipment UI; it does not simulate combat actions. The approved keyword set is Omni, Instability, Failing, Graze, Savage, Arcing, Homing, Knockback, Siege, Thrown, and Complexity. Critical hits follow standard D&D rules: on a critical attack roll, double damage dice, not flat modifiers, Graze floors, or Instability/Savage self-damage. Save-based profiles do not critically hit. Unsupported source effects are listed in the [action-property exception review](action-property-exceptions.md); previous Burn and reactor Heat exceptions remain in the [damage-mechanics review](damage-mechanics-exceptions.md). See the [complete Complexity table and rates](complexity-action-review.md).

## Equipment and persistence

The single shared Shell has Core, Hull, Left Arm, Right Arm, Left Leg, and Right Leg structures. The UI calculates maximum AHP and lets the user set current AHP independently for each mounted arm or leg. Equipment is Failing when its attached appendage is at or below half maximum AHP. This display state is local to the current browser session. Equipment is stored as distinct UUID instances in Supabase. The database function checks structure eligibility and the Shell's current SP total during each equipment write. Generation changes recalculate capacity and retain existing equipment; an over-capacity build is shown and cannot accept another weapon.

Run `npm run weapons:sync` to fetch the pinned official source revisions and regenerate the converted JSON. Existing names and damage assignments are kept by source weapon ID. Modes that share a source damage category reuse one fantasy type per weapon; Burn, Omni, Instability, and Savage Force damage do not advance wheels. Wheel positions persist in `data/damage-wheel-state.json` so newly added records continue each independent wheel. `npm run weapons:seed` exports an idempotent Supabase upsert that refreshes fantasy names and converted details for existing IDs and inserts newly imported IDs. Update repository revisions in `data/weapon-sources.json` deliberately when refreshing official sources.
