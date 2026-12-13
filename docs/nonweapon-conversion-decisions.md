# Nonweapon conversion decisions

**Registry snapshot:** 2026-12-13. Source IDs, status, and entry-level reasons below come from `data/nonweapon-review-status.json`; the complete per-record source data and partial conversions remain in the converted catalogs. Family counts intentionally overlap: a blocked item can appear in several families. The registry contains 274 unique blocked source records and zero unreviewed records. The ID lists at the end of each family are the full affected set for that family, not examples.

## Current release boundary

The 151 complete nonweapon records are ready for incremental release: 50 Standard Systems, 87 Frame Spec source records representing 73 distinct selections, 10 Core Systems, and 4 deployable records made available through their granting equipment. The 274 blocked records remain unavailable. Weapons are a separate 122-record complete catalog. Existing stable IDs, source rows, wheel assignments, and incomplete status are retained.

The purpose of this document is to identify shared rulings that could resolve many blockers. A family-level recommendation is a candidate for the user's decision, not an applied universal rule. Record-specific details can still require follow-up after a shared rule is chosen.

## Priority by affected records

Counting exact registry `decision` keys (rather than the overlapping broad families below), **enemy_heat_conversion** is the largest single shared blocker at 13 source records. The next largest exact keys affect four records each: `deployable_object_durability_defense_and_size`, `mine_placement_and_limited_use_availability`, and `spatial_teleport_resolution`. Three-record keys include `loading_weapon_reload_state`, `repair_resource_cost_modifiers`, `burn_immunity_after_burn_to_force_conversion`, and `deployable_durability_defense_movement_and_size`. Resolving one decision key does not necessarily unblock each record because some have multiple blockers. Broad-family counts in the ID lists below overlap and are not additive.

## 1. Deployable, object, and mine representation

**Original mechanic.** Lancer deployables include independent drones with HP/Evasion/E-Defense/Speed, stationary objects, area effects, mines, temporary cover, and linked payloads. The sources also specify placement range, activation, trigger, duration, destruction, and recall differently.

**Why unresolved.** Shell Hangar has no universal deployable entity schema that covers all these categories. Applying creature rules to a zone or an object would change how it can be attacked, moved, and destroyed. Mine placement and trigger actions are often distinct from the effect of the granting system.

**Recommendation to consider.** Decide a small set of entity classes (creature, object, zone/effect), then map each source's stats and lifecycle only within its class. For creature-like drones, a candidate is HP→HP, Evasion→AC, and Speed×10 feet. Preserve each item’s explicit range, trigger, duration, attacks, and granting-use relationship. Decide object/zone durability and footprint separately.

**Alternative.** Treat every deployable as a non-targetable area/effect and preserve only its effect text. This is simpler, but discards attackable drones, object blocking, and destruction triggers.

**Examples.** Assassin Drone, Hydra OROCHI drones, Aegis Shield Generator, Portable Bunker, mines, Turret Drone, Webjaw Snare, and Smoke/Sealant fields.

**Worked example.** A source drone with HP 5, Evasion 10, and Speed 4 would become a creature with 5 HP, a separately decided AC mapping from Evasion 10, and 40-foot speed under the candidate mapping. A mine with a 20-foot burst needs its own placement action, arming/trigger, save, damage, and expiry; converting only its burst radius does not settle those lifecycle rules.

**Balance and dependencies.** Converting Evasion directly to AC and source HP directly to HP may make drones unusually fragile or difficult to hit against 5e attack bonuses. Size/footprint, action economy, attack frequency, AP applicability, Limited-use refresh, and damage-wheel assignment can remain independent blockers.

**Affected records:** see full IDs below. Registry reasons and exact individual unresolved clauses are in `data/nonweapon-review-status.json`.

## 2. Heat, Burn, cooling, immunity, and capacity

**Original mechanic.** Heat is an accumulated resource with Heat Capacity, cooling, thresholds, and frame or weapon-specific consequences. Burn, Heat (Self), and heat resistance/clearing appear as separate triggers and effects in the source catalog.

**Why unresolved.** Shell Hangar has approved conversions for some Burn and self-Heat effects, but it does not track a Heat pool, capacity, reactor stress, or heat-based damage thresholds. Converting one Heat point to damage does not automatically define what a capacity bonus, cooling action, immunity, accumulated-Heat check, or Burn-clearing rider means.

**Recommendation to consider.** Keep already approved immediate Burn/Instability rules intact. Resolve remaining Heat-resource effects one trigger at a time; do not introduce a Heat resource unless explicitly chosen. For a cooling benefit, one candidate is reducing a later applicable Instability event, but this is only relevant to self-damage and does not represent enemy Heat or other Heat effects.

**Alternative.** Remove only the unresolved Heat-dependent rider while keeping the rest of an item's effect. This reduces fidelity and may create a materially weaker item. Temporary HP for cooling is another possible substitute, but is broader protection than cooling.

**Examples.** Enemy Heat from //Scorpion, Aggressive System Sync, and Enclave-Pattern Support Shield; heat clearing from Auto-Cooler; Heat Capacity from Genghis; Heat immunity/resistance on frame features; Burn-clearing deployables.

**Worked example.** If an effect adds 2 Heat to a target, a direct damage conversion would need a chosen damage expression and timing. It is not equivalent to applying 2d6 Force automatically: that rule was approved for source Burn, not generic Heat. Similarly, “clear all Heat” cannot be represented as clearing Instability unless an explicit shared rule says so.

**Balance and dependencies.** Enemy Heat damage can bypass a source effect's threshold gameplay and may turn a control effect into burst damage. Cooling-to-Instability reduction has little or no value when the Shell has no Instability event. Depends on damage resolution, target structure, Burn/Instability and any capacity-based triggers.

**Affected records:** see full IDs below.

## 3. Limited uses, charges, rest, Full Repair, and reload state

**Original mechanic.** Limited tags spend charges; some equipment refreshes on rest or Full Repair. Reloading may restore a Loading weapon's ammunition. Mines and deployables can consume a charge at deployment, at activation, or when their effect resolves.

**Why unresolved.** Shell Hangar converts some Limited counts to Complexity but does not universally track expended charges, magazine state, reloading, or a Lancer Full Repair procedure. Shell structural Repair is not automatically the source game's Full Repair, and a weapon profile with Loading does not itself represent an ammunition counter.

