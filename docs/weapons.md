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

All 122 names are unique. Names and short fantasy descriptions are generated after assigning the damage wheels, using the assigned damage type, weapon shape, range, and area profile. Treat these as first-pass generated names/descriptions; they still need a human editorial pass for especially distinctive weapon identities.

Structured damage in the public sources has 157 components. The four requested wheels converted 143 components:

| D&D type | Components |
| --- | ---: |
| Slashing | 18 |
| Bludgeoning | 18 |
| Piercing | 18 |
| Poison | 17 |
| Fire | 4 |
| Cold | 4 |
| Lightning | 4 |
| Thunder | 4 |
| Acid | 4 |
| Psychic | 16 |
| Necrotic | 16 |
| Radiant | 16 |
| Force | 4 |

The remaining 14 components have source types outside the supplied wheels: 10 `Burn` and 4 `Variable`. Their dice or flat values are transformed, but their damage types remain explicitly pending. The full original component and its source type remain in the audit archive. Range, threat, and area measurements use 10 feet per source space while retaining the original category in the converted data.

`AP` is displayed as an attack bonus and `Limited` uses the generation-based Complexity target. Other tags and special effect text remain preserved in the source archive; their conversions are marked pending. Self-generated Heat tags stay separate metadata. The catalog does not resolve attacks, conditional damage embedded in prose, or combat behavior.

## Equipment and persistence

The single shared Shell has Core, Hull, Left Arm, Right Arm, Left Leg, and Right Leg structures. For this first pass, each structure displays the Shell's calculated base AHP. Only arms and legs accept equipment. Equipment is stored as distinct UUID instances in Supabase. The database function checks structure eligibility and the Shell's current SP total during each equipment write. Generation changes recalculate capacity and retain existing equipment; an over-capacity build is shown and cannot accept another weapon.

Run `npm run weapons:sync` to fetch the pinned official source revisions and regenerate the converted JSON. Existing names and damage assignments are kept by source weapon ID; wheel positions persist in `data/damage-wheel-state.json` so newly added records continue each independent wheel. `npm run weapons:seed` exports an idempotent Supabase upsert that only refreshes converted details for existing IDs and inserts newly imported IDs. Update repository revisions in `data/weapon-sources.json` deliberately when refreshing official sources.
