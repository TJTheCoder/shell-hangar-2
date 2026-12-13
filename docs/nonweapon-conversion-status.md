# Nonweapon conversion progress

> **Release snapshot, 2026-12-13 (supersedes older status statements below):** the authoritative registry contains 425 reviewed nonweapon source records: 151 complete and 274 blocked, with none unreviewed. The release-ready catalog is 50 Standard Systems, 87 Frame Spec source records representing 73 unique selections, 10 Core Systems, and 4 deployables through their granting equipment. All 122 weapons are complete. The completed-only migration is prepared but has not been applied to production. See `docs/gold-master-validation.md` for current verification and production status.

`data/nonweapon-manual-conversions.json` stores individually written records. The deterministic converter retains original records, stable IDs, damage-wheel assignments, and the original source names. `data/nonweapon-review-status.json` tracks review state separately from incomplete conversion flags.

## Completed work

`data/nonweapon-manual-conversions.json` currently contains **147** individually curated Standard System, Frame Spec, and Core System entries. Source records retain stable IDs and original pinned data.

| Review batch | Main category | IDs assessed in batch | Newly validated | Blocked in batch |
|---|---|---:|---:|---:|
| Existing batches 001–003 | Mixed | 45 | 45 | 0 |
| 004 | Standard Systems | 12 | 0 | 12 |
| 005 | Frame Specs | 12 | 2 | 10 |
| 006 | Core Systems | 12 | 3 | 9 |
| 007 | Standard Systems | 12 | 7 | 5 |
| 008 | Frame Specs | 12 | 1 | 11 |
| 009 | Core Systems | 12 | 0 | 12 |
| 010 | Deployables | 12 | 1 | 11 |
| 011 | Standard Systems | 12 | 2 | 10 |
| 012 | Frame Specs | 12 | 4 | 8 |
| 013 | Core Systems | 12 | 5 | 7 |
| 014 | Deployables | 12 | 1 | 11 |
| 015 | Standard Systems | 12 | 4 | 8 |
| 016 | Frame Specs | 12 | 8 | 4 |
| 017 | Core Systems | 14 | 1 | 13 |
| 018 | Deployables | 12 | 1 | 11 |
| 019 | Frame Specs | 12 | 11 | 1 |
| 020 | Standard Systems | 12 | 3 | 9 |
| 021 | Standard Systems | 12 | 4 | 8 |
| 022 | Frame Specs | 12 | 7 | 5 |
| 023 | Deployables | 12 | 1 | 11 |
| 024 | Deployables | 2 | 0 | 2 |
| 025 | Frame Specs | 12 | 6 | 6 |
| 026 | Standard Systems | 12 | 4 | 8 |
| 027 | Standard Systems | 12 | 1 | 11 |
| 028 | Standard Systems | 12 | 1 | 11 |
| 029 | Frame Specs | 12 | 7 | 5 |
| 030 | Frame Specs | 4 | 2 | 2 |
| 031 | Standard Systems | 12 | 7 | 5 |
| 032 | Standard Systems | 12 | 2 | 10 |
| 033 | Standard Systems | 12 | 6 | 6 |
| 034 | Standard Systems | 12 | 2 | 10 |
| 035 | Standard Systems | 12 | 2 | 10 |
| 036 | Standard Systems | 2 | 0 | 2 |


The table reports each batch separately; the persistent registry below is authoritative for current unique status counts.

There are 147 individually curated, locally complete non-deployable entries and four separately reviewed deployables marked mechanically validated (151 complete nonweapon source records in total). These local catalog changes are not synchronized to production. All 50 deployable profiles are individually reviewed: four are mechanically validated and 46 retain specific unresolved details. The 3D viewer automatically loads the original project-authored Foundry Shell; the public app does not include extracted Lailah geometry.

## Frame Spec identity audit

The pinned source contains **139 Frame Spec records**. Ten groups repeat an original name with the same mechanical effect, and no same-name/different-effect conflict was found. Cross-name equivalence merges the single Colossus cover record with the seven Guardian records. The resulting reviewed identity map has **119 logical Frame Specs** from 139 source records.

