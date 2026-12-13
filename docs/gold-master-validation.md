# Gold Master validation record

This records local validation completed against the working tree. The browser fixtures use isolated mocked API data; they did not write to the shared production Shell.

## Automatic schematic

- The page loads `public/models/arcane-foundry-shell.obj` automatically. The file is project-authored geometry (about 63 KB), not extracted Lailah geometry.
- The model presents a humanoid construct with grouped Hull, Core, Disk, Left Arm, Right Arm, Back, and Legs meshes. Left/right are from the Shell's perspective, and both legs map to one structure.
- A browser click sweep selected all seven mesh groups. The separate structure controls also select all seven, including destroyed structures. Core Exposed and destroyed-state colors/readouts were exercised.
- Aborting the model request and disabling WebGL both switched automatically to the interactive SVG Construct view. All seven fallback structures remained keyboard-selectable, and the rest of the workspace stayed available.
- The rules-accurate Faces view rendered. No game reference comparison was performed; the public model is an original Foundry Shell schematic and makes no claim to depict Lailah.
- The model fetches a small static asset (about 63 KB); no FPS or device-performance benchmark was collected.

## Browser review

At all tested sizes, document width equaled the viewport width and the browser reported no page or console errors:

| Viewport | Result |
|---|---|
| 390 × 844 | Pass; no horizontal overflow |
| 768 × 1024 | Pass; no horizontal overflow |
| 1280 × 800 | Pass; no horizontal overflow |
| 1440 × 900 | Pass; no horizontal overflow |
| 1920 × 1080 | Pass; no horizontal overflow |

Screenshots in `docs/screenshots/gold-master/` cover these five viewports plus the Weapons Armory, Standard Systems, Frame Specs, Core System, Core Exposed, destroyed structure, and Faces view.

An isolated mock-API fixture with three weapons, three Standard Systems (including the Javelin Rockets granting system), four distinct Frame Specs, one Core System, and Generation Y saved its customization once and reloaded the same complete build. A separate identity fixture saved and reloaded the same name and Generation X. A six-weapon, three-system fixture remained equipped after a Generation Z→W downgrade and correctly displayed 24/17 SP. API guards rejected duplicate and excess Frame Specs, an invalid mount, and a Core weapon destination with HTTP 400 before reaching database writes. No production mutation was made.

Generation stat calculations passed for W, X, Y, and Z. The source repository has no separate weapon-modification catalog or customization surface, so weapon modifications could not be included in the build fixture; this remains a V1 scope gap rather than invented content.

The current local catalog fixture contains 50 complete Standard Systems, 87 complete Frame Spec source rows consolidated to 73 distinct options, 10 Core Systems, and four validated deployable profiles.

## Production read-only check

The linked Supabase migration list shows `20261212033000` applied. The current production catalog API returns 200 and serves 5 Standard Systems, 31 logical Frame Specs, 1 Core System, and 0 Deployables. Shell, equipment, structure-state, and customization GET routes returned 200; the existing shared Shell remained `Unnamed Shell`, Generation Z, with no equipment or customization selections.

## Final release preparation (2026-12-13)

- Registry count verified: 425 nonweapon source rows; 151 complete and 274 blocked, zero unreviewed. Complete rows are 50 Standard Systems, 87 Frame Spec rows (73 distinct selectable identities), 10 Core Systems, and 4 deployables. The weapon catalog contains 122 records.
- `npm run catalog:sync`, `npm run test:catalog`, `npm run lint`, `npx tsc --noEmit`, and `npm run build` passed under Node 22.24.0. Catalog tests reported 151 complete nonweapon rows, 73 selectable Frame Specs, and no source IDs changed. `git diff --check` passed after normalizing the decision document's final newline.
- The completed-only production migration is prepared at `supabase/migrations/20261213010000_incremental_nonweapon_complete_catalog.sql`. It contains 151 upserts, all marked complete, and zero pending rows. It does not make unresolved items available.
- Supabase read-only migration listing confirms all preceding migrations are applied and this release migration is pending. The production deployment and migration have not yet been changed.
- A source scan of complete system/Frame/Core effects found no requirement to select and modify one specific installed weapon. The separate modification subsystem is deferred; the remaining weapon-related blockers remain pending.
- Public auto-loading still uses the project-authored Foundry model. The prior Lailah audit identifies resource `dl039100`, but a targeted local file search no longer finds the reported optimized GLB. The model was not added to the public app. Public redistribution authorization for the extracted game asset is also not established.
- Screenshots remain the actual Chromium captures in `docs/screenshots/gold-master/` and `docs/screenshots/arcane-foundry/`. The latter has cleaner fixture captures for destroyed/Core Exposed/selected-structure states; fixtures used mock API responses and did not change the shared Shell.

Commit, production migration, and production deployment remain pending the final release approval gate.
