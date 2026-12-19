import { KG_PER_LB } from "./featureCalculations";

export type BiologicalSexEquation = "male" | "female";
export type WeightUnitHealth = "kg" | "lb";

export const ACTIVITY_MULTIPLIERS = [1.2, 1.375, 1.55, 1.725, 1.9] as const;
export type ActivityMultiplier = (typeof ACTIVITY_MULTIPLIERS)[number];

function requireRange(value: number, label: string, min: number, max: number): number {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(`${label} must be between ${min} and ${max}`);
  }
  return value;
}

export function weightToKg(weight: number, unit: WeightUnitHealth): number {
  requireRange(weight, "Weight", Number.MIN_VALUE, Number.MAX_VALUE);
  if (unit !== "kg" && unit !== "lb") throw new Error("Choose kg or lb for weight");
  const kilograms = unit === "kg" ? weight : weight * KG_PER_LB;
  if (!Number.isFinite(kilograms) || kilograms <= 0) throw new Error("Weight is outside the supported range");
  return kilograms;
}

export function calculateMifflinStJeorBmr(
  sex: BiologicalSexEquation,
  ageYears: number,
  weightKg: number,
  heightCm: number,
): number {
  if (sex !== "male" && sex !== "female") throw new Error("Select male or female for this equation");
  const age = requireRange(ageYears, "Age", 18, 100);
  const weight = requireRange(weightKg, "Weight", 20, 300);
  const height = requireRange(heightCm, "Height", 100, 250);
  const bmr = 10 * weight + 6.25 * height - 5 * age + (sex === "male" ? 5 : -161);
  if (!Number.isFinite(bmr) || bmr <= 0) throw new Error("Estimated BMR is outside the supported range");
  return bmr;
}

export function calculateTdee(bmr: number, activity: number): number {
  if (!Number.isFinite(bmr) || bmr <= 0) throw new Error("BMR must be a finite positive value");
  if (!(ACTIVITY_MULTIPLIERS as readonly number[]).includes(activity)) {
    throw new Error("Choose an activity multiplier of 1.2, 1.375, 1.55, 1.725, or 1.9");
  }
  const tdee = bmr * activity;
  if (!Number.isFinite(tdee) || tdee <= bmr) throw new Error("Estimated TDEE is outside the supported range");
  return tdee;
}

/** 33 mL/kg is a rough drinking-water heuristic, not an individualized requirement. */
export function estimateDrinkingWaterMl(weightKg: number): number {
  const weight = requireRange(weightKg, "Weight", 20, 300);
  return weight * 33;
}

export function millilitersToLiters(milliliters: number): number {
  if (!Number.isFinite(milliliters) || milliliters < 0) throw new Error("Milliliters must be finite and non-negative");
  return milliliters / 1000;
}

/** Deurenberg BMI-age-sex equation; an estimate, not a clinical body-composition measurement. */
export function estimateDeurenbergBodyFatPercent(
  bmi: number,
  ageYears: number,
  sex: BiologicalSexEquation,
): number | null {
  if (sex !== "male" && sex !== "female") throw new Error("Select male or female for this equation");
  const age = requireRange(ageYears, "Age", 18, 100);
  if (!Number.isFinite(bmi) || bmi <= 0) throw new Error("BMI must be finite and positive");
  const sexCoefficient = sex === "male" ? 1 : 0;
  const estimate = 1.2 * bmi + 0.23 * age - 10.8 * sexCoefficient - 5.4;
  return Number.isFinite(estimate) && estimate >= 0 && estimate <= 100 ? estimate : null;
}
