# Nonweapon conversion progress

`data/nonweapon-manual-conversions.json` stores individually written records. The deterministic converter retains original records, stable IDs, damage-wheel assignments, and the original source names. `data/nonweapon-review-status.json` tracks review state separately from incomplete conversion flags.

## Completed work

| Batch | Category | Completed | State |
|---|---|---:|---|
| Frame Specs 001 | Frame Specs | 15 | Available in production |
| Mixed 002 | Standard Systems and Frame Specs | 16 | Available in production |
| Mixed 003 | Frame Specs and Core Systems | 14 | Mechanically validated; seed prepared |
| **Total** |  | **45** | 45 mechanically validated; 31 available after deploy |

Batch 003 converts 13 Frame Specs and Atlas's Core System, **The Last Pursuit**. `//SCORPION V70.1` has been fully inspected and is separately marked blocked because the original effect's 2 Heat rider has no approved conversion. No replacement was invented.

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

The current 39 converted Frame Spec source rows resolve to **31 distinct selectable options**. The final 119 count is the audited whole-source identity count; pending source records still need individually converted rules and names before becoming available.

## Review state and remaining catalog

| Category | Source records | Mechanically validated or available | Blocked | Unreviewed |
|---|---:|---:|---:|---:|
| Standard Systems | 184 | 5 | 9 | 170 |
| Frame Specs | 139 | 39 | 0 | 100 |
| Core Systems | 52 | 1 | 1 | 50 |
| Deployables | 50 | 0 | 0 | 50 |
| **Total** | **425** | **45** | **10** | **370** |

Batch 003 is ready for the production catalog migration. The shared Shell customization is not part of the catalog migration.

## Passive statistic modifiers

`applyShellStatModifiers` applies deterministic AC, AHP, walking speed, Sensors, attack, Tech Attack, saving throw, save DC, Complexity, SP, and Spare modifiers. Ranged attack bonuses appear as a separate ranged value in the Attack readout. A mounted system contributes only while its host structure is intact. Core Exposed modifiers are active only while the Core is exposed and intact. Conditional bonuses and positioning effects remain descriptive when their trigger state is not represented.

The converted +1 ranged attack and +1 Tech Attack Frame Specs are displayed in derived readouts. The Atlas Core adds +10 feet to speed and +2 AC from half cover while exposed. SP capacity validation applies deterministic catalog modifiers before accepting a customization.

## Validation and deployment

- `npm run catalog:sync` regenerates 139 Frame Specs, 184 Standard Systems, 52 Core Systems, and 50 deployables while retaining wheel assignments.
- `npm run test:catalog` verifies weapon, Shell stat, structural, action, batch, and logical identity behavior.
- TypeScript and lint are run for each batch; the final production build passed before release.
- Production catalog synchronization and deployment are tracked against the final Phase II commit; no extracted game asset is included in the repository or public deployment.
