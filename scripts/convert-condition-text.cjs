function extractEffectText(value) {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(extractEffectText);
  if (!value || typeof value !== "object") return [];
  const output = typeof value.detail === "string" ? [value.detail] : [];
  for (const [key, child] of Object.entries(value)) {
    if (key !== "detail" && (Array.isArray(child) || (child && typeof child === "object"))) output.push(...extractEffectText(child));
  }
  return output;
}

function convertConditionText(value) {
  return String(value)
    .replace(/\bLock[ _-]?On\b/gi, "marked target (the next applicable attack against it has advantage; that attack consumes the mark)")
    .replace(/\bIntangible\b/gi, "Ethereal (can only affect or be affected by other Ethereal entities)")
    .replace(/\b(?:Jammed|JAMMED)\b/g, "Suppressed (only basic movement, basic weapon attacks, and simple physical interactions; no special abilities, systems, spells, or reactions)")
    .replace(/\b(?:Silenced|SILENCED)\b/g, "Suppressed (only basic movement, basic weapon attacks, and simple physical interactions; no special abilities, systems, spells, or reactions)")
    .replace(/\bOvershields?\b/gi, "shared temporary HP")
    .replace(/\bShut[ -]?Down\b/gi, "Unconscious (Shell cannot act or move voluntarily)")
    .replace(/\+\s*1\s+Accuracy\s+to\s+attack\s+the\s+target/gi, "advantage on attacks against that target")
    .replace(/\+\s*1\s+Accuracy\s+to\s+attack/gi, "advantage on attacks")
    .replace(/\+\s*1\s+Accuracy\b/gi, "advantage")
    .replace(/\bAccuracy\b/gi, "attack advantage")
    .replace(/\+\s*1\s+Inaccuracy\b/gi, "disadvantage")
    .replace(/\bInaccuracy\b/gi, "attack disadvantage")
    .replace(/\bSeeking\b/gi, "Homing")
    .replace(/Your prototype weapon is Smart/gi, "Your prototype weapon uses Intelligence saves against Shell Save DC; a successful save negates damage")
    .replace(/\bImpaired\b/gi, "disadvantage on attack rolls, ability checks, and saving throws")
    .replace(/\bShredded\b/gi, "AC reduced by 2 and all damage resistances removed")
    .replace(/\bSlowed\b/gi, "Slowed (half movement speed)")
    .replace(/\bImmobilized\b/gi, "Immobilized (movement speed 0)")
    .replace(/\bStunned\b/gi, "Stunned (standard D&D 5e condition)");
}

function conditionReviewFlags(text) {
  const flags = [];
  if (/\bExposed\b/i.test(text)) flags.push("original_exposed_requires_structural_review");
  if (/\b(?:heat|reactor)\b[\s\S]{0,100}\bshut[ -]?down\b|\bshut[ -]?down\b[\s\S]{0,100}\b(?:heat|reactor)\b/i.test(text)) flags.push("heat_shutdown_interaction_requires_review");
  if (/\b(?:Jammed|JAMMED|Silenced|SILENCED)\b/.test(text) && /\b(?:cannot|can't|unable|prohibited|prevented|while|usable|use|attack|weapon|tech|reaction)\b/i.test(text)) flags.push("suppressed_action_classification_requires_review");
  if (/\bSuppressed\b/i.test(text) && /\b(?:special weapon|special profile|repair|activate|system|reaction)\b/i.test(text)) flags.push("suppressed_action_classification_requires_review");
  return flags;
}

module.exports = { extractEffectText, convertConditionText, conditionReviewFlags };
