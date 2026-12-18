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
import { factorial, gcd, lcm } from "@/utils/math";
import { calculateStatistics, convertBase } from "@/utils/specialized";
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
      const a = Math.trunc(Number(v.a) || 0);
      const b = Math.trunc(Number(v.b) || 0);
      if (a === 0 && b === 0) return { label: "RESULT", value: "0" };
      const h = gcd(a, b);
      const l = lcm(a, b);
      return {
        label: "HCF (GCD)",
        value: String(h),
        metrics: [
          { label: "LCM", value: String(l) },
          { label: "Product", value: String(a * b) },
        ],
      };
    },
  },
  {
    id: "proportion",
    category: "Mathematics",
    title: "Proportion Solver (a:b = c:x)",
    subtitle: "Solve missing term x in a/b = c/x",
    fields: [
      { key: "a", label: "a", defaultVal: "4" },
      { key: "b", label: "b", defaultVal: "10" },
      { key: "c", label: "c", defaultVal: "6" },
    ],
    compute: (v) => {
      const a = Number(v.a) || 0;
      const b = Number(v.b) || 0;
      const c = Number(v.c) || 0;
      const x = a !== 0 ? (b * c) / a : NaN;
      return {
        label: "MISSING TERM (x)",
        value: Number.isFinite(x)
          ? Number(x.toFixed(4)).toString()
          : "Undefined",
        subtitle: `${a} : ${b} = ${c} : ${Number.isFinite(x) ? Number(x.toFixed(4)) : "?"}`,
      };
    },
  },
  {
    id: "math-solver-link",
    category: "Mathematics",
    title: "Fraction, Ratio & Equation Solver",
    subtitle: "Step-by-step solver & simplification",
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
      const r = Math.max(0, Number(v.r) || 0);
      const w = Math.max(0, Number(v.w) || 0);
      const n = Math.max(3, Math.trunc(Number(v.n) || 6));
      const circleArea = Math.PI * r * r;
      const rectArea = r * w;
      const polyArea = (n * r * r) / (4 * Math.tan(Math.PI / n));
      return {
        label: "CIRCLE AREA",
        value: circleArea.toFixed(2),
        subtitle: `Circumference: ${(2 * Math.PI * r).toFixed(2)}`,
        metrics: [
          { label: "Rect Area", value: rectArea.toFixed(2) },
          { label: `${n}-gon Area`, value: polyArea.toFixed(2) },
        ],
      };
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
      const a = Math.max(0, Number(v.a) || 0);
      const b = Math.max(0, Number(v.b) || 0);
      const c = Math.hypot(a, b);
      return {
        label: "HYPOTENUSE (c)",
        value: c.toFixed(4),
        metrics: [
          { label: "Area", value: ((a * b) / 2).toFixed(2) },
          { label: "Perimeter", value: (a + b + c).toFixed(2) },
        ],
      };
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
      const r = Math.max(0, Number(v.r) || 0);
      const h = Math.max(0, Number(v.h) || 0);
      const sphereVol = (4 / 3) * Math.PI * r ** 3;
      const cylVol = Math.PI * r * r * h;
      const cubeVol = r ** 3;
      return {
        label: "CYLINDER VOLUME",
        value: cylVol.toFixed(2),
        subtitle: `Cylinder Surface Area: ${(2 * Math.PI * r * (r + h)).toFixed(2)}`,
        metrics: [
          { label: "Sphere Vol", value: sphereVol.toFixed(2) },
          { label: "Cube Vol", value: cubeVol.toFixed(2) },
        ],
      };
    },
  },

  // Education
  {
    id: "gpa-cgpa",
    category: "Education",
    title: "GPA / CGPA & Marks Calculator",
    subtitle: "Percentage, grade & 10-point CGPA estimate",
    fields: [
      { key: "obtained", label: "Marks Obtained", defaultVal: "435" },
      { key: "total", label: "Maximum Marks", defaultVal: "500" },
      { key: "attended", label: "Classes Attended", defaultVal: "42" },
      { key: "held", label: "Total Classes Held", defaultVal: "50" },
    ],
    compute: (v) => {
      const obt = Math.max(0, Number(v.obtained) || 0);
      const tot = Math.max(1, Number(v.total) || 100);
      const pct = (obt / tot) * 100;
      const cgpa10 = pct / 9.5;
      const gpa4 = (pct / 100) * 4;
      const grade =
        pct >= 90
          ? "A+"
          : pct >= 80
            ? "A"
            : pct >= 70
              ? "B"
              : pct >= 60
                ? "C"
                : pct >= 50
                  ? "D"
                  : "F";
      const att =
        ((Number(v.attended) || 0) / Math.max(1, Number(v.held) || 1)) * 100;
      return {
        label: "PERCENTAGE & GRADE",
        value: `${pct.toFixed(2)}% (${grade})`,
        metrics: [
          { label: "CGPA (10)", value: Math.min(10, cgpa10).toFixed(2) },
          { label: "GPA (4.0)", value: Math.min(4, gpa4).toFixed(2) },
          { label: "Attendance", value: `${att.toFixed(1)}%` },
        ],
      };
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
  {
    id: "date-diff",
    category: "Date & Time",
    title: "Date Difference & Add/Subtract",
    subtitle: "Days between dates & offset calculator",
    fields: [
      { key: "d1", label: "Start Date (YYYY-MM-DD)", defaultVal: "2026-01-01" },
      { key: "d2", label: "End Date (YYYY-MM-DD)", defaultVal: "2026-12-31" },
      { key: "offset", label: "Add Days to Start", defaultVal: "45" },
    ],
    compute: (v) => {
      const t1 = Date.parse(v.d1);
      const t2 = Date.parse(v.d2);
      if (Number.isNaN(t1) || Number.isNaN(t2)) {
        return { label: "DAYS BETWEEN", value: "Invalid date" };
      }
      const diffDays = Math.round(Math.abs(t2 - t1) / 86400000);
      const offsetDate = new Date(t1 + (Number(v.offset) || 0) * 86400000)
        .toISOString()
        .slice(0, 10);
      return {
        label: "DAYS BETWEEN DATES",
        value: `${diffDays} days`,
        subtitle: `Start + ${v.offset || 0} days = ${offsetDate}`,
        metrics: [
          { label: "Weeks", value: (diffDays / 7).toFixed(1) },
          { label: "Hours", value: String(diffDays * 24) },
        ],
      };
    },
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
    subtitle: "Daily calorie & hydration estimates",
    disclaimer: "Health metrics are general estimates, not medical advice.",
    fields: [
      { key: "weight", label: "Weight (kg)", defaultVal: "70" },
      { key: "height", label: "Height (cm)", defaultVal: "175" },
      { key: "age", label: "Age (years)", defaultVal: "26" },
      {
        key: "activity",
        label: "Activity Factor (1.2–1.9)",
        defaultVal: "1.55",
      },
    ],
    compute: (v) => {
      const w = Math.max(1, Number(v.weight) || 70);
      const h = Math.max(1, Number(v.height) || 175);
      const a = Math.max(1, Number(v.age) || 26);
      const act = Math.max(1.1, Number(v.activity) || 1.55);
      const bmr = 10 * w + 6.25 * h - 5 * a + 5; // Mifflin-St Jeor
      const tdee = bmr * act;
      const waterL = w * 0.033;
      const bmi = w / Math.pow(h / 100, 2);
      const bodyFatEst = 1.2 * bmi + 0.23 * a - 16.2;
      return {
        label: "ESTIMATED TDEE (CALORIES/DAY)",
        value: `${Math.round(tdee)} kcal`,
        subtitle: "Estimate only — not medical advice.",
        metrics: [
          { label: "BMR", value: `${Math.round(bmr)} kcal` },
          { label: "Water", value: `${waterL.toFixed(1)} L` },
          {
            label: "Body Fat*",
            value: `${Math.max(3, bodyFatEst).toFixed(1)}%`,
          },
        ],
      };
    },
  },

  // Travel
  {
    id: "fuel-trip",
    category: "Travel",
    title: "Fuel Cost, Mileage & Trip Budget",
    subtitle: "Fuel needed, cost per km & total trip cost",
    fields: [
      { key: "dist", label: "Distance (km)", defaultVal: "320" },
      { key: "mileage", label: "Mileage (km/L)", defaultVal: "18" },
      { key: "price", label: "Fuel Price (₹/L)", defaultVal: "105" },
      { key: "extra", label: "Tolls / Other (₹)", defaultVal: "400" },
    ],
    compute: (v) => {
      const d = Math.max(0, Number(v.dist) || 0);
      const m = Math.max(0.1, Number(v.mileage) || 1);
      const p = Math.max(0, Number(v.price) || 0);
      const extra = Math.max(0, Number(v.extra) || 0);
      const liters = d / m;
      const fuelCost = liters * p;
      const total = fuelCost + extra;
      return {
        label: "TOTAL TRIP BUDGET",
        value: `₹${total.toFixed(0)}`,
        metrics: [
          { label: "Fuel Needed", value: `${liters.toFixed(1)} L` },
          { label: "Fuel Cost", value: `₹${fuelCost.toFixed(0)}` },
          {
            label: "Cost/km",
            value: d > 0 ? `₹${(total / d).toFixed(2)}` : "₹0",
          },
        ],
      };
    },
  },

  // Construction
  {
    id: "construction-est",
    category: "Construction",
    title: "Room Area, Tiles, Paint & Concrete",
    subtitle: "Estimate tiles, paint liters & concrete volume",
    fields: [
      { key: "len", label: "Length (ft)", defaultVal: "15" },
      { key: "wid", label: "Width (ft)", defaultVal: "12" },
      { key: "tileArea", label: "Single Tile Area (sq ft)", defaultVal: "4" },
      { key: "depth", label: "Slab Depth (ft)", defaultVal: "0.5" },
    ],
    compute: (v) => {
      const l = Math.max(0, Number(v.len) || 0);
      const w = Math.max(0, Number(v.wid) || 0);
      const ta = Math.max(0.1, Number(v.tileArea) || 4);
      const d = Math.max(0, Number(v.depth) || 0.5);
      const area = l * w;
      const tiles = Math.ceil((area / ta) * 1.1); // +10% wastage
      const paintL = area / 100; // ~100 sq ft per liter
      const concreteCuFt = area * d;
      return {
        label: "ROOM / FLOOR AREA",
        value: `${area.toFixed(1)} sq ft`,
        subtitle: "Tile count includes 10% wastage allowance.",
        metrics: [
          { label: "Tiles Est.", value: `${tiles}` },
          { label: "Paint Est.", value: `${paintL.toFixed(1)} L` },
          { label: "Concrete", value: `${concreteCuFt.toFixed(1)} ft³` },
        ],
      };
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
      const i = Number(v.i) || 0;
      const r = Number(v.r) || 0;
      const volts = i * r;
      const watts = volts * i;
      return {
        label: "VOLTAGE (V = I × R)",
        value: `${volts.toFixed(3)} V`,
        metrics: [
          { label: "Power (P)", value: `${watts.toFixed(2)} W` },
          { label: "kW", value: `${(watts / 1000).toFixed(4)} kW` },
        ],
      };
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
      const nums = v.data
        .split(/[,\s]+/)
        .map((x) => Number(x.trim()))
        .filter((x) => v.data.trim() !== "" && Number.isFinite(x));
      const st = calculateStatistics(nums);
      const n = Math.max(0, Math.trunc(Number(v.n) || 0));
      const r = Math.max(0, Math.trunc(Number(v.r) || 0));
      let nCr = "N/A";
      if (n >= r && n <= 170) {
        nCr = String(
          Math.round(factorial(n) / (factorial(r) * factorial(n - r))),
        );
      }
      if (!st) return { label: "STATISTICS", value: "Enter valid numbers" };
      return {
        label: "MEAN (AVERAGE)",
        value: st.mean.toFixed(3),
        subtitle: `Median: ${st.median} · Mode: ${st.mode}`,
        metrics: [
          { label: "Std Dev", value: st.stdDev.toFixed(3) },
          { label: "Variance", value: st.variance.toFixed(3) },
          { label: "nCr", value: nCr },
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
      const bNum = Number(v.base);
      const base: 2 | 8 | 10 | 16 =
        bNum === 2 || bNum === 8 || bNum === 16 ? bNum : 10;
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
              activeTool.id === "date-diff" ||
              activeTool.id === "prog-base"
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