**Recommendation to consider.** Track each Limited use on its granting item, with refresh only at a specifically approved event. Keep reload benefits pending unless a weapon actually has a modeled reload state. Define Full Repair/rest separately from the already approved structure Repair action.

**Alternative.** Replace each charge or reload with a fixed per-scene or per-round limit. That can be playable, but changes the source cadence and must be specified per mechanic rather than inferred.

**Examples.** Utility Drone, Flash Charges, Restock Drone, Roland Chamber, Walking Armory, and Gilgamesh Core.

**Worked example.** Limited 2 becomes the already approved Complexity value where that conversion applies, but “replenish after Full Repair” still requires a rule about what counts as Full Repair. A drone that reloads one Loading weapon once per round cannot produce an observable benefit unless the app tracks which weapon is loaded and its ammunition state.

**Balance and dependencies.** A universal refresh on every structure repair may make powerful systems effectively unlimited; adding magazine tracking expands saved combat state. Depends on deployable lifecycle and, for reload benefits, weapon identity/state.

**Affected records:** see full IDs below.

## 4. Structure damage, equipment integrity, repair, and transferred damage

**Original mechanic.** Lancer distinguishes Structure loss, trauma rolls, destroyed weapons/systems, repairs, and damage transfer. Frame features may trigger on damage, destruction, or repair.

**Why unresolved.** Shell Hangar has its own AHP structures, integral attached equipment, shared temporary HP, and approved Repair costs. Those rules do not define a Lancer trauma result, every “structure damage” timing, repair-resource modifiers, external Shell repair, or which structure receives redirected/transferred damage.

**Recommendation to consider.** Use the established Shell structural integrity and damage order where the original effect is about a Shell structure. Map ordinary loss triggers to a defined AHP damage event and destruction triggers to the one-time transition to 0 AHP. Keep trauma-only, external-Shell revival, and ambiguous target-selection effects pending. Determine destination structure before transferring damage.

**Alternative.** Collapse all structure-related triggers to “when a structure is destroyed.” This is easier to resolve but loses nonlethal trigger behavior and can greatly weaken reactive defenses.

**Examples.** Custom Paint Job, Emergency Repair Module, Armament Redundancy, Argonaut/Sympathetic Shield, Personalizations, and Balor/Lich frame features.

**Worked example.** If an attack deals 30 damage and shared temporary HP absorbs 10, the remaining 20 is reduced by intact Hull mitigation before AHP is lost; a trigger tied to AHP loss should observe that final structural loss, while a trigger tied to destruction fires only if the resulting AHP reaches zero. Damage redirected to an ally still needs a destination structure for that ally.

**Balance and dependencies.** Treating all damage as an AHP-loss event can trigger effects more often than source Structure loss; triggering only on destruction is less frequent. Depends on action economy, structural mitigation, repair costs, Core destruction and exact source trigger wording.

**Affected records:** see full IDs below.

## 5. Attack, AP, damage, resistance, and weapon interactions

**Original mechanic.** These records use Armor Piercing against armor, attacks with no conventional attack roll, damage resistance/penetration, weapon categories, critical damage, or weapon-specific triggers.

**Why unresolved.** The approved +1 AP conversion applies to an attack roll when one exists. Save-based/automatic damage has no attack roll to modify. Some source effects distinguish damage origin, damage types, or Lancer weapon tags that do not map one-to-one to 5e. Existing wheel assignments and converted attack rules must remain consistent.

**Recommendation to consider.** Apply the existing AP rule only to an actual attack roll and do not double-apply it. For effects without attack rolls, retain the original behavior as unresolved until the user chooses whether AP is ignored or maps to a different statistic. Preserve attack type/weapon restrictions in structured predicates where the current app can express them; do not build a separate modification catalog.

**Alternative.** Convert AP on save/automatic damage to a fixed damage bonus or save DC adjustment. These are not equivalent to attack accuracy and can be stronger; they require individual approval.

**Examples.** Plasma Gauntlet, Webjaw Snare, Breaching Charge, Siege Ram, Monarch/Death's Head weapon interactions, and damage-resistance frame traits.

**Worked example.** AP 2 on an attack roll gives +2 to that weapon's attack roll under the existing conversion. AP 2 on 3d6 damage after a failed save has no attack roll; adding +2 damage or lowering a save by 2 would be a new ruling, not the same conversion.

**Balance and dependencies.** Damage bonuses can multiply across targets or area attacks; save DC changes affect every target. Weapon-class synergies should be represented only where the equipped weapon already has an identifiable source type. Depends on weapon schema, attack resolution, damage types and target/save rules.

**Weapon modification subsystem:** deferred. No standalone weapon modification catalog or selection subsystem is required for this release. The complete converted catalog was scanned for effects referencing weapons. Complete entries use general weapon attack categories or static weapon-class predicates; no complete Standard System, Frame Spec, or Core System requires selecting and editing one specific installed weapon. Therefore no feature was added. The unfinished weapon-specific behaviors remain blocked under their source IDs.

**Affected records:** see full IDs below.

## 6. AI/NHP, actions, conditions, and control

**Original mechanic.** AI/NHP licenses can provide passive benefits, grant or interrupt actions, impose control, create Cascade behavior, or act as autonomous agents. Talent-rank and pilot-only features also appear in equipment entries.

**Why unresolved.** Shell Hangar's action economy is defined for the Shell; it does not create an independently acting pilot, NHP, NPC grunt, or hostile creature. A condition's 5e scope can differ from a Lancer status, and some effects have contested triggers or reactions.

**Recommendation to consider.** Keep passive effects and actions that fit the existing Shell actions/reactions. Do not grant a separate creature turn by implication. Resolve AI control, Cascade, NPC control, pilot talents, and ambiguous action types individually; preserve condition duration and expiration when those are already explicit.

**Alternative.** Give an AI/NHP a bounded independent action or reaction. This better reflects some source effects but adds another actor and increases action economy; specify control priority and once-per-round limits.

**Examples.** Asura, Athena, Sekhmet, Technophile, Iconoclast, Comp/Con, and NHP frame Cores.

**Worked example.** A passive +1 attack modifier can be applied to the relevant Shell roll. An AI feature that says it takes control or performs an attack during another creature's turn needs an explicit actor, target, action budget, and frequency; simply changing the description to “the Shell attacks” would silently change control semantics.

**Balance and dependencies.** Additional turns/reactions can substantially increase damage and action economy. Depends on condition vocabulary, action restrictions, initiative, target selection, and limited-use tracking.

