# Unresolved weapon effect conversions

These source effects refer to mechanics the approved conversion rules do not define (for example reactor Heat, stored charges, or dynamic Reliable/Overkill interactions). Randomized Limited expressions now use the rounded-up mathematical expected value to calculate Complexity; their finite uses are not tracked. Their source-derived descriptions are displayed with review flags, not treated as executable mechanics. No replacement mechanic has been invented.

| Original weapon | Fantasy catalog name | Original effect references needing a decision |
|---|---|---|
| Annihilator | Sunshard Cascade | “These attacks can’t deal bonus damage, and don’t trigger the Annihilator’s heat cost or secondary attacks.” |
| Arc Projector | Chainlight Scepter | “here are new, valid targets within range; however, each attack generates 1 heat, and secondary attacks can’t deal bonus damage. Characters can’t be hit more than once with the same firing of this weap” |
| Assault Cannon | Rotary Ballista | “owing use of its "Spin-Up Mode" profile. While spinning, this weapon gains Reliable 3, but you become Slowed. You can end this effect as a protocol. End the Assault Cannon's "Spin-Up Mode", ending the” |
| Blackspot Targeting Laser | Blackmark Sigil | “DRONE, SEEKING, and NEXUS weapons and systems gain +1 Accuracy to attack the target until the end of their next turn. The target also receives Lock On.” |
| Combat Drill | Lockjaw Auger | “ttacking a character that is Prone, Immobilized, or Stunned, this weapon’s Overkill tag does an extra +1d6 bonus damage each time it activates. This can activate indefinitely if the new bonus die resu” |
| D/D 288 | Faultmaker | “apons, this weapon can be used with the basic profile to Skirmish. You may charge this weapon as a quick action. While charged, you benefit from soft cover, but you are SLOWED, take 2 Heat at the star” |
| Electrohydraulic Claw | Sovereign Grip | “ or become Shredded until the end of their next turn. This weapon deals 10 AP kinetic damage to objects, cover, and the environment. Additionally, you gain +1 Accuracy to all non-combat mech skill che” |
| Fuel Rod Gun | Winterwell | “Clear 4 heat.” |
| Fusion Torch | Kilnline | “This weapon automatically deals 30 AP energy damage to objects, cover, and terrain within its area, leaving behind clouds of molten debris in their place that l” |
| Impact Lance | Sunward Lance | “so attack all characters in a Line between you and your target. You take 1 heat for each target past the first.” |
| Shock Claws | Nightmare Talons | “k in the same turn as another Heavy or Superheavy weapon. You may deal 1d6 AP energy damage to a different character of your choice within Range 3 of the target. This weapon may only be used during th” |
| Legion Nexus | Clockwork Legion | “1/round, after attacking with this weapon, you may expend a charge as a free action to task a team of subalterns to operate independently from the main unit. This counts as a Drone depl”<br>“ent to you. You may attack with this weapon without expending or requiring charges, and this weapon can be destroyed (due to critical damage or other effects) even if it has no charges remaining.” |
| Legionnaire Battle Rifle | Maniple’s Measure | “You may attack with this weapon without expending or requiring charges, and this weapon can be destroyed (due to critical damage or other effects) even if it has no charges remaining. You ”<br>“ay expend up to 3 charges. For each charge expended you may either gain +2 Reliable for the attack or, on hit, push the target character 1 space in any direction.” |
| Plasma Thrower | Seraph's Breath | “Can be fired as Cone 7 or Line 10 White-hot flames continue to burn in 3 free spaces of your choice within the affected area, lasting for the rest of the scene. When characters start their” |
| Prototype Weapon II | Formless Armament | “Tweaked Optics: Your prototype weapon always gains +1 Accuracy on attacks. Tweaked Computer: Your prototype weapon is Smart. Stripped reactor shielding: Each time you attack with your prototype weapon, you may choose – at the cost of 2 Heat – ” |
| Prototype Weapon III | Weight of Heaven | “Tweaked Optics: Your prototype weapon always gains +1 Accuracy on attacks. Tweaked Computer: Your prototype weapon is Smart. Stripped reactor shielding: Each time you attack with your prototype weapon, you may choose – at the cost of 2 Heat – ” |
| Reaper Assault Cannon | Threshing Gong | “ay fire this weapon as if it were a Superheavy weapon. If you do, it gains Reliable 5 and it deals 4d3+2 Kinetic damage instead of its standard damage.” |
| Retort Loop | Accumulated Grudge | “Any time you take damage from a hostile source you may choose to store a charge in this weapon. It fires with an additional +1d6 kinetic damage, Reliable 2, and Knockback 1 for each charge stored, t”<br>“age, Reliable 2, and Knockback 1 for each charge stored, to a maximum of 3 charges. Once fired, it clears all charges, hit or miss. When fired, the weapon deals an additional 1d6 kinetic damage per ch” |
| ZF4 SOLIDCORE | Fourfold Ray | “This weapon’s profile is determined by the number of Charges it carries. It begins with 1 Charge, dealing 1d6 energy with line 4. Each time you Stabilize, you gain an additional ” |
| Superthermal Blade | Soulbrand | “You may attack with this weapon without expending or requiring charges, and this weapon can be destroyed (due to critical damage or other effects) even if it has no charges remaining. 1/ro”<br>“r effects) even if it has no charges remaining. 1/round, if you are in the Danger Zone you may expend a charge to to deal +3 heat; if you are not in the Danger Zone, you may take 3 heat to expend a ch” |
| Tachyon Lance | Backdraft Flare | “If you’re in the Danger Zone, create a cone 3 backblast of burning plasma in the opposite direction to the attack. Characters within the affec”<br>“the affected area must succeed on an Engineering save or take 4 burn and 2 heat. Until the start of your next turn, the affected area provides soft cover. 1/round Create a cone 3 backblast of burning ” |
| Unraveler | The Last Argument | “get or cause it to take at least 1 structure damage, it instead only deals RELIABLE 2 damage, even on a hit.” |

## Smart profile interactions

All 14 Smart source profiles now use an Intelligence save against the Shell Save DC; success negates the profile damage. Three profiles also carry Accurate (Gandiva Missiles, Smartgun, XC-DPM Predator Nexus), one also carries AP (Annihilation Nexus), and one carries Reliable (Bolt Nexus: Target Acquired, converted to Graze). These attack-roll mechanics do not apply naturally to save-based attacks. The interaction between critical hits and Smart save-based profiles remains flagged for human review; no special rule is implemented. The source attack modifier/advantage/Graze data is retained for audit, and the UI marks those overlaps and the critical interaction for review.

## Randomized Limited values

Randomized Limited values now have fixed Complexity based on the ceiling of their expected value. Prototype I and II are Complexity 5; Prototype III is Complexity 4. The source effects for Prototype II and III still include other option mechanics (accuracy, Smart saves, and Heat costs) that require review; these are listed above.

## Approved action-economy follow-up

The 122-weapon catalog contains 143 firing profiles. Action wording is now converted in the sync pipeline and the database. Fifteen profiles still carry an unresolved Heat/Reactor/recovery flag, and four profiles contain a Stabilize-dependent source effect; those source mechanics have not been recreated. Seven profiles retain a Suppressed basic-action classification review because their special attack behavior does not clearly fit the approved action list. There is no source systems catalog in this repository, so additional offensive Invade options cannot be identified or converted here.

Gossamer Veil interactions that remain intentionally undecided: overlapping Veils, forced movement, teleportation, area effects, environmental damage, and Core destruction. The UI records target/damage inputs and Veil state, but does not simulate tactical positions, initiative, or external actor effects.
