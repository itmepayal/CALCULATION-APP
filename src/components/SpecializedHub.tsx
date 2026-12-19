import { AuroraHeaderBg } from "@/components/AuroraHeaderBg";
import {
  CategoryChipRow,
  CompactToolRow,
  ScreenHeader,
  ThemedInputField,
  ThemedResultCard,
} from "@/components/ui/CalcUI";
import { EmptyState, SearchField } from "@/components/ui/Primitives";
import { ScreenId, Spacing } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import { euclideanGcdSteps, lcmBigInt } from "@/utils/math";
import { calculateCombination, calculateStatistics, convertBase } from "@/utils/specialized";
import { circleArea, circleCircumference, regularPolygonAreaFromSide } from "@/utils/geometry";
import { pythagoreanHypotenuse, triangleAreaFromBaseHeight, trianglePerimeter } from "@/utils/triangle";
import { cubeMeasures, cylinderMeasures, sphereMeasures } from "@/utils/solidGeometry";
import { attendancePercentage, calculateMarksPercentage, EXAMPLE_PERCENTAGE_SCALE, gradeForPercentage } from "@/utils/academics";
import {
  calculateMifflinStJeorBmr,
  calculateTdee,
  estimateDeurenbergBodyFatPercent,
  estimateDrinkingWaterMl,
  millilitersToLiters,
  weightToKg,
} from "@/utils/healthCalculations";
import { calculateFuelTrip } from "@/utils/automotiveCalculations";
import { calculateOhmsLaw, calculateRoomArea, estimateTiles } from "@/utils/roomElectrical";
import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

type HubCategory =
  | "All"
  | "Mathematics"
  | "Geometry"
  | "Education"
  | "Date & Time"
  | "Health"
  | "Travel"
  | "Construction"
  | "Engineering"
  | "Statistics"
  | "Programming";

interface HubToolDef {
  id: string;
  category: Exclude<HubCategory, "All">;
  title: string;
  subtitle: string;
  navigateTo?: ScreenId;
  fields?: {
    key: string;
    label: string;
    defaultVal: string;
    placeholder?: string;
  }[];
  disclaimer?: string;
  compute?: (vals: Record<string, string>) => {
    label: string;
    value: string;
    subtitle?: string;
    metrics?: { label: string; value: string }[];
  };
}

