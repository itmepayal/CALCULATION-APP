import { Decimal } from "decimal.js";

const CalculationDecimal = Decimal.clone({
  precision: 50,
  rounding: Decimal.ROUND_HALF_UP,
});

function finiteResult(value: Decimal, label: string): number {
  const result = value.toNumber();
  if (!Number.isFinite(result) || (!value.isZero() && result === 0)) {
    throw new Error(`${label} is outside the supported numeric range.`);
  }
  return result;
}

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
  if (!["of", "whatPercent", "increase", "decrease", "change"].includes(mode)) {
    throw new Error("Choose a valid percentage calculation.");
  }
  const a = new CalculationDecimal(first);
  const b = new CalculationDecimal(second);
  switch (mode) {
    case "of":
      return finiteResult(a.mul(b).div(100), "Percentage result");
    case "whatPercent":
      if (second === 0) throw new Error("The total must be greater than zero.");
      return finiteResult(a.div(b).mul(100), "Percentage result");
    case "increase":
      return finiteResult(b.plus(b.mul(a).div(100)), "Percentage result");
    case "decrease":
      return finiteResult(b.minus(b.mul(a).div(100)), "Percentage result");
    case "change":
      if (first === 0) throw new Error("The starting value must not be zero.");
      return finiteResult(b.minus(a).div(a.abs()).mul(100), "Percentage result");
  }
}

export interface TipResult {
  billAmount: number;
  tipPercentage: number;
  people: number;
  tipAmount: number;
  totalBill: number;
  tipPerPerson: number;
  totalPerPerson: number;
}

export function calculateTip(
  billAmount: number,
  tipPercentage: number,
  people: number,
): TipResult {
  if (!Number.isFinite(billAmount) || billAmount < 0) {
    throw new Error("Enter a valid bill amount of 0 or more.");
  }
  if (!Number.isFinite(tipPercentage) || tipPercentage < 0) {
    throw new Error("Enter a valid tip percentage of 0% or more.");
  }
  if (!Number.isFinite(people) || !Number.isInteger(people) || people < 1) {
    throw new Error("Number of people must be a whole number of at least 1.");
  }

  const bill = new Decimal(billAmount);
  const pct = new Decimal(tipPercentage);
  const count = new Decimal(people);

  const tip = bill.mul(pct).div(100);
  const total = bill.plus(tip);
  const tipPerPerson = tip.div(count);
  const totalPerPerson = total.div(count);

  const tipAmount = finiteResult(tip, "Tip amount");
  const totalBill = finiteResult(total, "Total bill");
  const tipPerPersonValue = finiteResult(tipPerPerson, "Tip per person");
  const totalPerPersonValue = finiteResult(totalPerPerson, "Total per person");

  return {
    billAmount,
    tipPercentage,
    people,
    tipAmount,
    totalBill,
    tipPerPerson: tipPerPersonValue,
    totalPerPerson: totalPerPersonValue,
  };
}

