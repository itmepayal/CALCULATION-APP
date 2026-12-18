import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  decimalToFraction,
  evaluateExpression,
  evaluateGraphPoint,
  findIntersectionsInRange,
  findRootsInRange,
} from "../math";
import {
  simplifyAlgebraic,
  simplifyFraction,
  simplifyRatio,
  solveEquation,
  solveQuadraticCoeffs,
} from "../solver";
import {
  calculateBusiness,
  calculateEMI,
  calculateGST,
  calculateInterest,
  calculateSIP,
} from "../finance";
import { parseNaturalMath } from "../nlMath";
import {
  calculateStatistics,
  convertBase,
  convertUnitValue,
} from "../specialized";
import {
  calculateAge,
  calculateBmi,
  calculatePercentage,
  convertCurrency,
  validateBmiInputs,
} from "../featureCalculations";
import { evaluateCalculatorPreview } from "../calculatorPreview";
import {
  convertCurrencyDecimal,
  formatCurrencyAmount,
  parseCurrencyAmount,
  parseCurrencyRateRows,
  validateCurrencyRatesCache,
} from "../currency";
import Decimal from "decimal.js";

describe("Currency conversion engine", () => {
  const rates = { USD: 1, INR: 83, EUR: 0.92, GBP: 0.78, JPY: 150 };

  it("converts in both directions using USD-base reference rates", () => {
    assert.equal(convertCurrencyDecimal(100, "EUR", "INR", rates).toString(), new Decimal(100).times(83).dividedBy("0.92").toString());
    assert.equal(convertCurrencyDecimal(100, "GBP", "INR", rates).toString(), new Decimal(100).times(83).dividedBy("0.78").toString());
    assert.equal(convertCurrencyDecimal("83", "INR", "USD", rates).toString(), "1");
    assert.equal(convertCurrencyDecimal(100, "USD", "EUR", rates).toString(), "92");
    assert.equal(convertCurrencyDecimal(convertCurrencyDecimal(100, "EUR", "INR", rates), "INR", "EUR", rates).toFixed(8), "100.00000000");
    assert.equal(convertCurrencyDecimal(0, "USD", "INR", rates).toString(), "0");
    assert.equal(convertCurrencyDecimal("99999999999999999999.99", "USD", "INR", rates).toFixed(2), "8299999999999999999999.17");
  });

  it("parses decimal and Indian-grouped amounts without binary rounding", () => {
    assert.equal(parseCurrencyAmount("1,23,456.78").toString(), "123456.78");
    assert.equal(convertCurrencyDecimal("0.1", "USD", "USD", rates).plus("0.2").toString(), "0.3");
    assert.throws(() => parseCurrencyAmount("-1"));
    assert.throws(() => parseCurrencyAmount("NaN"));
    assert.throws(() => parseCurrencyAmount("12,34.5"));
    assert.throws(() => convertCurrencyDecimal(1, "USD", "XXX", rates));
  });

  it("formats currencies using their standard fraction digits and readable grouping", () => {
    assert.equal(formatCurrencyAmount("123456.789", { code: "INR", name: "Indian Rupee", symbol: "₹" }), "₹ 1,23,456.79");
    assert.equal(formatCurrencyAmount("123.7", { code: "JPY", name: "Japanese Yen", symbol: "¥" }), "¥ 124");
    assert.equal(formatCurrencyAmount("0", { code: "USD", name: "US Dollar", symbol: "$" }), "$ 0.00");
  });

  it("validates cached rates and parses provider rows safely", () => {
    const cache = parseCurrencyRateRows(
      [{ base: "USD", quote: "INR", date: "2026-12-17", rate: 83 }],
      [{ iso_code: "INR", name: "Indian Rupee", symbol: "₹", type: "currency" }],
      "USD",
      123,
    );
    assert.equal(cache.rates.INR, 83);
    assert.equal(cache.ratesDate, "2026-12-17");
    assert.equal(validateCurrencyRatesCache(cache), true);
    assert.equal(validateCurrencyRatesCache({ ...cache, rates: { INR: -2 } }), false);
    assert.throws(() => parseCurrencyRateRows([{ base: "USD", quote: "INR", date: "bad", rate: 83 }], []));
  });
});

