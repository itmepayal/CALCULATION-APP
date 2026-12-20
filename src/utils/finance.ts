import { Decimal } from "decimal.js";

export interface AmortizationRow {
  month: number;
  openingBalance: number;
  emi: number;
  principal: number;
  interest: number;
  balance: number;
}

export interface EmiResult {
  monthlyEmi: number;
  totalInterest: number;
  totalPayment: number;
  principalPct: number;
  interestPct: number;
  schedule: AmortizationRow[];
}

export function calculateEMI(
  principal: number,
  annualRatePct: number,
  tenureMonths: number,
): EmiResult {
  if (![principal, annualRatePct, tenureMonths].every(Number.isFinite)) throw new Error("Enter finite loan values.");
  if (principal <= 0) throw new Error("Loan amount must be greater than zero.");
  if (annualRatePct < 0 || annualRatePct > 1000) throw new Error("Interest rate must be between 0% and 1000%.");
  if (tenureMonths <= 0 || tenureMonths > 1200) throw new Error("Loan tenure must be between 1 and 1200 months.");
  if (!Number.isInteger(tenureMonths)) throw new Error("Loan tenure must be a whole number of months.");

  const r = annualRatePct / 12 / 100;
  const n = tenureMonths;
  const monthlyEmi = r === 0
    ? principal / n
    : (principal * r) / -Math.expm1(-n * Math.log1p(r));
  if (!Number.isFinite(monthlyEmi)) throw new Error("These loan values exceed the calculator's numeric range.");

  const schedule: AmortizationRow[] = [];
  let balance = principal;
  let totalInterest = 0;

  for (let m = 1; m <= n; m++) {
    const openingBalance = balance;
    const interest = balance * r;
    const installment = m === n ? balance + interest : monthlyEmi;
    const principalPart = Math.min(balance, installment - interest);
    balance = Math.max(0, balance - principalPart);
    totalInterest += interest;
    if (![interest, installment, principalPart, balance, totalInterest].every(Number.isFinite)) throw new Error("These loan values exceed the calculator's numeric range.");
    schedule.push({
      month: m,
      openingBalance,
      emi: installment,
      principal: principalPart,
      interest,
      balance,
    });
  }

  const totalPayment = principal + totalInterest;
  if (!Number.isFinite(totalPayment)) {
    throw new Error("These loan values exceed the calculator's numeric range.");
  }
  return {
    monthlyEmi,
    totalInterest,
    totalPayment,
    principalPct: totalPayment > 0 ? (principal / totalPayment) * 100 : 0,
    interestPct: totalPayment > 0 ? (totalInterest / totalPayment) * 100 : 0,
    schedule,
  };
}

export interface GstResult {
  originalAmount: number;
  gstAmount: number;
  finalAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
}

export function calculateGST(
  amount: number,
  ratePct: number,
  mode: "exclusive" | "inclusive",
): GstResult {
  if (![amount, ratePct].every(Number.isFinite)) throw new Error("Enter finite GST values.");
  if (amount <= 0) throw new Error("Amount must be greater than zero.");
  if (ratePct < 0 || ratePct > 1000) throw new Error("GST rate must be between 0% and 1000%.");

  const value = new Decimal(amount);
  const rate = new Decimal(ratePct).div(100);

  if (mode === "exclusive") {
    const gst = value.mul(rate);
    const gstAmount = gst.toNumber();
    const finalAmount = value.plus(gst).toNumber();
    if (![gstAmount, finalAmount].every(Number.isFinite)) throw new Error("These GST values exceed the calculator's numeric range.");
    return {
      originalAmount: amount,
      gstAmount,
      finalAmount,
      cgst: gst.div(2).toNumber(),
      sgst: gst.div(2).toNumber(),
      igst: gstAmount,
    };
  }

  const original = value.div(new Decimal(1).plus(rate));
  const gst = value.minus(original);
  const originalAmount = original.toNumber();
  const gstAmount = gst.toNumber();
  if (![originalAmount, gstAmount].every(Number.isFinite)) throw new Error("These GST values exceed the calculator's numeric range.");
  return {
    originalAmount,
    gstAmount,
    finalAmount: amount,
    cgst: gst.div(2).toNumber(),
    sgst: gst.div(2).toNumber(),
    igst: gstAmount,
  };
}