export interface AgeResult {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  nextBirthday: Date;
  daysUntilBirthday: number;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;
export const MAX_SUPPORTED_AGE_YEARS = 150;

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function utcDate(year: number, month: number, day: number): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

function addCalendarYearsMonths(
  birthYear: number,
  birthMonthIndex: number,
  birthDay: number,
  addYears: number,
  addMonths: number,
): Date {
  const totalMonths = birthMonthIndex + addMonths;
  const targetYear = birthYear + addYears + Math.floor(totalMonths / 12);
  const targetMonthIndex = ((totalMonths % 12) + 12) % 12;
  const clampedDay = Math.min(birthDay, daysInMonth(targetYear, targetMonthIndex));
  return utcDate(targetYear, targetMonthIndex + 1, clampedDay);
}

/**
 * Calculates exact calendar age and next birthday using UTC calendar dates.
 * Leap-day policy: Feb 29 birthdays are observed on Feb 28 in non-leap years
 * consistently for completed age, nextBirthday, and daysUntilBirthday.
 */
export function calculateAge(birthDate: Date, today = new Date()): AgeResult {
  if (Number.isNaN(birthDate.getTime()) || Number.isNaN(today.getTime())) {
    throw new Error("Enter a valid date.");
  }
  const birthYear = birthDate.getFullYear();
  const birthMonthIndex = birthDate.getMonth();
  const birthDay = birthDate.getDate();
  const birth = utcDate(birthYear, birthMonthIndex + 1, birthDay);
  const current = utcDate(today.getFullYear(), today.getMonth() + 1, today.getDate());

  if (birth.getTime() > current.getTime()) {
    throw new Error("Birth date cannot be in the future.");
  }

  let totalMonths =
    (current.getUTCFullYear() - birthYear) * 12 +
    (current.getUTCMonth() - birthMonthIndex);

  let anchor = addCalendarYearsMonths(
    birthYear,
    birthMonthIndex,
    birthDay,
    0,
    totalMonths,
  );
  if (anchor.getTime() > current.getTime()) {
    totalMonths -= 1;
    anchor = addCalendarYearsMonths(
      birthYear,
      birthMonthIndex,
      birthDay,
      0,
      totalMonths,
    );
  }

  const years = Math.floor(totalMonths / 12);
  if (years > MAX_SUPPORTED_AGE_YEARS) {
    throw new Error(`Age cannot exceed ${MAX_SUPPORTED_AGE_YEARS} years.`);
  }
  const months = totalMonths % 12;
  const days = Math.round((current.getTime() - anchor.getTime()) / MS_PER_DAY);

  // Next birthday under the documented Feb 29 -> Feb 28 non-leap-year policy
  const currentYear = current.getUTCFullYear();
  const thisYearDay =
    birthMonthIndex === 1 && birthDay === 29 && !isLeapYear(currentYear)
      ? 28
      : birthDay;
  const thisYearBirthday = utcDate(currentYear, birthMonthIndex + 1, thisYearDay);

  let nextBirthday: Date;
  if (thisYearBirthday.getTime() >= current.getTime()) {
    nextBirthday = thisYearBirthday;
  } else {
    const nextYear = currentYear + 1;
    const nextDay =
      birthMonthIndex === 1 && birthDay === 29 && !isLeapYear(nextYear)
        ? 28
        : birthDay;
    nextBirthday = utcDate(nextYear, birthMonthIndex + 1, nextDay);
  }

  return {
    years,
    months,
    days,
    totalDays: Math.round((current.getTime() - birth.getTime()) / MS_PER_DAY),
    nextBirthday,
    daysUntilBirthday: Math.round((nextBirthday.getTime() - current.getTime()) / MS_PER_DAY),
  };
}

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

export type WeightUnit = "kg" | "lb";
export type HeightUnit = "cm" | "m" | "ft-in";
export type BmiCategory = "Underweight" | "Normal weight" | "Overweight" | "Obesity";

export const KG_PER_LB = 0.45359237;
export const METERS_PER_INCH = 0.0254;
export const MIN_BMI_WEIGHT_KG = 1;
export const MAX_BMI_WEIGHT_KG = 500;
export const MIN_BMI_HEIGHT_M = 0.5;
export const MAX_BMI_HEIGHT_M = 2.7;

export interface BmiResult {
  value: number;
  category: BmiCategory;
  kilograms: number;
  meters: number;
}

export interface BmiValidationErrors {
  weight?: string;
  height?: string;
}

export function parseBmiInput(raw: string): number {
  const trimmed = raw.trim();
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed)) return Number.NaN;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

function toBmiStandardUnits(
  weight: number,
  weightUnit: WeightUnit,
  height: number,
  heightUnit: HeightUnit,
  inches: number,
): { kilograms: number; meters: number } {
  const kilograms = weightUnit === "lb" ? weight * KG_PER_LB : weight;
  const meters =
    heightUnit === "ft-in"
      ? (height * 12 + inches) * METERS_PER_INCH
      : heightUnit === "m"
        ? height
        : height / 100;
  return { kilograms, meters };
}

export function validateBmiInputs(
  weight: number,
  weightUnit: WeightUnit,
  height: number,
  heightUnit: HeightUnit,
  inches = 0,
): BmiValidationErrors {
  const errors: BmiValidationErrors = {};
  const { kilograms, meters } = toBmiStandardUnits(
    weight,
    weightUnit,
    height,
    heightUnit,
    inches,
  );
  if (!Number.isFinite(weight) || weight <= 0) {
    errors.weight = "Enter a valid weight.";
  } else if (kilograms < MIN_BMI_WEIGHT_KG || kilograms > MAX_BMI_WEIGHT_KG) {
    errors.weight = "Weight must be between 1 and 500 kg (or equivalent).";
  }

  if (![height, inches].every(Number.isFinite)) {
    errors.height = "Enter a valid height.";
  } else if (heightUnit === "ft-in" && (height < 0 || inches < 0 || inches >= 12)) {
    errors.height = "Enter feet >= 0 and inches between 0 and 11.9.";
  } else if (meters < MIN_BMI_HEIGHT_M || meters > MAX_BMI_HEIGHT_M) {
    errors.height = "Height must be between 50 and 270 cm (or equivalent).";
  }
  return errors;
}

export function classifyAdultBmi(bmi: number): BmiCategory {
  if (bmi < 18.5) return "Underweight";
  if (bmi < 25) return "Normal weight";
  if (bmi < 30) return "Overweight";
  return "Obesity";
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
  const { kilograms, meters } = toBmiStandardUnits(
    weight,
    weightUnit,
    height,
    heightUnit,
    inches,
  );
  const value = kilograms / (meters * meters);
  if (!Number.isFinite(value)) throw new Error("Unable to calculate BMI.");
  return {
    value,
    kilograms,
    meters,
    category: classifyAdultBmi(value),
  };
}

export {
  convertCurrency,
  convertCurrencyDecimal,
  CURRENCY_RATES_CACHE_KEY,
  fetchCurrencyRates,
} from "./currency";
export type { CurrencyOption, CurrencyRatesCache } from "./currency";
