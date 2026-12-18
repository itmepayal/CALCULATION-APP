import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BorderWidth } from "@/constants/calc-theme";
import { useAppTheme } from "@/context/ThemeContext";
import { getCurrencyMetadata } from "@/utils/currencyMetadata";

export function CurrencyFlag({
  code,
  size = 34,
}: {
  code: string;
  size?: number;
}) {
  const { theme } = useAppTheme();
  const meta = getCurrencyMetadata(code);
  const flag = meta?.flag;
  const isRegional = meta?.flagKind === "regional" || meta?.flagKind === "supranational";

  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: theme.cardSecondary,
          borderColor: theme.borderSubtle,
        },
      ]}
    >
      {flag ? (
        <Text style={{ fontSize: Math.round(size * 0.54) }}>{flag}</Text>
      ) : (
        <Ionicons
          name={isRegional ? "globe-outline" : "cash-outline"}
          size={Math.round(size * 0.5)}
          color={theme.textSecondary}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
});
