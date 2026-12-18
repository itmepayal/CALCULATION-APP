import { Decimal } from "decimal.js";

/*
 * Exact conversion definitions use SI/NIST/BIPM values wherever defined.
 * Conventional units use internationally standardized definitions (NIST SP 811,
 * BIPM SI Brochure, NIST Handbook 44). Factors are decimal strings by design.
 */
export interface UnitDef {
  label: string;
  short: string;
  factor: string;
  group: "Metric" | "Imperial" | "US" | "Other";
}

export type UnitCategory =
  | "Length" | "Weight" | "Temperature" | "Area" | "Volume" | "Speed"
  | "Time" | "Energy" | "Power" | "Pressure" | "Data Storage" | "Angle" | "Fuel Consumption"
  | "Frequency" | "Force" | "Torque" | "Density" | "Electric Current" | "Voltage" | "Resistance"
  | "Cooking Measurements" | "Shoe Size Conversion" | "Clothing Size Conversion" | "Number Systems";

const unit = (label: string, short: string, factor: string, group: UnitDef["group"] = "Metric"): UnitDef => ({ label, short, factor, group });

export const EXTENDED_UNITS: Record<UnitCategory, UnitDef[]> = {
  Length: [unit("Kilometer", "km", "1000"), unit("Meter", "m", "1"), unit("Centimeter", "cm", "0.01"), unit("Millimeter", "mm", "0.001"), unit("Micrometer", "µm", "0.000001"), unit("Nanometer", "nm", "0.000000001"), unit("Inch", "in", "0.0254", "Imperial"), unit("Foot", "ft", "0.3048", "Imperial"), unit("Yard", "yd", "0.9144", "Imperial"), unit("Mile", "mi", "1609.344", "Imperial"), unit("Nautical mile", "nmi", "1852", "Other")],
  Weight: [unit("Tonne", "t", "1000"), unit("Kilogram", "kg", "1"), unit("Gram", "g", "0.001"), unit("Milligram", "mg", "0.000001"), unit("Pound", "lb", "0.45359237", "Imperial"), unit("Ounce", "oz", "0.028349523125", "Imperial"), unit("Stone", "st", "6.35029318", "Imperial"), unit("US short ton", "ton (US)", "907.18474", "US"), unit("Carat", "ct", "0.0002", "Other")],
  Temperature: [unit("Celsius", "°C", "1"), unit("Fahrenheit", "°F", "1", "Imperial"), unit("Kelvin", "K", "1"), unit("Rankine", "°R", "1", "Other")],
  Area: [unit("Square kilometer", "km²", "1000000"), unit("Hectare", "ha", "10000"), unit("Square meter", "m²", "1"), unit("Square centimeter", "cm²", "0.0001"), unit("Square millimeter", "mm²", "0.000001"), unit("Acre", "ac", "4046.8564224", "Imperial"), unit("Square mile", "mi²", "2589988.110336", "Imperial"), unit("Square yard", "yd²", "0.83612736", "Imperial"), unit("Square foot", "ft²", "0.09290304", "Imperial"), unit("Square inch", "in²", "0.00064516", "Imperial")],
  Volume: [unit("Cubic meter", "m³", "1"), unit("Liter", "L", "0.001"), unit("Milliliter", "mL", "0.000001"), unit("US gallon", "US gal", "0.003785411784", "US"), unit("US quart", "US qt", "0.000946352946", "US"), unit("US pint", "US pt", "0.000473176473", "US"), unit("US cup", "US cup", "0.0002365882365", "US"), unit("US fluid ounce", "US fl oz", "0.0000295735295625", "US"), unit("US tablespoon", "US tbsp", "0.00001478676478125", "US"), unit("US teaspoon", "US tsp", "0.00000492892159375", "US"), unit("Imperial gallon", "Imp gal", "0.00454609", "Imperial"), unit("Cubic foot", "ft³", "0.028316846592", "Imperial"), unit("Cubic inch", "in³", "0.000016387064", "Imperial")],
  Speed: [unit("Meter per second", "m/s", "1"), unit("Kilometer per hour", "km/h", "1000/3600"), unit("Mile per hour", "mph", "0.44704", "Imperial"), unit("Knot", "kn", "1852/3600", "Other"), unit("Foot per second", "ft/s", "0.3048", "Imperial")],
  Time: [unit("Millisecond", "ms", "0.001"), unit("Second", "s", "1"), unit("Minute", "min", "60"), unit("Hour", "h", "3600"), unit("Day", "d", "86400"), unit("Week", "wk", "604800"), unit("Year (365 d)", "year (365 d)", "31536000"), unit("Month (30 d)", "month (30 d)", "2592000")],
  "Data Storage": [unit("Bit", "bit", "1"), unit("Byte", "byte", "8"), unit("Kilobyte (SI)", "KB", "8000"), unit("Megabyte (SI)", "MB", "8000000"), unit("Gigabyte (SI)", "GB", "8000000000"), unit("Terabyte (SI)", "TB", "8000000000000"), unit("Kibibyte", "KiB", "8192"), unit("Mebibyte", "MiB", "8388608"), unit("Gibibyte", "GiB", "8589934592"), unit("Tebibyte", "TiB", "8796093022208")],
  Pressure: [unit("Pascal", "Pa", "1"), unit("Kilopascal", "kPa", "1000"), unit("Bar", "bar", "100000"), unit("Standard atmosphere", "atm", "101325"), unit("Pound per square inch", "psi", "6894.757293168", "Imperial"), unit("Millimeter of mercury", "mmHg", "133.322387415", "Other"), unit("Torr", "torr", "101325/760", "Other")],
  Energy: [unit("Joule", "J", "1"), unit("Kilojoule", "kJ", "1000"), unit("Thermochemical calorie", "cal", "4.184"), unit("Kilocalorie", "kcal", "4184"), unit("Watt-hour", "Wh", "3600"), unit("Kilowatt-hour", "kWh", "3600000"), unit("BTU (IT)", "BTU", "1055.05585262", "Imperial"), unit("Electronvolt", "eV", "0.0000000000000000001602176634", "Other")],
  Power: [unit("Watt", "W", "1"), unit("Kilowatt", "kW", "1000"), unit("Megawatt", "MW", "1000000"), unit("Horsepower (mechanical)", "hp", "745.69987158227", "Imperial"), unit("Horsepower (metric)", "PS", "735.49875", "Metric")],
  Angle: [unit("Radian", "rad", "1"), unit("Degree", "°", "PI/180", "Other"), unit("Gradian", "gon", "PI/200", "Other")],
  "Fuel Consumption": [unit("Kilometer per liter", "km/L", "1"), unit("Liter per 100 kilometers", "L/100km", "INVERSE"), unit("Miles per US gallon", "mpg (US)", "1.609344/3.785411784", "US")],
  Frequency: [unit("Hertz", "Hz", "1"), unit("Kilohertz", "kHz", "1000"), unit("Megahertz", "MHz", "1000000"), unit("Gigahertz", "GHz", "1000000000"), unit("Revolutions per minute", "rpm", "1/60", "Other")],
  Force: [unit("Newton", "N", "1"), unit("Kilonewton", "kN", "1000"), unit("Dyne", "dyn", "0.00001", "Other"), unit("Kilogram-force", "kgf", "9.80665", "Other"), unit("Pound-force", "lbf", "4.4482216152605", "Imperial")],
  Torque: [unit("Newton meter", "N·m", "1"), unit("Newton centimeter", "N·cm", "0.01"), unit("Pound-force foot", "lbf·ft", "1.3558179483314", "Imperial"), unit("Pound-force inch", "lbf·in", "0.1129848290276", "Imperial"), unit("Kilogram-force meter", "kgf·m", "9.80665", "Other")],
  Density: [unit("Kilogram per cubic meter", "kg/m³", "1"), unit("Gram per cubic centimeter", "g/cm³", "1000"), unit("Gram per liter", "g/L", "1"), unit("Pound per cubic foot", "lb/ft³", "16.01846337396", "Imperial"), unit("Pound per cubic inch", "lb/in³", "27679.90471", "Imperial")],
  "Electric Current": [unit("Ampere", "A", "1"), unit("Milliampere", "mA", "0.001"), unit("Microampere", "µA", "0.000001"), unit("Nanoampere", "nA", "0.000000001"), unit("Kiloampere", "kA", "1000")],
  Voltage: [unit("Volt", "V", "1"), unit("Millivolt", "mV", "0.001"), unit("Microvolt", "µV", "0.000001"), unit("Kilovolt", "kV", "1000"), unit("Megavolt", "MV", "1000000")],
  Resistance: [unit("Ohm", "Ω", "1"), unit("Milliohm", "mΩ", "0.001"), unit("Kiloohm", "kΩ", "1000"), unit("Megaohm", "MΩ", "1000000")],
  "Cooking Measurements": [unit("Milliliter", "mL", "0.000001"), unit("Liter", "L", "0.001"), unit("US teaspoon", "US tsp", "0.00000492892159375", "US"), unit("US tablespoon", "US tbsp", "0.00001478676478125", "US"), unit("US fluid ounce", "US fl oz", "0.0000295735295625", "US"), unit("US cup", "US cup", "0.0002365882365", "US"), unit("US pint", "US pt", "0.000473176473", "US"), unit("US quart", "US qt", "0.000946352946", "US"), unit("US gallon", "US gal", "0.003785411784", "US")],
  "Shoe Size Conversion": [unit("US men", "US men", "CUSTOM", "US"), unit("US women", "US women", "CUSTOM", "US"), unit("UK", "UK", "CUSTOM", "Imperial"), unit("EU", "EU", "CUSTOM", "Other"), unit("Japan (cm)", "JP cm", "CUSTOM", "Other")],
  "Clothing Size Conversion": [unit("US women (approx.)", "US W", "CUSTOM", "US"), unit("UK women (approx.)", "UK W", "CUSTOM", "Imperial"), unit("EU women (approx.)", "EU W", "CUSTOM", "Other"), unit("US men (approx.)", "US M", "CUSTOM", "US"), unit("UK men (approx.)", "UK M", "CUSTOM", "Imperial"), unit("EU men (approx.)", "EU M", "CUSTOM", "Other")],
  "Number Systems": [unit("Binary", "base 2", "BASE:2", "Other"), unit("Octal", "base 8", "BASE:8", "Other"), unit("Decimal", "base 10", "BASE:10"), unit("Hexadecimal", "base 16", "BASE:16", "Other")],
};

