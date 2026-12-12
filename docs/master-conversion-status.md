# Shell Hangar master conversion status

Audit snapshot: 2026-12-11. This report separates imported source coverage from fully converted and production-ready content.

## Catalog coverage

| Catalog | Original records | Converted records present | Fully named and mechanically converted | Unresolved |
|---|---:|---:|---:|---:|
| Weapons | 122 | 122 | 122 existing weapon entries; profile audit still required | 143 profiles require a complete final source-to-conversion audit |
| Frame Specs (source frame traits) | 139 | 139 | 0 | 139 need individual names and effect/action conversion |
| Standard Systems | 184 | 184 | 0 | 184 need individual names and effect/action conversion |
| Core Systems | 52 | 52 | 0 | 52 need individual names and passive/active/first-exposure conversion |
| Deployables | 50 | 50 | 0 | 50 need individual names, statistics, and behaviors converted |

The 52 pinned source Frames, their 139 traits, 52 embedded Core Systems, 184 Standard Systems, and 50 nested deployables are retained under `data/original-frames.json` and `data/original-systems.json`. Matching converted catalog files retain stable source IDs and records, but explicitly carry `needs_name_and_effect_review` where conversion is not complete. No fantasy names or completed conversion descriptions have been authored for these 425 nonweapon entries. Do not treat their presence as conversion completion.

## Implemented in this phase

- Revised Surge data and rules: First Action, +1 AP, 2d6 + 4d4 Force to the front face, bypassing shared temporary HP and applying structural modifiers.
- Structural helpers for dynamic face replacement, structure substitution, directional targeting, shared temporary HP ordering, area damage distribution, Core-system activation state, Core repair reset, and Huge 3×3×3 display.
- API and UI controls for structural state, repairs, and area damage.
- Gossamer Veil shutdown when Disk or Core is destroyed.
- Frame, Standard System, Core System, and deployable source extraction and deterministic conversion scaffolding. These are not complete player-facing catalogs.
- Smart/save-based attack adjustments and Exotic visibility handling in the weapon conversion pipeline.

## Unresolved audit items

- All 139 Frame Specs, 184 Standard Systems, 52 Core Systems, and 50 deployables require individual fantasy names and complete mechanical conversions. Their original actions, dependencies, grants, installation restrictions, durations, and interactions have not yet been audited item by item.
- Catalog selection and installation UI, four mixed Frame Spec slots, one Core System selection, shared SP accounting for Standard Systems, overcapacity behavior, granted equipment relationships, and persisted Core System exposure effects are not implemented end to end.
- Weapon catalog still needs a source-by-source audit of every profile, dynamic/alternate mode, effects, and restrictions. Specific known difficult cases include Mimic Gun, Fusion Rifle, Gravity Gun, and Latch Drone.
- Area damage UI records post-save damage and has no automation for making the saving throw. External area-effect interception during Gossamer Veil is not automated.
- Directional targeting helpers are not connected to an attacker-position map. Core System first-exposure trigger handling is not wired through all database damage paths.
- The complete Frame/System/Core naming tables and item-by-item exception register required by the master prompt remain to be authored.

## Validation and deployment

- `npm run test:catalog`: passed (weapon, Generation, structure, and universal action test suites).
- `npx tsc --noEmit`: passed.
- `npm run lint`: passed with no warnings or errors.
- `npm run build`: passed.
- Supabase schema lint: passed. Migration `20261212010000_master_structural_rules_and_surge.sql` was applied to production.
- Vercel production deployment: READY at `https://shell-hangar-2.vercel.app`; homepage, `/api/actions`, and `/api/shell/structure-state` returned HTTP 200.

This is a partial release of structural/action functionality. The master conversion completion criteria are not met while the nonweapon catalogs and remaining audits above are unresolved.
