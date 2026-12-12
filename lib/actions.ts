import actionData from "@/data/universal-actions.json";
import type { StructureId } from "@/lib/shell";
import { applyInternalDamageToFace, type StructureState } from "@/lib/structure";

export type UniversalAction = typeof actionData[number];
export const UNIVERSAL_ACTIONS = actionData as UniversalAction[];
export type WeaponWeight = "Light" | "Medium" | "Heavy" | "Super";
export type WeaponChoice = { id: string; structure: StructureId; weightClass: WeaponWeight };
export type WeaponSelectionResult = { valid: true; primaryWeaponIds: string[]; additionalLightWeaponIds: string[]; bonusDamageAllowed: Record<string, boolean> } | { valid: false; reason: string };

export function validateWeaponAttack(cost: 1 | 2, selectedIds: string[], equipment: WeaponChoice[]): WeaponSelectionResult {
  const selected = selectedIds.map((id) => equipment.find((weapon) => weapon.id === id));
  if (selected.some((weapon) => !weapon)) return { valid: false, reason: "Choose equipped weapons." };
  const weapons = selected as WeaponChoice[];
  if (!weapons.length || new Set(selectedIds).size !== selectedIds.length) return { valid: false, reason: "Each weapon can fire only once in this attack." };
  const supers = weapons.filter((weapon) => weapon.weightClass === "Super");
  if (supers.length && (cost !== 2 || supers.length !== 1 || weapons.length !== 1)) return { valid: false, reason: "A Super weapon requires the 2 AP Weapon Attack and must be the only weapon fired." };
  const extraOptions = (primary: WeaponChoice, extras: WeaponChoice[]) => extras.length <= 1 && extras.every((weapon) => weapon.weightClass === "Light" && weapon.structure === primary.structure);
  let primary: WeaponChoice[];
  let extras: WeaponChoice[];
  if (cost === 1) {
    primary = [weapons[0]];
    extras = weapons.slice(1);
    if (primary[0].weightClass === "Super" || !extraOptions(primary[0], extras)) return { valid: false, reason: "1 AP permits one non-Super weapon and at most one Light weapon on that same structure." };
  } else {
    const possible: { primary: WeaponChoice[]; extras: WeaponChoice[] }[] = [];
    for (const first of weapons.filter((weapon) => weapon.weightClass !== "Super")) {
      for (const second of weapons.filter((weapon) => weapon !== first && weapon.weightClass !== "Super")) {
        const extras = weapons.filter((weapon) => weapon !== first && weapon !== second);
        if (extraOptions(first, extras.filter((weapon) => weapon.structure === first.structure)) && extraOptions(second, extras.filter((weapon) => weapon.structure === second.structure)) && extras.every((weapon) => weapon.weightClass === "Light" && (weapon.structure === first.structure || weapon.structure === second.structure))) {
          possible.push({ primary: [first, second], extras });
        }
      }
    }
    if (!possible.length) return { valid: false, reason: "2 AP permits two non-Super weapons, each with at most one same-structure Light weapon, or one Super weapon." };
    primary = possible[0].primary; extras = possible[0].extras;
  }
  return { valid: true, primaryWeaponIds: primary.map((weapon) => weapon.id), additionalLightWeaponIds: extras.map((weapon) => weapon.id), bonusDamageAllowed: Object.fromEntries(extras.map((weapon) => [weapon.id, false])) };
}

export type TurnState = {
  apRemaining: number;
  phase: "beginning" | "active";
  actionKeysUsed: string[];
  firstActionsUsed: string[];
  reactionUsed: boolean;
  reactionsBlocked: boolean;
  guardResistanceActive: boolean;
  attacksAgainstDisadvantage: boolean;
  freeActionsBlocked: boolean;
  firstActionsBlocked: boolean;
  standardMovementBlocked: boolean;
  suppressed: boolean;
};

export function beginTurn(suppressed = false, guardPenalty = false): TurnState {
  return { apRemaining: guardPenalty ? 1 : 2, phase: "beginning", actionKeysUsed: [], firstActionsUsed: [], reactionUsed: false, reactionsBlocked: guardPenalty, guardResistanceActive: false, attacksAgainstDisadvantage: guardPenalty, freeActionsBlocked: guardPenalty, firstActionsBlocked: guardPenalty, standardMovementBlocked: guardPenalty, suppressed };
}

