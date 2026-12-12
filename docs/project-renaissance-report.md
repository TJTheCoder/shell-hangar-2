# Project Renaissance implementation report

## Delivered

- Replaced the long single-page creator with Hangar, Build, Sheet, and Rules routes.
- Added compact global navigation and a dark iron/brass visual system with reusable spacing, text, and statistic tokens.
- Built a focused Build workspace with Overview, Weapons, Systems, Frame Specs, and Core System sections. Generation, save state, and SP remain visible while browsing.
- Reworked weapon browsing into a filterable catalog, compact result list, persistent structure selector, installed-item controls, and contextual statblock inspector. Search covers names, effects, damage types, and properties; class, type, SP, and sort controls preserve the current catalog state.
- Added a Sheet route with converted distance units, installed-weapon summary, six-face structure schematic, structural AHP, repair controls, Gossamer Veil, and universal actions. Damage, repairs, conditions, and resource tools are progressively disclosed.
- Added a Rules route with grouped rules disclosure and universal action reference.
- Added a browser print stylesheet for the Sheet and a keyboard-accessible skip link.
- Preserved current API/data contracts and did not run any equipment mutation or database migration during the redesign.

## Visual review

Baseline screenshot: `docs/screenshots/renaissance-before.png`.

After screenshots: Hangar, Build, Sheet, Rules, tablet Build, and mobile Build are in `docs/screenshots/`.

The before/after review confirmed the creator no longer stacks its statistics, structural controls, action reference, Gossamer controls, and weapon catalog into one scrolling page. The 390 px layout has no horizontal page overflow. The weapon inspector remains next to the result list at desktop widths and follows the catalog on narrow screens.

## Preserved behavior

- The current Generation values and derived-stat formulas remain centralized in `lib/shell.ts`.
- Weapons still use the existing equipment API and database IDs. Installation previews resulting SP before the write; duplicate instances remain separate.
- Generation changes and Shell naming persist through the existing shared-Shell API.
- Structure and Gossamer controls use their existing APIs; visual changes do not alter damage, repair, or action rules.

## Remaining requirements

- Production currently stores one shared Shell (`id = 1`). The Hangar can open and edit it, but cannot create, duplicate, or delete Shells without replacing that schema and changing every state/equipment RPC. This redesign leaves that persistence architecture intact.
- Frame Spec, Standard System, and Core System source catalogs are imported but not converted. Their sections therefore report unavailable status and do not show raw source entries as playable content.
- Build validation does not yet cover overcapacity workflows beyond the weapon SP total. Modifications, granted-equipment relationships, Core System selection/state, and Frame Spec selection remain unavailable with the incomplete catalogs.
- The Sheet supports browser printing but not a custom PDF export. Rules content is an initial reference and still needs a full ruleset completeness audit.
- Visual screenshots and browser smoke checks cover route loading, weapon search and inspection, browser back navigation, and a 390 px layout. Automated UI, full keyboard-only, tablet, and screen-reader suites remain to be added.

## Checks

- `npm run test:catalog`
- `npm run lint`
- `npx tsc --noEmit`
- `npm run build`
- Chromium route smoke: `/`, `/build`, `/build?tab=weapons`, `/sheet`, `/rules` returned 200; weapon search and inspection updated; no browser console errors; mobile document width equaled viewport width.
