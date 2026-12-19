import { AuroraHeaderBg } from "@/components/AuroraHeaderBg";
import { ScreenHeader, ThemedSegmentedControl } from "@/components/ui/CalcUI";
import { AppToast } from "@/components/ui/FeedbackHost";
import { IconButton } from "@/components/ui/Primitives";
import { AnimatedPressable } from "@/components/ui/AnimatedPressable";
import { AnimatedNumber } from "@/components/ui/animation/AnimatedNumber";
import { MOTION } from "@/constants/motion";
import { Radius, ScreenId, Shadows, Spacing } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import { evaluateCalculatorPreview } from "@/utils/calculatorPreview";
import { AngleMode, decimalToFraction, evaluateExpression } from "@/utils/math";
import {
  createStandardState,
  evaluateStandardExpression,
  pressStandardKey,
  StandardCalculatorState,
  standardDisplay,
  standardFraction,
} from "@/utils/standardCalculator";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

interface Props {
  mode: "Calculator" | "Scientific";
  initialExpression?: string;
  onNavigate: (screen: ScreenId) => void;
  onSaveHistory: (
    expression: string,
    result: string,
    category?: string,
  ) => void;
}

const STANDARD_ROWS = [
  ["AC", "DEL", "%", "÷"],
  ["7", "8", "9", "×"],
  ["4", "5", "6", "−"],
  ["1", "2", "3", "+"],
  ["±", "0", ".", "="],
];

const SCIENTIFIC_ROWS_PRIMARY = [
  ["2nd", "sin", "cos", "tan", "π"],
  ["log", "ln", "√", "^", "÷"],
  ["(", ")", "!", "e", "×"],
  ["7", "8", "9", "EE", "−"],
  ["4", "5", "6", "%", "+"],
  ["1", "2", "3", "±", "C"],
  ["0", ".", "ANS", "="],
];

const SCIENTIFIC_ROWS_SECOND = [
  ["2nd", "asin", "acos", "atan", "e"],
  ["log", "ln", "∛", "^", "÷"],
  ["(", ")", "!", "π", "×"],
  ["7", "8", "9", "EE", "−"],
  ["4", "5", "6", "%", "+"],
  ["1", "2", "3", "±", "C"],
  ["0", ".", "ANS", "="],
];

const SCIENTIFIC_ROWS_EXTENDED_EXTRA = ["abs", "x²", "1/x", "eˣ", "10ˣ"];

const OPS = new Set(["÷", "×", "−", "+", "="]);
const SCI_FUNCS = new Set([
  "sin",
  "cos",
  "tan",
  "asin",
  "acos",
  "atan",
  "log",
  "ln",
  "√",
  "∛",
  "abs",
]);

interface CalcKeyButtonProps {
  label: string;
  onPressKey: (key: string) => void;
  isSci: boolean;
  isOp: boolean;
  isWide: boolean;
  isSciFn: boolean;
  isSecondActive: boolean;
  bgColor: string;
  borderColor: string;
  textColor: string;
  accentColor: string;
  accentTextColor: string;
  secondaryTextColor: string;
  showLightShadow: boolean;
  fontScale: number;
}

const CalcKeyButton = memo(function CalcKeyButton({
  label,
  onPressKey,
  isSci,
  isOp,
  isWide,
  isSciFn,
  isSecondActive,
  bgColor,
  borderColor,
  textColor,
  accentColor,
  accentTextColor,
  secondaryTextColor,
  showLightShadow,
  fontScale,
}: CalcKeyButtonProps) {
  const btnStyle: StyleProp<ViewStyle> = [
    styles.keyBtn,
    isSci && styles.keyBtnSci,
    isWide && styles.keyWide,
    { backgroundColor: bgColor, borderColor },
    showLightShadow && Shadows.key,
  ];

  return (
    <AnimatedPressable
      onPress={() => onPressKey(label)}
      pressedScale={MOTION.keyPressScale}
      pressTranslateY={1}
      springConfig={MOTION.springs.tactileKey}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={btnStyle}
    >
      {label === "⌫" || label === "DEL" ? (
        <Ionicons name="backspace-outline" size={22} color={textColor} />
      ) : (
        <Text
          style={[
            styles.keyText,
            { fontSize: Math.round((isSci ? 18 : 23) * fontScale), color: textColor },
            isSciFn && [
              styles.keyTextSciFn,
              {
                fontSize: Math.round(14 * fontScale),
                color: isSecondActive ? accentColor : secondaryTextColor,
              },
            ],
            isOp && [
              styles.keyTextOp,
              { fontSize: Math.round(25 * fontScale), color: accentTextColor },
            ],
          ]}
        >
          {label}
        </Text>
      )}
    </AnimatedPressable>
  );
});