**Affected records:** see full IDs below.

## 7. Geometry, size, movement, and target resolution

**Original mechanic.** Lancer uses spaces, Size, adjacency, line/area templates, forced movement, teleporting, occupied spaces, collision, and range/path rules.

**Why unresolved.** The project uses the approved distance conversion, but 5e movement and size do not duplicate Lancer's grid footprint or collision rules. Some effects need to select a target before teleporting, cross boundaries, push large objects, or detect proximity.

**Recommendation to consider.** Retain the 10-feet-per-space conversion and choose a consistent 5e size/footprint interpretation. Preserve explicitly converted area and range values. Define only geometry needed by a specific source effect, including path/line-of-sight, collision, occupied space, and teleport destination validation.

**Alternative.** Treat movement and placement as narrative adjudication, with no collision or footprint enforcement. This is lighter but makes tactical effects less predictable.

**Examples.** Accelerate, Cable Winch, Mule Harness, Multi-Gear Maneuver System, Metafold Carver, Sunzi, and Tesseract.

**Worked example.** A 5-space tether becomes 50 feet under the existing scale, but a source “Size 6 combined capacity” cannot be inferred from a 5e creature's size category without deciding how size and carrying/dragging capacity interact. A 3-space push is 30 feet; whether a larger target stops at a wall is a separate collision decision.

**Balance and dependencies.** Treating Lancer Size as a simple D&D size label can alter occupancy and carrying capacity. Depends on deployable footprints, target resolution, forced movement and object/terrain durability.

**Affected records:** see full IDs below.

## 8. Other source-specific effects

**Original mechanic.** A smaller set of records depends on a unique source rule such as biological target filtering, contested rolls, a weapon profile embedded inside a Core, a pilot-only option, or an effect omitted from the pinned source data.

**Why unresolved.** These cannot be safely resolved by a broad shared mechanic without changing the equipment's target, source data, or prerequisites.

**Recommendation to consider.** Decide each at source level after the relevant shared families above. Keep unavailable until its complete effect can be represented and validated.

**Alternative.** Omit the unsupported rider and release the remainder only if the user accepts the loss of function and the result remains coherent.

**Examples and worked example.** An effect limited to biological targets needs a definition of which Shell Hangar entities count as biological; an embedded Core weapon requires an explicit link to an attack profile and its costs, range, and damage; an incomplete source effect cannot be reconstructed from a title alone.

**Balance and dependencies.** These are low-volume but often have high impact on a single frame or system. Depends on the specific affected rules listed in each registry reason.

**Affected records:** see full IDs below.

## Exact affected IDs by family

The following lists include every registry record whose `decision` or `reason` matches that family. An ID may appear in multiple lists. The union is the 274 unique blocked records. Use `data/nonweapon-review-status.json` for the exact complete reason and status for any ID.

### Deployable, object, and mine representation — 110 affected source records

- `mf_caliban::trait:1`
- `mf_hydra::core`
- `mf_hydra::core::Guardian OROCHI Drone`
- `mf_hydra::core::Hunter OROCHI Drone`
- `mf_hydra::core::Shredder OROCHI Drone`
- `mf_hydra::core::Snare OROCHI Drone`
- `mf_hydra::trait:1`
- `mf_hydra::trait:2`
- `mf_iskander::trait:2`
- `mf_iskander::trait:3`
- `mf_kidd::trait:1`
- `mf_kidd::trait:2`
- `mf_kobold::core`
- `mf_kobold::trait:1`
- `mf_kobold::trait:2`
- `mf_kobold::trait:2::Slag Spray`
- `mf_lancaster::core`
- `mf_manticore::core`
- `mf_sherman::core`
- `mf_sunzi::core`
- `mf_swallowtail_alt_swallowtail_ranger_variant::trait:1`
- `mf_tokugawa::trait:2`
- `mf_zheng::core`
- `mf_zheng::trait:1`
- `mf_zheng::trait:1::Destructive Swing Cover`
- `ms_accelerate`
- `ms_aegis_shield_generator`
- `ms_aegis_shield_generator::Aegis Shield Generator`
- `ms_assassin_drone`
- `ms_assassin_drone::Assassin Drone`
- `ms_autoloader_drone`
- `ms_autoloader_drone::Autoloader Drone`
- `ms_bb_breach_blast_charges`
- `ms_bb_breach_blast_charges::Breaching Charge`
- `ms_blink_charges::Blink Mine`
- `ms_cable_winch_system`
- `ms_caltrop_launcher`
- `ms_caltrop_launcher::Caltrop Field`
- `ms_didymos_class_nhp`
- `ms_exo_markeys_fusebox`
- `ms_exo_markeys_fusebox::Markey’s Fusebox`
- `ms_exo_mist_feathers`
- `ms_ferrospike_barrier`
- `ms_ferrospike_barrier::Ferrospike Barrier`
- `ms_flash_charges`
- `ms_flash_charges::Flash Mine`
- `ms_forge_2_subaltern_squad`
- `ms_forge_2_subaltern_squad::Armor Pack`
- `ms_forge_2_subaltern_squad::Emplacement`
- `ms_forge_2_subaltern_squad::Snare Foam`
- `ms_forge_clamps`
- `ms_grounding_charges`
- `ms_grounding_charges::Grounding Mine`
- `ms_h0r_os_system_upgrade_ii`
- `ms_h0r_os_system_upgrade_ii::Construct Other: False Idol`
- `ms_h0r_os_system_upgrade_ii::Construct Other: Ideal Image`
- `ms_h0r_os_system_upgrade_iii::Dimensional Emblems`
- `ms_havok_charges`
- `ms_havok_charges::HAVOK Mine`
- `ms_hive_drone`
- `ms_hive_drone::Hive Drone`
- `ms_iceout_drone`
- `ms_iceout_drone::ICEOUT Drone`
- `ms_lotus_projector`
- `ms_lotus_projector::Lotus Projector`
- `ms_mesmer_charges`
- `ms_mesmer_charges::Mesmer Mine`
- `ms_multi_gear_maneuver_system`
- `ms_omnibus_plate`
- `ms_omnibus_plate::Omnibus Plate`
- `ms_pattern_a_jericho_deployable_cover`
- `ms_pattern_a_jericho_deployable_cover::Jericho Deployable Cover`
- `ms_pattern_a_smoke_charges`
- `ms_pattern_a_smoke_charges::Smoke Mine`
- `ms_pattern_b_hex_charges`
- `ms_pattern_b_hex_charges::Explosive Mine`
- `ms_pattern_c_advanced_charges`
- `ms_pattern_c_advanced_charges::Lurker Mine`
- `ms_perimeter_command_plate`
- `ms_perimeter_command_plate::Perimeter Command Plate`
- `ms_portable_bunker`
- `ms_portable_bunker::Portable Bunker`
- `ms_quickfoam_charges`
- `ms_quickfoam_charges::Sealant Mine`
- `ms_restock_drone`
- `ms_restock_drone::Restock Drone`
- `ms_ricochet_blades`
- `ms_roller_directed_payload_charges`
- `ms_roller_directed_payload_charges::Bouncing Mine`
- `ms_seismic_pulse`
- `ms_sentinel_drone`
- `ms_sentinel_drone::Sentinel Drone`
- `ms_siege_ram`
- `ms_smokestack_heatsink`
- `ms_smokestack_heatsink::SMOKESTACK Heat Sink`
- `ms_spear_charges`
- `ms_spear_charges::Loitering Payload`
- `ms_spike_charges`
- `ms_spike_charges::Spike Mine`
- `ms_tempest_drone`
- `ms_tempest_drone::Tempest Drone`
- `ms_total_strength_suite_i`
- `ms_turret_drones`
- `ms_turret_drones::Turret Drone`
- `ms_type_i_flight_system`
- `ms_utility_drone`
- `ms_utility_drone::Utility Drone`
- `ms_webjaw_snare`
- `ms_webjaw_snare::Webjaw Snare`
- `ms_whitewash_sealant_spray`

