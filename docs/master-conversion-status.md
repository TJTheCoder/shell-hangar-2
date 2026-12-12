# Shell Hangar master conversion status

Audit snapshot: 2026-12-11. This report separates imported source coverage from fully converted and production-ready content.

## Catalog coverage

| Catalog | Original records | Converted records present | Fully named and mechanically converted | Unresolved |
|---|---:|---:|---:|---:|
| Weapons | 122 | 122 | 122 existing weapon entries; profile audit still required | 143 profiles require a complete final source-to-conversion audit |
| Frame Specs (source frame traits) | 139 | 139 | 26 | 113 need individual names and effect/action conversion |
| Standard Systems | 184 | 184 | 5 | 179 need individual names and effect/action conversion |
| Core Systems | 52 | 52 | 0 | 52 need individual names and passive/active/first-exposure conversion |
| Deployables | 50 | 50 | 0 | 50 need individual names, statistics, and behaviors converted |

The 52 pinned source Frames, their 139 traits, 52 embedded Core Systems, 184 Standard Systems, and 50 nested deployables are retained under `data/original-frames.json` and `data/original-systems.json`. Conversion progress is tracked per item in `data/nonweapon-manual-conversions.json` and `docs/nonweapon-conversion-status.md`. Two manual batches contain 31 individually completed records (26 Frame Specs and 5 Standard Systems); 394 entries remain pending. Do not treat catalog availability or source-term substitutions as conversion completion.

## Implemented in this phase

- Revised Surge data and rules: First Action, +1 AP, 2d6 + 4d4 Force to the front face, bypassing shared temporary HP and applying structural modifiers.
- Structural helpers for dynamic face replacement, structure substitution, directional targeting, shared temporary HP ordering, area damage distribution, Core-system activation state, Core repair reset, and Huge 3×3×3 display.
- API and UI controls for structural state, repairs, and area damage.
- Gossamer Veil shutdown when Disk or Core is destroyed.
- Frame, Standard System, Core System, and deployable source extraction and deterministic conversion scaffolding. These are not complete player-facing catalogs.
- Smart/save-based attack adjustments and Exotic visibility handling in the weapon conversion pipeline.
- A shared customization API and UI for browsing Standard Systems, Frame Specs, Core Systems, and deployables. It enforces four distinct Frame Specs, a single Core System, mounting locations, and combined weapon/system SP limits. Selections persist in the shared Shell record, and Core System selection initializes first-exposure availability.
- Production Supabase migration `20261212020000_nonweapon_customization.sql`, which stores customization and resets Core System first-activation state when a new Core System is selected.
- Contextual status/property substitutions in the nonweapon conversion pipeline. Ambiguous Heat-resource damage, source action references, deployable defenses/HP/movement/size, and missing names remain flagged.

## Unresolved audit items

- 394 entries still require individually authored fantasy names and full source-to-conversion review. Pending entries are filtered from the player catalog API and rejected at installation.
- Standard System, Frame Spec, and Core System selection and persistence now exist, including capacity validation. Granted equipment relationships, derived-stat effects, active/passive abilities, and Core System effects on the combat/structure API are not yet implemented end to end.
- Converted descriptions still need a full item-by-item action, dependency, grant, restriction, duration, and interaction audit. The substitutions in the converter do not by themselves complete a mechanical conversion.
- Weapon catalog still needs a source-by-source audit of every profile, dynamic/alternate mode, effects, and restrictions. Specific known difficult cases include Mimic Gun, Fusion Rifle, Gravity Gun, and Latch Drone.
- Area damage UI records post-save damage and has no automation for making the saving throw. External area-effect interception during Gossamer Veil is not automated.
- Directional targeting helpers are not connected to an attacker-position map. Core System first-exposure trigger handling is not wired through all database damage paths.
- The complete Frame/System/Core naming tables and item-by-item exception register required by the master prompt remain to be authored.

## Validation and deployment

- `npm run test:catalog`: passed (weapon, Generation, structure, and universal action suites).
- TypeScript and `npm run build`: passed after the customization integration.
- `npm run lint`: passed with no warnings; TypeScript passed.
- `catalog:sync`: passed an idempotence check over converted JSON, wheel state, review report, and seed SQL.
- Supabase migrations `20261212020000_nonweapon_customization.sql`, `20261212023000_nonweapon_catalog.sql`, `20261212024500_seed_nonweapon_catalog.sql`, `20261212030000_public_nonweapon_catalog_view.sql`, `20261212031500_nonweapon_batch002.sql`, and `20261212032000_armor_lock_instability_trigger.sql`: applied to production. Batch 002 releases only its 16 complete entries; the existing Shell customization remains unchanged.
- Local API smoke check: 184 Standard Systems, 139 Frame Specs, 52 Core Systems, and 50 deployables returned; API rejected an unreviewed system and a before/after read confirmed no selection mutation.
- Vercel: production deployment `dpl_BgyMmcsG2vErizKzpd5Z5B2s7Pnb` is READY at `https://shell-hangar-2.vercel.app`. The live catalog API returns 5 ready Standard Systems and 26 ready Frame Specs; source records are not exposed.

This remains incomplete: most source entries still need individual conversion, granted equipment and broad derived effects are not end-to-end, and Project Lailah is not integrated. Completed catalog entries are released individually. The shared Shell selection was not changed.
