import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Decimal } from "decimal.js";
import {
  convertUnitDecimal,
  convertUnitValue,
  EXTENDED_UNITS,
  formatUnitValue,
  normalizeUnitInput,
  UnitCategory,
  validateUnitInput,
} from "../unitConverter";

Decimal.set({ precision: 60 });

const categories = Object.keys(EXTENDED_UNITS) as UnitCategory[];
const close = (actual: string, expected: string, rel = "1e-12") => {
  const a = new Decimal(actual); const e = new Decimal(expected);
  if (a.eq(e)) return;
  assert.ok(a.minus(e).abs().lte(e.abs().mul(rel).plus("1e-45")), `${actual} != ${expected}`);
};
const convert = (value: string, category: UnitCategory, from: string, to: string) => convertUnitDecimal(value, category, from, to);

describe("Unit converter golden vectors", () => {
  it("exposes all 24 requested categories", () => assert.equal(categories.length, 24));
  const vectors: [string, UnitCategory, string, string, string][] = [
    ["1", "Length", "mi", "km", "1.609344"], ["1", "Length", "km", "mi", "0.621371192237334"], ["1", "Length", "ft", "in", "12"], ["1", "Length", "yd", "ft", "3"], ["1", "Length", "in", "cm", "2.54"], ["1", "Length", "nmi", "km", "1.852"], ["5280", "Length", "ft", "mi", "1"], ["1", "Length", "m", "in", "39.3700787401575"],
    ["1", "Weight", "lb", "g", "453.59237"], ["1", "Weight", "kg", "lb", "2.20462262184878"], ["1", "Weight", "oz", "g", "28.349523125"], ["1", "Weight", "st", "lb", "14"], ["16", "Weight", "oz", "lb", "1"], ["1", "Weight", "t", "kg", "1000"],
    ["1", "Area", "ac", "ft²", "43560"], ["1", "Area", "ha", "ac", "2.47105381467165"], ["1", "Area", "km²", "m²", "1000000"], ["1", "Area", "mi²", "ac", "640"],
    ["1", "Volume", "US gal", "L", "3.785411784"], ["1", "Volume", "US gal", "US fl oz", "128"], ["1", "Volume", "US gal", "US qt", "4"], ["1", "Volume", "L", "mL", "1000"], ["1", "Volume", "US cup", "US fl oz", "8"], ["1", "Volume", "US tbsp", "US tsp", "3"],
    ["100", "Speed", "km/h", "mph", "62.1371192237334"], ["60", "Speed", "mph", "km/h", "96.56064"], ["1", "Speed", "kn", "km/h", "1.852"], ["1", "Speed", "m/s", "km/h", "3.6"],
    ["1", "Time", "d", "min", "1440"], ["1", "Time", "wk", "h", "168"], ["1", "Time", "h", "s", "3600"], ["365", "Time", "d", "year (365 d)", "1"],
    ["1", "Data Storage", "GB", "MB", "1000"], ["1", "Data Storage", "GiB", "MiB", "1024"], ["1", "Data Storage", "byte", "bit", "8"], ["1", "Data Storage", "GiB", "GB", "1.073741824"], ["1", "Data Storage", "TB", "GB", "1000"],
    ["1", "Pressure", "atm", "kPa", "101.325"], ["1", "Pressure", "atm", "psi", "14.6959487755142"], ["1", "Pressure", "bar", "psi", "14.5037737730209"], ["1", "Pressure", "atm", "torr", "760"],
    ["1", "Energy", "kWh", "J", "3600000"], ["1", "Energy", "kcal", "kJ", "4.184"], ["1", "Energy", "Wh", "J", "3600"],
    ["1", "Power", "hp", "W", "745.69987158227"], ["1", "Power", "kW", "hp", "1.34102208959503"],
    ["180", "Angle", "°", "rad", "3.14159265358979323846"], ["200", "Angle", "gon", "rad", "3.14159265358979323846"], ["90", "Angle", "°", "rad", "1.57079632679489661923"],
    ["-40", "Temperature", "°C", "°F", "-40"], ["0", "Temperature", "°C", "°F", "32"], ["100", "Temperature", "°C", "°F", "212"], ["37", "Temperature", "°C", "°F", "98.6"], ["0", "Temperature", "°C", "K", "273.15"], ["-273.15", "Temperature", "°C", "K", "0"], ["0", "Temperature", "K", "°F", "-459.67"], ["100", "Temperature", "°F", "°C", "37.7777777777778"],
    ["10", "Fuel Consumption", "km/L", "L/100km", "10"], ["30", "Fuel Consumption", "mpg (US)", "L/100km", "7.84048611111111"],
    ["60", "Frequency", "rpm", "Hz", "1"], ["1", "Force", "kgf", "N", "9.80665"], ["1", "Torque", "lbf·ft", "N·m", "1.3558179483314"], ["1", "Density", "g/cm³", "kg/m³", "1000"],
    ["1", "Electric Current", "A", "mA", "1000"], ["1", "Voltage", "kV", "V", "1000"], ["1", "Resistance", "kΩ", "Ω", "1000"], ["1", "Cooking Measurements", "US cup", "mL", "236.5882365"],
    ["10", "Shoe Size Conversion", "US men", "UK", "9"], ["8", "Clothing Size Conversion", "US W", "UK W", "12"], ["255", "Number Systems", "base 10", "base 16", "FF"],
  ];
  for (const [value, category, from, to, expected] of vectors) it(`${category}: ${value} ${from} → ${to}`, () => category === "Number Systems" ? assert.equal(convert(value, category, from, to), expected) : close(convert(value, category, from, to), expected, "1e-9"));
  it("rejects below absolute zero and zero reciprocal fuel economy", () => {
    assert.throws(() => convert("-300", "Temperature", "°C", "K"));
    assert.throws(() => convert("0", "Fuel Consumption", "km/L", "L/100km"));
    assert.equal(convert("0", "Fuel Consumption", "km/L", "km/L"), "0");
  });
});

