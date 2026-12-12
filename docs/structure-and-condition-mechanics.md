# Shell structure, condition, and repair rules

## Shared structural state

Each Shell has one AHP pool for each of Core, Hull, Left Arm, Right Arm, Back, Legs, and Disk. The six exterior faces dynamically expose their original structure, then Hull, then Core. Repeated faces share that structure's single AHP pool. Hull mitigation is `floor(damage after temporary HP / (1 + non-Hull/non-Core faces))`. Core damage is doubled once whenever any face exposes the Core.

Incoming damage depletes the Shell's shared temporary HP before Hull mitigation or Core amplification. The barrier is not protected by Hull mitigation or increased by Core exposure. Remaining damage is then modified and subtracted from the targeted structure's AHP.

Equipment has no independent AHP. Destroyed equipment destroys its parent structure; a destroyed structure disables all equipment mounted there. Equipment remains in the loadout. Repairing the structure restores its maximum AHP and re-enables all mounted equipment without per-item Spare costs.

| Structure | Destruction consequence |
|---|---|
| Left/Right Arm | Disables that arm's manipulation and mounted equipment |
| Legs | Walking speed becomes 0; flying remains if supported |
| Back | Flying speed becomes 0; walking remains |
| Disk | Sensors become 0 ft. |
| Hull | Recalculates all faces and Core exposure |
| Core | Shuts down the Shell and records one pending death-explosion event |

Failing equipment uses the attached structure's own AHP and maximum AHP. It is Failing at or below half maximum.

## Conditions

All conditions apply to the whole Shell. The UI records duration and expiration notes; it does not run a turn clock.

| Displayed condition/effect | Conversion |
|---|---|
| Disadvantage on attacks, checks, and saves | Disadvantage on attack rolls, ability checks, and saving throws |
| AC −2; no damage resistances | AC reduced by 2 and damage resistances removed |
| Core Exposed | Derived whenever any face exposes Core; Core damage ×2 |
| Suppressed | Exact tooltip is in the UI; ordinary movement, basic weapon attacks, and simple physical interactions remain; special abilities, systems, spells, and reactions are blocked |
| Marked target | The next applicable attack against it has advantage and consumes the mark |
| Slowed / Immobilized | Half movement / speed 0 |
| Stunned, Prone, Grappled, Invisible, Hidden | Standard D&D 5e definitions, as listed in the UI |
| Shared temporary HP | One non-stacking, replaceable barrier for the whole Shell |
| Unconscious | Shell cannot act or move voluntarily; distinct from Core destruction |
| Ethereal | Can only affect or be affected by other Ethereal entities |

The UI records the original source durations and triggers in converted effect descriptions where those effects are representable. Incompatible old Jammed restrictions are flagged for review. No separate Heat resource or full combat clock was added.

## Repair

Repair costs 2 AP and restores the chosen structure to maximum AHP. An intact structure costs 1 Spare; a destroyed non-Core structure costs 2; a destroyed Core costs 4. A destroyed, Unconscious, or Stunned Shell cannot perform its own Repair; the interface provisionally records that an external repairer is available, without defining who qualifies. Core repair restores only the Core and does not cancel a death-explosion event that was already scheduled. Whether the blast can be prevented and who is eligible to restore a destroyed Core remain for a rules decision.

## Core death explosion

Core AHP transitioning from positive to zero records one pending event. Existing source rules use a Burst 2 area, 4d6 Explosive, Agility save for half, resolving at the end of the next turn; on the source's success the damage is halved. Applying the app's conversions gives a 20 ft burst and 8d6 Force, Agility (Dexterity) save against the Shell Save DC, half damage rounded down. Force bypasses damage wheels. The Core's new destruction after repair creates a new event; repeated damage while it remains destroyed does not.

Lancer's [Core Book reactor meltdown rule](https://tiny.stdrand.com/Lancer/Lancer/Lancer%20-%20Core%20Book.pdf#page=81) describes the catastrophic mech wreck and pilot consequence. Shell Hangar has no pilot entity and does not resolve damage to nearby combatants or run initiative, so the UI stores the event instead of simulating its blast. Lancer's profile names an Agility save but has no numeric DC; using the app's existing Shell Save DC is the documented conversion choice.

## Human review items

These are original source effects that mention converted condition behavior or an action category that is not defined by this data model. The converter preserves their duration/trigger text when possible and adds a review flag rather than inventing replacement mechanics.

| Weapon | Original interaction | Decision still needed |
|---|---|---|
| Giant's Due (Colossus Termo-Unguis) | Its special pull-and-grapple profile may be used while Jammed. | Is this a basic weapon attack permitted by Suppressed, or a prohibited special profile? |
| Rain on Reeds (Tiger-Hunter Combat Sheathe) | Its two-target attack may be used while Jammed. | Does this qualify as a basic weapon attack? |
| Fivefold Sheath (Terashima Blade) | Jammed ends its stance; some stances add a reaction or prohibit ranged/tech attacks. | Confirm timing/removal of stance on Suppressed and whether its stance profiles are basic attacks. |
| Latch Drone | On a hit, either Shell may spend 1 Repair to restore half the target's HP. | Does “Repair” mean the new full-structure 2 AP action, a separate resource, or a distinct effect? No replacement is selected. |
| Any suppressed Shell | Repair action classification is not stated by the condition. | Confirm whether Repair counts as a basic physical interaction or is blocked. |
| Core restoration | A destroyed Core repair needs another Shell; an event remains pending. | Confirm who can restore it and whether an already scheduled explosion can be prevented. |

The conversion reviewed 34 profiles with source condition mentions: Impaired 3, Shredded 3, Exposed 1, Jammed 9, Lock On 3, Slowed 7, Immobilized 3, Stunned 9, Overshield 2, Shut Down 1, Prone 5, Grappled 3, Invisible 2. There were no Silenced, Intangible, or Hidden source-effect mentions. The one “Exposed” match is ordinary narrative text about personnel exposed to heat, not the Exposed condition; no weapon effect directly inflicts Exposed. No effect combines reactor Heat with a shutdown trigger. Seven firing profiles have review flags for ambiguous Suppressed interactions: Giant's Due (one), Fivefold Sheath (five stances), and Rain on Reeds (one). Electrohydraulic Claw's lowercase “jammed cockpit” refers to a physical object, not the condition, and remains unchanged. There is no separate Systems catalog in this repository, so there were no Systems descriptions to convert. Production contained no saved equipment rows with legacy left/right leg assignments; the migration nevertheless maps any such rows to unified Legs without deleting them.