| Logical identity | Original names | Source IDs | Records |
|---|---|---|---:|
| Unshielded Heart | Exposed Reactor | `mf_atlas::trait:4`, `mf_blackbeard::trait:3`, `mf_kobold::trait:3` | 3 |
| Unyielding Mass | Heavy Frame | `mf_barbarossa::trait:1`, `mf_drake::trait:1` | 2 |
| Blastward Mantle | Pressure Plating | `mf_barbarossa::trait:2`, `mf_micro_monarch::trait:3` | 2 |
| Stonebound Step | Slow | `mf_barbarossa::trait:4`, `mf_drake::trait:3` | 2 |
| Bastion Presence | Colossus, Guardian | `mf_barbarossa::trait:3`, `mf_black_witch_alt_orchidea::trait:2`, `mf_drake::trait:4`, `mf_gorgon::trait:3`, `mf_sagarmatha::trait:1`, `mf_saladin::trait:2`, `mf_tortuga::trait:2`, `mf_white_witch::trait:4` | 8 |
| Frayed Reason | Weak Computer | `mf_caliban::trait:4`, `mf_genghis_alt_worldkiller_genghis_mk_i::trait:3`, `mf_zheng::trait:2` | 3 |
| Replaceable Parts (unconverted) | Replaceable Parts | `mf_chomolungma::trait:3`, `mf_sagarmatha::trait:3`, `mf_standard_pattern_i_everest::trait:2` | 3 |
| Cracked Foundation | Fragile | `mf_dusk_wing::trait:3`, `mf_goblin::trait:3` | 2 |
| Insulated | Insulated | `mf_genghis::trait:1`, `mf_genghis_alt_worldkiller_genghis_mk_i::trait:1`, `mf_lancaster::trait:1` | 3 |
| Slag Carapace | Slag Carapace | `mf_lycan::trait:1`, `mf_manticore::trait:1` | 2 |

Selection APIs present one logical entry for converted aliases, retain every available source ID as provenance, normalize saved aliases, and reject multiple source IDs for the same logical identity. The original names **Heavy Frame**, **Slow**, **Guardian**, and **Pressure Plating** were replaced with mechanically descriptive fantasy names where those records are converted. Strong names such as **Oracle's Reversal**, **Hunter's Slip**, **Masquer's Interlude**, and **Gloam Mantle** remain.

All 139 Frame Spec source records have been reviewed and assigned to the **119 logical identities** in the audited identity map. The 87 locally complete source rows resolve to **73 distinct selectable options**. The remaining 52 source rows have specific conversion decisions recorded; production currently serves 31 logical Frame Spec options.

## Review state and remaining catalog

| Category | Source records | Reviewed | Locally complete | Blocked | Unreviewed |
|---|---:|---:|---:|---:|---:|
| Weapons | 122 | 122 | 122 | 0 | 0 |
| Standard Systems | 184 | 184 | 50 | 134 | 0 |
| Frame Specs | 139 | 139 | 87 source rows / 73 logical choices | 52 | 0 |
| Core Systems | 52 | 52 | 10 | 42 | 0 |
| Deployables | 50 | 50 | 4 through granting equipment | 46 | 0 |
| **Nonweapon total** | **425** | **425** | **151 source records** | **274** | **0** |

The Frame Spec identity map contains **119 logical selections from 139 source records**. Deployables are tied to their granting equipment; four of 50 are fully converted and 46 have concrete unresolved decisions. The production catalog currently serves 5 Standard Systems, 31 logical Frame Specs, 1 Core System, and 0 Deployables. The local complete catalog serves 50 Standard Systems, 73 distinct Frame Specs, 10 Core Systems, and four validated deployable profiles.

All 425 source records are reviewed. There are no unreviewed continuation IDs; the 274 blocked records are grouped by their unresolved conversion decisions in `docs/nonweapon-conversion-decisions.md` and `data/nonweapon-review-status.json`.

## Passive statistic modifiers

`applyShellStatModifiers` applies deterministic AC, AHP, walking speed, Sensors, attack, Tech Attack, saving throw, save DC, Complexity, SP, and Spare modifiers. Ranged attack bonuses appear as a separate ranged value in the Attack readout. A mounted system contributes only while its host structure is intact. Core Exposed modifiers are active only while the Core is exposed and intact. Conditional bonuses and positioning effects remain descriptive when their trigger state is not represented.

The converted +1 ranged attack and +1 Tech Attack Frame Specs are displayed in derived readouts. The Atlas Core adds +10 feet to speed and +2 AC from half cover while exposed. SP capacity validation applies deterministic catalog modifiers before accepting a customization.

## Validation and deployment

- `npm run catalog:sync` regenerates 139 Frame Specs, 184 Standard Systems, 52 Core Systems, and 50 deployables while retaining wheel assignments.
- `npm run test:catalog` verifies weapon, Shell stat, structural, action, batch, and logical identity behavior. Latest run passed all suites; 151 nonweapon records are complete and 73 distinct Frame Spec identities are selectable locally.
- `npm run lint`, `npx tsc --noEmit`, and `npm run build` passed for the automatic model change.
- No release commit or new production deployment has been made for these local batches. No extracted game asset is included in the repository or public deployment.

The release migration `20261213010000_incremental_nonweapon_complete_catalog.sql` contains only the 151 complete nonweapon rows. On conflict it updates only those IDs; it does not include pending rows. A read-only remote migration listing confirms the migration has not yet been applied.
