function expectedLimitedValue(value) {
  const expression = String(value ?? "1").replace(/\s+/g, "");
  const termPattern = /([+-]?)(?:(\d*)d(\d+)|(\d+))/iy;
  let position = 0;
  let expected = 0;
  while (position < expression.length) {
    termPattern.lastIndex = position;
    const match = termPattern.exec(expression);
    if (!match) return null;
    const sign = match[1] === "-" ? -1 : 1;
    if (match[3] !== undefined) {
      const dice = Number(match[2] || 1);
      const sides = Number(match[3]);
      if (dice < 1 || sides < 1) return null;
      expected += sign * dice * (sides + 1) / 2;
    } else {
      expected += sign * Number(match[4]);
    }
    position = termPattern.lastIndex;
  }
  return Number.isFinite(expected) ? Math.ceil(expected) : null;
}

module.exports = { expectedLimitedValue };