export function takeAction(state: TurnState, actionId: string): TurnState {
  const action = UNIVERSAL_ACTIONS.find((item) => item.id === actionId);
  if (!action) throw new Error("Unknown universal action.");
  if (state.suppressed && action.suppressedAllowed === false) throw new Error("Suppressed prevents this action.");
  if (state.suppressed && action.suppressedAllowed === null) throw new Error("Suppressed classification for this action needs a rules decision.");
  if (action.costType === "reaction") {
    if (state.reactionsBlocked || state.reactionUsed) throw new Error("No Reaction is available this turn.");
    return { ...state, reactionUsed: true, phase: "active" };
  }
  if (action.costType === "free") {
    if (state.freeActionsBlocked || state.suppressed) throw new Error("Free Actions are unavailable under the current restriction.");
    return { ...state, phase: "active" };
  }
  if (action.costType === "first_action") {
    if (state.phase !== "beginning" || state.firstActionsBlocked || state.suppressed) throw new Error("First Actions must occur at the beginning of the turn and may be restricted.");
    const key = action.oncePerTurnKey;
    if (key && state.actionKeysUsed.includes(key)) throw new Error("This action has already been used this turn.");
    return { ...state, apRemaining: state.apRemaining + (action.id === "surge" ? 1 : 0), actionKeysUsed: key ? [...state.actionKeysUsed, key] : state.actionKeysUsed, firstActionsUsed: [...state.firstActionsUsed, actionId] };
  }
  if (action.costType === "per-ability") throw new Error("Use the individual equipment ability's structured AP cost.");
  const cost = action.costType === "variable" ? 1 : action.ap ?? 0;
  if (action.costType === "variable") throw new Error("Prepare cost must be supplied for the selected action.");
  if (state.apRemaining < cost) throw new Error("Not enough AP.");
  const key = action.oncePerTurnKey ?? actionId;
  if (state.actionKeysUsed.includes(key)) throw new Error("This action has already been used this turn.");
  return { ...state, apRemaining: state.apRemaining - cost + (action.id === "surge" ? 1 : 0), phase: "active", actionKeysUsed: [...state.actionKeysUsed, key] };
}

export function markStandardMovement(state: TurnState): TurnState {
  if (state.standardMovementBlocked) throw new Error("Guard prevents standard movement this turn.");
  if (state.suppressed) return { ...state, phase: "active" };
  return { ...state, phase: "active" };
}

export function performGuard(state: TurnState) {
  if (state.suppressed || state.reactionUsed || state.reactionsBlocked) throw new Error("No Reaction is available.");
  return { ...state, reactionUsed: true, reactionsBlocked: true, guardResistanceActive: true, attacksAgainstDisadvantage: true };
}

export function prepareAction(state: TurnState, actionId: string, trigger: string) {
  const action = UNIVERSAL_ACTIONS.find((item) => item.id === actionId);
  if (!action || action.costType !== "ap" || !trigger.trim()) throw new Error("Choose an AP action and specify its trigger.");
  if (state.suppressed || action.suppressedAllowed === false || action.suppressedAllowed === null) throw new Error("This action cannot be prepared under the current restriction.");
  const cost = action.ap ?? 1;
  if (state.apRemaining < cost) throw new Error("Not enough AP to prepare this action.");
  const key = action.oncePerTurnKey ?? actionId;
  if (state.actionKeysUsed.includes(key)) throw new Error("This action has already been used this turn.");
  return { state: { ...state, apRemaining: state.apRemaining - cost, phase: "active" as const, actionKeysUsed: [...state.actionKeysUsed, key] }, prepared: { actionId, trigger: trigger.trim(), apPaid: cost } };
}

export function executePreparedAction(state: TurnState, prepared: { actionId: string; trigger: string; apPaid: number }) {
  if (state.reactionUsed || state.reactionsBlocked) throw new Error("An available Reaction is required to execute the prepared action.");
  if (state.suppressed) throw new Error("Suppressed prevents reactions.");
  return { ...state, reactionUsed: true, phase: "active" as const, actionCostPaidAgain: 0, preparedActionExecuted: prepared.actionId };
}

export function resolveSurge(state: StructureState, rolledDice: number[], generation: import("@/lib/shell").Generation = "W") {
  if (state.structures.core.ahp <= 0) throw new Error("A destroyed Core cannot Surge.");
  if (rolledDice.length !== 6 || rolledDice.slice(0, 2).some((die) => !Number.isInteger(die) || die < 1 || die > 6) || rolledDice.slice(2).some((die) => !Number.isInteger(die) || die < 1 || die > 4)) throw new Error("Enter two valid d6 and four valid d4 results for Surge.");
  const damage = rolledDice.reduce((total, die) => total + die, 0);
  const result = applyInternalDamageToFace(state, "front", damage, generation);
  return { ...result, apGained: 1, damageType: "Force" as const, damage, bypassesTemporaryHp: true, wheelAdvance: false };
}

export function calculateGrappleArms(arms: { left_arm: number; right_arm: number }) {
  return { functionalArms: Number(arms.left_arm > 0) + Number(arms.right_arm > 0), canGrapple: arms.left_arm > 0 || arms.right_arm > 0 };
}