describe("Scientific & Standard Math Engine", () => {
  it("evaluates operator precedence and brackets", () => {
    assert.equal(evaluateExpression("(25 × 4) + 10"), "110");
    assert.equal(evaluateExpression("2 + 3 × 4"), "14");
    assert.equal(evaluateExpression("-5 + 12"), "7");
  });

  it("evaluates trig and inverse trig in DEG and RAD", () => {
    assert.equal(evaluateExpression("sin(90°)", "DEG"), "1");
    assert.equal(evaluateExpression("cos(0)", "DEG"), "1");
    assert.equal(evaluateExpression("asin(1)", "DEG"), "90");
    assert.equal(evaluateExpression("sin(π÷2)", "RAD"), "1");
  });

  it("evaluates roots, powers, factorial, log, ln, e, and precision", () => {
    assert.equal(evaluateExpression("√(144)"), "12");
    assert.equal(evaluateExpression("∛(27)"), "3");
    assert.equal(evaluateExpression("3√(8)"), "2");
    assert.equal(evaluateExpression("5!"), "120");
    assert.equal(evaluateExpression("log(100)"), "2");
    assert.equal(evaluateExpression("ln(e)"), "1");
    assert.equal(evaluateExpression("1 ÷ 3", "DEG", 4), "0.3333");
  });

  it("handles percentage and scientific notation", () => {
    assert.equal(evaluateExpression("200 × 15%"), "30");
    assert.equal(evaluateExpression("200 + 10%"), "220");
    assert.equal(evaluateExpression("500 × 50%"), "250");
    assert.equal(evaluateExpression("1e3 + 250"), "1250");
  });

  it("handles basic arithmetic, decimal precision, and unary negatives", () => {
    assert.equal(evaluateExpression("25 + 25"), "50");
    assert.equal(evaluateExpression("100 - 35"), "65");
    assert.equal(evaluateExpression("12 × 12"), "144");
    assert.equal(evaluateExpression("100 ÷ 4"), "25");
    assert.equal(evaluateExpression("0.1 + 0.2"), "0.3");
    assert.equal(evaluateExpression("-5 × 2"), "-10");
    assert.equal(evaluateExpression("(2 + 3) × 4"), "20");
  });

  it("throws on invalid expressions and division by zero", () => {
    assert.throws(() => evaluateExpression("1 ÷ 0"));
    assert.throws(() => evaluateExpression("invalid(5)"));
    assert.throws(() => evaluateExpression("tan(90)"));
    assert.throws(() => evaluateExpression("tan(270)"));
    assert.throws(() => evaluateExpression("tan(π÷2)", "RAD"));
  });

  it("converts decimals to simplified fractions", () => {
    assert.equal(decimalToFraction(0.75), "3/4");
    assert.equal(decimalToFraction(-1.5), "-3/2");
  });
});

describe("Standard calculator live preview", () => {
  it("hides empty and standalone numeric expressions", () => {
    assert.equal(evaluateCalculatorPreview(""), null);
    assert.equal(evaluateCalculatorPreview("785"), null);
  });

  it("hides incomplete trailing operators and previews complete expressions", () => {
    assert.equal(evaluateCalculatorPreview("785×"), null);
    assert.equal(evaluateCalculatorPreview("12+"), null);
    assert.equal(evaluateCalculatorPreview("9÷"), null);
    assert.equal(evaluateCalculatorPreview("785×2"), "1570");
    assert.equal(evaluateCalculatorPreview("7×8"), "56");
  });

  it("evaluates an unclosed bracket as if closed", () => {
    assert.equal(evaluateCalculatorPreview("(2+3"), "5");
  });

  it("shows a clear division-by-zero error and no ellipsis for long results", () => {
    assert.equal(evaluateCalculatorPreview("5÷0"), "Can't divide by zero");
    const largeResult = evaluateCalculatorPreview("99999999×99999999");
    assert.ok(largeResult);
    assert.equal(largeResult?.includes("…"), false);
    assert.equal(largeResult?.includes("..."), false);
  });
});

