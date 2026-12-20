import { Decimal } from "decimal.js";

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
    if (precision === "auto") {
      return normalized.toSignificantDigits(12, Decimal.ROUND_HALF_UP).toString();
    }
    const rounded = normalized.toDecimalPlaces(precision, Decimal.ROUND_HALF_UP);
    return (rounded.isZero() ? new Decimal(0) : rounded).toString();
  }
  const places =
    precision !== "auto"
      ? precision
      : kind === "money"
        ? ROUNDING_POLICY.moneyDecimalPlaces
        : kind === "bmi"
          ? ROUNDING_POLICY.bmiDecimalPlaces
          : ROUNDING_POLICY.percentageDecimalPlaces;
  return normalized.toDecimalPlaces(places, Decimal.ROUND_HALF_UP).toFixed(places);
}

export function formatToolNumber(
  value: number | Decimal.Value,
  precision: number | "auto" = "auto",
  fallbackAutoDecimals = 2,
): string {
  const num = new Decimal(value);
  if (!num.isFinite()) return "0";
  const threshold = new Decimal("1e-45");
  const normalized = num.isZero() || num.abs().lt(threshold) ? new Decimal(0) : num;
  if (precision === "auto") {
    return normalized.toDecimalPlaces(fallbackAutoDecimals, Decimal.ROUND_HALF_UP).toString();
  }
  return normalized.toDecimalPlaces(precision, Decimal.ROUND_HALF_UP).toFixed(precision);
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