describe("Unit converter properties and exhaustive matrix", () => {
  it("checks every ordered unit pair in each category against factor-table/reference formulas", () => {
    const counts: Record<string, number> = {};
    for (const category of categories) {
      const units = EXTENDED_UNITS[category]; let count = 0;
      for (const from of units) for (const to of units) {
        if (["Shoe Size Conversion", "Clothing Size Conversion", "Number Systems"].includes(category)) continue;
        const value = category === "Temperature" ? "20" : "7.125";
        let expected: Decimal;
        if (category === "Temperature") {
          const kelvin = (unit: typeof from, input: Decimal) => unit.short === "K" ? input : unit.short === "°R" ? input.mul(5).div(9) : unit.short === "°F" ? input.plus("459.67").mul(5).div(9) : input.plus("273.15");
          const base = kelvin(from, new Decimal(value));
          expected = to.short === "K" ? base : to.short === "°R" ? base.mul(9).div(5) : to.short === "°F" ? base.mul(9).div(5).minus("459.67") : base.minus("273.15");
        } else if (category === "Fuel Consumption") {
          const base = from.short === "L/100km" ? new Decimal(100).div(value) : from.short === "mpg (US)" ? new Decimal(value).mul("1.609344").div("3.785411784") : new Decimal(value);
          expected = to.short === "L/100km" ? new Decimal(100).div(base) : to.short === "mpg (US)" ? base.mul("3.785411784").div("1.609344") : base;
        } else if (category === "Angle") {
          const pi = new Decimal("3.141592653589793238462643383279502884197169399375105820974944592307816406286");
          const factor = (u: typeof from) => u.factor === "PI/180" ? pi.div(180) : u.factor === "PI/200" ? pi.div(200) : new Decimal(u.factor);
          expected = new Decimal(value).mul(factor(from)).div(factor(to));
        } else {
          const ratio = (f: string) => f.includes("/") ? new Decimal(f.split("/")[0]).div(f.split("/")[1]) : new Decimal(f);
          expected = new Decimal(value).mul(ratio(from.factor)).div(ratio(to.factor));
        }
        close(convert(value, category, from.short, to.short), expected.toString(), "1e-50"); count++;
      }
      counts[category] = count;
    }
    assert.equal(Object.values(counts).reduce((sum, value) => sum + value, 0), 1079);
  });
  it("round-trips 50 seeded values through every ordered pair", () => {
    let seed = 0x51a7; const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 0x100000000; };
    for (const category of categories.filter((item) => item !== "Number Systems" && item !== "Clothing Size Conversion" && item !== "Shoe Size Conversion")) for (const from of EXTENDED_UNITS[category]) for (const to of EXTENDED_UNITS[category]) {
      for (let i = 0; i < 50; i++) {
        const value = category === "Temperature" ? String(from.short === "K" || from.short === "°R" ? random() * 500 : from.short === "°C" ? -273.15 + random() * 500 : -459.67 + random() * 900) : category === "Angle" ? String((random() * 10000) - 5000) : category === "Fuel Consumption" ? String(1 + random() * 200) : String(random() * 10000);
        const mid = convert(value, category, from.short, to.short);
        const back = convert(mid, category, to.short, from.short);
        close(back, value, "1e-12");
      }
    }
  });
  it("satisfies identity, linearity, monotonicity, and transitivity properties", () => {
    for (const category of categories.filter((item) => !["Temperature", "Fuel Consumption", "Shoe Size Conversion", "Clothing Size Conversion", "Number Systems"].includes(item))) {
      const units = EXTENDED_UNITS[category];
      for (const from of units) for (const to of units) {
        assert.equal(convert("5.25", category, from.short, from.short), "5.25");
        const x = "12.3"; const y = "4.56";
        close(convert(new Decimal(x).plus(y).toString(), category, from.short, to.short), new Decimal(convert(x, category, from.short, to.short)).plus(convert(y, category, from.short, to.short)).toString(), "1e-50");
        assert.ok(new Decimal(convert("10", category, from.short, to.short)).lt(convert("11", category, from.short, to.short)));
        const via = convert(convert("4.5", category, from.short, to.short), category, to.short, from.short);
        close(via, "4.5");
      }
    }
  });
  it("matches an independently applied decimal factor/formula reference for 10,000 seeded conversions", () => {
    let seed = 0xdecafbad; const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 0x100000000; };
    const linearFactor = (category: UnitCategory, factor: string) => {
      if (factor.startsWith("PI/")) return new Decimal("3.141592653589793238462643383279502884197169399375105820974944592307816406286").div(factor.slice(3));
      return factor.includes("/") ? new Decimal(factor.split("/")[0]).div(factor.split("/")[1]) : new Decimal(factor);
    };
    for (let index = 0; index < 10000; index++) {
      const eligible = categories.filter((item) => !["Shoe Size Conversion", "Clothing Size Conversion", "Number Systems"].includes(item));
      const category = eligible[Math.floor(random() * eligible.length)];
      const units = EXTENDED_UNITS[category]; const from = units[Math.floor(random() * units.length)]; const to = units[Math.floor(random() * units.length)];
      let value = String(random() * 100000 + 0.001); let expected: Decimal;
      if (category === "Temperature") {
        const toK = (short: string, val: Decimal) => short === "K" ? val : short === "°R" ? val.mul(5).div(9) : short === "°F" ? val.plus("459.67").mul(5).div(9) : val.plus("273.15");
        const fromVal = from.short === "°C" ? new Decimal(random() * 400 - 200) : new Decimal(value);
        value = fromVal.toString();
        const kelvin = toK(from.short, fromVal);
        if (kelvin.lt(0)) { index--; continue; }
        expected = to.short === "K" ? kelvin : to.short === "°R" ? kelvin.mul(9).div(5) : to.short === "°F" ? kelvin.mul(9).div(5).minus("459.67") : kelvin.minus("273.15");
      } else if (category === "Fuel Consumption") {
        if (from.short === "L/100km") value = String(random() * 99 + 1);
        const input = new Decimal(value);
        const kmL = from.short === "L/100km" ? new Decimal(100).div(input) : from.short === "mpg (US)" ? input.mul("1.609344").div("3.785411784") : input;
        expected = to.short === "L/100km" ? new Decimal(100).div(kmL) : to.short === "mpg (US)" ? kmL.mul("3.785411784").div("1.609344") : kmL;
      } else expected = new Decimal(value).mul(linearFactor(category, from.factor)).div(linearFactor(category, to.factor));
      close(convert(value, category, from.short, to.short), expected.toString(), "1e-10");
    }
  });
  it("enforces positive, unique unit factors/names/symbols within each category", () => {
    for (const category of categories) {
      const units = EXTENDED_UNITS[category];
      assert.equal(new Set(units.map((item) => item.short)).size, units.length, category);
      for (const item of units) {
        assert.ok(item.label && item.short && item.group);
        if (item.factor !== "INVERSE" && item.factor !== "CUSTOM" && !item.factor.startsWith("BASE:") && !item.factor.startsWith("PI/")) {
          const factor = item.factor.includes("/") ? new Decimal(item.factor.split("/")[0]).div(item.factor.split("/")[1]) : new Decimal(item.factor);
          assert.ok(factor.gt(0), `${category}/${item.short}`);
        }
      }
    }
  });
});