### Heat, Burn, cooling, immunity, and capacity — 83 affected source records

- `mf_Empakaai_alt_blackbeard::core`
- `mf_Empakaai_alt_blackbeard::trait:2`
- `mf_amber_phantom::core`
- `mf_chomolungma::core`
- `mf_genghis::core`
- `mf_genghis::trait:1`
- `mf_genghis::trait:2`
- `mf_genghis_alt_worldkiller_genghis_mk_i::core`
- `mf_genghis_alt_worldkiller_genghis_mk_i::trait:1`
- `mf_genghis_alt_worldkiller_genghis_mk_i::trait:2`
- `mf_lancaster::core`
- `mf_lancaster::trait:1`
- `mf_lich::trait:1`
- `mf_lycan::trait:1`
- `mf_lycan::trait:3`
- `mf_manticore::core`
- `mf_manticore::trait:1`
- `mf_sagarmatha::core`
- `mf_sherman::trait:2`
- `mf_sherman::trait:3`
- `mf_tokugawa::trait:2`
- `ms___scorpion_v70.1`
- `ms_aggressive_system_sync`
- `ms_agni_class_nhp`
- `ms_auto_cooler`
- `ms_cable_winch_system`
- `ms_deep_well_heat_sink`
- `ms_didymos_class_nhp`
- `ms_enclave_pattern_support_shield`
- `ms_exo_carapace_cladding`
- `ms_exo_emi_theater`
- `ms_exo_markeys_fusebox`
- `ms_exo_markeys_fusebox::Markey’s Fusebox`
- `ms_exo_opportunity`
- `ms_explosive_vents`
- `ms_external_ammo_feed`
- `ms_eye_of_horus`
- `ms_forge_2_subaltern_squad`
- `ms_forge_2_subaltern_squad::Damping Station`
- `ms_h0r_os_system_upgrade_ii`
- `ms_h0r_os_system_upgrade_ii::Construct Other: False Idol`
- `ms_h0r_os_system_upgrade_iii`
- `ms_h0r_os_system_upgrade_iii::Dimensional Emblems`
- `ms_hardlight_defense_system`
- `ms_havok_charges::HAVOK Mine`
- `ms_hyperdense_armor`
- `ms_immolate`
- `ms_lb_oc_cloaking_field`
- `ms_lightning_generator`
- `ms_lotus_projector`
- `ms_lotus_projector::Lotus Projector`
- `ms_lucifer_class_nhp`
- `ms_markerlight`
- `ms_metahook`
- `ms_monitor_module`
- `ms_mule_harness`
- `ms_neurospike`
- `ms_noah_class_nhp`
- `ms_oasis_wall`
- `ms_omnibus_plate`
- `ms_omnibus_plate::Omnibus Plate`
- `ms_osiris_class_nhp`
- `ms_pebcac`
- `ms_plasma_gauntlet`
- `ms_quickfoam_charges`
- `ms_quickfoam_charges::Sealant Mine`
- `ms_reactor_stabilizer`
- `ms_restock_drone`
- `ms_restock_drone::Restock Drone`
- `ms_scylla_class_nhp`
- `ms_shahnameh`
- `ms_smite`
- `ms_smokestack_heatsink`
- `ms_smokestack_heatsink::SMOKESTACK Heat Sink`
- `ms_spaceborn_1`
- `ms_synthetic_muscle_netting`
- `ms_tear_firmament`
- `ms_type_3_projected_shield`
- `ms_type_i_flight_system`
- `ms_unhinge_chronoflow`
- `ms_viral_logic_suite`
- `ms_walking_armory_2`
- `ms_whitewash_sealant_spray`

### Limited uses, charges, rest, Full Repair, and reload state — 125 affected source records

