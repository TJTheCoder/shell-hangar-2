# Shell action economy and Gossamer Veil

The canonical action definitions are in `data/universal-actions.json`. `shell_action_catalog` serves those records to `/api/actions`; `lib/actions.ts` contains deterministic action, weapon selection, reaction, Guard, Prepare, Surge, and arm eligibility checks. The weapon conversion pipeline maps source terminology in effect text through `scripts/convert-action-text.cjs` and retains source categories in metadata for auditing.

## Action rules

A normal turn starts with 2 AP. Standard movement is free and may be split around actions; unused AP expires. A named AP action cannot repeat during the same turn, but separately named abilities can. First Actions happen at turn start and have no shared count. A Shell can take one Reaction per turn while individual reaction frequency limits still apply.

Weapon Attack costs 1 or 2 AP. A 1 AP attack can fire one Light, Medium, or Heavy weapon plus one same-structure Light weapon. A 2 AP attack can fire two non-Super weapons or one Super weapon; each selected non-Super weapon may add a same-structure Light weapon. Extra Light attacks cannot deal bonus damage. Structures determine attachment eligibility.

The rest of the universal action list and each complete rule is presented in the Shell Hangar action reference. Equipment abilities need their own action cost; the repo currently has no separate source systems catalog, so unrepresented Invade options cannot be converted here.

## Gossamer Veil state

Gossamer Veil is a universal 0 SP Disk ability. The catalog describes its 2 AP activation and save. Persistent state lives in `shell_structure_state.gossamer_veil`; RPCs activate, dismiss, record target distance, and resolve component damage. The Disk destruction trigger clears the state for all structural damage routes. Veil damage modifiers apply per component, followed by shared temporary HP and then Disk AHP.

The app records rule inputs and state but has no tactical map, entity registry, initiative manager, spell engine, or combat event filter. Participant isolation and movement geometry are therefore documented rules rather than enforced game simulation. Keep unresolved without invented behavior: overlapping Veils, forced movement, teleportation, area effects, environmental damage, and Core destruction.

## Unresolved source effects

The converted catalog retains review flags for Stabilize-dependent effects, Heat or Reactor mechanics, and original Invade options. Some exceptional weapon effects still refer to Heat, charges, or source systems and need individual source-mechanic decisions. These are not recreated as a Heat resource or a rest-based recovery mechanic.

## Research basis

Source action behavior was checked against the [Massif Press Lancer action data](https://github.com/massif-press/lancer-data/blob/master/lib/actions.json) and [Lancer Core Book](https://tiny.stdrand.com/Lancer/Lancer/Lancer%20-%20Core%20Book.pdf). Shove, Grapple, Hide, and other adapted 2024 rules were checked against the [D&D 2024 actions reference](https://app.roll20.net/compendium/dnd5e/Rules%3AActions) and [Player's Handbook](https://www.gallifreyanfarm.com/wp-content/uploads/2025/08/DnD-5.24e-Players-Handbook-2024.pdf#page=722). Shell-specific AP costs and converted effects follow the approved design in this repository.
