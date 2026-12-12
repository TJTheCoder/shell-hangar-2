const replacements = [
  [/\bQuick Action\b/gi, "1 AP action"], [/\bFull Action\b/gi, "2 AP action"],
  [/\bQuick Tech\b/gi, "1 AP tech ability"], [/\bFull Tech\b/gi, "2 AP tech ability"],
  [/\bProtocol\b/gi, "First Action"], [/\bSkirmish(?:\s*\(\s*1\s*AP\s*\))?/gi, "Weapon Attack (1 AP)"],
  [/\bBarrage(?:\s*\(\s*2\s*AP\s*\))?/gi, "Weapon Attack (2 AP)"],
  [/\bBoost(?:\s*\(\s*1\s*AP\s*\))?/gi, "Dash (1 AP)"], [/\bBolster\b/gi, "Help"],
  [/\bFragment Signal\b/gi, "Disrupt"], [/\bLock On\b/gi, "Aim"],
  [/\bOverwatch\b/gi, "Opportunity Attack"], [/\bBrace\b/gi, "Guard"],
  [/\bOvercharge\b/gi, "Surge"], [/\bImprovised Attack\b/gi, "Unarmed Attack"],
  [/\bRam\b/gi, "Shove"], [/\bScan\b/gi, "Search"], [/\bInvade\b/gi, "tech ability"],
];
function convertActionText(text) { return replacements.reduce((value, [pattern, replacement]) => value.replace(pattern, replacement), text); }
function actionReviewFlags(text) {
  const flags=[];
  if (/\bStabilize\b/i.test(text)) flags.push("stabilize_source_effect_needs_conversion");
  if (/\bHeat\b|\bReactor Stress\b|\bFull Repair\b/i.test(text)) flags.push("legacy_heat_or_recovery_mechanic_needs_review");
  if (/\bInvade\b/i.test(text)) flags.push("unconverted_invade_option_needs_review");
  return flags;
}
module.exports={convertActionText,actionReviewFlags};