export interface SipYearRow {
  year: number;
  invested: number;
  estimatedValue: number;
  estimatedGain: number;
}

export interface SipResult {
  totalInvested: number;
  estimatedGain: number;
  maturityValue: number;
  yearly: SipYearRow[];
}

export function calculateSIP(
  monthlyInvestment: number,
  annualReturnPct: number,
  years: number,
): SipResult {
  if (![monthlyInvestment, annualReturnPct, years].every(Number.isFinite)) throw new Error("Enter finite SIP values.");
  if (monthlyInvestment <= 0) throw new Error("Monthly investment must be greater than zero.");
  if (annualReturnPct < 0 || annualReturnPct > 1000) throw new Error("Expected return must be between 0% and 1000%.");
  if (years <= 0 || years > 100) throw new Error("Duration must be greater than zero and no more than 100 years.");

  const money = new Decimal(monthlyInvestment);
  const r = new Decimal(annualReturnPct).div(1200);
  const totalMonths = Math.round(years * 12);
  if (totalMonths < 1 || totalMonths > 1200) throw new Error("Duration must cover between 1 and 1200 monthly contributions.");
  const futureValue = (months: number) => r.isZero()
    ? money.mul(months)
    : money.mul(r.plus(1).pow(months).minus(1)).div(r);
  const yearly: SipYearRow[] = [];

  for (let y = 1; y <= Math.ceil(years); y++) {
    const m = Math.min(y * 12, totalMonths);
    const invested = money.mul(m).toNumber();
    const val = futureValue(m).toNumber();
    if (![invested, val].every(Number.isFinite)) throw new Error("These SIP values exceed the calculator's numeric range.");
    yearly.push({
      year: y,
      invested,
      estimatedValue: val,
      estimatedGain: val - invested,
    });
  }

  const last = yearly[yearly.length - 1];
  return {
    totalInvested: last.invested,
    estimatedGain: last.estimatedGain,
    maturityValue: last.estimatedValue,
    yearly,
  };
}

export interface BusinessResult {
  profitOrLoss: number;
  isProfit: boolean;
  status: "profit" | "loss" | "breakEven";
  profitMarginPct: number | null;
  markupPct: number | null;
  discountAmount: number;
  finalSellingPrice: number;
  taxAmount: number;
  totalWithTax: number;
  breakEvenUnits: number | null;
  units: number;
}

export type BusinessInputField =
  | "costPrice"
  | "sellingPrice"
  | "discountPct"
  | "taxPct"
  | "units"
  | "fixedCost";

export class BusinessInputError extends Error {
  constructor(
    message: string,
    readonly field: BusinessInputField,
  ) {
    super(message);
    this.name = "BusinessInputError";
  }
}

const BusinessDecimal = Decimal.clone({
  precision: 50,
  rounding: Decimal.ROUND_HALF_UP,
});

const BUSINESS_LIMITS = Object.freeze({
  maximumDiscountPct: 100,
  maximumTaxPct: 1000,
  maximumUnits: 1_000_000_000_000,
  maximumExactAmount: Number.MAX_SAFE_INTEGER,
});

function businessNumber(value: InstanceType<typeof BusinessDecimal>, field: BusinessInputField): number {
  const result = value.toNumber();
  if (
    !Number.isFinite(result)
    || value.abs().gt(BUSINESS_LIMITS.maximumExactAmount)
    || (!value.isZero() && result === 0)
  ) {
    throw new BusinessInputError("These values exceed the supported calculation range.", field);
  }
  return result;
}