- `mf_Empakaai_alt_blackbeard::core`
- `mf_Empakaai_alt_blackbeard::trait:2`
- `mf_amber_phantom::core`
- `mf_balor::trait:3`
- `mf_barbarossa::core`
- `mf_black_witch_alt_orchidea::core`
- `mf_chomolungma::trait:3`
- `mf_emperor::trait:1`
- `mf_genghis::core`
- `mf_genghis_alt_worldkiller_genghis_mk_i::trait:2`
- `mf_gilgamesh::core`
- `mf_gilgamesh::trait:1`
- `mf_gilgamesh::trait:2`
- `mf_kidd::trait:3`
- `mf_kutuzov::core`
- `mf_lycan::trait:3`
- `mf_manticore::trait:3`
- `mf_mourning_cloak::core`
- `mf_napoleon::core`
- `mf_raleigh::core`
- `mf_raleigh::trait:1`
- `mf_sagarmatha::trait:3`
- `mf_sherman::core`
- `mf_sherman::trait:2`
- `mf_sherman::trait:3`
- `mf_standard_pattern_i_everest::trait:2`
- `mf_störtebeker::core`
- `mf_störtebeker::trait:1`
- `mf_sunzi::core`
- `mf_tokugawa_alt_enkidu::trait:1`
- `mf_tokugawa_alt_enkidu::trait:2`
- `mf_zheng::core`
- `ms___scorpion_v70.1`
- `ms_aceso_stabilizer`
- `ms_adjutant_class_compcon`
- `ms_aegis_shield_generator::Aegis Shield Generator`
- `ms_aggressive_system_sync`
- `ms_agni_class_nhp`
- `ms_armament_redundancy`
- `ms_auto_cooler`
- `ms_autoloader_drone`
- `ms_autoloader_drone::Autoloader Drone`
- `ms_bb_breach_blast_charges`
- `ms_bb_breach_blast_charges::Breaching Charge`
- `ms_blink_charges::Blink Mine`
- `ms_cockpit_integrated_stim_pump`
- `ms_custom_paint_job`
- `ms_deep_well_heat_sink`
- `ms_didymos_class_nhp`
- `ms_emergency_repair_module`
- `ms_enclave_pattern_support_shield`
- `ms_exo_emi_theater`
- `ms_exo_markeys_fusebox`
- `ms_exo_markeys_fusebox::Markey’s Fusebox`
- `ms_exo_opportunity`
- `ms_explosive_vents`
- `ms_external_ammo_feed`
- `ms_eye_of_horus`
- `ms_flash_charges`
- `ms_flash_charges::Flash Mine`
- `ms_forge_2_subaltern_squad`
- `ms_forge_2_subaltern_squad::Armor Pack`
- `ms_forge_2_subaltern_squad::Damping Station`
- `ms_forge_2_subaltern_squad::Emplacement`
- `ms_forge_2_subaltern_squad::Snare Foam`
- `ms_grounding_charges`
- `ms_grounding_charges::Grounding Mine`
- `ms_h0r_os_system_upgrade_ii::Construct Other: False Idol`
- `ms_h0r_os_system_upgrade_iii`
- `ms_havok_charges`
- `ms_havok_charges::HAVOK Mine`
- `ms_iceout_drone`
- `ms_iconoclast`
- `ms_kinetic_compensator`
- `ms_lightning_generator`
- `ms_lucifer_class_nhp`
- `ms_markerlight`
- `ms_mesmer_charges`
- `ms_mesmer_charges::Mesmer Mine`
- `ms_monitor_module`
- `ms_oasis_wall`
- `ms_omnibus_plate`
- `ms_omnibus_plate::Omnibus Plate`
- `ms_osiris_class_nhp`
- `ms_pattern_a_jericho_deployable_cover`
- `ms_pattern_a_smoke_charges`
- `ms_pattern_a_smoke_charges::Smoke Mine`
- `ms_pattern_b_hex_charges`
- `ms_pattern_b_hex_charges::Explosive Mine`
- `ms_pattern_c_advanced_charges`
- `ms_pattern_c_advanced_charges::Lurker Mine`
- `ms_plasma_gauntlet`
- `ms_portable_bunker`
- `ms_portable_bunker::Portable Bunker`
- `ms_quickfoam_charges`
- `ms_quickfoam_charges::Sealant Mine`
- `ms_reactor_stabilizer`
- `ms_redundant_systems_upgrade`
- `ms_restock_drone`
- `ms_restock_drone::Restock Drone`
- `ms_ricochet_blades`
- `ms_roland_chamber`
- `ms_roller_directed_payload_charges`
- `ms_roller_directed_payload_charges::Bouncing Mine`
- `ms_shahnameh`
- `ms_smite`
- `ms_smokestack_heatsink`
- `ms_spear_charges`
- `ms_spear_charges::Loitering Payload`
- `ms_spike_charges`
- `ms_spike_charges::Spike Mine`
- `ms_stasis_bolt`
- `ms_tear_firmament`
- `ms_technophile_1`
- `ms_tesseract`
- `ms_the_imperial_eye`
- `ms_the_walk_of_kings`
- `ms_turret_drones`
- `ms_utility_drone`
- `ms_utility_drone::Utility Drone`
- `ms_walking_armory_1`
- `ms_walking_armory_2`
- `ms_walking_armory_3`
- `ms_webjaw_snare`
- `ms_webjaw_snare::Webjaw Snare`

### Structure damage, equipment integrity, repair, and transferred damage — 46 affected source records

- `mf_balor::trait:2`
- `mf_balor::trait:3`
- `mf_chomolungma::trait:3`
- `mf_emperor::trait:1`
- `mf_gilgamesh::core`
- `mf_gilgamesh::trait:2`
- `mf_kidd::trait:2`
- `mf_lancaster::trait:2`
- `mf_lich::trait:2`
- `mf_lycan::core`
- `mf_manticore::trait:3`
- `mf_sagarmatha::trait:3`
- `mf_standard_pattern_i_everest::trait:2`
- `mf_tokugawa::trait:2`
- `mf_tokugawa_alt_enkidu::core`
- `mf_tokugawa_alt_enkidu::trait:1`
- `mf_tokugawa_alt_enkidu::trait:2`
- `mf_white_witch::trait:3`
- `ms_aceso_stabilizer`
- `ms_adjutant_class_compcon`
- `ms_argonaut_shield`
- `ms_armament_redundancy`
- `ms_bb_breach_blast_charges::Breaching Charge`
- `ms_custom_paint_job`
- `ms_deep_well_heat_sink`
- `ms_emergency_repair_module`
- `ms_external_ammo_feed`
- `ms_external_batteries`
- `ms_forge_2_subaltern_squad::Emplacement`
- `ms_forge_2_subaltern_squad::Snare Foam`
- `ms_h0r_os_system_upgrade_ii`
- `ms_h0r_os_system_upgrade_ii::Construct Other: False Idol`
- `ms_jäger_kunst_ii`
- `ms_lb_oc_cloaking_field`
- `ms_miniaturized_linac_coherent_beam_cannon`
- `ms_oasis_wall`
- `ms_pattern_a_jericho_deployable_cover`
- `ms_pattern_a_jericho_deployable_cover::Jericho Deployable Cover`
- `ms_pattern_b_hex_charges`
- `ms_pattern_b_hex_charges::Explosive Mine`
- `ms_personalizations`
- `ms_seismic_pulse`
- `ms_smokestack_heatsink::SMOKESTACK Heat Sink`
- `ms_spaceborn_1`
- `ms_sympathetic_shield`
- `ms_webjaw_snare::Webjaw Snare`

