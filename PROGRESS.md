# Shell Hangar progress

Phase 1 (shared Shell creator) and Phase 2 core structure/equipment implementation are in the working tree. Production Supabase migrations `20261209205958` and `20261211134000` are applied to `supabase-cinereous-park`. The migrated catalog has 122 official player-mount weapons, 122 unique generated fantasy names, all four SP classes, and persisted wheel counters. Live database checks confirmed the converted catalog loads, Core rejects a mount, an equipped instance survives a separate read, and unequip removes the test instance.

Validation completed locally: ESLint, catalog and W–Z stat tests, TypeScript, and a production build. The server-rendered page and APIs smoke-tested under Node 20.20. The shell's saved Generation/name remained unchanged during equipment verification.

The source effect prose, unsupported Burn/Variable damage types, and remaining weapon tags are preserved for future conversion review and are not resolved as combat mechanics. Two weapons have no structured damage entry. Fantasy names and descriptions are generated first drafts and need editorial review. There is no combat resolution, destruction, repair, or damage tracking.

Still outstanding: commit and push to the linked GitHub repository, deploy to Vercel, and smoke-test the production deployment.