export function calculateBusiness(params: {
  costPrice: number;
  sellingPrice: number;
  discountPct: number;
  taxPct: number;
  units: number;
  fixedCost: number;
}): BusinessResult {
  const { costPrice, sellingPrice, discountPct, taxPct, units, fixedCost } = params;
  const values: [BusinessInputField, number][] = [
    ["costPrice", costPrice],
    ["sellingPrice", sellingPrice],
    ["discountPct", discountPct],
    ["taxPct", taxPct],
    ["units", units],
    ["fixedCost", fixedCost],
  ];
  for (const [field, value] of values) {
    if (!Number.isFinite(value)) {
      throw new BusinessInputError("Enter a valid finite number.", field);
    }
  }
  if (costPrice < 0) throw new BusinessInputError("Cost price must be zero or greater.", "costPrice");
  if (sellingPrice < 0) throw new BusinessInputError("Selling price must be zero or greater.", "sellingPrice");
  if (discountPct < 0 || discountPct > BUSINESS_LIMITS.maximumDiscountPct) {
    throw new BusinessInputError(`Discount must be between 0% and ${BUSINESS_LIMITS.maximumDiscountPct}%.`, "discountPct");
  }
  if (taxPct < 0 || taxPct > BUSINESS_LIMITS.maximumTaxPct) {
    throw new BusinessInputError(`Sales tax must be between 0% and ${BUSINESS_LIMITS.maximumTaxPct}%.`, "taxPct");
  }
  if (!Number.isInteger(units) || units < 1 || units > BUSINESS_LIMITS.maximumUnits) {
    throw new BusinessInputError(`Units must be a whole number between 1 and ${BUSINESS_LIMITS.maximumUnits.toLocaleString("en-IN")}.`, "units");
  }
  if (fixedCost < 0) throw new BusinessInputError("Fixed cost must be zero or greater.", "fixedCost");

  const cost = new BusinessDecimal(costPrice);
  const listedPrice = new BusinessDecimal(sellingPrice);
  const discountRate = new BusinessDecimal(discountPct).div(100);
  const taxRate = new BusinessDecimal(taxPct).div(100);
  const quantity = new BusinessDecimal(units);
  const fixed = new BusinessDecimal(fixedCost);
  const discount = listedPrice.mul(discountRate);
  const netPrice = listedPrice.minus(discount);
  const tax = netPrice.mul(taxRate);
  const totalWithTax = netPrice.plus(tax);
  const unitProfit = netPrice.minus(cost);
  const profitOrLoss = unitProfit.mul(quantity);
  const profitMarginPct = netPrice.isZero()
    ? null
    : businessNumber(unitProfit.div(netPrice).mul(100), "sellingPrice");
  const markupPct = cost.isZero()
    ? null
    : businessNumber(unitProfit.div(cost).mul(100), "costPrice");
  const status = profitOrLoss.isZero() ? "breakEven" : profitOrLoss.isPositive() ? "profit" : "loss";
  const breakEvenUnits = unitProfit.gt(0)
    ? businessNumber(fixed.div(unitProfit).ceil(), "fixedCost")
    : null;

  return {
    profitOrLoss: businessNumber(profitOrLoss, "units"),
    isProfit: status !== "loss",
    status,
    profitMarginPct,
    markupPct,
    discountAmount: businessNumber(discount, "discountPct"),
    finalSellingPrice: businessNumber(netPrice, "sellingPrice"),
    taxAmount: businessNumber(tax, "taxPct"),
    totalWithTax: businessNumber(totalWithTax, "taxPct"),
    breakEvenUnits,
    units,
  };
}

export type CompoundingFrequency = "daily" | "monthly" | "quarterly" | "yearly";

export type InterestDurationUnit = "years" | "months" | "days";

const InterestDecimal = Decimal.clone({
  precision: 50,
  rounding: Decimal.ROUND_HALF_UP,
});

const INTEREST_LIMITS = Object.freeze({
  maximumRatePct: 1000,
  maximumYears: 1000,
});

export interface InterestResult {
  principal: number;
  totalInterest: number;
  maturityAmount: number;
}