describe("Unit input and display safety", () => {
  it("handles blanks, decimals, comma input, exponent and invalid text", () => {
    assert.equal(convert("", "Length", "km", "m"), "");
    assert.equal(normalizeUnitInput(",5"), ".5");
    assert.equal(normalizeUnitInput("1,234.5"), "1234.5");
    assert.equal(convert("1e15", "Length", "m", "cm"), "1e+17");
    assert.equal(validateUnitInput("1.2.3"), "Enter a valid number.");
    assert.equal(validateUnitInput("abc"), "Enter a valid number.");
    assert.equal(validateUnitInput("5."), null);
    assert.equal(validateUnitInput("-.5"), null);
    assert.equal(validateUnitInput("-5", "Temperature"), null);
    assert.equal(validateUnitInput("-5", "Angle"), null);
    assert.equal(validateUnitInput("-5", "Length"), "Negative values are not valid for this unit category.");
    assert.throws(() => convert("-5", "Length", "m", "cm"));
    assert.equal(validateUnitInput("1e9999999999999999"), "Enter a valid number.");
    assert.equal(normalizeUnitInput("1,23.4"), "!invalid");
    assert.throws(() => convert("1", "Length", "missing", "m"));
  });
  it("keeps the legacy numeric adapter safe for existing callers", () => {
    assert.equal(convertUnitValue(2, "Length", "km", "m"), 2000);
    assert.ok(Number.isNaN(convertUnitValue(Infinity, "Length", "km", "m")));
    assert.ok(Number.isNaN(convertUnitValue(1, "Length", "missing", "m")));
    assert.ok(Number.isNaN(convertUnitValue(0, "Fuel Consumption", "km/L", "L/100km")));
    assert.equal(validateUnitInput("2F", "Number Systems", "base 16"), null);
    assert.equal(validateUnitInput("2", "Number Systems", "base 2"), "Enter a valid base-2 integer.");
    assert.equal(convert("1010", "Number Systems", "base 2", "base 10"), "10");
    assert.equal(convert("FF", "Number Systems", "base 16", "base 2"), "11111111");
    assert.equal(convert("-10", "Number Systems", "base 10", "base 16"), "-A");
    assert.throws(() => convert("1", "Clothing Size Conversion", "US W", "US M"));
  });
  it("formats display precision and extreme values without clipping or zero underflow", () => {
    assert.equal(formatUnitValue(""), "");
    assert.equal(formatUnitValue("1234567.890000", "auto"), "1,234,567.89");
    assert.equal(formatUnitValue("0.000000000001", "auto"), "1e-12");
    assert.equal(formatUnitValue("1e30", "auto"), "1e30");
    assert.equal(formatUnitValue("0.000001", "auto"), "0.000001");
    assert.equal(formatUnitValue("1234.567", 2, false), "1200");
    assert.equal(formatUnitValue("0"), "0");
  });
  it("survives 20,000 generated hostile inputs without leaking non-finite text", () => {
    let seed = 0xc0ffee; const random = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed; };
    const alphabet = "0123456789.,-abcEe+";
    for (let i = 0; i < 20000; i++) {
      const length = random() % 80; let raw = "";
      for (let j = 0; j < length; j++) raw += alphabet[random() % alphabet.length];
      try { const result = convert(raw, "Length", "km", "mi"); assert.ok(!/NaN|Infinity|undefined/.test(result)); }
      catch { assert.ok(validateUnitInput(raw)); }
    }
  });
});
