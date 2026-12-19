import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { AnimatedNumber } from "@/components/ui/animation/AnimatedNumber";
import { BorderWidth, Radius, Spacing } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import { CurrencyOption } from "@/utils/currency";
import { CurrencySelector } from "@/components/currency/CurrencySelector";

export function CurrencyResultCard({
  currency,
  output,
  hasValidResult,
  onOpenSelector,
}: {
  currency: CurrencyOption;
  output: string;
  hasValidResult: boolean;
  onOpenSelector: () => void;
}) {
  const { accent, theme, fontScale } = useAppTheme();

  return (
    <View
      style={[
        styles.panel,
        {
          backgroundColor: hasValidResult ? theme.accentSoftBg : theme.inputBackground,
          borderColor: hasValidResult ? theme.accentSoftBorder : theme.inputBorder,
        },
      ]}
    >
      <View style={styles.topRow}>
        <Text style={[styles.label, { color: hasValidResult ? accent : theme.textMuted }]}>
          TO · CONVERTED
        </Text>
        <CurrencySelector
          currency={currency}
          roleLabel="target"
          onPress={onOpenSelector}
        />
      </View>

      <AnimatedNumber
        value={output}
        fromScale={0.97}
        adjustsFontSizeToFit
        numberOfLines={1}
        accessibilityLabel={`Converted amount in ${currency.code}: ${output}`}
        style={[
          styles.output,
          {
            color: hasValidResult ? theme.textPrimary : theme.textMuted,
            fontSize: Math.round(30 * fontScale),
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderWidth: BorderWidth.hairline,
    borderRadius: Radius.md,
    padding: Spacing.md,
    paddingBottom: 14,
    gap: 8,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  label: {
    fontFamily: FontFamily.semiBold,
    fontSize: 10,
    letterSpacing: 0.9,
  },
  output: {
    minHeight: 48,
    textAlignVertical: "center",
    fontFamily: FontFamily.bold,
    fontVariant: ["tabular-nums"],
  },
});
