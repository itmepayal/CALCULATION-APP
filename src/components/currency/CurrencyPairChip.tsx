import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BorderWidth, Radius } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import { CurrencyPair } from "@/utils/currency";
import { CurrencyFlag } from "@/components/currency/CurrencyFlag";

export function CurrencyPairChip({
  pair,
  selected,
  onPress,
}: {
  pair: CurrencyPair;
  selected: boolean;
  onPress: () => void;
}) {
  const { accent, theme } = useAppTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`Convert ${pair.from} to ${pair.to}`}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? theme.accentSoftBg : theme.card,
          borderColor: selected ? theme.accentSoftBorder : theme.border,
        },
        pressed && { opacity: 0.78 },
      ]}
    >
      <CurrencyFlag code={pair.from} size={20} />
      <Text
        style={[
          styles.code,
          { color: selected ? accent : theme.textPrimary },
        ]}
      >
        {pair.from}
      </Text>
      <Ionicons
        name="arrow-forward"
        size={12}
        color={selected ? accent : theme.textMuted}
      />
      <CurrencyFlag code={pair.to} size={20} />
      <Text
        style={[
          styles.code,
          { color: selected ? accent : theme.textPrimary },
        ]}
      >
        {pair.to}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    borderWidth: BorderWidth.hairline,
    borderRadius: Radius.pill,
  },
  code: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
  },
});
