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
import { FormErrorMessage, InlineFeedback } from "@/components/ui/FeedbackHost";
import {
  calculateBusiness,
  calculateGST,
  calculateInterest,
  calculateSIP,
  CompoundingFrequency,
  convertInterestDurationToYears,
  formatInterestCurrency,
  InterestDurationUnit,
} from "@/utils/finance";
import { PrecisionMode } from "@/utils/math";
import { parseUserDecimal } from "@/utils/precision";

interface Props {
  onNavigate: (s: ScreenId) => void;
}

const fmtCurrency = (v: number, precision: PrecisionMode = "auto") => {
  const digits = precision === "auto" ? 2 : precision;
  return `₹${v.toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
};

/* -------------------------------------------------------------------------- */
/*                               GST CALCULATOR                               */
/* -------------------------------------------------------------------------- */

export function GSTCalculatorScreen({ onNavigate }: Props) {
  const { accent, accentText, theme, precision } = useAppTheme();
  const [mode, setMode] = useState<"Exclusive" | "Inclusive">("Exclusive");
  const [amount, setAmount] = useState("10000");
  const [rate, setRate] = useState("18");

  const calculation = useMemo(() => {
    try {
      return {
        result: calculateGST(
          parseUserDecimal(amount).toNumber(),
          parseUserDecimal(rate).toNumber(),
          mode === "Exclusive" ? "exclusive" : "inclusive",
        ),
        error: "",
      };
    } catch (error) {
      return {
        result: { originalAmount: 0, gstAmount: 0, finalAmount: 0, cgst: 0, sgst: 0, igst: 0 },
        error: error instanceof Error ? error.message : "Enter valid GST values.",
      };
    }
  }, [amount, mode, rate]);
  const { result: res, error } = calculation;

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

      {error ? <FormErrorMessage message={error} /> : null}

      <ThemedResultCard
        label={mode === "Exclusive" ? "FINAL AMOUNT (WITH GST)" : "ORIGINAL AMOUNT (PRE-GST)"}
        value={fmtCurrency(
          mode === "Exclusive" ? res.finalAmount : res.originalAmount,
          precision,
        )}
        subtitle={`Total GST (${rate || 0}%): ${fmtCurrency(res.gstAmount, precision)}`}
        metrics={[
          { label: "CGST", value: fmtCurrency(res.cgst, precision) },
          { label: "SGST", value: fmtCurrency(res.sgst, precision) },
          { label: "IGST", value: fmtCurrency(res.igst, precision) },
        ]}
      />
    </ScrollView>
  );
}

/* -------------------------------------------------------------------------- */
/*                               SIP CALCULATOR                               */
/* -------------------------------------------------------------------------- */

export function SIPCalculatorScreen({ onNavigate }: Props) {
  const { accent, theme, precision } = useAppTheme();
  const [monthly, setMonthly] = useState("5000");
  const [rate, setRate] = useState("12");
  const [years, setYears] = useState("10");

  const calculation = useMemo(() => {
    try {
      return {
        result: calculateSIP(
          parseUserDecimal(monthly).toNumber(),
          parseUserDecimal(rate).toNumber(),
          parseUserDecimal(years).toNumber(),
        ),
        error: "",
      };
    } catch (error) {
      return {
        result: { totalInvested: 0, estimatedGain: 0, maturityValue: 0, yearly: [] },
        error: error instanceof Error ? error.message : "Enter valid SIP values.",
      };
    }
  }, [monthly, rate, years]);
  const { result: res, error } = calculation;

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

      {error ? <FormErrorMessage message={error} /> : null}

      <ThemedResultCard
        label="ESTIMATED MATURITY VALUE"
        value={fmtCurrency(res.maturityValue, precision)}
        subtitle="Projected estimate only — market returns are not guaranteed."
        metrics={[
          { label: "Invested", value: fmtCurrency(res.totalInvested, precision) },
          { label: "Est. Growth", value: fmtCurrency(res.estimatedGain, precision) },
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
                {fmtCurrency(row.invested, precision)}
              </Text>
              <Text style={[styles.tableCellBold, { color: accent }]}>
                {fmtCurrency(row.estimatedValue, precision)}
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
  const { theme, precision } = useAppTheme();
  const [cost, setCost] = useState("500");
  const [sell, setSell] = useState("750");
  const [discount, setDiscount] = useState("10");
  const [tax, setTax] = useState("18");
  const [units, setUnits] = useState("20");
  const [fixedCost, setFixedCost] = useState("5000");

  const calculation = useMemo(() => {
    try {
      return {
        result: calculateBusiness({
          costPrice: parseUserDecimal(cost).toNumber(),
          sellingPrice: parseUserDecimal(sell).toNumber(),
          discountPct: parseUserDecimal(discount).toNumber(),
          taxPct: parseUserDecimal(tax).toNumber(),
          units: parseUserDecimal(units).toNumber(),
          fixedCost: parseUserDecimal(fixedCost).toNumber(),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Enter valid business calculator values.",
      };
    }
  }, [cost, discount, fixedCost, sell, tax, units]);
  const res = calculation.result;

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

      {calculation.error ? <FormErrorMessage message={calculation.error} /> : null}
      {res ? (
        <>
          <ThemedResultCard
            label={res.status === "breakEven" ? "BREAK-EVEN" : res.isProfit ? "NET PROFIT" : "NET LOSS"}
            value={fmtCurrency(Math.abs(res.profitOrLoss), precision)}
            subtitle={`Net Selling: ${fmtCurrency(res.finalSellingPrice, precision)} · With Tax: ${fmtCurrency(res.totalWithTax, precision)}`}
            metrics={[
              { label: "Margin", value: res.profitMarginPct == null ? "N/A" : `${res.profitMarginPct.toFixed(1)}%` },
              { label: "Markup", value: res.markupPct == null ? "N/A" : `${res.markupPct.toFixed(1)}%` },
              {
                label: "Break-even",
                value: res.breakEvenUnits != null ? `${res.breakEvenUnits} u` : "N/A",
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
              Discount per unit: {fmtCurrency(res.discountAmount, precision)}
            </Text>
            <Text style={[styles.mutedLine, { color: theme.textSecondary }]}>
              Sales tax per unit: {fmtCurrency(res.taxAmount, precision)}
            </Text>
            <Text style={[styles.mutedLine, { color: theme.textSecondary }]}>
              Gross revenue ({res.units} units):{" "}
              {fmtCurrency(res.finalSellingPrice * res.units, precision)}
            </Text>
          </View>
        </>
      ) : null}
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
  const [durationUnit, setDurationUnit] = useState<InterestDurationUnit>("years");

  const calculation = useMemo(() => {
    try {
      const principalValue = parseUserDecimal(principal).toNumber();
      const rateValue = parseUserDecimal(rate).toNumber();
      const durationValue = parseUserDecimal(years).toNumber();
      const yearValue = convertInterestDurationToYears(durationValue, durationUnit);
      const result = calculateInterest(
        principalValue,
        rateValue,
        yearValue,
        type === "Simple (SI)" ? "simple" : "compound",
        freq,
      );
      return { result, error: null };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Enter valid interest details.",
      };
    }
  }, [durationUnit, freq, principal, rate, type, years]);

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
            suffix={durationUnit === "years" ? "Yrs" : durationUnit === "months" ? "Mos" : "Days"}
          />
        </View>
      </View>

      <ThemedSegmentedControl
        options={["years", "months", "days"] as const}
        value={durationUnit}
        onChange={setDurationUnit}
      />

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

      {calculation.error ? (
        <InlineFeedback message={calculation.error} />
      ) : calculation.result ? (
        <>
          <ThemedResultCard
            label="ESTIMATED MATURITY AMOUNT"
            value={formatInterestCurrency(calculation.result.maturityAmount)}
            metrics={[
              { label: "Principal", value: formatInterestCurrency(calculation.result.principal) },
              { label: "Total Interest", value: formatInterestCurrency(calculation.result.totalInterest) },
            ]}
          />
          {type === "Compound" ? (
            <Text style={[styles.mutedLine, { color: theme.textSecondary }]}>
              Cumulative estimate; actual FD returns may differ by bank compounding and day-count rules.
            </Text>
          ) : null}
        </>
      ) : null}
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