const PI = new Decimal("3.141592653589793238462643383279502884197169399375105820974944592307816406286");
const DECIMAL = Decimal.clone({ precision: 60, rounding: Decimal.ROUND_HALF_UP, toExpNeg: -12, toExpPos: 16 });
const absoluteZeroKelvin = new DECIMAL(0);

function factorFor(category: UnitCategory, definition: UnitDef): Decimal {
  if (category === "Angle") {
    if (definition.factor === "PI/180") return PI.div(180);
    if (definition.factor === "PI/200") return PI.div(200);
  }
  if (category === "Speed" || category === "Pressure" || category === "Fuel Consumption" || category === "Frequency") {
    if (definition.factor.includes("/")) {
      const [numerator, denominator] = definition.factor.split("/");
      return new DECIMAL(numerator).div(denominator);
    }
  }
  return new DECIMAL(definition.factor);
}

export function normalizeUnitInput(raw: string): string {
  const trimmed = raw.trim().replace(/\s/g, "");
  if (!trimmed) return "";
  if (trimmed.includes(",") && trimmed.includes(".")) {
    return /^-?\d{1,3}(,\d{3})+(\.\d*)?(?:[eE][+-]?\d+)?$/.test(trimmed) ? trimmed.replace(/,/g, "") : "!invalid";
  }
  if (/^-?\d{1,3}(,\d{3})+(?:[eE][+-]?\d+)?$/.test(trimmed)) return trimmed.replace(/,/g, "");
  return trimmed.replace(",", ".");
}

