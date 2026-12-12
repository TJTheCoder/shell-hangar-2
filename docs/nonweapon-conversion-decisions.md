# Nonweapon conversion decisions requiring a rule

This audit uses the pinned source records under `data/original-systems.json` and `data/original-frames.json`. Counts are distinct source IDs, not keyword hits in lore. These are unresolved families; entries are not blocked merely because they contain a source keyword. The ten enemy-Heat entries below are individually reviewed and currently marked blocked. Other records remain unreviewed until their complete effects are inspected.

## 1. Enemy Heat

**Original mechanic.** Lancer Heat is accumulated on a mech, compared with its Heat Cap, and can trigger Stress, reactor consequences, or other effect-specific outcomes. These effects apply Heat to a target; they do not directly remove hit points.

**Affected IDs (10).** Standard Systems: `ms___scorpion_v70.1`, `ms_aggressive_system_sync`, `ms_enclave_pattern_support_shield`, `ms_explosive_vents`, `ms_h0r_os_system_upgrade_iii`, `ms_lightning_generator`, `ms_markerlight`, `ms_osiris_class_nhp`, `ms_smite`. Core System: `mf_genghis::core`.

**Current disposition.** Block these ten individually reviewed records until an enemy-Heat conversion is approved. For example, `//SCORPION V70.1` offers Impaired plus 2 Heat or Jammed; Jammed is already converted to Suppressed, but the 2-Heat branch cannot yet be expressed. `Aggressive System Sync` applies Heat over time and to pairs of adjacent characters. `Enclave-Pattern Support Shield` asks the user to take 2 Heat to reduce an attack. These triggers do not share one simple damage event.

**Recommendation.** Do not create a Heat pool, Heat Capacity, reactor Stress, or an improvised condition. Resolve whether enemy Heat becomes a specified immediate effect, then convert every listed trigger with its original timing and target rules.

**Alternative.** Remove the Heat rider and retain the remaining effect. This is easy to implement but weakens each source effect; it should not be silently chosen.

## 2. Cooling and Heat reduction

**Original mechanic.** Cooling clears or reduces an accumulated Heat total, often only after a condition such as taking no damage, using an action, or reaching a capacity threshold. Shell Hangar has no accumulated Heat total to clear.

**Affected IDs found by complete field scan (11).** Standard Systems: `ms_agni_class_nhp`, `ms_auto_cooler`, `ms_didymos_class_nhp`, `ms_explosive_vents`, `ms_immolate`, `ms_pebcac`, `ms_restock_drone`, `ms_retractable_profile`, `ms_shahnameh`, `ms_smokestack_heatsink`. Core System: `mf_genghis::core`.

**Recommendation.** Keep each cooling benefit unresolved until a shared outcome is approved. A candidate is reducing a later Instability event's Force self-damage, but this would only help against equipment self-damage and may not preserve effects that clear Heat for another reason.

**Alternative.** Grant temporary HP for the cleared amount. This is broader protection than cooling and could substantially change balance.

## 3. Heat Capacity modifiers and checks

**Original mechanic.** Heat Capacity is a threshold for the Heat resource, not a direct defense statistic in Lancer.

**Affected IDs (4).** `ms_auto_cooler`, `ms_didymos_class_nhp`, `mf_chomolungma::core`, `mf_genghis::core`.

**Recommendation.** Do not expose a new Heat statistic. Review whether each explicit modifier changes an already approved derived Shell statistic; otherwise leave it pending.

**Alternative.** Drop capacity-only benefits where their source effect has no value after Heat is removed. This is simpler but removes an equipment benefit.

## 4. Structure damage, trauma, and destruction triggers

**Original mechanic.** Lancer distinguishes loss of Structure, a Structure damage/trauma roll, and destruction of a weapon or system. Shell Hangar instead tracks independent AHP and attached equipment integrity.

**Affected IDs (7).** Standard Systems: `ms_armament_redundancy`, `ms_custom_paint_job`, `ms_emergency_repair_module`, `ms_external_batteries`, `ms_jäger_kunst_ii`. Core Systems: `mf_balor::core`, `mf_lycan::core`.

**Reviewed effects.** `Custom Paint Job` triggers when the mech takes Structure damage, then can return it to 1 HP and ignore the hit. `Emergency Repair Module` responds to Brace, spends a Repair, restores HP, and can reduce the Structure damage roll. `Armament Redundancy` ignores weapon destruction caused by a trauma result. The Balor and Lycan Cores have structure-damage and destroyed-ally triggers.

**Recommendation.** Use AHP loss for ordinary “takes structure damage” triggers, and a one-time transition to 0 AHP for destruction triggers. Effects that require a trauma roll or weapon-specific destruction still need individual conversions; do not invent a trauma roll.

**Alternative.** Convert each trigger to “when a structure is reduced to 0 AHP.” That is easy to track, but does not preserve effects that trigger on nonlethal structure damage.

## 5. Reloading benefits

**Original mechanic.** Reloading restores a weapon's magazine state. Current Shell Hangar weapons do not track ammunition or reload state; Loading weapons already use Complexity.