describe("Additional calculator features", () => {
  it("calculates all percentage modes", () => {
    assert.equal(calculatePercentage("of", 20, 500), 100);
    assert.equal(calculatePercentage("whatPercent", 50, 200), 25);
    assert.equal(calculatePercentage("increase", 20, 100), 120);
    assert.equal(calculatePercentage("decrease", 15, 200), 170);
    assert.equal(calculatePercentage("change", 80, 100), 25);
  });

  it("calculates exact age and rejects future dates", () => {
    const age = calculateAge(new Date(2000, 0, 1), new Date(2026, 11, 18));
    assert.deepEqual([age.years, age.months, age.days], [26, 11, 17]);
    assert.throws(() => calculateAge(new Date(2027, 0, 1), new Date(2026, 11, 18)));
  });

  it("calculates BMI in metric and imperial units and validates input", () => {
    assert.equal(calculateBmi(70, "kg", 175, "cm").value.toFixed(2), "22.86");
    assert.ok(Math.abs(calculateBmi(154.3236, "lb", 5, "ft-in", 8.8976).value - 22.86) < 0.02);
    assert.throws(() => calculateBmi(70, "kg", 0, "cm"));
    assert.deepEqual(validateBmiInputs(1200, "lb", 0, "ft-in", 0), {
      weight: "Weight must be between 1 and 500 kg (or equivalent).",
      height: "Height must be between 50 and 270 cm (or equivalent).",
    });
    assert.deepEqual(validateBmiInputs(154.3236, "lb", 5, "ft-in", 8.8976), {});
  });

  it("converts and validates currency values", () => {
    assert.equal(convertCurrency(100, "USD", "INR", { USD: 1, INR: 92 }), 9200);
    assert.equal(convertCurrency(5, "USD", "USD", { USD: 1 }), 5);
    assert.throws(() => convertCurrency(1, "USD", "INR", { USD: 1 }));
  });
});

describe("Graphing Helpers", () => {
  it("evaluates graph points, roots, and intersections", () => {
    assert.equal(evaluateGraphPoint("y = x^2 - 4", 2), 0);
    const roots = findRootsInRange("y = x^2 - 4", -5, 5);
    assert.equal(roots.length, 2);
    assert.ok(Math.abs(roots[0].x + 2) < 0.05);
    assert.ok(Math.abs(roots[1].x - 2) < 0.05);

    const hits = findIntersectionsInRange("y = x", "y = 2", -5, 5);
    assert.equal(hits.length, 1);
    assert.ok(Math.abs(hits[0].x - 2) < 0.05);
  });
});

describe("Smart Math Solver", () => {
  it("solves linear, quadratic, and cubic equations", () => {
    const lin = solveEquation("2x + 5 = 15");
    assert.equal(lin.success, true);
    assert.equal(lin.answer, "x = 5");

    const quad = solveQuadraticCoeffs(1, -5, 6);
    assert.equal(quad.success, true);
    assert.ok(quad.answer.includes("3") && quad.answer.includes("2"));

    const cubic = solveEquation("x^3 - 6x^2 + 11x - 6 = 0");
    assert.equal(cubic.success, true);
  });

  it("simplifies fractions, ratios, and algebraic polynomials", () => {
    assert.equal(simplifyFraction(36, 48).answer, "3/4");
    assert.equal(simplifyRatio([24, 36, 60]).answer, "2 : 3 : 5");
    assert.equal(simplifyAlgebraic("3x^2 + 2x - x^2 + 5 - 2").answer, "2x^2 + 2x + 3");
    const expanded = simplifyAlgebraic("(x+2)(x+3)");
    assert.equal(expanded.answer, "x^2 + 5x + 6");
    assert.equal(expanded.steps[1].title, "Expand products");
    assert.equal(simplifyAlgebraic("sin(x)").success, false);
  });
});