### Attack, AP, damage, resistance, and weapon interactions — 174 affected source records

- `mf_Empakaai_alt_blackbeard::core`
- `mf_Empakaai_alt_blackbeard::trait:2`
- `mf_barbarossa::core`
- `mf_black_witch::core`
- `mf_caliban::core`
- `mf_chomolungma::core`
- `mf_chomolungma::trait:3`
- `mf_emperor::core`
- `mf_emperor::trait:1`
- `mf_genghis::trait:1`
- `mf_genghis_alt_worldkiller_genghis_mk_i::core`
- `mf_genghis_alt_worldkiller_genghis_mk_i::trait:1`
- `mf_genghis_alt_worldkiller_genghis_mk_i::trait:2`
- `mf_goblin::core`
- `mf_goblin::trait:2`
- `mf_gorgon::core`
- `mf_hydra::core::Shredder OROCHI Drone`
- `mf_hydra::trait:2`
- `mf_iskander::core`
- `mf_kidd::core`
- `mf_kidd::trait:2`
- `mf_kobold::trait:2::Slag Spray`
- `mf_lancaster::core`
- `mf_lancaster::trait:1`
- `mf_lich::trait:1`
- `mf_lycan::core`
- `mf_lycan::trait:1`
- `mf_lycan::trait:3`
- `mf_manticore::core`
- `mf_manticore::trait:1`
- `mf_manticore::trait:3`
- `mf_metalmark::trait:2`
- `mf_minotaur::core`
- `mf_napoleon::core`
- `mf_pegasus::core`
- `mf_pegasus::trait:1`
- `mf_raleigh::core`
- `mf_raleigh::trait:1`
- `mf_sagarmatha::core`
- `mf_sagarmatha::trait:3`
- `mf_saladin::core`
- `mf_saladin::trait:3`
- `mf_sherman::core`
- `mf_standard_pattern_i_everest::trait:2`
- `mf_störtebeker::core`
- `mf_störtebeker::trait:1`
- `mf_störtebeker::trait:2`
- `mf_swallowtail::core`
- `mf_tokugawa::core`
- `mf_tokugawa::trait:1`
- `mf_tokugawa::trait:2`
- `mf_tokugawa_alt_enkidu::core`
- `mf_tokugawa_alt_enkidu::trait:2`
- `mf_tortuga::core`
- `mf_vlad::core`
- `mf_vlad::trait:2`
- `mf_white_witch::core`
- `mf_white_witch::trait:3`
- `mf_zheng::core`
- `ms_aegis_shield_generator`
- `ms_aegis_shield_generator::Aegis Shield Generator`
- `ms_agni_class_nhp`
- `ms_argonaut_shield`
- `ms_armament_redundancy`
- `ms_assassin_drone`
- `ms_assassin_drone::Assassin Drone`
- `ms_autoloader_drone::Autoloader Drone`
- `ms_bb_breach_blast_charges`
- `ms_bb_breach_blast_charges::Breaching Charge`
- `ms_black_ice_module`
- `ms_blinkshield`
- `ms_caltrop_launcher`
- `ms_caltrop_launcher::Caltrop Field`
- `ms_cockpit_integrated_stim_pump`
- `ms_comp_con_class_assistant_unit`
- `ms_custom_paint_job`
- `ms_deep_well_heat_sink`
- `ms_distort`
- `ms_exo_carapace_cladding`
- `ms_exo_emi_theater`
- `ms_exo_fragment_beggar_one`
- `ms_exo_markeys_fusebox::Markey’s Fusebox`
- `ms_exo_opportunity`
- `ms_external_ammo_feed`
- `ms_external_batteries`
- `ms_ferrospike_barrier`
- `ms_ferrospike_barrier::Ferrospike Barrier`
- `ms_field_approved_brass_ignorant_modifications`
- `ms_forge_2_subaltern_squad`
- `ms_forge_2_subaltern_squad::Armor Pack`
- `ms_forge_2_subaltern_squad::Emplacement`
- `ms_forge_clamps`
- `ms_grounding_charges::Grounding Mine`
- `ms_h0r_os_system_upgrade_i`
- `ms_h0r_os_system_upgrade_ii::Construct Other: Ideal Image`
- `ms_havok_charges`
- `ms_hive_drone`
- `ms_hive_drone::Hive Drone`
- `ms_hunter_logic_suite`
- `ms_hyperdense_armor`
- `ms_iconoclast`
- `ms_immolate`
- `ms_jäger_kunst_ii`
- `ms_kinetic_compensator`
- `ms_law_of_blades`
- `ms_lb_oc_cloaking_field`
- `ms_lotus_projector::Lotus Projector`
- `ms_lucifer_class_nhp`
- `ms_mesmer_charges`
- `ms_mesmertrance_dampener`
- `ms_metafold_carver`
- `ms_miniaturized_linac_coherent_beam_cannon`
- `ms_monitor_module`
- `ms_multi_gear_maneuver_system`
- `ms_neurospike`
- `ms_noah_class_nhp`
- `ms_oasis_wall`
- `ms_omnibus_plate`
- `ms_omnibus_plate::Omnibus Plate`
- `ms_pattern_a_jericho_deployable_cover`
- `ms_pattern_a_jericho_deployable_cover::Jericho Deployable Cover`
- `ms_pattern_b_hex_charges`
- `ms_pattern_b_hex_charges::Explosive Mine`
- `ms_pattern_c_advanced_charges`
- `ms_pattern_c_advanced_charges::Lurker Mine`
- `ms_pebcac`
- `ms_personalizations`
- `ms_pinning_spire`
- `ms_plasma_gauntlet`
- `ms_portable_bunker`
- `ms_portable_bunker::Portable Bunker`
- `ms_purifying_code`
- `ms_quickfoam_charges`
- `ms_quickfoam_charges::Sealant Mine`
- `ms_reactor_stabilizer`
- `ms_redundant_systems_upgrade`
- `ms_restock_drone`
- `ms_restock_drone::Restock Drone`
- `ms_rewrite`
- `ms_ricochet_blades`
- `ms_roland_chamber`
- `ms_roller_directed_payload_charges::Bouncing Mine`
- `ms_scylla_class_nhp`
- `ms_seismic_pulse`
- `ms_sekhmet_class_nhp`
- `ms_sentinel_drone`
- `ms_sentinel_drone::Sentinel Drone`
- `ms_shahnameh`
- `ms_siege_ram`
- `ms_smokestack_heatsink`
- `ms_smokestack_heatsink::SMOKESTACK Heat Sink`
- `ms_spaceborn_1`
- `ms_spear_charges`
- `ms_spear_charges::Loitering Payload`
- `ms_spike_charges`
- `ms_spike_charges::Spike Mine`
- `ms_stasis_bolt`
- `ms_sympathetic_shield`
- `ms_tear_firmament`
- `ms_tempest_drone`
- `ms_tempest_drone::Tempest Drone`
- `ms_the_imperial_eye`
- `ms_the_walk_of_kings`
- `ms_total_strength_suite_i`
- `ms_turret_drones`
- `ms_type_3_projected_shield`
- `ms_type_i_flight_system`
- `ms_utility_drone::Utility Drone`
- `ms_walking_armory_1`
- `ms_walking_armory_2`
- `ms_walking_armory_3`
- `ms_webjaw_snare`
- `ms_webjaw_snare::Webjaw Snare`
- `ms_whitewash_sealant_spray`

