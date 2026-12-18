import React, { useState } from "react";
import { AnimatedPressable as Pressable } from "@/components/ui/AnimatedPressable";
import {
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { Ionicons } from "@expo/vector-icons";
import { BorderWidth, Radius, ScreenId, Spacing } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import { ScreenHeader, ThemedInputField, ThemedPrimaryButton } from "@/components/ui/CalcUI";
import { AppToast } from "@/components/ui/FeedbackHost";
import {
  simplifyAlgebraic,
  simplifyFraction,
  simplifyRatio,
  solveEquation,
  solveQuadraticCoeffs,
  SolverResult,
} from "@/utils/solver";

type SolverTab = "Equation" | "Quadratic" | "Fraction" | "Ratio" | "Simplify";

const TABS: SolverTab[] = ["Equation", "Quadratic", "Fraction", "Ratio", "Simplify"];

export function MathSolverScreen({
  onNavigate,
}: {
  onNavigate: (s: ScreenId) => void;
}) {
  const { accent, accentText, theme } = useAppTheme();
  const [tab, setTab] = useState<SolverTab>("Equation");
  const [eqInput, setEqInput] = useState("2x + 5 = 15");
  const [aStr, setAStr] = useState("1");
  const [bStr, setBStr] = useState("-5");
  const [cStr, setCStr] = useState("6");
  const [numStr, setNumStr] = useState("36");
  const [denStr, setDenStr] = useState("48");
  const [ratioInput, setRatioInput] = useState("24 : 36 : 60");
  const [algInput, setAlgInput] = useState("3x^2 + 2x - x^2 + 5 - 2");
  const [result, setResult] = useState<SolverResult>(() => solveEquation("2x + 5 = 15"));

  const handleSolve = () => {
    let res: SolverResult;
    if (tab === "Equation") {
      res = solveEquation(eqInput);
    } else if (tab === "Quadratic") {
      res = solveQuadraticCoeffs(
        Number(aStr) || 0,
        Number(bStr) || 0,
        Number(cStr) || 0,
      );
    } else if (tab === "Fraction") {
      res = simplifyFraction(Number(numStr), Number(denStr));
    } else if (tab === "Ratio") {
      const nums = ratioInput
        .split(/[:,]+/)
        .map((p) => Number(p.trim()))
        .filter((n) => !Number.isNaN(n));
      res = simplifyRatio(nums);
    } else {
      res = simplifyAlgebraic(algInput);
    }
    setResult(res);
  };

  const handleCopy = async () => {
    if (!result.success) return;
    await Clipboard.setStringAsync(result.answer);
    AppToast.info("Solution copied");
  };

  const handleShare = async () => {
    if (!result.success) return;
    const stepsText = result.steps
      .map((s, i) => `${i + 1}. ${s.title}: ${s.detail}`)
      .join("\n");
    try {
      await Share.share({
        message: `Calculation Math Solver\nAnswer: ${result.answer}\n\n${stepsText}`,
      });
    } catch {
      AppToast.error("Unable to share solution");
    }
  };

  return (
    <ScrollView
      style={styles.flex1}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader title="Smart Math Solver" onBack={() => onNavigate("Home")} />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabRow}
      >
        {TABS.map((t) => {
          const active = t === tab;
          return (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              style={[
                styles.tabPill,
                {
                  backgroundColor: active ? accent : theme.card,
                  borderColor: active ? accent : theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: active ? accentText : theme.textSecondary },
                  active && { fontFamily: FontFamily.semiBold },
                ]}
              >
                {t}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Input Area */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        {tab === "Equation" && (
          <View style={styles.fieldGap}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Equation in x (Linear, Quadratic, or Cubic)
            </Text>
            <TextInput
              value={eqInput}
              onChangeText={setEqInput}
              placeholder="e.g. 2x + 5 = 15 or x^2 - 5x + 6 = 0"
              placeholderTextColor={theme.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              style={[
                styles.textInput,
                {
                  backgroundColor: theme.inputBackground,
                  borderColor: theme.inputBorder,
                  color: theme.textPrimary,
                },
              ]}
            />
          </View>
        )}

        {tab === "Quadratic" && (
          <View style={styles.row3}>
            <View style={styles.flex1}>
              <ThemedInputField
                label="a (x²)"
                value={aStr}
                onChangeText={setAStr}
                keyboardType="numbers-and-punctuation"
              />
            </View>
            <View style={styles.flex1}>
              <ThemedInputField
                label="b (x)"
                value={bStr}
                onChangeText={setBStr}
                keyboardType="numbers-and-punctuation"
              />
            </View>
            <View style={styles.flex1}>
              <ThemedInputField
                label="c"
                value={cStr}
                onChangeText={setCStr}
                keyboardType="numbers-and-punctuation"
              />
            </View>
          </View>
        )}

        {tab === "Fraction" && (
          <View style={styles.row2}>
            <View style={styles.flex1}>
              <ThemedInputField
                label="Numerator"
                value={numStr}
                onChangeText={setNumStr}
                keyboardType="numbers-and-punctuation"
              />
            </View>
            <View style={styles.flex1}>
              <ThemedInputField
                label="Denominator"
                value={denStr}
                onChangeText={setDenStr}
                keyboardType="numbers-and-punctuation"
              />
            </View>
          </View>
        )}

        {tab === "Ratio" && (
          <View style={styles.fieldGap}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Ratio terms (separated by : or ,)
            </Text>
            <TextInput
              value={ratioInput}
              onChangeText={setRatioInput}
              placeholder="e.g. 24 : 36 : 60"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.textInput,
                {
                  backgroundColor: theme.inputBackground,
                  borderColor: theme.inputBorder,
                  color: theme.textPrimary,
                },
              ]}
            />
          </View>
        )}

        {tab === "Simplify" && (
          <View style={styles.fieldGap}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Polynomial Expression in x
            </Text>
            <TextInput
              value={algInput}
              onChangeText={setAlgInput}
              placeholder="e.g. 3x^2 + 2x - x^2 + 5"
              placeholderTextColor={theme.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              style={[
                styles.textInput,
                {
                  backgroundColor: theme.inputBackground,
                  borderColor: theme.inputBorder,
                  color: theme.textPrimary,
                },
              ]}
            />
          </View>
        )}

        <ThemedPrimaryButton title="Solve Step-by-Step" onPress={handleSolve} />
      </View>

      {/* Result Card */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: result.success ? theme.accentSoftBg : theme.card,
            borderColor: result.success ? accent : theme.danger,
          },
        ]}
      >
        <View style={styles.resultHeader}>
          <Text
            style={[
              styles.resultLabel,
              { color: result.success ? accent : theme.danger },
            ]}
          >
            {result.success ? "SOLUTION" : "NOTICE"}
          </Text>
          {result.success && (
            <View style={styles.iconActions}>
              <Pressable onPress={handleCopy} hitSlop={8}>
                <Ionicons name="copy-outline" size={18} color={accent} />
              </Pressable>
              <Pressable onPress={handleShare} hitSlop={8}>
                <Ionicons name="share-social-outline" size={18} color={accent} />
              </Pressable>
            </View>
          )}
        </View>
        <Text style={[styles.answerText, { color: theme.textPrimary }]}>
          {result.answer}
        </Text>
        {result.formula ? (
          <Text style={[styles.formulaText, { color: theme.textSecondary }]}>
            Formula: {result.formula}
          </Text>
        ) : null}
        {result.note ? (
          <Text style={[styles.noteText, { color: theme.textSecondary }]}>
            {result.note}
          </Text>
        ) : null}
      </View>

      {/* Steps */}
      {result.steps.length > 0 && (
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.stepsHeading, { color: theme.textPrimary }]}>
            Step-by-Step Solution
          </Text>
          {result.steps.map((step, idx) => (
            <View
              key={`${idx}-${step.title}`}
              style={[
                styles.stepRow,
                idx < result.steps.length - 1 && {
                  borderBottomWidth: BorderWidth.hairline,
                  borderBottomColor: theme.borderSubtle,
                },
              ]}
            >
              <View
                style={[
                  styles.stepBadge,
                  { backgroundColor: theme.accentSoftBg },
                ]}
              >
                <Text style={[styles.stepBadgeText, { color: accent }]}>
                  {idx + 1}
                </Text>
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.stepTitle, { color: theme.textSecondary }]}>
                  {step.title}
                </Text>
                <Text style={[styles.stepDetail, { color: theme.textPrimary }]}>
                  {step.detail}
                </Text>
              </View>
            </View>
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
    paddingBottom: Spacing.xxl,
    gap: 14,
  },
  tabRow: {
    gap: 8,
    paddingVertical: 2,
  },
  tabPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  tabText: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
  },
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: 12,
  },
  fieldGap: { gap: 6 },
  label: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
  },
  textInput: {
    height: 48,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontFamily: FontFamily.regular,
    fontSize: 15,
  },
  row2: { flexDirection: "row", gap: 10 },
  row3: { flexDirection: "row", gap: 8 },
  resultHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  resultLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    letterSpacing: 0.6,
  },
  iconActions: { flexDirection: "row", gap: 14 },
  answerText: {
    fontFamily: FontFamily.bold,
    fontSize: 22,
  },
  formulaText: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
  },
  noteText: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  stepsHeading: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
  },
  stepRow: {
    flexDirection: "row",
    gap: 12,
    paddingVertical: 10,
    alignItems: "flex-start",
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  stepBadgeText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
  },
  stepTitle: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
  },
  stepDetail: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    marginTop: 2,
  },
});
