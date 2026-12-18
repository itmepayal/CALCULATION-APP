export type PercentageMode =
  | "of"
  | "whatPercent"
  | "increase"
  | "decrease"
  | "change";

export function calculatePercentage(
  mode: PercentageMode,
  first: number,
  second: number,
): number {
  if (![first, second].every(Number.isFinite)) throw new Error("Enter valid numbers.");
  if (mode === "of") return (first * second) / 100;
  if (mode === "whatPercent") {
    if (second === 0) throw new Error("The total must be greater than zero.");
    return (first / second) * 100;
  }
  if (mode === "increase") return second + (second * first) / 100;
  if (mode === "decrease") return second - (second * first) / 100;
  if (first === 0) throw new Error("The starting value must not be zero.");
  return ((second - first) / Math.abs(first)) * 100;
}

export interface AgeResult {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  nextBirthday: Date;
  daysUntilBirthday: number;
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function utcDate(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day));
}

export function calculateAge(birthDate: Date, today = new Date()): AgeResult {
  const birth = utcDate(birthDate.getFullYear(), birthDate.getMonth() + 1, birthDate.getDate());
  const current = utcDate(today.getFullYear(), today.getMonth() + 1, today.getDate());
  if (Number.isNaN(birth.getTime()) || Number.isNaN(current.getTime())) {
    throw new Error("Enter a valid date.");
  }
  if (birth.getTime() > current.getTime()) throw new Error("Birth date cannot be in the future.");

  let years = current.getUTCFullYear() - birth.getUTCFullYear();
  let months = current.getUTCMonth() - birth.getUTCMonth();
  let days = current.getUTCDate() - birth.getUTCDate();
  if (days < 0) {
    months -= 1;
    const previousMonth = (current.getUTCMonth() + 11) % 12;
    const previousMonthYear = previousMonth === 11 ? current.getUTCFullYear() - 1 : current.getUTCFullYear();
    days += daysInMonth(previousMonthYear, previousMonth);
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const nextYear = current.getUTCMonth() < birth.getUTCMonth() ||
    (current.getUTCMonth() === birth.getUTCMonth() && current.getUTCDate() < birth.getUTCDate())
    ? current.getUTCFullYear()
    : current.getUTCFullYear() + 1;
  const nextDay = birth.getUTCMonth() === 1 && birth.getUTCDate() === 29 && !isLeapYear(nextYear)
    ? 28
    : birth.getUTCDate();
  const nextBirthday = utcDate(nextYear, birth.getUTCMonth() + 1, nextDay);
  const dayMs = 24 * 60 * 60 * 1000;
  return {
    years,
    months,
    days,
    totalDays: (current.getTime() - birth.getTime()) / dayMs,
    nextBirthday,
    daysUntilBirthday: (nextBirthday.getTime() - current.getTime()) / dayMs,
  };
}

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

export type WeightUnit = "kg" | "lb";
export type HeightUnit = "cm" | "ft-in";

export interface BmiResult {
  value: number;
  category: "Underweight" | "Normal" | "Overweight" | "Obese";
  kilograms: number;
  meters: number;
}

export interface BmiValidationErrors {
  weight?: string;
  height?: string;
}

export function validateBmiInputs(
  weight: number,
  weightUnit: WeightUnit,
  height: number,
  heightUnit: HeightUnit,
  inches = 0,
): BmiValidationErrors {
  const errors: BmiValidationErrors = {};
  const kilograms = weightUnit === "lb" ? weight / 2.2046226218 : weight;
  const meters = heightUnit === "ft-in" ? (height * 12 + inches) * 0.0254 : height / 100;
  if (!Number.isFinite(weight)) errors.weight = "Enter a valid weight.";
  else if (kilograms < 1 || kilograms > 500) errors.weight = "Weight must be between 1 and 500 kg (or equivalent).";
  if (![height, inches].every(Number.isFinite)) errors.height = "Enter a valid height.";
  else if (meters < 0.5 || meters > 2.7) errors.height = "Height must be between 50 and 270 cm (or equivalent).";
  return errors;
}

export function calculateBmi(
  weight: number,
  weightUnit: WeightUnit,
  height: number,
  heightUnit: HeightUnit,
  inches = 0,
): BmiResult {
  const errors = validateBmiInputs(weight, weightUnit, height, heightUnit, inches);
  if (errors.weight) throw new Error(errors.weight);
  if (errors.height) throw new Error(errors.height);
  const kilograms = weightUnit === "lb" ? weight / 2.2046226218 : weight;
  const meters = heightUnit === "ft-in" ? (height * 12 + inches) * 0.0254 : height / 100;
  const value = kilograms / (meters * meters);
  return {
    value,
    kilograms,
    meters,
    category: value < 18.5 ? "Underweight" : value < 25 ? "Normal" : value < 30 ? "Overweight" : "Obese",
  };
}

export {
  convertCurrency,
  convertCurrencyDecimal,
  CURRENCY_RATES_CACHE_KEY,
  fetchCurrencyRates,
} from "./currency";
export type { CurrencyOption, CurrencyRatesCache } from "./currency";