### AI/NHP, actions, conditions, and control — 118 affected source records

- `mf_balor::core`
- `mf_balor::trait:3`
- `mf_gilgamesh::trait:2`
- `mf_goblin::core`
- `mf_goblin::trait:2`
- `mf_hydra::core::Snare OROCHI Drone`
- `mf_kidd::trait:1`
- `mf_kobold::trait:2`
- `mf_kutuzov::core`
- `mf_lancaster::trait:2`
- `mf_lich::trait:1`
- `mf_lycan::trait:3`
- `mf_napoleon::core`
- `mf_pegasus::trait:1`
- `mf_sherman::trait:3`
- `mf_störtebeker::core`
- `mf_störtebeker::trait:1`
- `mf_sunzi::trait:1`
- `mf_swallowtail::core`
- `mf_tokugawa_alt_enkidu::core`
- `mf_tokugawa_alt_enkidu::trait:1`
- `mf_tortuga::core`
- `mf_white_witch::core`
- `mf_zheng::trait:1`
- `ms_adjutant_class_compcon`
- `ms_aegis_shield_generator`
- `ms_aegis_shield_generator::Aegis Shield Generator`
- `ms_agni_class_nhp`
- `ms_assassin_drone::Assassin Drone`
- `ms_asura_class_nhp`
- `ms_athena_class_nhp`
- `ms_bb_breach_blast_charges::Breaching Charge`
- `ms_blink_charges::Blink Mine`
- `ms_caltrop_launcher::Caltrop Field`
- `ms_cockpit_integrated_stim_pump`
- `ms_comp_con_class_assistant_unit`
- `ms_custom_paint_job`
- `ms_didymos_class_nhp`
- `ms_emp_pulse`
- `ms_exo_cynosure`
- `ms_exo_emi_theater`
- `ms_exo_fragment_beggar_one`
- `ms_exo_mist_feathers`
- `ms_exo_opportunity`
- `ms_external_ammo_feed`
- `ms_eye_of_horus`
- `ms_ferrous_lash`
- `ms_field_approved_brass_ignorant_modifications`
- `ms_flash_charges`
- `ms_flash_charges::Flash Mine`
- `ms_forge_2_subaltern_squad`
- `ms_forge_2_subaltern_squad::Armor Pack`
- `ms_forge_2_subaltern_squad::Damping Station`
- `ms_forge_2_subaltern_squad::Emplacement`
- `ms_forge_2_subaltern_squad::Snare Foam`
- `ms_forge_clamps`
- `ms_h0r_os_system_upgrade_i`
- `ms_h0r_os_system_upgrade_ii`
- `ms_h0r_os_system_upgrade_ii::Construct Other: Ideal Image`
- `ms_hardlight_defense_system`
- `ms_havok_charges`
- `ms_hive_drone`
- `ms_hunter_logic_suite`
- `ms_iceout_drone`
- `ms_iceout_drone::ICEOUT Drone`
- `ms_iconoclast`
- `ms_jäger_kunst_ii`
- `ms_law_of_blades`
- `ms_lb_oc_cloaking_field`
- `ms_lucifer_class_nhp`
- `ms_mesmertrance_dampener`
- `ms_metahook`
- `ms_miniaturized_linac_coherent_beam_cannon`
- `ms_monitor_module`
- `ms_noah_class_nhp`
- `ms_osiris_class_nhp`
- `ms_pattern_a_jericho_deployable_cover::Jericho Deployable Cover`
- `ms_pattern_a_smoke_charges`
- `ms_pattern_c_advanced_charges::Lurker Mine`
- `ms_pebcac`
- `ms_perimeter_command_plate`
- `ms_perimeter_command_plate::Perimeter Command Plate`
- `ms_quickfoam_charges`
- `ms_quickfoam_charges::Sealant Mine`
- `ms_reactor_stabilizer`
- `ms_redundant_systems_upgrade`
- `ms_restock_drone`
- `ms_restock_drone::Restock Drone`
- `ms_rewrite`
- `ms_ricochet_blades`
- `ms_roland_chamber`
- `ms_roller_directed_payload_charges`
- `ms_roller_directed_payload_charges::Bouncing Mine`
- `ms_scylla_class_nhp`
- `ms_sekhmet_class_nhp`
- `ms_sentinel_drone`
- `ms_singularity_motivator`
- `ms_sisyphus_class_nhp`
- `ms_spear_charges`
- `ms_spear_charges::Loitering Payload`
- `ms_stasis_bolt`
- `ms_sympathetic_shield`
- `ms_tear_firmament`
- `ms_technophile_1`
- `ms_technophile_2`
- `ms_technophile_3`
- `ms_the_imperial_eye`
- `ms_the_walk_of_kings`
- `ms_turret_drones`
- `ms_turret_drones::Turret Drone`
- `ms_type_3_projected_shield`
- `ms_unravel`
- `ms_utility_drone`
- `ms_viral_logic_suite`
- `ms_walking_armory_1`
- `ms_walking_armory_2`
- `ms_walking_armory_3`
- `ms_whitewash_sealant_spray`

### Geometry, size, movement, and target resolution — 146 affected source records

