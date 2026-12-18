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
  if (amount <= 0 || ratePct < 0) {
    return {
      originalAmount: 0,
      gstAmount: 0,
      finalAmount: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
    };
  }

  if (mode === "exclusive") {
    const gstAmount = (amount * ratePct) / 100;
    const finalAmount = amount + gstAmount;
    return {
      originalAmount: amount,
      gstAmount,
      finalAmount,
      cgst: gstAmount / 2,
      sgst: gstAmount / 2,
      igst: gstAmount,
    };
  }

  // Inclusive / Reverse GST
  const originalAmount = amount / (1 + ratePct / 100);
  const gstAmount = amount - originalAmount;
  return {
    originalAmount,
    gstAmount,
    finalAmount: amount,
    cgst: gstAmount / 2,
    sgst: gstAmount / 2,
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
  if (monthlyInvestment <= 0 || years <= 0 || annualReturnPct < 0) {
    return { totalInvested: 0, estimatedGain: 0, maturityValue: 0, yearly: [] };
  }

  const r = annualReturnPct / 12 / 100;
  const totalMonths = Math.round(years * 12);
  const yearly: SipYearRow[] = [];

  for (let y = 1; y <= Math.ceil(years); y++) {
    const m = Math.min(y * 12, totalMonths);
    const invested = monthlyInvestment * m;
    const val =
      r === 0
        ? invested
        : monthlyInvestment * ((Math.pow(1 + r, m) - 1) / r) * (1 + r);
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
  profitMarginPct: number;
  markupPct: number;
  discountAmount: number;
  finalSellingPrice: number;
  taxAmount: number;
  totalWithTax: number;
  breakEvenUnits: number | null;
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
  const discountAmount = (sellingPrice * Math.max(0, discountPct)) / 100;
  const finalSellingPrice = Math.max(0, sellingPrice - discountAmount);
  const taxAmount = (finalSellingPrice * Math.max(0, taxPct)) / 100;
  const totalWithTax = finalSellingPrice + taxAmount;

  const unitProfit = finalSellingPrice - costPrice;
  const qty = Math.max(1, units);
  const profitOrLoss = unitProfit * qty;
  const profitMarginPct =
    finalSellingPrice > 0 ? (unitProfit / finalSellingPrice) * 100 : 0;
  const markupPct = costPrice > 0 ? (unitProfit / costPrice) * 100 : 0;
  const breakEvenUnits =
    fixedCost > 0 && unitProfit > 0 ? Math.ceil(fixedCost / unitProfit) : null;

  return {
    profitOrLoss,
    isProfit: profitOrLoss >= 0,
    profitMarginPct,
    markupPct,
    discountAmount,
    finalSellingPrice,
    taxAmount,
    totalWithTax,
    breakEvenUnits,
  };
}

export type CompoundingFrequency = "daily" | "monthly" | "quarterly" | "yearly";

export interface InterestResult {
  principal: number;
  totalInterest: number;
  maturityAmount: number;
}

export function calculateInterest(
  principal: number,
  annualRatePct: number,
  years: number,
  type: "simple" | "compound",
  frequency: CompoundingFrequency = "quarterly",
): InterestResult {
  if (principal <= 0 || years <= 0 || annualRatePct < 0) {
    return { principal: 0, totalInterest: 0, maturityAmount: 0 };
  }

  const r = annualRatePct / 100;
  if (type === "simple") {
    const totalInterest = principal * r * years;
    return {
      principal,
      totalInterest,
      maturityAmount: principal + totalInterest,
    };
  }

  const nMap: Record<CompoundingFrequency, number> = {
    daily: 365,
    monthly: 12,
    quarterly: 4,
    yearly: 1,
  };
  const n = nMap[frequency];
  const maturityAmount = principal * Math.pow(1 + r / n, n * years);
  return {
    principal,
    totalInterest: maturityAmount - principal,
    maturityAmount,
  };
}
