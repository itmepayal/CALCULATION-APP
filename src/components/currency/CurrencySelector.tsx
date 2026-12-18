import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BorderWidth, Radius } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import { CurrencyOption } from "@/utils/currency";
import { CurrencyFlag } from "@/components/currency/CurrencyFlag";

export function CurrencySelector({
  currency,
  roleLabel,
  onPress,
}: {
  currency: CurrencyOption;
  roleLabel: "source" | "target";
  onPress: () => void;
}) {
  const { theme, fontScale } = useAppTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Choose ${roleLabel} currency, ${currency.code} ${currency.name}`}
      style={({ pressed }) => [
        styles.selector,
        {
          backgroundColor: theme.card,
          borderColor: theme.border,
        },
        pressed && { opacity: 0.8 },
      ]}
    >
      <CurrencyFlag code={currency.code} size={30} />
      <View style={styles.textWrap}>
        <Text
          style={[
            styles.code,
            { color: theme.textPrimary, fontSize: Math.round(14 * fontScale) },
          ]}
        >
          {currency.code}
        </Text>
        <Text
          numberOfLines={1}
          style={[
            styles.name,
            { color: theme.textMuted, fontSize: Math.round(10 * fontScale) },
          ]}
        >
          {currency.name}
        </Text>
      </View>
      <Ionicons name="chevron-down" size={16} color={theme.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  selector: {
    flexDirection: "row",
    alignItems: "center",
    maxWidth: "82%",
    minHeight: 46,
    gap: 8,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: Radius.sm + 2,
    borderWidth: BorderWidth.hairline,
  },
  textWrap: {
    maxWidth: 160,
    minWidth: 52,
  },
  code: {
    fontFamily: FontFamily.bold,
    lineHeight: 17,
  },
  name: {
    fontFamily: FontFamily.regular,
    lineHeight: 13,
  },
});
