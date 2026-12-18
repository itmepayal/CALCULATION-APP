import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BorderWidth, Radius, Spacing } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import { CurrencyOption } from "@/utils/currency";
import { getCurrencyMetadata } from "@/utils/currencyMetadata";
import { CurrencySelector } from "@/components/currency/CurrencySelector";

export function CurrencyInputCard({
  currency,
  amount,
  onChangeAmount,
  onOpenSelector,
}: {
  currency: CurrencyOption;
  amount: string;
  onChangeAmount: (text: string) => void;
  onOpenSelector: () => void;
}) {
  const { accent, theme, fontScale } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const meta = getCurrencyMetadata(currency.code);
  const symbol = currency.symbol?.trim() || meta?.symbol || currency.code;

  return (
    <View
      style={[
        styles.panel,
        {
          backgroundColor: theme.inputBackground,
          borderColor: focused ? accent : theme.inputBorder,
          borderWidth: focused ? BorderWidth.accent : BorderWidth.hairline,
        },
      ]}
    >
      <View style={styles.topRow}>
        <Text style={[styles.label, { color: theme.textMuted }]}>FROM</Text>
        <CurrencySelector
          currency={currency}
          roleLabel="source"
          onPress={onOpenSelector}
        />
      </View>

      <View style={styles.inputRow}>
        <Text
          style={[
            styles.symbol,
            {
              color: theme.textSecondary,
              fontSize: Math.round(22 * fontScale),
            },
          ]}
        >
          {symbol}
        </Text>
        <TextInput
          value={amount}
          onChangeText={onChangeAmount}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={theme.textMuted}
          selectTextOnFocus={false}
          accessibilityLabel={`Amount in ${currency.code}`}
          style={[
            styles.input,
            {
              color: theme.textPrimary,
              fontSize: Math.round(28 * fontScale),
            },
          ]}
        />
        {amount.length > 0 ? (
          <Pressable
            onPress={() => onChangeAmount("")}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Clear amount"
            style={styles.clearBtn}
          >
            <Ionicons name="close-circle" size={18} color={theme.textMuted} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: Radius.md,
    padding: Spacing.md,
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
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 48,
  },
  symbol: {
    fontFamily: FontFamily.medium,
  },
  input: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 0,
    fontFamily: FontFamily.bold,
    fontVariant: ["tabular-nums"],
  },
  clearBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
});
