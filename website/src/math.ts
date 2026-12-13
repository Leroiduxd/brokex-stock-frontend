export function position(
  margin: number,
  leverage: number,
  entry: number,
  exit: number,
  short: boolean,
  tp?: number,
  sl?: number,
) {
  if (
    [margin, leverage, entry, exit].some(
      (n) => !Number.isFinite(n) || n <= 0 || n > 1e8,
    ) ||
    leverage < 1 ||
    entry < 0.01 ||
    exit < 0.01 ||
    margin < 0.01
  )
    return null;
  const exposure = margin * leverage,
    quantity = exposure / entry,
    direction = short ? -1 : 1;
  const pnl = quantity * (exit - entry) * direction || 0;
  const validTP =
    tp === undefined ||
    (tp >= 0.01 && tp <= 1e8 && (tp - entry) * direction > 0);
  const validSL =
    sl === undefined ||
    (sl >= 0.01 && sl <= 1e8 && (sl - entry) * direction < 0);
  const trigger =
    validTP && tp !== undefined && (exit - tp) * direction >= 0
      ? "Take profit"
      : validSL && sl !== undefined && (exit - sl) * direction <= 0
        ? "Stop loss"
        : null;
  return {
    exposure,
    quantity,
    borrowed: short ? quantity : exposure - margin,
    pnl,
    roi: (100 * pnl) / margin,
    validSL,
    validTP,
    trigger,
  };
}

/** Standardized simple interest for a hypothetical constant USDC balance. */
export function interest(amount: number, annualPercent: number, days: number) {
  return (amount * annualPercent * days) / 36500;
}
