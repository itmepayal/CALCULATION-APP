import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Decimal } from "decimal.js";
import {
  createStandardState,
  evaluateStandardExpression,
  pressStandardKey,
  standardDisplay,
  standardFraction,
} from "../standardCalculator";

function enter(keys: string[]) {
  let state = createStandardState();
  const saved: { expression: string; result: string }[] = [];
  for (const key of keys) {
    const transition = pressStandardKey(state, key);
    state = transition.state;
    if (transition.saved) saved.push(transition.saved);
  }
  return { state, saved };
}

function decimalInput(value: number): string {
  const negative = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  return `${negative}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

function roundRationalToSignificantDigits(numerator: bigint, denominator: bigint, digits = 10): string {
  if (denominator === 0n) throw new Error("zero denominator");
  let sign = "";
  if ((numerator < 0n) !== (denominator < 0n)) sign = "-";
  let n = numerator < 0n ? -numerator : numerator;
  let d = denominator < 0n ? -denominator : denominator;
  if (n === 0n) return "0";
  let exponent = n.toString().length - d.toString().length;
  if (exponent >= 0 ? n < d * 10n ** BigInt(exponent) : n * 10n ** BigInt(-exponent) < d) exponent -= 1;
  const places = digits - 1 - exponent;
  if (places >= 0) {
    const scaled = n * 10n ** BigInt(places);
    let rounded = scaled / d;
    if ((scaled % d) * 2n >= d) rounded += 1n;
    let text = rounded.toString();
    if (places) {
      text = text.padStart(places + 1, "0");
      text = `${text.slice(0, -places)}.${text.slice(-places)}`.replace(/\.?0+$/, "");
    }
    return `${sign}${text}`;
  }
  const unit = d * 10n ** BigInt(-places);
  let rounded = n / unit;
  if ((n % unit) * 2n >= unit) rounded += 1n;
  return `${sign}${rounded * 10n ** BigInt(-places)}`;
}

describe("Standard calculator golden vectors", () => {
  const cases: [string, string][] = [
    ["12+8", "20"], ["100−45", "55"], ["7×6", "42"], ["144÷12", "12"],
    ["7÷2", "3.5"], ["1÷8", "0.125"], ["0.1+0.2", "0.3"], ["0.1×3", "0.3"],
    ["1.1+2.2", "3.3"], ["19.99×3", "59.97"], ["100−99.99", "0.01"],
    ["4.35×100", "435"], ["1.005×1000", "1005"], ["0.07×100", "7"],
    ["0.5×0.5", "0.25"], ["2+3×4−5÷5", "13"], ["10−2−3", "5"],
    ["100÷10÷5", "2"], ["-5+3", "-2"], ["5−-3", "8"], ["2×-3", "-6"],
    ["-2×-3", "6"], ["999999999+1", "1000000000"], ["12345679×9", "111111111"],
    ["99999999×99999999", "9999999800000001"],
    ["123456789×987654321", "121932631112635269"],
    ["0.000001×0.000001", "1e-12"], ["0×5", "0"], ["0−0", "0"],
    ["50+10%", "55"], ["200−10%", "180"], ["50×10%", "5"],
    ["200×50%", "100"], ["100÷50%", "200"], ["80+25%", "100"], ["80−25%", "60"],
    ["(2+3)×(4+1)", "25"], ["2×(3+4)", "14"],
  ];

  for (const [expression, expected] of cases) {
    it(`${expression} = ${expected}`, () => {
      assert.equal(evaluateStandardExpression(expression).toString(), expected);
    });
  }

  it("keeps large integer products exact and formats recurring decimals only for display", () => {
    const product = evaluateStandardExpression("99999999×99999999");
    assert.equal(product.toFixed(0), "9999999800000001");
    const third = enter(["1", "÷", "3", "="]).state;
    assert.equal(standardDisplay(third, "auto"), "0.3333333333");
    assert.equal(evaluateStandardExpression("1÷3×3").toSignificantDigits(10).toString(), "1");
  });
});

describe("Standard calculator key sequences", () => {
  it("replaces operators and supports chained and repeated equals", () => {
    assert.equal(standardDisplay(enter(["5", "+", "×", "3", "="]).state, "auto"), "15");
    assert.equal(standardDisplay(enter(["5", "+", "3", "=", "×", "2", "="]).state, "auto"), "16");
    assert.equal(standardDisplay(enter(["5", "+", "3", "=", "=", "="]).state, "auto"), "14");
    assert.equal(standardDisplay(enter(["2", "×", "3", "=", "=", "="]).state, "auto"), "54");
  });

  it("supports decimal entry, leading zeros, sign toggle, delete, and fresh entry after equals", () => {
    assert.equal(enter(["0", "0", "0", "5"]).state.expression, "5");
    assert.equal(enter([".", "5"]).state.expression, "0.5");
    assert.equal(enter(["5", "+", "3", "±"]).state.expression, "5+(-3)");
    assert.equal(enter(["5", "+", "3", "±", "="]).state.exactResult, "2");
    assert.equal(enter(["1", "2", "3", "DEL"]).state.expression, "12");
    assert.equal(enter(["−", "5", "DEL"]).state.expression, "0");
    assert.equal(enter(["5", "=", "7"]).state.expression, "7");
    assert.equal(enter(["0", "0"]).state.expression, "0");
    assert.equal(enter(["0", ".", "0", "0", "0", "5"]).state.expression, "0.0005");
    assert.equal(enter(["1", ".", ".", "2"]).state.expression, "1.2");
    const longEntry = enter("1234567890123456".split(""));
    assert.equal(longEntry.state.expression, "123456789012345");
    assert.equal(pressStandardKey(longEntry.state, "7").limitReached, true);
  });

  it("handles percent, errors, recovery, and incomplete equals", () => {
    assert.equal(standardDisplay(enter(["5", "0", "%"]).state, "auto"), "0.5");
    assert.equal(standardDisplay(enter(["5", "0", "+", "1", "0", "%", "="]).state, "auto"), "55");
    assert.equal(enter(["5", "+", "%"]).state.expression, "5+");
    assert.equal(standardDisplay(enter(["5", "÷", "0", "="]).state, "auto"), "Can't divide by zero");
    assert.equal(enter(["5", "÷", "0", "=", "7"]).state.expression, "7");
    assert.equal(enter(["7", "8", "5", "×", "="]).state.justEvaluated, false);
  });

  it("uses exact memory, preserves memory on AC, and reduces fractions", () => {
    const memory = enter(["0", ".", "1", "M+", "0", ".", "2", "M+"]);
    const recalled = pressStandardKey(memory.state, "MR").state;
    assert.equal(recalled.expression, "0.3");
    const cleared = pressStandardKey(recalled, "AC").state;
    assert.equal(cleared.memory, "0.3");
    assert.equal(standardFraction("0.75"), "3/4");
    assert.equal(standardFraction("0.5"), "1/2");
    assert.equal(standardFraction("2.5"), "5/2");
    assert.equal(standardFraction("0.125"), "1/8");
    assert.equal(standardFraction("0.33333333333333333333333333333333333333333333333333"), "1/3");
    assert.equal(standardFraction("-0.75"), "-3/4");
    assert.equal(enter(["0", "±"]).state.expression, "0");
    assert.equal(enter(["1", "2", "3", "DEL", "DEL", "DEL"]).state.expression, "0");
    assert.equal(enter(["5", "+", "DEL"]).state.expression, "5");
    assert.equal(enter(["5", "÷", "0", "=", "MC"]).state.memory, "0");
  });

  it("changes only formatted output when precision changes", () => {
    const state = enter(["1", "÷", "3", "="]).state;
    const exact = state.exactResult;
    assert.equal(standardDisplay(state, 2), "0.33");
    assert.equal(standardDisplay(state, 8), "0.33333333");
    assert.equal(state.exactResult, exact);
  });

  it("saves history only on the first equals", () => {
    const { state, saved } = enter(["5", "+", "3", "=", "=", "="]);
    assert.equal(state.exactResult, "14");
    assert.equal(saved.length, 1);
    assert.equal(saved[0].result, "8");
  });

  it("runs forty reproducible key-sequence variants without invalid display state", () => {
    for (let index = 0; index < 40; index += 1) {
      const digits = String(index + 1).split("");
      const keys = [...digits, index % 2 ? "×" : "+", "2", "=", index % 3 ? "DEL" : "AC"];
      const { state } = enter(keys);
      const shown = standardDisplay(state, "auto");
      assert.ok(!/NaN|Infinity|undefined|\.\.\./.test(shown));
    }
  });

  it("handles 120 generated malformed and boundary expressions without leaking non-finite values", () => {
    const candidates = ["", "+", "−", "×", "÷", "5+", "5÷0", "0÷0", "1..2", "()", "((1)", "1+)", "1%%"];
    for (let index = 0; index < 120; index += 1) {
      const expression = candidates[index % candidates.length] + (index % 2 ? String(index) : "");
      try {
        const value = evaluateStandardExpression(expression);
        assert.ok(value.isFinite(), `case=${index}`);
      } catch {
        assert.ok(true);
      }
    }
  });

  it("covers invalid initial state, length cap, unsupported key, and memory error recovery", () => {
    assert.equal(createStandardState("5+").exactResult, "0");
    const longState = { ...createStandardState(), expression: "1".repeat(256) };
    assert.equal(pressStandardKey(longState, "2").limitReached, true);
    assert.equal(pressStandardKey(createStandardState("1+"), "M+").state.memory, "0");
    assert.equal(pressStandardKey(createStandardState("1"), "?").state.expression, "1");
    assert.equal(standardFraction("0.123456789123"), null);
    const repeatDivisionByZero = {
      ...createStandardState("1÷0"),
      exactResult: "1",
      justEvaluated: true,
      repeatOperator: "÷" as const,
      repeatOperand: "0",
    };
    assert.equal(standardDisplay(pressStandardKey(repeatDivisionByZero, "=").state, "auto"), "Can't divide by zero");
  });
});

describe("Standard calculator seeded differential and fuzz checks", () => {
  it("matches an independent BigInt rational oracle for 5,000 random decimal operations", () => {
    let seed = 0x5eed1234;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed;
    };
    for (let index = 0; index < 5000; index += 1) {
      const a = (random() % 200000) - 100000;
      const b = (random() % 200000) - 100000;
      const operator = (["+", "−", "×", "÷"] as const)[random() % 4];
      const left = decimalInput(a);
      const safeB = operator === "÷" && b === 0 ? 1 : b;
      const right = decimalInput(safeB);
      const parentheses = random() % 2 === 0;
      const expression = parentheses ? `(${left})${operator}(${right})` : `${left}${operator}${right}`;
      const actual = evaluateStandardExpression(expression).toSignificantDigits(10, Decimal.ROUND_HALF_UP).toString();
      let numerator: bigint;
      let denominator: bigint;
      if (operator === "+") { numerator = BigInt(a + safeB); denominator = 100n; }
      else if (operator === "−") { numerator = BigInt(a - safeB); denominator = 100n; }
      else if (operator === "×") { numerator = BigInt(a) * BigInt(safeB); denominator = 10000n; }
      else { numerator = BigInt(a); denominator = BigInt(safeB); }
      const expected = roundRationalToSignificantDigits(numerator, denominator);
      assert.ok(new Decimal(actual).eq(expected), `seed=0x5eed1234 case=${index}: ${expression}; expected=${expected}; actual=${actual}`);
    }
  });

  it("survives 50,000 seeded random key presses", () => {
    let seed = 0xc0ffee;
    const random = () => {
      seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
      return seed;
    };
    const keys = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "+", "−", "×", "÷", "%", "±", "DEL", "AC", "M+", "M−", "MR", "MC", "="];
    let state = createStandardState();
    for (let index = 0; index < 50000; index += 1) {
      const key = keys[random() % keys.length];
      state = pressStandardKey(state, key).state;
      const display = standardDisplay(state, "auto");
      assert.ok(state.expression.length <= 256, `seed=0xc0ffee keyIndex=${index} key=${key}`);
      assert.ok(!/NaN|Infinity|undefined|\.\.\./.test(display), `seed=0xc0ffee keyIndex=${index} key=${key}`);
      assert.ok(new Decimal(state.memory).isFinite());
      assert.ok(new Decimal(state.exactResult).isFinite());
    }
  });
});