export function formatInterestCurrency(value: number): string {
  if (!Number.isFinite(value)) throw new Error("Cannot format a non-finite interest value.");
  return `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function toInterestNumber(value: InstanceType<typeof InterestDecimal>): number {
  const result = value.toNumber();
  if (!Number.isFinite(result)) {
    throw new Error("These interest values exceed the supported numeric range.");
  }
  return result;
}

function validateInterestInputs(
  principal: number,
  annualRatePct: number,
  years: number,
): void {
  if (![principal, annualRatePct, years].every(Number.isFinite)) {
    throw new Error("Enter finite principal, rate, and tenure values.");
  }
  if (principal < 0) throw new Error("Principal must be zero or greater.");
  if (annualRatePct < 0 || annualRatePct > INTEREST_LIMITS.maximumRatePct) {
    throw new Error(`Interest rate must be between 0% and ${INTEREST_LIMITS.maximumRatePct}%.`);
  }
  if (years < 0 || years > INTEREST_LIMITS.maximumYears) {
    throw new Error(`Tenure must be between 0 and ${INTEREST_LIMITS.maximumYears} years.`);
  }
}

function frequencyPeriods(frequency: CompoundingFrequency): number {
  const periods: Record<CompoundingFrequency, number> = {
    daily: 365,
    monthly: 12,
    quarterly: 4,
    yearly: 1,
  };
  const value = periods[frequency];
  if (!value) throw new Error("Select a valid compounding frequency.");
  return value;
}

export function convertInterestDurationToYears(
  duration: number,
  unit: InterestDurationUnit,
): number {
  if (!Number.isFinite(duration) || duration < 0) {
    throw new Error("Tenure must be a finite, non-negative number.");
  }
  const divisor = unit === "years" ? 1 : unit === "months" ? 12 : unit === "days" ? 365 : 0;
  if (!divisor) throw new Error("Select a valid tenure unit.");
  return duration / divisor;
}

export function calculateSimpleInterest(
  principal: number,
  annualRatePct: number,
  years: number,
): InterestResult {
  validateInterestInputs(principal, annualRatePct, years);
  const principalValue = new InterestDecimal(principal);
  const interest = principalValue
    .mul(annualRatePct)
    .mul(years)
    .div(100);
  const maturity = principalValue.plus(interest);
  return {
    principal,
    totalInterest: toInterestNumber(interest),
    maturityAmount: toInterestNumber(maturity),
  };
}

export function calculateCompoundInterest(
  principal: number,
  annualRatePct: number,
  years: number,
  frequency: CompoundingFrequency,
): InterestResult {
  validateInterestInputs(principal, annualRatePct, years);
  const periods = frequencyPeriods(frequency);
  const principalValue = new InterestDecimal(principal);
  if (principal === 0 || years === 0 || annualRatePct === 0) {
    return {
      principal,
      totalInterest: 0,
      maturityAmount: principal,
    };
  }

  const ratePerPeriod = new InterestDecimal(annualRatePct).div(100 * periods);
  const periodCount = new InterestDecimal(years).mul(periods);
  const growthFactor = new InterestDecimal(1).plus(ratePerPeriod).pow(periodCount);
  const maturity = principalValue.mul(growthFactor);
  const interest = maturity.minus(principalValue);
  return {
    principal,
    totalInterest: toInterestNumber(interest),
    maturityAmount: toInterestNumber(maturity),
  };
}

/** Cumulative FD estimate; bank-specific payout and day-count rules may differ. */
export function calculateFixedDeposit(
  principal: number,
  annualRatePct: number,
  years: number,
  frequency: CompoundingFrequency = "quarterly",
): InterestResult {
  return calculateCompoundInterest(principal, annualRatePct, years, frequency);
}

export function calculateInterest(
  principal: number,
  annualRatePct: number,
  years: number,
  type: "simple" | "compound",
  frequency: CompoundingFrequency = "quarterly",
): InterestResult {
  if (type === "simple") {
    return calculateSimpleInterest(principal, annualRatePct, years);
  }
  if (type !== "compound") throw new Error("Select a valid interest calculation type.");
  return calculateCompoundInterest(principal, annualRatePct, years, frequency);
}