describe("Finance Calculators", () => {
  it("calculates EMI and amortization schedule", () => {
    const emi = calculateEMI(500000, 8.5, 60);
    assert.ok(Math.abs(emi.monthlyEmi - 10258.27) < 1);
    assert.equal(emi.schedule.length, 60);
    assert.equal(emi.schedule[0].openingBalance, 500000);
    assert.ok(Math.abs(emi.schedule[0].principal + emi.schedule[0].interest - emi.schedule[0].emi) < 1e-8);
    assert.ok(Math.abs(emi.schedule[1].openingBalance - emi.schedule[0].balance) < 1e-8);
    assert.equal(emi.schedule[59].balance, 0);
    assert.ok(Math.abs(emi.schedule.reduce((sum, row) => sum + row.principal, 0) - 500000) < 0.01);
    assert.ok(Math.abs(emi.schedule.reduce((sum, row) => sum + row.interest, 0) - emi.totalInterest) < 0.01);
    assert.ok(Math.abs(emi.totalPayment - (emi.monthlyEmi * 60)) < 0.01);
  });

  it("handles zero interest and high-rate long-term inputs without overflow", () => {
    const zeroRate = calculateEMI(1200, 0, 12);
    assert.equal(zeroRate.monthlyEmi, 100);
    assert.equal(zeroRate.totalInterest, 0);
    assert.equal(zeroRate.schedule.at(-1)?.balance, 0);
    const highRate = calculateEMI(500000, 1000, 1200);
    assert.ok(Number.isFinite(highRate.monthlyEmi));
    assert.equal(highRate.schedule.length, 1200);
    assert.equal(highRate.schedule.at(-1)?.balance, 0);
    assert.ok(highRate.schedule.every((row) => [row.emi, row.principal, row.interest, row.balance].every(Number.isFinite)));
  });

  it("rejects invalid and out-of-range EMI inputs", () => {
    for (const args of [
      [0, 8, 12], [-10, 8, 12], [10000, -1, 12], [10000, 1001, 12],
      [10000, 8, 0], [10000, 8, 1.5], [10000, 8, 1201], [Number.NaN, 8, 12], [10000, 8, Number.POSITIVE_INFINITY],
    ] as const) assert.throws(() => calculateEMI(args[0], args[1], args[2]));
  });

  it("calculates GST exclusive and inclusive", () => {
    const exc = calculateGST(1000, 18, "exclusive");
    assert.equal(exc.gstAmount, 180);
    assert.equal(exc.finalAmount, 1180);
    assert.equal(exc.cgst, 90);

    const inc = calculateGST(1180, 18, "inclusive");
    assert.ok(Math.abs(inc.originalAmount - 1000) < 0.01);
  });

  it("calculates SIP, Business, and Interest", () => {
    const sip = calculateSIP(5000, 12, 10);
    assert.equal(sip.totalInvested, 600000);
    assert.ok(sip.maturityValue > 1100000);

    const biz = calculateBusiness({
      costPrice: 500,
      sellingPrice: 750,
      discountPct: 10,
      taxPct: 18,
      units: 10,
      fixedCost: 3500,
    });
    assert.equal(biz.finalSellingPrice, 675);
    assert.equal(biz.profitOrLoss, 1750);
    assert.equal(biz.breakEvenUnits, 20);

    const si = calculateInterest(10000, 10, 2, "simple");
    assert.equal(si.totalInterest, 2000);
    const ci = calculateInterest(10000, 10, 2, "compound", "yearly");
    assert.ok(Math.abs(ci.maturityAmount - 12100) < 0.01);
  });
});

describe("Natural Language Math, Statistics, Bases & Units", () => {
  it("parses Hinglish and English queries offline", () => {
    const h = parseNaturalMath("2500 ka 18 percent batao");
    assert.equal(h.success, true);
    assert.equal(h.result, "450");

    const e = parseNaturalMath("square root of 144");
    assert.equal(e.success, true);
    assert.equal(e.result, "12");
  });

  it("computes statistics, base conversions, and extended units", () => {
    const st = calculateStatistics([10, 20, 20, 30]);
    if (!st) throw new Error("Expected statistics result");
    assert.equal(st.mean, 20);
    assert.equal(st.median, 20);
    assert.equal(st.mode, "20");

    const b = convertBase("255", 10);
    assert.deepEqual(b, { bin: "11111111", oct: "377", dec: "255", hex: "FF" });

    assert.equal(convertUnitValue(1, "Data Storage", "GB", "MB"), 1000);
    assert.equal(convertUnitValue(100, "Temperature", "°C", "°F"), 212);
  });
});
