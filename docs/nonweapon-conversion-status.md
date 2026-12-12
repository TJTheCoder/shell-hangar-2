# Nonweapon conversion progress

Conversion data is maintained in `data/nonweapon-manual-conversions.json`. The deterministic pipeline merges those individually authored records with pinned source data while preserving original records and IDs. Batch membership is recorded in `data/nonweapon-conversion-batches.json`.

## Completed batches

| Batch | Category | Completed | Details |
|---|---|---:|---|
| Frame Specs 001 | Frame Specs | 15 | Advantage/disadvantage, forced movement, size-based protection, damage resistance families, cover, and ranged attack bonus. |
| Mixed 002 | Standard Systems and Frame Specs | 16 | Five Standard Systems and eleven Frame Specs; complete source effects manually converted with costs, triggers, conditions, distances, and ability associations preserved. |

The 31 completed entries are served by the player catalog API. Frame Specs cost zero SP; Standard Systems preserve their source SP costs and mount to eligible structures. Entries still pending mechanical review are omitted from the player API and rejected by the installation API.

## Remaining catalog work

| Category | Total | Completed | Remaining |
|---|---:|---:|---:|
| Standard Systems | 184 | 5 | 179 |
| Frame Specs | 139 | 26 | 113 |
| Core Systems | 52 | 0 | 52 |
| Deployables | 50 | 0 | 50 |
| **Total** | **425** | **31** | **394** |

Cable Winch System remains pending because the converted catalog still needs an approved mapping for its combined Size 6 capacity and the defense used to remove the cables. Armor-Lock Plating and Expanded Compartment are converted, including their Guard/Instability trigger and passenger protection/control penalties respectively.

Recurring, genuinely unresolved mechanical families and candidate conversion rules are summarized in [nonweapon-conversion-decisions.md](nonweapon-conversion-decisions.md). These decisions do not hold back independently complete items.

## Deployment and verification

- Both completed batches' source records, fantasy names, player rules text, and structured effects are validated by `tests-nonweapon-batches.cjs`.
- Batch 002 adds 16 records, including Active Camouflage, EVA Module, Bulwark Mods, Armor-Lock Plating, and Expanded Compartment; it preserves original IDs and SP costs.
- Supabase records include per-entry `conversion_status`; only `complete` rows are exposed through the restricted public catalog view.
- Production migrations `20261212031500_nonweapon_batch002.sql` and `20261212032000_armor_lock_instability_trigger.sql` are applied. Vercel deployment `dpl_BgyMmcsG2vErizKzpd5Z5B2s7Pnb` is READY; its public catalog endpoint returns 5 Standard Systems and 26 Frame Specs, with no source records.
- `npm run test:catalog`, TypeScript, lint, and production build pass.
- The shared Shell customization was not changed during validation.