export function Calculators({
  mode,
  initialExpression = "",
  onNavigate,
  onSaveHistory,
}: Props) {
  const {
    accent,
    accentText,
    theme,
    fontScale,
    memoryEnabled,
    precision,
    defaultAngleMode,
    sciLayout,
    triggerHaptic,
    triggerSound,
  } = useAppTheme();
  const isSci = mode === "Scientific";
  const [expression, setExpression] = useState(
    () => initialExpression || (isSci ? "sin(90°)" : "(25 × 4) + 10"),
  );
  const [result, setResult] = useState(isSci ? "1" : "110");
  const [lastAns, setLastAns] = useState(isSci ? "1" : "110");
  const [angleMode, setAngleMode] = useState<AngleMode>(defaultAngleMode);
  const [isSecond, setIsSecond] = useState(false);
  const [memoryVal, setMemoryVal] = useState(0);
  const [showFraction, setShowFraction] = useState(false);
  const [justEvaluated, setJustEvaluated] = useState(!initialExpression);
  const [standardState, setStandardState] = useState<StandardCalculatorState>(
    () =>
      createStandardState(initialExpression || (isSci ? "" : "(25 × 4) + 10")),
  );
  const standardStateRef = useRef(standardState);
  const exprScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const liveResult = useMemo(() => {
    if (!isSci) return standardDisplay(standardState, precision);
    return evaluateCalculatorPreview(expression, angleMode, precision) ?? "";
  }, [angleMode, expression, isSci, precision, standardState]);
  const displayResult = useMemo(() => {
    if (!isSci) {
      return standardState.justEvaluated
        ? standardDisplay(standardState, precision)
        : liveResult;
    }
    if (!justEvaluated) return liveResult;
    if (!expression.trim()) return result;
    try {
      return evaluateExpression(expression.trim(), angleMode, precision);
    } catch (error) {
      if (error instanceof Error && /division by zero/i.test(error.message)) {
        return "Can't divide by zero";
      }
      return "Error";
    }
  }, [angleMode, expression, isSci, justEvaluated, liveResult, precision, result, standardState]);
  const numericResult = Number(displayResult);
  let exactFractionValue: string | null = null;
  if (!isSci && showFraction) {
    try {
      exactFractionValue = standardState.justEvaluated
        ? standardState.exactResult
        : evaluateStandardExpression(standardState.expression).toString();
    } catch {
      exactFractionValue = null;
    }
  }
  const fractionText = showFraction
    ? isSci
      ? Number.isFinite(numericResult) && !Number.isInteger(numericResult)
        ? decimalToFraction(numericResult)
        : null
      : exactFractionValue
        ? standardFraction(exactFractionValue)
        : null
    : null;

  const handleMemory = (op: "MC" | "MR" | "M+" | "M-") => {
    triggerSound();
    triggerHaptic("light");
    if (!isSci) {
      const key = op === "M-" ? "M−" : op;
      const outcome = pressStandardKey(
        standardStateRef.current,
        key,
        precision,
      );
      standardStateRef.current = outcome.state;
      setStandardState(outcome.state);
      setExpression(outcome.state.expression);
      return;
    }
    let cur = Number.isFinite(numericResult) && displayResult !== "" ? numericResult : NaN;
    if (!Number.isFinite(cur)) {
      try {
        cur = Number(evaluateExpression(expression.trim() || result, angleMode, precision));
      } catch {
        cur = 0;
      }
    }
    if (!Number.isFinite(cur)) cur = 0;
    if (op === "MC") {
      setMemoryVal(0);
      AppToast.info("Memory cleared");
    } else if (op === "MR") {
      const memStr = String(Number(memoryVal.toPrecision(10)));
      if (justEvaluated) {
        setExpression(memStr);
        setJustEvaluated(false);
      } else {
        setExpression((prev) => prev + memStr);
      }
    } else if (op === "M+") {
      setMemoryVal((m) => m + cur);
      AppToast.info(`M+ (${Number((memoryVal + cur).toPrecision(8))})`);
    } else if (op === "M-") {
      setMemoryVal((m) => m - cur);
      AppToast.info(`M− (${Number((memoryVal - cur).toPrecision(8))})`);
    }
  };

  const handleKeyRef = useRef<(key: string) => void>(() => {});
  const onPressKeyStable = useCallback((key: string) => {
    handleKeyRef.current(key);
  }, []);

  const handleKey = (key: string) => {
    triggerSound();
    triggerHaptic(key === "=" ? "medium" : "light");

    if (!isSci) {
      const outcome = pressStandardKey(
        standardStateRef.current,
        key,
        precision,
      );
      if (outcome.limitReached) triggerHaptic("medium");
      standardStateRef.current = outcome.state;
      setStandardState(outcome.state);
      setExpression(outcome.state.expression);
      setResult(standardDisplay(outcome.state, precision));
      setLastAns(outcome.state.lastAnswer);
      setMemoryVal(Number(outcome.state.memory));
      setJustEvaluated(outcome.state.justEvaluated);
      if (outcome.saved)
        onSaveHistory(
          outcome.saved.expression,
          outcome.saved.result,
          "Standard",
        );
      return;
    }

    if (key === "2nd") {
      setIsSecond((s) => !s);
      return;
    }

    if (key === "C" || key === "AC") {
      setExpression("");
      setResult("0");
      setJustEvaluated(false);
      return;
    }

    if (key === "⌫" || key === "DEL") {
      setJustEvaluated(false);
      setExpression((prev) => prev.slice(0, -1));
      return;
    }

    if (key === "±") {
      if (justEvaluated) {
        setJustEvaluated(false);
        const safe = result === "Error" ? "0" : result;
        setExpression(safe.startsWith("-") ? safe.slice(1) : safe === "0" ? "0" : `-${safe}`);
        return;
      }
      setJustEvaluated(false);
      setExpression((prev) => {
        if (!prev) return "-";
        const match = prev.match(/(?:^|[+−×÷(])(-?\d*\.?\d*)$/);
        if (!match || !match[1]) return `${prev}-`;
        const start = prev.length - match[1].length;
        return `${prev.slice(0, start)}${match[1].startsWith("-") ? match[1].slice(1) : `-${match[1]}`}`;
      });
      return;
    }

    if (key === "ANS") {
      const ans = lastAns === "Error" ? "0" : lastAns;
      if (justEvaluated) {
        setExpression(ans);
        setJustEvaluated(false);
      } else {
        setExpression((prev) => prev + ans);
      }
      return;
    }

    if (key === "=") {
      try {
        const target = expression.trim() || result;
        const evaluated = evaluateExpression(target, angleMode, precision);
        setResult(evaluated);
        setLastAns(evaluated);
        if (expression.trim()) {
          onSaveHistory(
            expression.trim(),
            evaluated,
            isSci ? "Scientific" : "Standard",
          );
        }
        setJustEvaluated(true);
      } catch (error) {
        const message =
          error instanceof Error && /division by zero/i.test(error.message)
            ? "Can't divide by zero"
            : "Error";
        setResult(message);
        setJustEvaluated(true);
      }
      return;
    }

    if (key === "1/x") {
      if (justEvaluated) {
        const safe = result === "Error" ? "0" : result;
        setJustEvaluated(false);
        setExpression(safe.startsWith("-") ? `1÷(${safe})` : `1÷${safe}`);
        return;
      }
      setExpression((prev) => {
        if (!prev || /[+−×÷(]$/.test(prev)) return `${prev}1÷`;
        const match = prev.match(/(?:^|[+−×÷(])(-?\d*\.?\d*|π|e)$/);
        if (match && match[1]) {
          const start = prev.length - match[1].length;
          const val = match[1];
          return `${prev.slice(0, start)}${val.startsWith("-") ? `1÷(${val})` : `1÷${val}`}`;
        }
        return `1÷(${prev})`;
      });
      return;
    }

    const appendToken =
      key === "EE"
        ? "e"
        : key === "x²"
          ? "^2"
          : key === "eˣ"
            ? "e^"
            : key === "10ˣ"
              ? "10^"
              : SCI_FUNCS.has(key)
                ? `${key}(`
                : key;

    if (OPS.has(key) && key !== "=") {
      setJustEvaluated(false);
      setExpression((prev) => {
        const next = prev.trimEnd();
        if (!next) return key === "−" ? "−" : "";
        if (next === "−" || next === "-") return key === "−" ? next : next;
        if (/[+−×÷]$/.test(next)) return `${next.slice(0, -1)}${key}`;
        return `${next}${key}`;
      });
      return;
    }

    if (key === ".") {
      if (justEvaluated) {
        setJustEvaluated(false);
        setExpression("0.");
        return;
      }
      setExpression((prev) => {
        const currentNumber = prev.split(/[+−×÷()^%!]/).pop() ?? "";
        return currentNumber.includes(".")
          ? prev
          : `${prev}${currentNumber ? "." : "0."}`;
      });
      return;
    }

    if (justEvaluated) {
      setJustEvaluated(false);
      if (["÷", "×", "−", "+", "^", "%", "!", "EE"].includes(key)) {
        setExpression(`${result === "Error" ? "0" : result}${appendToken}`);
      } else {
        setExpression(appendToken);
      }
      return;
    }

    setExpression((prev) => prev + appendToken);
  };
  useEffect(() => {
    handleKeyRef.current = handleKey;
  });

  const handleCopyResult = async () => {
    if (
      !displayResult ||
      displayResult === "Error" ||
      displayResult === "Can't divide by zero"
    )
      return;
    await Clipboard.setStringAsync(fractionText ?? displayResult);
    triggerHaptic("light");
    AppToast.info("Result copied");
  };

  const baseSciRows = isSecond ? SCIENTIFIC_ROWS_SECOND : SCIENTIFIC_ROWS_PRIMARY;
  const rows = isSci
    ? sciLayout === "extended"
      ? [SCIENTIFIC_ROWS_EXTENDED_EXTRA, ...baseSciRows]
      : baseSciRows
    : STANDARD_ROWS;

  const displayExpr = expression
    ? `${expression}${justEvaluated && isSci ? " =" : ""}`
    : " ";

  return (
    <View style={styles.container}>
      {isSci && <AuroraHeaderBg height={170} />}
      {/* Top Bar */}
      {isSci ? (
        <ScreenHeader
          title="Scientific Calculator"
          onBack={() => onNavigate("Home")}
          rightSlot={
            <View style={styles.topRightActions}>
              {memoryVal !== 0 && memoryEnabled ? (
                <View
                  style={[
                    styles.memBadge,
                    {
                      backgroundColor: theme.accentSoftBg,
                      borderColor: theme.accentSoftBorder,
                    },
                  ]}
                >
                  <Text style={[styles.memBadgeText, { color: accent }]}>
                    M: {Number(memoryVal.toPrecision(6))}
                  </Text>
                </View>
              ) : null}
              <AnimatedPressable
                onPress={() => {
                  triggerHaptic("light");
                  setShowFraction((f) => !f);
                }}
                pressedScale={MOTION.pillPressScale}
                style={[
                  styles.miniPill,
                  {
                    backgroundColor: showFraction ? theme.accentSoftBg : theme.card,
                    borderColor: showFraction ? accent : theme.border,
                  },
                ]}
                accessibilityLabel="Toggle fraction display"
              >
                <Text
                  style={[
                    styles.miniPillText,
                    { color: showFraction ? accent : theme.textSecondary },
                  ]}
                >
                  a/b
                </Text>
              </AnimatedPressable>
              <IconButton
                icon="time-outline"
                onPress={() => onNavigate("History")}
                accessibilityLabel="Open History"
              />
            </View>
          }
        />
      ) : (
        <View style={styles.topBar}>
          <AnimatedPressable
            onPress={() => {
              triggerHaptic("light");
              onNavigate("Home");
            }}
            style={[
              styles.iconBtn,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
            hitSlop={12}
            accessibilityLabel="Back to Home"
          >
            <MaterialCommunityIcons
              name="arrow-expand"
              size={19}
              color={theme.textSecondary}
            />
          </AnimatedPressable>
          <View style={styles.topRightActions}>
            {Number(standardState.memory) !== 0 && memoryEnabled ? (
              <View
                style={[
                  styles.memBadge,
                  {
                    backgroundColor: theme.accentSoftBg,
                    borderColor: theme.accentSoftBorder,
                  },
                ]}
              >
                <Text style={[styles.memBadgeText, { color: accent }]}>
                  M: {standardState.memory}
                </Text>
              </View>
            ) : null}
            <AnimatedPressable
              onPress={() => {
                triggerHaptic("light");
                setShowFraction((f) => !f);
              }}
              pressedScale={MOTION.pillPressScale}
              style={[
                styles.miniPill,
                {
                  backgroundColor: showFraction ? theme.accentSoftBg : theme.card,
                  borderColor: showFraction ? accent : theme.border,
                },
              ]}
              accessibilityLabel="Toggle fraction display"
            >
              <Text
                style={[
                  styles.miniPillText,
                  { color: showFraction ? accent : theme.textSecondary },
                ]}
              >
                a/b
              </Text>
            </AnimatedPressable>
            <AnimatedPressable
              onPress={() => {
                triggerHaptic("light");
                onNavigate("History");
              }}
              style={[
                styles.iconBtn,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
              hitSlop={12}
              accessibilityLabel="Open History"
            >
              <Ionicons
                name="time-outline"
                size={20}
                color={theme.textSecondary}
              />
            </AnimatedPressable>
          </View>
        </View>
      )}

      {/* Display Box */}
      <View
        style={[
          styles.displayBox,
          isSci && styles.displayBoxSci,
          {
            backgroundColor: theme.bgElevated,
            borderColor: theme.border,
          },
          !theme.isDark && Shadows.card,
        ]}
      >
        <View style={styles.displayTopRow}>
          {isSci ? (
            <View style={styles.displayControls}>
              <AnimatedPressable
                onPress={() => {
                  triggerHaptic("light");
                  setAngleMode((m) =>
                    m === "DEG" ? "RAD" : m === "RAD" ? "GRAD" : "DEG",
                  );
                }}
                pressedScale={MOTION.pillPressScale}
                style={[
                  styles.miniPill,
                  {
                    backgroundColor: theme.cardAlt,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text style={[styles.miniPillText, { color: accent }]}>
                  {angleMode}
                </Text>
              </AnimatedPressable>
              <AnimatedPressable
                onPress={() => handleKey("C")}
                pressedScale={MOTION.pillPressScale}
                style={[
                  styles.miniPill,
                  {
                    backgroundColor: theme.cardAlt,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text
                  style={[styles.miniPillText, { color: theme.textSecondary }]}
                >
                  AC
                </Text>
              </AnimatedPressable>
              <AnimatedPressable
                onPress={() => handleKey("⌫")}
                pressedScale={MOTION.pillPressScale}
                style={[
                  styles.miniPill,
                  {
                    backgroundColor: theme.cardAlt,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Ionicons
                  name="backspace-outline"
                  size={13}
                  color={theme.textSecondary}
                />
              </AnimatedPressable>
            </View>
          ) : null}

          <ScrollView
            ref={exprScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.exprScrollContent}
            onContentSizeChange={() =>
              exprScrollRef.current?.scrollToEnd({ animated: false })
            }
            style={styles.exprScroll}
          >
            <Text
              style={[
                styles.expressionText,
                {
                  color: theme.textSecondary,
                  fontSize: Math.round(18 * fontScale),
                },
              ]}
            >
              {displayExpr}
            </Text>
          </ScrollView>
        </View>

        <AnimatedPressable
          onPress={handleCopyResult}
          pressedScale={0.985}
          accessibilityLabel="Copy result"
        >
          <AnimatedNumber
            value={fractionText ?? displayResult}
            animateKey={`${justEvaluated}-${Boolean(fractionText)}-${displayResult === "Error"}`}
            fromScale={0.955}
            style={[
              styles.resultText,
              isSci && styles.resultTextSci,
              {
                color:
                  displayResult === "Error" ||
                  displayResult === "Can't divide by zero"
                    ? theme.danger
                    : theme.text,
                fontSize: Math.round((isSci ? 38 : 50) * fontScale),
              },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
          />
        </AnimatedPressable>
      </View>

      {/* Memory Bar */}
      {memoryEnabled && (
        <View style={styles.memoryRow}>
          {(["MC", "MR", "M+", "M−"] as const).map((op) => (
            <AnimatedPressable
              key={op}
              onPress={() =>
                handleMemory(op === "M−" ? "M-" : (op as "MC" | "MR" | "M+"))
              }
              pressedScale={MOTION.pillPressScale}
              style={[
                styles.memoryBtn,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text
                style={[styles.memoryBtnText, { color: theme.textSecondary }]}
              >
                {op}
              </Text>
            </AnimatedPressable>
          ))}
        </View>
      )}

      {/* Segmented Mode Bar (Scientific mode) */}
      {isSci && (
        <View style={styles.segmentWrap}>
          <ThemedSegmentedControl
            options={["Basic", "Scientific", "Graph"] as const}
            value="Scientific"
            onChange={(tab) => {
              if (tab === "Basic") onNavigate("Calculator");
              if (tab === "Graph") onNavigate("Graph");
            }}
          />
        </View>
      )}

      {/* Keypad */}
      <View
        style={[
          styles.keypad,
          isSci && styles.keypadSci,
          isSci && (sciLayout === "compact" || sciLayout === "extended") && { gap: 5 },
        ]}
      >
        {rows.map((row, rIdx) => (
          <View
            key={rIdx}
            style={[
              styles.keyRow,
              isSci && styles.keyRowSci,
              isSci && sciLayout === "compact" && { maxHeight: 44, gap: 6 },
              isSci && sciLayout === "extended" && { maxHeight: 42, gap: 6 },
            ]}
          >
            {row.map((key) => {
              const isOp = OPS.has(key);
              const isWide = isSci && key === "0";
              const isTopUtil =
                !isSci && ["C", "AC", "⌫", "DEL", "%", "±"].includes(key);
              const isSecondBtn = key === "2nd";
              const isSciFn = isSci && !isOp && !/^[0-9.]$/.test(key);

              const bgColor = isOp
                ? accent
                : isSecondBtn && isSecond
                  ? theme.accentSoftBg
                  : isTopUtil
                    ? theme.keyUtil
                    : isSciFn
                      ? theme.keySci
                      : theme.cardAlt;

              return (
                <CalcKeyButton
                  key={key}
                  label={key}
                  onPressKey={onPressKeyStable}
                  isSci={isSci}
                  isOp={isOp}
                  isWide={isWide}
                  isSciFn={isSciFn}
                  isSecondActive={isSecondBtn && isSecond}
                  bgColor={bgColor}
                  borderColor={
                    isOp
                      ? accent
                      : isSecondBtn && isSecond
                        ? accent
                        : theme.border
                  }
                  textColor={theme.text}
                  accentColor={accent}
                  accentTextColor={accentText}
                  secondaryTextColor={theme.textSecondary}
                  showLightShadow={!theme.isDark && !isOp}
                  fontScale={fontScale}
                />
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    justifyContent: "space-between",
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.xs,
  },
  topRightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  memBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  memBadgeText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.sm + 2,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  displayBox: {
    borderWidth: 1,
    borderRadius: Radius.xl,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    minHeight: 142,
    justifyContent: "space-between",
    marginBottom: 10,
  },
  displayBoxSci: {
    minHeight: 104,
    paddingVertical: 12,
    marginBottom: 8,
  },
  displayTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  displayControls: {
    flexDirection: "row",
    gap: 6,
  },
  miniPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  miniPillText: {
    fontSize: 11,
    fontFamily: FontFamily.semiBold,
  },
  exprScroll: {
    flex: 1,
  },
  exprScrollContent: {
    flexGrow: 1,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  expressionText: {
    textAlign: "right",
    fontFamily: FontFamily.regular,
  },
  resultText: {
    textAlign: "right",
    fontFamily: FontFamily.light,
    fontVariant: ["tabular-nums"],
    letterSpacing: -0.5,
  },
  resultTextSci: {},
  memoryRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  memoryBtn: {
    flex: 1,
    height: 32,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  memoryBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
  },
  segmentWrap: {
    marginBottom: 8,
  },
  keypad: {
    flex: 1,
    justifyContent: "flex-end",
    gap: 10,
  },
  keypadSci: {
    gap: 7,
  },
  keyRow: {
    flexDirection: "row",
    gap: 10,
    flex: 1,
    maxHeight: 64,
  },
  keyRowSci: {
    gap: 7,
    maxHeight: 49,
  },
  keyBtn: {
    flex: 1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  keyBtnSci: {
    borderRadius: Radius.md,
  },
  keyWide: {
    flex: 2.15,
  },
  keyPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.965 }],
  },
  keyText: {
    fontFamily: FontFamily.medium,
    fontSize: 23,
  },
  keyTextSci: {
    fontSize: 18,
  },
  keyTextSciFn: {
    fontSize: 14,
    fontFamily: FontFamily.medium,
  },
  keyTextOp: {
    fontFamily: FontFamily.medium,
    fontSize: 25,
  },
});
