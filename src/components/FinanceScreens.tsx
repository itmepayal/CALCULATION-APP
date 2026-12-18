import React, { useMemo, useState } from "react";
import { AnimatedPressable as Pressable } from "@/components/ui/AnimatedPressable";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Rect } from "react-native-svg";
import { BorderWidth, Radius, ScreenId, Spacing } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import {
  ScreenHeader,
  ThemedInputField,
  ThemedResultCard,
  ThemedSegmentedControl,
} from "@/components/ui/CalcUI";
import {
  calculateBusiness,
  calculateGST,
  calculateInterest,
  calculateSIP,
  CompoundingFrequency,
} from "@/utils/finance";

interface Props {
  onNavigate: (s: ScreenId) => void;
}

const fmtCurrency = (v: number) =>
  `₹${v.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

/* -------------------------------------------------------------------------- */
/*                               GST CALCULATOR                               */
/* -------------------------------------------------------------------------- */

export function GSTCalculatorScreen({ onNavigate }: Props) {
  const { accent, accentText, theme } = useAppTheme();
  const [mode, setMode] = useState<"Exclusive" | "Inclusive">("Exclusive");
  const [amount, setAmount] = useState("10000");
  const [rate, setRate] = useState("18");

  const res = useMemo(
    () =>
      calculateGST(
        Number(amount) || 0,
        Number(rate) || 0,
        mode === "Exclusive" ? "exclusive" : "inclusive",
      ),
    [amount, mode, rate],
  );

  return (
    <ScrollView
      style={styles.flex1}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader title="GST Calculator" onBack={() => onNavigate("Home")} />
      <ThemedSegmentedControl
        options={["Exclusive", "Inclusive"] as const}
        value={mode}
        onChange={setMode}
      />

      <ThemedInputField
        label={mode === "Exclusive" ? "Original Amount" : "Total Amount (GST Included)"}
        value={amount}
        onChangeText={setAmount}
        prefix="₹"
      />

      <View style={styles.chipRow}>
        {["5", "12", "18", "28"].map((r) => {
          const active = rate === r;
          return (
            <Pressable
              key={r}
              onPress={() => setRate(r)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? accent : theme.card,
                  borderColor: active ? accent : theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: active ? accentText : theme.textSecondary },
                ]}
              >
                {r}%
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ThemedInputField
        label="Custom GST Rate"
        value={rate}
        onChangeText={setRate}
        suffix="%"
      />

      <ThemedResultCard
        label={mode === "Exclusive" ? "FINAL AMOUNT (WITH GST)" : "ORIGINAL AMOUNT (PRE-GST)"}
        value={fmtCurrency(
          mode === "Exclusive" ? res.finalAmount : res.originalAmount,
        )}
        subtitle={`Total GST (${rate || 0}%): ${fmtCurrency(res.gstAmount)}`}
        metrics={[
          { label: "CGST", value: fmtCurrency(res.cgst) },
          { label: "SGST", value: fmtCurrency(res.sgst) },
          { label: "IGST", value: fmtCurrency(res.igst) },
        ]}
      />
    </ScrollView>
  );
}

/* -------------------------------------------------------------------------- */
/*                               SIP CALCULATOR                               */
/* -------------------------------------------------------------------------- */

export function SIPCalculatorScreen({ onNavigate }: Props) {
  const { accent, theme } = useAppTheme();
  const [monthly, setMonthly] = useState("5000");
  const [rate, setRate] = useState("12");
  const [years, setYears] = useState("10");

  const res = useMemo(
    () =>
      calculateSIP(
        Number(monthly) || 0,
        Number(rate) || 0,
        Number(years) || 0,
      ),
    [monthly, rate, years],
  );

  const maxVal = res.maturityValue || 1;

  return (
    <ScrollView
      style={styles.flex1}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader title="SIP Calculator" onBack={() => onNavigate("Home")} />

      <ThemedInputField
        label="Monthly Investment"
        value={monthly}
        onChangeText={setMonthly}
        prefix="₹"
      />
      <View style={styles.row2}>
        <View style={styles.flex1}>
          <ThemedInputField
            label="Expected Return (p.a.)"
            value={rate}
            onChangeText={setRate}
            suffix="%"
          />
        </View>
        <View style={styles.flex1}>
          <ThemedInputField
            label="Duration"
            value={years}
            onChangeText={setYears}
            suffix="Yrs"
          />
        </View>
      </View>

      <ThemedResultCard
        label="ESTIMATED MATURITY VALUE"
        value={fmtCurrency(res.maturityValue)}
        subtitle="Projected estimate only — market returns are not guaranteed."
        metrics={[
          { label: "Invested", value: fmtCurrency(res.totalInvested) },
          { label: "Est. Growth", value: fmtCurrency(res.estimatedGain) },
        ]}
      />

      {res.yearly.length > 0 && (
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
            Estimated Growth Chart
          </Text>
          <Svg width="100%" height={110} viewBox="0 0 300 110">
            {res.yearly.slice(0, 15).map((row, idx, arr) => {
              const bw = Math.max(8, Math.floor(280 / arr.length) - 4);
              const x = 10 + idx * (bw + 4);
              const totalH = Math.max(4, (row.estimatedValue / maxVal) * 90);
              const invH = Math.max(2, (row.invested / maxVal) * 90);
              return (
                <React.Fragment key={row.year}>
                  <Rect
                    x={x}
                    y={100 - totalH}
                    width={bw}
                    height={totalH}
                    rx={3}
                    fill={accent}
                    opacity={0.9}
                  />
                  <Rect
                    x={x}
                    y={100 - invH}
                    width={bw}
                    height={invH}
                    rx={3}
                    fill={theme.textMuted}
                    opacity={0.55}
                  />
                </React.Fragment>
              );
            })}
          </Svg>

          <Text style={[styles.cardTitle, { color: theme.textPrimary, marginTop: 4 }]}>
            Year-wise Breakdown (Estimate)
          </Text>
          {res.yearly.map((row) => (
            <View
              key={row.year}
              style={[
                styles.tableRow,
                { borderTopColor: theme.borderSubtle },
              ]}
            >
              <Text style={[styles.tableCell, { color: theme.textSecondary }]}>
                Yr {row.year}
              </Text>
              <Text style={[styles.tableCell, { color: theme.textSecondary }]}>
                {fmtCurrency(row.invested)}
              </Text>
              <Text style={[styles.tableCellBold, { color: accent }]}>
                {fmtCurrency(row.estimatedValue)}
              </Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

/* -------------------------------------------------------------------------- */
/*                            BUSINESS CALCULATOR                             */
/* -------------------------------------------------------------------------- */

export function BusinessCalculatorScreen({ onNavigate }: Props) {
  const { theme } = useAppTheme();
  const [cost, setCost] = useState("500");
  const [sell, setSell] = useState("750");
  const [discount, setDiscount] = useState("10");
  const [tax, setTax] = useState("18");
  const [units, setUnits] = useState("20");
  const [fixedCost, setFixedCost] = useState("5000");

  const res = useMemo(
    () =>
      calculateBusiness({
        costPrice: Number(cost) || 0,
        sellingPrice: Number(sell) || 0,
        discountPct: Number(discount) || 0,
        taxPct: Number(tax) || 0,
        units: Number(units) || 1,
        fixedCost: Number(fixedCost) || 0,
      }),
    [cost, discount, fixedCost, sell, tax, units],
  );

  return (
    <ScrollView
      style={styles.flex1}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader
        title="Business Calculator"
        onBack={() => onNavigate("Home")}
      />

      <View style={styles.row2}>
        <View style={styles.flex1}>
          <ThemedInputField
            label="Cost Price"
            value={cost}
            onChangeText={setCost}
            prefix="₹"
          />
        </View>
        <View style={styles.flex1}>
          <ThemedInputField
            label="Selling Price"
            value={sell}
            onChangeText={setSell}
            prefix="₹"
          />
        </View>
      </View>

      <View style={styles.row2}>
        <View style={styles.flex1}>
          <ThemedInputField
            label="Discount"
            value={discount}
            onChangeText={setDiscount}
            suffix="%"
          />
        </View>
        <View style={styles.flex1}>
          <ThemedInputField
            label="Sales Tax"
            value={tax}
            onChangeText={setTax}
            suffix="%"
          />
        </View>
      </View>

      <View style={styles.row2}>
        <View style={styles.flex1}>
          <ThemedInputField label="Units" value={units} onChangeText={setUnits} />
        </View>
        <View style={styles.flex1}>
          <ThemedInputField
            label="Fixed Cost (Break-even)"
            value={fixedCost}
            onChangeText={setFixedCost}
            prefix="₹"
          />
        </View>
      </View>

      <ThemedResultCard
        label={res.isProfit ? "NET PROFIT" : "NET LOSS"}
        value={fmtCurrency(Math.abs(res.profitOrLoss))}
        subtitle={`Net Selling: ${fmtCurrency(res.finalSellingPrice)} · With Tax: ${fmtCurrency(res.totalWithTax)}`}
        metrics={[
          { label: "Margin", value: `${res.profitMarginPct.toFixed(1)}%` },
          { label: "Markup", value: `${res.markupPct.toFixed(1)}%` },
          {
            label: "Break-even",
            value:
              res.breakEvenUnits != null ? `${res.breakEvenUnits} u` : "N/A",
          },
        ]}
      />

      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
          Unit Breakdown
        </Text>
        <Text style={[styles.mutedLine, { color: theme.textSecondary }]}>
          Discount per unit: {fmtCurrency(res.discountAmount)}
        </Text>
        <Text style={[styles.mutedLine, { color: theme.textSecondary }]}>
          Sales tax per unit: {fmtCurrency(res.taxAmount)}
        </Text>
        <Text style={[styles.mutedLine, { color: theme.textSecondary }]}>
          Gross revenue ({units || 1} units):{" "}
          {fmtCurrency(res.finalSellingPrice * Math.max(1, Number(units) || 1))}
        </Text>
      </View>
    </ScrollView>
  );
}

/* -------------------------------------------------------------------------- */
/*                            INTEREST CALCULATOR                             */
/* -------------------------------------------------------------------------- */

export function InterestCalculatorScreen({ onNavigate }: Props) {
  const { accent, accentText, theme } = useAppTheme();
  const [type, setType] = useState<"Simple (SI)" | "Compound">("Compound");
  const [freq, setFreq] = useState<CompoundingFrequency>("quarterly");
  const [principal, setPrincipal] = useState("100000");
  const [rate, setRate] = useState("7.5");
  const [years, setYears] = useState("5");

  const res = useMemo(
    () =>
      calculateInterest(
        Number(principal) || 0,
        Number(rate) || 0,
        Number(years) || 0,
        type === "Simple (SI)" ? "simple" : "compound",
        freq,
      ),
    [freq, principal, rate, type, years],
  );

  return (
    <ScrollView
      style={styles.flex1}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader
        title="Interest & FD Calculator"
        onBack={() => onNavigate("Home")}
      />

      <ThemedSegmentedControl
        options={["Simple (SI)", "Compound"] as const}
        value={type}
        onChange={setType}
      />

      <ThemedInputField
        label="Principal Amount"
        value={principal}
        onChangeText={setPrincipal}
        prefix="₹"
      />

      <View style={styles.row2}>
        <View style={styles.flex1}>
          <ThemedInputField
            label="Annual Rate"
            value={rate}
            onChangeText={setRate}
            suffix="%"
          />
        </View>
        <View style={styles.flex1}>
          <ThemedInputField
            label="Duration"
            value={years}
            onChangeText={setYears}
            suffix="Yrs"
          />
        </View>
      </View>

      {type === "Compound" && (
        <View style={styles.chipRow}>
          {(["daily", "monthly", "quarterly", "yearly"] as const).map((f) => {
            const active = freq === f;
            return (
              <Pressable
                key={f}
                onPress={() => setFreq(f)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? accent : theme.card,
                    borderColor: active ? accent : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? accentText : theme.textSecondary },
                  ]}
                >
                  {f[0].toUpperCase() + f.slice(1)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <ThemedResultCard
        label="ESTIMATED MATURITY AMOUNT"
        value={fmtCurrency(res.maturityAmount)}
        metrics={[
          { label: "Principal", value: fmtCurrency(res.principal) },
          { label: "Total Interest", value: fmtCurrency(res.totalInterest) },
        ]}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: 14,
  },
  row2: { flexDirection: "row", gap: 10 },
  chipRow: { flexDirection: "row", gap: 8 },
  chip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignItems: "center",
  },
  chipText: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
  },
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: 8,
  },
  cardTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
  },
  tableRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderTopWidth: BorderWidth.hairline,
  },
  tableCell: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    flex: 1,
  },
  tableCellBold: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    textAlign: "right",
    flex: 1,
  },
  mutedLine: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
  },
});
