# Shell Hangar

A shared Shell builder for the D&D campaign setting. The creator keeps one public Shell instance with a custom name and Generation W–Z, calculates its base statistics, and persists mounted weapons on six independently damageable structures.

## Development

Use Node 20.20 (`.nvmrc`). Copy `.env.example` to `.env.local` and configure the Supabase project URL and publishable key. Run `npm install` and `npm run dev`.

For a fresh Supabase project, apply the migrations with `npx supabase db push --remote` after linking the project. The first migration creates the shared Shell. The second seeds the read-only converted weapon catalog, stores equipment instances, and adds a database function that enforces eligible structures and SP capacity. The production project used for this deployment already has both migrations applied.

The original official weapon data snapshot is retained in `data/original-weapons.json` for auditing and conversion work. `npm run weapons:sync` refreshes the pinned public Massif Press source files and rebuilds the fantasy catalog while preserving names and damage-wheel assignments by source ID. `npm run weapons:seed` generates an append-safe catalog upsert for a later Supabase migration. The original names, manufacturer and license fields, and source descriptions are never returned by the site's API.

## Validation

- `npm run lint`
- `npm run test:catalog`
- `npx tsc --noEmit`
- `npm run build`

See [the catalog notes](docs/weapons.md) for sources, imports, conversion totals, and unresolved mechanics.
