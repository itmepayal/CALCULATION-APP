import Decimal from "decimal.js";

Decimal.set({ precision: 50, rounding: Decimal.ROUND_HALF_UP, toExpNeg: -7, toExpPos: 21 });

export type DisplayKind = "money" | "bmi" | "percentage" | "scientific";

export const ROUNDING_POLICY = Object.freeze({
  moneyDecimalPlaces: 2,
  bmiDecimalPlaces: 2,
  percentageDecimalPlaces: 2,
  scientificSignificantDigits: 10,
  rounding: "ROUND_HALF_UP" as const,
  expressionPrecision: 50,
  percentageBehavior:
    "A trailing percentage on the right side of + or - is relative to the left operand (200 + 10% = 220); elsewhere % means divide by 100.",
});

export function decimal(value: Decimal.Value): Decimal {
  const result = new Decimal(value);
  if (!result.isFinite()) throw new Error("Enter a finite number.");
  return result;
}

export function numberResult(value: Decimal): number {
  const result = value.toNumber();
  if (!Number.isFinite(result)) throw new Error("Result is outside the supported numeric range.");
  return result;
}

export function formatDecimal(
  value: Decimal.Value,
  kind: DisplayKind = "scientific",
  precision: number | "auto" = "auto",
): string {
  const number = decimal(value);
  const threshold = new Decimal("1e-45");
  const normalized = number.abs().lt(threshold) ? new Decimal(0) : number;
  if (kind === "scientific") {
    const digits = precision === "auto" ? ROUNDING_POLICY.scientificSignificantDigits : Math.max(1, precision);
    return normalized.toSignificantDigits(digits, Decimal.ROUND_HALF_UP).toString();
  }
  const places = kind === "money"
    ? ROUNDING_POLICY.moneyDecimalPlaces
    : kind === "bmi"
      ? ROUNDING_POLICY.bmiDecimalPlaces
      : ROUNDING_POLICY.percentageDecimalPlaces;
  return normalized.toDecimalPlaces(places, Decimal.ROUND_HALF_UP).toFixed(places);
}

export function formatMoney(value: Decimal.Value): string {
  return formatDecimal(value, "money");
}

export function parseUserDecimal(raw: string, options: { allowNegative?: boolean } = {}): Decimal {
  const trimmed = raw.trim();
  if (!/^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(trimmed)) {
    throw new Error("Enter a valid number.");
  }
  const value = decimal(trimmed);
  if (!options.allowNegative && value.isNegative()) throw new Error("Enter a non-negative number.");
  return value;
}