const HUB_TOOLS: HubToolDef[] = [
  // Mathematics
  {
    id: "hcf-lcm",
    category: "Mathematics",
    title: "HCF & LCM Calculator",
    subtitle: "Greatest common divisor & least common multiple",
    fields: [
      { key: "a", label: "First Integer", defaultVal: "24" },
      { key: "b", label: "Second Integer", defaultVal: "36" },
    ],
    compute: (v) => {
      const parseInteger = (raw: string) => {
        const value = raw.trim();
        if (value.length > 128 || !/^[+-]?\d+$/.test(value)) throw new Error();
        return BigInt(value);
      };
      let a: bigint;
      let b: bigint;
      try {
        a = parseInteger(v.a);
        b = parseInteger(v.b);
      } catch {
        return { label: "HCF / LCM", value: "Enter whole integers only" };
      }
      const { gcd: h, steps: euclidean } = euclideanGcdSteps(a, b);
      const l = lcmBigInt(a, b);
      return {
        label: "HCF (GCD)",
        value: h.toString(),
        subtitle: `${euclidean.join("\n")}${euclidean.length ? "\n" : ""}HCF = ${h}\nLCM = ${h === 0n ? "0" : `(${a} / ${h}) × ${b} = ${l}`}`,
        metrics: [
          { label: "LCM", value: l.toString() },
          { label: "Product", value: (a * b).toString() },
        ],
      };
    },
  },
  {
    id: "math-solver-link",
    category: "Mathematics",
    title: "Equation & Polynomial Solver",
    subtitle: "Step-by-step equations and polynomial simplification",
    navigateTo: "MathSolver",
  },
  {
    id: "pct-link",
    category: "Mathematics",
    title: "Percentage Calculator",
    subtitle: "Quick percentage calculations",
    navigateTo: "PercentageTip",
  },

  // Geometry
  {
    id: "circle-rect-tri",
    category: "Geometry",
    title: "Circle & Polygon Area / Perimeter",
    subtitle: "Circle, square, rectangle & regular polygon",
    fields: [
      { key: "r", label: "Radius / Side Length", defaultVal: "7" },
      { key: "w", label: "Width (for Rectangle)", defaultVal: "10" },
      { key: "n", label: "Polygon Sides (n ≥ 3)", defaultVal: "6" },
    ],
    compute: (v) => {
      const parseDimension = (raw: string | undefined, label: string) => {
        const input = raw?.trim() ?? "";
        if (!input || !/^[+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(input)) {
          throw new Error(`${label}: enter a valid non-negative number`);
        }
        const value = Number(input);
        if (!Number.isFinite(value)) throw new Error(`${label}: value is outside the supported range`);
        return value;
      };
      try {
        const radius = parseDimension(v.r, "Radius / side length");
        const width = parseDimension(v.w, "Rectangle width");
        const sideText = (v.n ?? "").trim();
        if (!/^\+?\d+$/.test(sideText)) throw new Error("Polygon sides must be a whole number of at least 3");
        const sides = Number(sideText);
        const area = circleArea(radius);
        const perimeter = circleCircumference(radius);
        const rectArea = radius * width;
        if (!Number.isFinite(rectArea)) throw new Error("Rectangle area is outside the supported numeric range");
        const polyArea = regularPolygonAreaFromSide(sides, radius);
      return {
        label: "CIRCLE AREA",
        value: area.toFixed(2),
        subtitle: `Circumference: ${perimeter.toFixed(2)}`,
        metrics: [
          { label: "Rect Area", value: rectArea.toFixed(2) },
          { label: `${sides}-gon Area`, value: polyArea.toFixed(2) },
        ],
      };
      } catch (error) {
        return { label: "CIRCLE & POLYGON AREA", value: error instanceof Error ? error.message : "Check the entered values" };
      }
    },
  },
  {
    id: "pythagoras-tri",
    category: "Geometry",
    title: "Triangle & Pythagorean Theorem",
    subtitle: "Hypotenuse c = √(a² + b²) and area",
    fields: [
      { key: "a", label: "Base (a)", defaultVal: "3" },
      { key: "b", label: "Height (b)", defaultVal: "4" },
    ],
    compute: (v) => {
      const parseLeg = (raw: string | undefined, label: string) => {
        const input = raw?.trim() ?? "";
        if (!input || !/^[+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(input)) {
          throw new Error(`${label} must be a valid positive number`);
        }
        const value = Number(input);
        if (!Number.isFinite(value) || value <= 0) throw new Error(`${label} must be a finite, positive number`);
        return value;
      };
      try {
        const a = parseLeg(v.a, "Base");
        const b = parseLeg(v.b, "Height");
        const c = pythagoreanHypotenuse(a, b);
        const area = triangleAreaFromBaseHeight(a, b);
        const perimeter = trianglePerimeter(a, b, c);
      return {
        label: "HYPOTENUSE (c)",
        value: c.toFixed(4),
        metrics: [
          { label: "Area", value: area.toFixed(2) },
          { label: "Perimeter", value: perimeter.toFixed(2) },
        ],
      };
      } catch (error) {
        return { label: "TRIANGLE & PYTHAGOREAN", value: error instanceof Error ? error.message : "Check the entered values" };
      }
    },
  },
  {
    id: "volume-surface",
    category: "Geometry",
    title: "3D Volume & Surface Area",
    subtitle: "Sphere, cylinder & cube metrics",
    fields: [
      { key: "r", label: "Radius / Cube Side (r)", defaultVal: "5" },
      { key: "h", label: "Cylinder Height (h)", defaultVal: "10" },
    ],
    compute: (v) => {
      const parsePositive = (raw: string | undefined, label: string) => {
        const input = raw?.trim() ?? "";
        if (!input || !/^[+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(input)) {
          throw new Error(`${label} must be a valid positive number`);
        }
        const value = Number(input);
        if (!Number.isFinite(value) || value <= 0) throw new Error(`${label} must be a finite, positive number`);
        return value;
      };
      try {
        const radiusOrSide = parsePositive(v.r, "Radius / cube side");
        const height = parsePositive(v.h, "Cylinder height");
        const sphere = sphereMeasures(radiusOrSide);
        const cylinder = cylinderMeasures(radiusOrSide, height);
        const cube = cubeMeasures(radiusOrSide);
      return {
        label: "CYLINDER VOLUME",
        value: cylinder.volume.toFixed(2),
        subtitle: `Cylinder curved surface area: ${cylinder.curvedSurfaceArea.toFixed(2)} · Total surface area: ${cylinder.totalSurfaceArea.toFixed(2)}`,
        metrics: [
          { label: "Sphere volume", value: sphere.volume.toFixed(2) },
          { label: "Sphere surface area", value: sphere.surfaceArea.toFixed(2) },
          { label: "Cube volume", value: cube.volume.toFixed(2) },
          { label: "Cube total surface area", value: cube.surfaceArea.toFixed(2) },
        ],
      };
      } catch (error) {
        return { label: "3D GEOMETRY", value: error instanceof Error ? error.message : "Check the entered values" };
      }
    },
  },

  // Education
  {
    id: "gpa-cgpa",
    category: "Education",
    title: "GPA / CGPA & Marks Calculator",
    subtitle: "Marks percentage, example grade & clearly labeled GPA estimates",
    fields: [
      { key: "obtained", label: "Marks Obtained", defaultVal: "435" },
      { key: "total", label: "Maximum Marks", defaultVal: "500" },
      { key: "attended", label: "Classes Attended", defaultVal: "42" },
      { key: "held", label: "Total Classes Held", defaultVal: "50" },
    ],
    compute: (v) => {
      const parseNumber = (raw: string | undefined, label: string) => {
        const input = raw?.trim() ?? "";
        if (!input || !/^[+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(input)) {
          throw new Error(`${label} must be a valid non-negative number`);
        }
        const value = Number(input);
        if (!Number.isFinite(value)) throw new Error(`${label} is outside the supported numeric range`);
        return value;
      };
      try {
        const obtained = parseNumber(v.obtained, "Obtained marks");
        const maximum = parseNumber(v.total, "Maximum marks");
        const attended = parseNumber(v.attended, "Classes attended");
        const held = parseNumber(v.held, "Classes held");
        const pct = calculateMarksPercentage(obtained, maximum);
        const grade = gradeForPercentage(pct, EXAMPLE_PERCENTAGE_SCALE).grade;
        const att = attendancePercentage(attended, held);
        const cgpaEstimate = pct / 9.5;
        const gpaEstimate = (pct / 100) * 4;
      return {
        label: "PERCENTAGE & GRADE",
        value: `${pct.toFixed(2)}% (${grade})`,
        subtitle: "Grade uses an example 50/60/70/80/90% scale. GPA conversions are unofficial estimates; use your institution's policy.",
        metrics: [
          { label: "Approx CGPA (percentage ÷ 9.5; unofficial)", value: cgpaEstimate.toFixed(2) },
          { label: "Linear GPA estimate (4.0; unofficial)", value: gpaEstimate.toFixed(2) },
          { label: "Attendance", value: `${att.toFixed(1)}%` },
        ],
      };
      } catch (error) {
        return { label: "MARKS, GRADE & ATTENDANCE", value: error instanceof Error ? error.message : "Check the entered values" };
      }
    },
  },

  // Date & Time
  {
    id: "age-link",
    category: "Date & Time",
    title: "Age Calculator",
    subtitle: "Exact years, months & days",
    navigateTo: "Age",
  },

  // Health
  {
    id: "bmi-link",
    category: "Health",
    title: "BMI Calculator",
    subtitle: "Body mass index & category",
    navigateTo: "BMI",
  },
  {
    id: "bmr-tdee",
    category: "Health",
    title: "BMR, TDEE, Water & Body Fat Estimate",
    subtitle: "Estimated energy needs, drinking-water heuristic & body-fat estimate",
    disclaimer: "Estimates only, not medical advice or clinical measurements. Water heuristic is not for children; consult a professional for pregnancy, kidney or heart disease, fluid restrictions, or other health conditions.",
    fields: [
      { key: "weight", label: "Weight", defaultVal: "70" },
      { key: "weightUnit", label: "Weight unit (kg or lb)", defaultVal: "kg" },
      { key: "height", label: "Height (cm)", defaultVal: "175" },
      { key: "age", label: "Age (years; adults 18–100)", defaultVal: "26" },
      { key: "sex", label: "Biological sex for equation (male/female)", defaultVal: "" },
      {
        key: "activity",
        label: "Activity multiplier (1.2, 1.375, 1.55, 1.725, 1.9)",
        defaultVal: "1.55",
      },
    ],
    compute: (v) => {
      const parsePositive = (raw: string | undefined, label: string) => {
        const input = raw?.trim() ?? "";
        if (!input || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(input)) throw new Error(`${label} must be a valid positive number`);
        const number = Number(input);
        if (!Number.isFinite(number) || number <= 0) throw new Error(`${label} must be a finite positive number`);
        return number;
      };
      try {
        const unit = (v.weightUnit ?? "").trim().toLowerCase();
        if (unit !== "kg" && unit !== "lb") throw new Error("Weight unit must be kg or lb");
        const sexInput = (v.sex ?? "").trim().toLowerCase();
        if (sexInput !== "male" && sexInput !== "female") throw new Error("Select male or female for the equations");
        const weightKg = weightToKg(parsePositive(v.weight, "Weight"), unit);
        const heightCm = parsePositive(v.height, "Height");
        const age = parsePositive(v.age, "Age");
        const activity = parsePositive(v.activity, "Activity multiplier");
        const bmi = weightKg / (heightCm / 100) ** 2;
        const bmr = calculateMifflinStJeorBmr(sexInput, age, weightKg, heightCm);
        const tdee = calculateTdee(bmr, activity);
        const waterMl = estimateDrinkingWaterMl(weightKg);
        const bodyFat = estimateDeurenbergBodyFatPercent(bmi, age, sexInput);
        return {
          label: "ESTIMATED MAINTENANCE ENERGY (TDEE)",
          value: `${Math.round(tdee)} kcal/day`,
          subtitle: "TDEE estimates maintenance energy; it is not a personalized calorie target.",
          metrics: [
            { label: "Estimated BMR", value: `${Math.round(bmr)} kcal/day` },
            { label: "Rough drinking-water heuristic", value: `${Math.round(waterMl)} mL (${millilitersToLiters(waterMl).toFixed(2)} L)` },
            { label: "Deurenberg body-fat estimate", value: bodyFat === null ? "Outside equation range" : `${bodyFat.toFixed(1)}%` },
          ],
        };
      } catch (error) {
        return { label: "HEALTH ESTIMATES", value: error instanceof Error ? error.message : "Check the entered values" };
      }
    },
  },

  // Travel
  {
    id: "fuel-trip",
    category: "Travel",
    title: "Fuel Cost, Mileage & Trip Budget",
    subtitle: "Fuel use, one-way or round-trip budget, and cost sharing",
    fields: [
      { key: "dist", label: "One-way distance (km)", defaultVal: "320" },
      { key: "legs", label: "Trip legs (1 one-way, 2 round trip)", defaultVal: "1" },
      { key: "mileage", label: "Mileage (km/L)", defaultVal: "18" },
      { key: "price", label: "Fuel Price (₹/L)", defaultVal: "105" },
      { key: "tolls", label: "Tolls (₹; blank means 0)", defaultVal: "0" },
      { key: "parking", label: "Parking (₹; blank means 0)", defaultVal: "0" },
      { key: "other", label: "Other expenses (₹; blank means 0)", defaultVal: "0" },
      { key: "people", label: "People sharing cost (including driver)", defaultVal: "1" },
    ],
    compute: (v) => {
      const parse = (raw: string | undefined, label: string, blankAsZero = false) => {
        const input = raw?.trim() ?? "";
        if (!input && blankAsZero) return 0;
        if (!input || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(input)) throw new Error(`${label} must be a valid non-negative number`);
        const value = Number(input);
        if (!Number.isFinite(value)) throw new Error(`${label} must be finite`);
        return value;
      };
      try {
        const trip = calculateFuelTrip(
          parse(v.dist, "One-way distance"),
          parse(v.mileage, "Mileage"),
          parse(v.price, "Fuel price"),
          {
            tolls: parse(v.tolls, "Tolls", true),
            parking: parse(v.parking, "Parking", true),
            other: parse(v.other, "Other expenses", true),
          },
          parse(v.legs, "Trip legs"),
          parse(v.people, "People sharing costs"),
        );
        return {
          label: "TOTAL TRIP BUDGET",
          value: `₹${trip.totalTripCost.toFixed(2)}`,
          subtitle: `${trip.totalDistanceKm} km total · expenses are added once · cost split includes the driver`,
          metrics: [
            { label: "Fuel required", value: `${trip.fuelRequiredLiters.toFixed(2)} L` },
            { label: "Fuel cost", value: `₹${trip.fuelCost.toFixed(2)}` },
            { label: "Additional expenses", value: `₹${trip.additionalExpenses.toFixed(2)}` },
            { label: "Fuel cost / km", value: `₹${trip.fuelCostPerKm.toFixed(2)}` },
            { label: "Total trip cost / km", value: `₹${trip.totalCostPerKm.toFixed(2)}` },
            { label: "Cost per person", value: `₹${trip.costPerPerson.toFixed(2)}` },
          ],
        };
      } catch (error) {
        return { label: "TRIP FUEL COST", value: error instanceof Error ? error.message : "Check the entered values" };
      }
    },
  },

  // Construction
  {
    id: "construction-est",
    category: "Construction",
    title: "Room Area, Tiles, Paint & Concrete",
    subtitle: "Rectangular floor area, area-based tile count, paint & concrete estimates",
    fields: [
      { key: "len", label: "Length (ft)", defaultVal: "15" },
      { key: "wid", label: "Width (ft)", defaultVal: "12" },
      { key: "tileArea", label: "Single Tile Area (sq ft)", defaultVal: "4" },
      { key: "depth", label: "Slab Depth (ft)", defaultVal: "0.5" },
    ],
    compute: (v) => {
      const parsePositive = (raw: string | undefined, label: string) => {
        const input = raw?.trim() ?? "";
        if (!input || !/^[+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(input)) throw new Error(`${label} must be a valid positive number`);
        const number = Number(input);
        if (!Number.isFinite(number) || number <= 0) throw new Error(`${label} must be finite and greater than zero`);
        return number;
      };
      try {
        const length = parsePositive(v.len, "Room length");
        const width = parsePositive(v.wid, "Room width");
        const tileArea = parsePositive(v.tileArea, "Tile area");
        const depth = parsePositive(v.depth, "Slab depth");
        const area = calculateRoomArea(length, width);
        const tileEstimate = estimateTiles(area, tileArea);
        const paintLiters = area / 100; // Existing rough coverage estimate: 100 sq ft per liter.
        const concreteCuFt = area * depth;
        if (!Number.isFinite(paintLiters) || !Number.isFinite(concreteCuFt)) throw new Error("Room estimate exceeds the supported numeric range");
        return {
          label: "ROOM / FLOOR AREA",
          value: `${area.toFixed(2)} sq ft`,
          subtitle: "Tile estimate includes 10% area wastage; it does not model layout, cuts, grout, or orientation. Paint coverage is approximate.",
          metrics: [
            { label: "Adjusted tile area", value: `${tileEstimate.adjustedArea.toFixed(2)} sq ft` },
            { label: "Tiles Est.", value: `${tileEstimate.requiredTiles}` },
            { label: "Paint Est.", value: `${paintLiters.toFixed(2)} L` },
            { label: "Concrete", value: `${concreteCuFt.toFixed(2)} ft³` },
          ],
        };
      } catch (error) {
        return { label: "ROOM / TILE ESTIMATE", value: error instanceof Error ? error.message : "Check the entered values" };
      }
    },
  },

  // Engineering
  {
    id: "ohms-law",
    category: "Engineering",
    title: "Ohm's Law & Electrical Power",
    subtitle: "Voltage (V), Current (I), Resistance (R) & Power (P)",
    fields: [
      { key: "i", label: "Current I (Amps)", defaultVal: "2.5" },
      { key: "r", label: "Resistance R (Ohms)", defaultVal: "12" },
    ],
    compute: (v) => {
      const parse = (raw: string | undefined, label: string) => {
        const input = raw?.trim() ?? "";
        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(input)) throw new Error(`${label} must be a valid number`);
        const number = Number(input);
        if (!Number.isFinite(number)) throw new Error(`${label} must be finite`);
        return number;
      };
      try {
        const { voltage, powerWatts, powerKilowatts } = calculateOhmsLaw(parse(v.i, "Current"), parse(v.r, "Resistance"));
        return {
          label: "VOLTAGE (V = I × R)",
          value: `${voltage.toFixed(3)} V`,
          metrics: [
            { label: "Power (P = I²R)", value: `${powerWatts.toFixed(2)} W` },
            { label: "Power", value: `${powerKilowatts.toFixed(4)} kW` },
          ],
        };
      } catch (error) {
        return { label: "OHM'S LAW", value: error instanceof Error ? error.message : "Check the entered values" };
      }
    },
  },

  // Statistics
  {
    id: "stats-calc",
    category: "Statistics",
    title: "Mean, Median, Mode, Std Dev & Variance",
    subtitle: "Comma-separated dataset & combinatorics",
    fields: [
      {
        key: "data",
        label: "Numbers (comma separated)",
        defaultVal: "12, 15, 18, 18, 22, 30",
      },
      { key: "n", label: "n (for nCr / nPr)", defaultVal: "6" },
      { key: "r", label: "r (for nCr / nPr)", defaultVal: "2" },
    ],
    compute: (v) => {
      const rawData = (v.data ?? "").trim();
      if (!rawData || /(?:^,|,$|,\s*,)/.test(rawData)) return { label: "STATISTICS", value: "Enter a non-empty comma- or space-separated dataset" };
      const tokens = rawData.split(/[\s,]+/);
      if (tokens.some((token) => !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(token) || !Number.isFinite(Number(token)))) {
        return { label: "STATISTICS", value: "Dataset contains an invalid number" };
      }
      const st = calculateStatistics(tokens.map(Number));
      if (!st) return { label: "STATISTICS", value: "Enter valid numbers" };
      const nText = (v.n ?? "").trim();
      const rText = (v.r ?? "").trim();
      const n = /^\d+$/.test(nText) ? Number(nText) : Number.NaN;
      const r = /^\d+$/.test(rText) ? Number(rText) : Number.NaN;
      const combination = calculateCombination(n, r);
      return {
        label: "MEAN (AVERAGE)",
        value: st.mean.toFixed(3),
        subtitle: `Median: ${st.median} · Mode: ${st.mode}`,
        metrics: [
          { label: "Std Dev", value: st.stdDev.toFixed(3) },
          { label: "Variance", value: st.variance.toFixed(3) },
          { label: "nCr", value: combination === null ? "N/A" : combination.toString() },
        ],
      };
    },
  },

  // Programming
  {
    id: "prog-base",
    category: "Programming",
    title: "Number System & Base Converter",
    subtitle: "Binary, Octal, Decimal & Hexadecimal",
    fields: [
      { key: "val", label: "Value", defaultVal: "255" },
      { key: "base", label: "Input Base (2, 8, 10, 16)", defaultVal: "10" },
    ],
    compute: (v) => {
      const baseText = (v.base ?? "").trim();
      if (!/^(2|8|10|16)$/.test(baseText)) return { label: "BASE CONVERSION", value: "Choose base 2, 8, 10, or 16" };
      const base = Number(baseText) as 2 | 8 | 10 | 16;
      const res = convertBase(v.val, base);
      if (!res)
        return { label: "BASE CONVERSION", value: "Invalid input for base" };
      return {
        label: "HEXADECIMAL",
        value: `0x${res.hex}`,
        subtitle: `Binary: ${res.bin}`,
        metrics: [
          { label: "Decimal", value: res.dec },
          { label: "Octal", value: res.oct },
        ],
      };
    },
  },
];

const CATEGORIES: HubCategory[] = [
  "All",
  "Mathematics",
  "Geometry",
  "Education",
  "Date & Time",
  "Health",
  "Travel",
  "Construction",
  "Engineering",
  "Statistics",
  "Programming",
];

const CATEGORY_ICONS: Record<
  Exclude<HubCategory, "All">,
  keyof typeof Ionicons.glyphMap
> = {
  Mathematics: "calculator-outline",
  Geometry: "shapes-outline",
  Education: "school-outline",
  "Date & Time": "calendar-outline",
  Health: "heart-outline",
  Travel: "airplane-outline",
  Construction: "construct-outline",
  Engineering: "hardware-chip-outline",
  Statistics: "stats-chart-outline",
  Programming: "code-slash-outline",
};

export function SpecializedHubScreen({
  onNavigate,
}: {
  onNavigate: (s: ScreenId) => void;
}) {
  const { theme, triggerHaptic } = useAppTheme();
  const [category, setCategory] = useState<HubCategory>("All");
  const [query, setQuery] = useState("");
  const [activeTool, setActiveTool] = useState<HubToolDef | null>(null);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HUB_TOOLS.filter((t) => {
      if (category !== "All" && t.category !== category) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const openTool = (tool: HubToolDef) => {
    if (tool.navigateTo) {
      onNavigate(tool.navigateTo);
      return;
    }
    const init: Record<string, string> = {};
    tool.fields?.forEach((f) => {
      init[f.key] = f.defaultVal;
    });
    setFieldValues(init);
    setActiveTool(tool);
  };

  if (activeTool) {
    const out = activeTool.compute ? activeTool.compute(fieldValues) : null;
    return (
      <ScrollView
        style={styles.flex1}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title={activeTool.title}
          onBack={() => setActiveTool(null)}
        />
        {activeTool.fields?.map((f) => (
          <ThemedInputField
            key={f.key}
            label={f.label}
            value={fieldValues[f.key] ?? ""}
            onChangeText={(txt) =>
              setFieldValues((prev) => ({ ...prev, [f.key]: txt }))
            }
            keyboardType={
              activeTool.id === "stats-calc" ||
              activeTool.id === "prog-base" ||
              activeTool.id === "hcf-lcm"
                ? "default"
                : "decimal-pad"
            }
          />
        ))}
        {out && (
          <ThemedResultCard
            label={out.label}
            value={out.value}
            subtitle={out.subtitle ?? activeTool.disclaimer}
            metrics={out.metrics}
          />
        )}
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.flex1}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
    >
      <AuroraHeaderBg height={140} />
      <ScreenHeader title="Specialized Hub" onBack={() => onNavigate("Home")} />

      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder="Search calculators (Geometry, Ohm, Stats, GPA...)"
      />

      <CategoryChipRow
        categories={CATEGORIES}
        selected={category}
        onSelect={(cat) => {
          triggerHaptic("light");
          setCategory(cat);
        }}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon="search-outline"
          title="No matching calculators"
          message="Try another keyword or choose a different category."
        />
      ) : (
        <View style={styles.listWrap}>
          <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>
            {category === "All"
              ? `ALL SPECIALIZED (${filtered.length})`
              : `${category.toUpperCase()} (${filtered.length})`}
          </Text>
          {filtered.map((tool, index) => (
            <CompactToolRow
              key={tool.id}
              title={tool.title}
              subtitle={tool.subtitle}
              icon={CATEGORY_ICONS[tool.category]}
              badge={category === "All" ? tool.category : undefined}
              animationIndex={index}
              onPress={() => {
                triggerHaptic("light");
                openTool(tool);
              }}
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  listWrap: {
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
    letterSpacing: 0.7,
    marginTop: Spacing.xs,
    marginLeft: 2,
  },
});