**Affected IDs (5).** Standard Systems: `ms_autoloader_drone`, `ms_external_ammo_feed`, `ms_restock_drone`, `ms_roland_chamber`. Core System: `mf_störtebeker::core`.

**Recommendation.** Do not create a shared ammunition counter. Convert an individual benefit only if its weapon profile has a represented reload state; otherwise keep it pending.

**Alternative.** Replace each reload with a once-per-turn or once-per-scene free use. That adds new limits and can change the source effect's value.

## 6. Limited-use replenishment and Full Repair conditions

**Original mechanic.** A Limited charge is a finite use count; some effects replenish it only after a Full Repair or rest. A Shell Spare and Repair restore structures and do not currently replenish equipment uses.

**Affected replenishment source identified (1).** `mf_gilgamesh::core` (Exoframe Engineering): its once-per-scene repair/restore option counts as spending a Limited charge in combat; if unused during combat, the next rest can restore all HP or repair a destroyed weapon/system. The Core's other active mode also spends a Limited charge.

**Full Repair references found (5).** `ms_adjutant_class_compcon`, `ms_armament_redundancy`, `ms_custom_paint_job`, `ms_osiris_class_nhp`, `mf_hydra::core`. The first three include refresh, reset, or system-destruction protections tied to Full Repair; the remaining two require full source-effect review before conversion.

**Recommendation.** Keep charges tied to a specific item and preserve the source's explicit refresh trigger. Do not let repairing one structure refresh every Limited item. The approved structural Repair is not automatically a Full Repair.

**Alternative.** Refresh all uses after every Shell structure is restored to maximum AHP. This is predictable, but a substantial change to encounter pacing.

## 7. AI/NHP and Cascade

**Original mechanic.** AI/NHP effects may grant actions, require separate control or timing, or trigger Cascade behavior. The source keyword alone does not define a complete 5e effect.

**AI-tagged Standard Systems (18).** `ms_adjutant_class_compcon`, `ms_agni_class_nhp`, `ms_asura_class_nhp`, `ms_athena_class_nhp`, `ms_comp_con_class_assistant_unit`, `ms_didymos_class_nhp`, `ms_lucifer_class_nhp`, `ms_noah_class_nhp`, `ms_osiris_class_nhp`, `ms_scylla_class_nhp`, `ms_sekhmet_class_nhp`, `ms_sisyphus_class_nhp`, `ms_technophile_1`, `ms_technophile_2`, `ms_technophile_3`, plus the source AI grants on `ms_exo_opportunity`, `ms_iconoclast`, and `ms_tlaloc_class_nhp` (the latter records are identified from complete effect fields, not a tag-only count).

**Additional known Core Systems.** `mf_deaths_head::core`, `mf_gorgon::core`, `mf_hydra::core`, `mf_napoleon::core`, `mf_raleigh::core`, and `mf_tortuga::core` contain AI/NHP-related effects or control interactions.

**Recommendation.** Translate each granted action using existing action/Reaction rules; keep an intelligence as an installed passive or action-granting effect, not an independent character turn. Cascade effects require their own source-specific conversion and remain unreviewed until examined.

**Alternative.** Retain only passive numerical benefits. This discards granted actions and behavior.

## 8. Deployable durability, defense, movement, and size

**Original mechanic.** Deployables can be creatures, objects, zones, or persistent effects. They do not share a common hit-point or size model.

**Affected deployable records (50 total).** 31 define HP, 27 define Evasion and/or E-Defense, 4 define Speed, and 33 define Size. These counts overlap. The complete stable IDs are in `data/converted-deployables.json`; examples include Hydra's four OROCHI drones, Kobold's Slag Spray, Aegis Shield Generator, ICEOUT Drone, Portable Bunker, Turret Drone, and Webjaw Snare.

**Recommendation.** Classify each item as creature, object, zone, or effect before assigning D&D durability. For creature-like records, a candidate is HP as HP, Evasion as AC, and Speed × 10 feet; object and zone durability should be handled separately. Translate size only after the entity's footprint and cover behavior are known.

**Alternative.** Rebuild every deployable using D&D encounter benchmarks. This could make the system more familiar, but changes numeric survivability and should be balanced per item.

## 9. Cable Winch System

**Original mechanic.** `ms_cable_winch_system` attaches cables to an adjacent creature. A Stunned or willing target is automatically attached; otherwise the target resists with a Hull save. The pair cannot separate beyond 5 spaces; either can tow the other, following lifting/dragging rules and becoming Slowed while towing. A melee or improvised hit against Evasion 10 removes the cables. Cables can interact with objects/environment and allow climbing without a Speed penalty. The 5-space cable supports combined Size 6 before breaking.

**Recommendation.** Convert 5 spaces to 50 feet, map the save and removal attack through the existing Shell save/attack rules, and preserve tow/climb outcomes. The combined Size 6 capacity has no approved 5e carrying or footprint equivalent, so this record remains pending.

**Alternative.** Treat it as a 50-foot tether with no capacity limit. This drops a meaningful break condition and may allow implausible towing.

## Status

The only entries marked blocked at this point are the ten individually reviewed enemy-Heat effects. The other IDs above are affected families under review, not blanket category blockers. The detailed source record, review status, and conversion record remain separately available for each ID.