export function validateUnitInput(raw: string, category?: UnitCategory, sourceShort?: string): string | null {
  const value = normalizeUnitInput(raw);
  if (!value) return null;
  if (category === "Number Systems") {
    const base = Number(sourceShort?.replace("base ", "") || 10);
    const digits = base === 16 ? /^[+-]?[0-9a-f]+$/i : base === 10 ? /^[+-]?\d+$/ : base === 8 ? /^[+-]?[0-7]+$/ : /^[+-]?[01]+$/;
    if (!digits.test(value)) return `Enter a valid base-${base} integer.`;
    try { parseRadixInteger(value, base); return null; } catch { return "Enter a valid integer."; }
  }
  if (value === "!invalid" || !/^-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value)) return "Enter a valid number.";
  const parsed = new DECIMAL(value);
  if (!parsed.isFinite()) return "Enter a valid number.";
  if (parsed.isNegative() && category && category !== "Temperature" && category !== "Angle") return "Negative values are not valid for this unit category.";
  return null;
}

export function convertUnitDecimal(raw: string, category: UnitCategory, fromShort: string, toShort: string): string {
  const normalized = normalizeUnitInput(raw);
  if (!normalized) return "";
  const inputError = validateUnitInput(raw, category, fromShort);
  if (inputError) throw new Error(inputError);
  if (category === "Number Systems") {
    const sourceBase = Number(fromShort.replace("base ", "")); const targetBase = Number(toShort.replace("base ", ""));
    return parseRadixInteger(normalized, sourceBase).toString(targetBase).toUpperCase();
  }
  const value = new DECIMAL(normalized);
  if (category === "Temperature") return convertTemperature(value, fromShort, toShort).toString();
  if (category === "Fuel Consumption") return convertFuelEconomy(value, fromShort, toShort).toString();
  if (category === "Shoe Size Conversion") return convertShoeSize(value, fromShort, toShort).toString();
  if (category === "Clothing Size Conversion") return convertClothingSize(value, fromShort, toShort).toString();
  if (fromShort === toShort) return value.toString();
  const units = EXTENDED_UNITS[category];
  const from = units.find((item) => item.short === fromShort);
  const to = units.find((item) => item.short === toShort);
  if (!from || !to) throw new Error("Choose valid units.");
  return value.mul(factorFor(category, from)).div(factorFor(category, to)).toString();
}

