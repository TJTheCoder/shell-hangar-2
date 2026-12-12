# Exceptional damage and heat effects — human review required

These effects depend on old Burn/Heat behavior or persistence that the approved conversion removes. Original source records are preserved. No replacement mechanics have been invented for these entries.

## Sunshard Cascade — Annihilator

Source ID: `mw_annihilator`; source field: `on_hit`.

Original effect:

```text
Make a secondary attack against all characters within burst 1 of the target. These attacks can’t deal bonus damage, and don’t trigger the Annihilator’s heat cost or secondary attacks.
```

Unresolved decision: The secondary attack explicitly avoids the original weapon heat cost. Decide whether Instability applies to this secondary attack or how the exception is represented.

## Chainlight Scepter — Arc Projector

Source ID: `mw_arc_projector`; source field: `on_hit`.

Original effect:

```text
You may also make a secondary attack against a different character within range 3 of the first target. You can continue making secondary attacks on hits, as long as there are new, valid targets within range; however, each attack generates 1 heat, and secondary attacks can’t deal bonus damage. Characters can’t be hit more than once with the same firing of this weapon.
```

Unresolved decision: Each chained secondary attack generates additional reactor Heat. Decide how this per-chain cost interacts with Instability; no replacement cost has been chosen.

## Faultmaker — D/D 288

Source ID: `mw_d_d_288`; source field: `effect`.

Original effect:

```text
Unlike other Superheavy weapons, this weapon can be used with the basic profile to Skirmish.<br>You may charge this weapon as a quick action. While charged, you benefit from soft cover, but you are SLOWED, take 2 Heat at the start of your turn, and can no longer use the D/D 288 with SKIRMISH. At the start of any of your turns while it is charged, it has the Charged profile.
```

Unresolved decision: The charged state accumulates 2 reactor Heat at each turn start. Decide whether this charged-state cost disappears or requires a separately approved rule. The matching action detail repeats the same effect.

## Winterwell — Fuel Rod Gun

Source ID: `mw_fuel_rod_gun`; source field: `on_attack`.

Original effect:

```text
Clear 4 heat.
```

Unresolved decision: The weapon clears 4 reactor Heat. Decide whether this becomes a no-op or needs a separately approved replacement; none is implemented.

## Sunward Lance — Impact Lance

Source ID: `mw_impact_lance`; source field: `on_attack`.

Original effect:

```text
You also attack all characters in a Line between you and your target. You take 1 heat for each target past the first.
```

Unresolved decision: The wielder takes 1 reactor Heat for each target after the first. Decide whether this cost disappears or needs a separately approved replacement.

## Seraph's Breath — Plasma Thrower

Source ID: `mw_plasma_thrower`; source field: `on_attack`.

Original effect:

```text
White-hot flames continue to burn in 3 free spaces of your choice within the affected area, lasting for the rest of the scene. When characters start their turn in one of these spaces or enter one for the first time in a round, they take 1d6 energy damage.
```

Unresolved decision: The attack leaves burning spaces that persist for the scene and damage characters that enter or start a turn there. This conflicts with the approved immediate-damage-only Burn rule; decide whether to retain a harmless area marker or remove the lingering effect.

## Formless Armament — Prototype Weapon II

Source ID: `mw_prototype_2`; source field: `effect`.

Original effect:

```text
This weapon is an experimental prototype, customized according to your specific requirements.<br>When you install it, or during a Full Repair, you may choose a new weapon type, damage type, and either Threat 1 (melee) or Range 10 (all other types). Additionally, each time you perform a Full Repair, reroll 1d6+2 to determine this weapon’s Limited uses and choose two:<ul><li><b>Tweaked Optics:</b> Your prototype weapon always gains +1 Accuracy on attacks.</li><li><b>Tweaked Computer:</b> Your prototype weapon is Smart.</li><li><b>Stripped reactor shielding:</b> Each time you attack with your prototype weapon, you may choose – at the cost of 2 Heat – to attack with one of the following options, depending on its weapon type:<ul><li><b>Ranged weapon:</b> Cone 3, Line 5, or [Blast 1, Range 10].</li><li><b>Melee weapon:</b> Burst 1.</li></ul></li></ul>
```

Unresolved decision: The optional Stripped Reactor Shielding choice costs 2 reactor Heat to use its alternate area attack. Decide how that option works without a Heat resource.

## Weight of Heaven — Prototype Weapon III

Source ID: `mw_prototype_3`; source field: `effect`.

Original effect:

```text
This weapon is an experimental prototype, customized according to your specific requirements.<br>When you install it, or during a Full Repair, you may choose a new weapon type, damage type, and either Threat 1 (melee) or Range 10 (all other types). Additionally, each time you perform a Full Repair, reroll 2d6 to determine this weapon’s Limited uses and choose two:<ul><li><b>Tweaked Optics:</b> Your prototype weapon always gains +1 Accuracy on attacks.</li><li><b>Tweaked Computer:</b> Your prototype weapon is Smart.</li><li><b>Stripped reactor shielding:</b> Each time you attack with your prototype weapon, you may choose – at the cost of 2 Heat – to attack with one of the following options, depending on its weapon type:<ul><li><b>Ranged weapon:</b> Cone 3, Line 5, or [Blast 1, Range 10].</li><li><b>Melee weapon:</b> Burst 1.</li></ul></li></ul>
```

Unresolved decision: The optional Stripped Reactor Shielding choice costs 2 reactor Heat to use its alternate area attack. Decide how that option works without a Heat resource.

## Soulbrand — Superthermal Blade

Source ID: `mw_superthermal_blade`; source field: `on_hit`.

Original effect:

```text
1/round, if you are in the Danger Zone you may expend a charge to to deal +3 heat; if you are not in the Danger Zone, you may take 3 heat to expend a charge for the same effect.
```

Unresolved decision: The charge effect branches on Danger Zone and either adds 3 Heat to the target or makes the wielder take 3 Heat. Decide how those heat effects change; the Danger Zone condition itself maps to Failing.

## Backdraft Flare — Tachyon Lance

Source ID: `mw_tachyon_lance`; source field: `on_attack`.

Original effect:

```text
If you’re in the Danger Zone, create a cone 3 backblast of burning plasma in the opposite direction to the attack. Characters within the affected area must succeed on an Engineering save or take 4 burn and 2 heat. Until the start of your next turn, the affected area provides soft cover.
```

Unresolved decision: The Failing-gated backblast deals 4 Burn and 2 Heat after an Engineering save, then leaves soft cover. This is an effect-based secondary attack, not the main weapon damage profile. Decide how its Burn and Heat components are represented; no replacement damage/effect has been added.

No source effect text explicitly calls for clearing or tracking accumulated Burn, or references Heat Capacity. Burn tokens used as the weapon’s direct structured damage are converted; persistent fields and effect-only Burn remain listed above for review.