- `mf_Empakaai_alt_blackbeard::trait:1`
- `mf_balor::trait:2`
- `mf_caliban::trait:1`
- `mf_emperor::trait:2`
- `mf_hydra::core::Guardian OROCHI Drone`
- `mf_hydra::core::Hunter OROCHI Drone`
- `mf_hydra::core::Snare OROCHI Drone`
- `mf_hydra::trait:2`
- `mf_iskander::core`
- `mf_iskander::trait:2`
- `mf_iskander::trait:3`
- `mf_kidd::core`
- `mf_kidd::trait:2`
- `mf_kobold::core`
- `mf_kobold::trait:1`
- `mf_kobold::trait:2`
- `mf_kobold::trait:2::Slag Spray`
- `mf_lich::core`
- `mf_lich::trait:1`
- `mf_lycan::trait:3`
- `mf_pegasus::trait:1`
- `mf_sagarmatha::core`
- `mf_saladin::core`
- `mf_sunzi::core`
- `mf_sunzi::trait:1`
- `mf_sunzi::trait:3`
- `mf_swallowtail::core`
- `mf_swallowtail_alt_swallowtail_ranger_variant::core`
- `mf_swallowtail_alt_swallowtail_ranger_variant::trait:1`
- `mf_tokugawa::trait:1`
- `mf_tokugawa_alt_enkidu::core`
- `mf_tokugawa_alt_enkidu::trait:1`
- `mf_tokugawa_alt_enkidu::trait:2`
- `mf_vlad::core`
- `mf_white_witch::trait:3`
- `mf_zheng::core`
- `mf_zheng::trait:1`
- `mf_zheng::trait:1::Destructive Swing Cover`
- `ms_accelerate`
- `ms_aegis_shield_generator`
- `ms_aegis_shield_generator::Aegis Shield Generator`
- `ms_argonaut_shield`
- `ms_assassin_drone`
- `ms_assassin_drone::Assassin Drone`
- `ms_autoloader_drone`
- `ms_autoloader_drone::Autoloader Drone`
- `ms_blink_charges::Blink Mine`
- `ms_blinkshield`
- `ms_cable_winch_system`
- `ms_caltrop_launcher`
- `ms_caltrop_launcher::Caltrop Field`
- `ms_cockpit_integrated_stim_pump`
- `ms_didymos_class_nhp`
- `ms_distort`
- `ms_emp_pulse`
- `ms_exo_cynosure`
- `ms_exo_fragment_beggar_one`
- `ms_exo_markeys_fusebox`
- `ms_exo_markeys_fusebox::Markey’s Fusebox`
- `ms_exo_mist_feathers`
- `ms_external_batteries`
- `ms_ferrospike_barrier`
- `ms_ferrospike_barrier::Ferrospike Barrier`
- `ms_ferrous_lash`
- `ms_flash_charges`
- `ms_flash_charges::Flash Mine`
- `ms_forge_2_subaltern_squad`
- `ms_forge_2_subaltern_squad::Armor Pack`
- `ms_forge_2_subaltern_squad::Damping Station`
- `ms_forge_2_subaltern_squad::Emplacement`
- `ms_forge_2_subaltern_squad::Snare Foam`
- `ms_forge_clamps`
- `ms_grounding_charges`
- `ms_grounding_charges::Grounding Mine`
- `ms_h0r_os_system_upgrade_i`
- `ms_h0r_os_system_upgrade_ii`
- `ms_h0r_os_system_upgrade_ii::Construct Other: False Idol`
- `ms_h0r_os_system_upgrade_ii::Construct Other: Ideal Image`
- `ms_h0r_os_system_upgrade_iii::Dimensional Emblems`
- `ms_hardlight_defense_system`
- `ms_havok_charges`
- `ms_hive_drone`
- `ms_hive_drone::Hive Drone`
- `ms_hunter_logic_suite`
- `ms_iceout_drone`
- `ms_iceout_drone::ICEOUT Drone`
- `ms_iconoclast`
- `ms_immolate`
- `ms_jäger_kunst_ii`
- `ms_kinetic_compensator`
- `ms_law_of_blades`
- `ms_lotus_projector::Lotus Projector`
- `ms_mesmer_charges`
- `ms_metafold_carver`
- `ms_miniaturized_linac_coherent_beam_cannon`
- `ms_monitor_module`
- `ms_mule_harness`
- `ms_multi_gear_maneuver_system`
- `ms_neurospike`
- `ms_oasis_wall`
- `ms_omnibus_plate`
- `ms_omnibus_plate::Omnibus Plate`
- `ms_pattern_a_jericho_deployable_cover`
- `ms_pattern_a_jericho_deployable_cover::Jericho Deployable Cover`
- `ms_pebcac`
- `ms_perimeter_command_plate`
- `ms_perimeter_command_plate::Perimeter Command Plate`
- `ms_pinning_spire`
- `ms_portable_bunker`
- `ms_portable_bunker::Portable Bunker`
- `ms_purifying_code`
- `ms_restock_drone`
- `ms_restock_drone::Restock Drone`
- `ms_rewrite`
- `ms_ricochet_blades`
- `ms_roller_directed_payload_charges`
- `ms_scylla_class_nhp`
- `ms_sekhmet_class_nhp`
- `ms_sentinel_drone`
- `ms_sentinel_drone::Sentinel Drone`
- `ms_singularity_motivator`
- `ms_spaceborn_1`
- `ms_spear_charges`
- `ms_spear_charges::Loitering Payload`
- `ms_spike_charges`
- `ms_stasis_bolt`
- `ms_sympathetic_shield`
- `ms_synthetic_muscle_netting`
- `ms_tempest_drone`
- `ms_tempest_drone::Tempest Drone`
- `ms_tesseract`
- `ms_the_imperial_eye`
- `ms_total_strength_suite_i`
- `ms_turret_drones`
- `ms_turret_drones::Turret Drone`
- `ms_type_i_flight_system`
- `ms_unhinge_chronoflow`
- `ms_unravel`
- `ms_utility_drone`
- `ms_utility_drone::Utility Drone`
- `ms_viral_logic_suite`
- `ms_walking_armory_1`
- `ms_walking_armory_3`
- `ms_webjaw_snare`
- `ms_webjaw_snare::Webjaw Snare`
- `ms_whitewash_sealant_spray`

### Other source-specific effects — 1 affected source records

- `mf_drake::core`