function convertShoeSize(value: Decimal, from: string, to: string): Decimal {
  const footCm = from === "US men" ? value.plus(22).mul("2.54").div(3) : from === "US women" ? value.plus("20.5").mul("2.54").div(3) : from === "UK" ? value.plus(23).mul("2.54").div(3) : from === "EU" ? value.div("1.5").minus(2) : value;
  return to === "US men" ? footCm.mul(3).div("2.54").minus(22) : to === "US women" ? footCm.mul(3).div("2.54").minus("20.5") : to === "UK" ? footCm.mul(3).div("2.54").minus(23) : to === "EU" ? footCm.plus(2).mul("1.5") : footCm;
}

function convertClothingSize(value: Decimal, from: string, to: string): Decimal {
  const isWomenFrom = from.endsWith("W"); const isWomenTo = to.endsWith("W");
  if (isWomenFrom !== isWomenTo) throw new Error("Choose sizes from the same clothing range.");
  const us = from === "US W" || from === "US M" ? value : from === "UK W" ? value.minus(4) : from === "UK M" ? value.minus(1) : from === "EU W" ? value.minus(32) : value.minus(33);
  return to === "US W" || to === "US M" ? us : to === "UK W" ? us.plus(4) : to === "UK M" ? us.plus(1) : to === "EU W" ? us.plus(32) : us.plus(33);
}

function convertTemperature(value: Decimal, from: string, to: string): Decimal {
  const toKelvin = from === "K" ? value : from === "°R" ? value.mul(5).div(9) : from === "°F" ? value.plus("459.67").mul(5).div(9) : value.plus("273.15");
  if (toKelvin.lt(absoluteZeroKelvin)) throw new Error("Below absolute zero is not possible.");
  if (to === "K") return toKelvin;
  if (to === "°R") return toKelvin.mul(9).div(5);
  if (to === "°F") return toKelvin.mul(9).div(5).minus("459.67");
  return toKelvin.minus("273.15");
}

function convertFuelEconomy(value: Decimal, from: string, to: string): Decimal {
  if (from === to) return value;
  const kmPerLiter = from === "L/100km" ? new DECIMAL(100).div(value) : from === "mpg (US)" ? value.mul("1.609344").div("3.785411784") : value;
  if (kmPerLiter.isZero() || !kmPerLiter.isFinite()) throw new Error("Fuel economy cannot be zero.");
  if (to === "L/100km") return new DECIMAL(100).div(kmPerLiter);
  if (to === "mpg (US)") return kmPerLiter.mul("3.785411784").div("1.609344");
  return kmPerLiter;
}

function parseRadixInteger(value: string, base: number): bigint {
  const negative = value.startsWith("-"); const digits = value.replace(/^[+-]/, "").toLowerCase();
  const parsed = [...digits].reduce((total, digit) => {
    const number = parseInt(digit, 36);
    return total * BigInt(base) + BigInt(number);
  }, 0n);
  return negative ? -parsed : parsed;
}

export function formatUnitValue(value: string, precision: "auto" | number = "auto", thousands = true): string {
  if (!value) return "";
  const decimal = new DECIMAL(value);
  const digits = precision === "auto" ? 10 : Math.max(1, Math.min(60, precision));
  const rounded = decimal.toSignificantDigits(digits, DECIMAL.ROUND_HALF_UP);
  const useScientific = !rounded.isZero() && (rounded.abs().gte("1e15") || rounded.abs().lt("1e-6"));
  if (useScientific) return rounded.toExponential(digits - 1).replace(/(?:\.0+|(?:(\.\d*?)0+))e/, "$1e").replace("e+", "e");
  const fixed = rounded.toFixed();
  const [whole, fraction] = fixed.split(".");
  const grouped = thousands ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : whole;
  return fraction ? `${grouped}.${fraction.replace(/0+$/, "")}` : grouped;
}

export function convertUnitValue(value: number, category: UnitCategory, fromShort: string, toShort: string): number {
  if (!Number.isFinite(value)) return NaN;
  try { return Number(convertUnitDecimal(String(value), category, fromShort, toShort)); } catch { return NaN; }
}
