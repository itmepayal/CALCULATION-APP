import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BorderWidth, Radius } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import { CurrencyPair } from "@/utils/currency";
import { CurrencyFlag } from "@/components/currency/CurrencyFlag";
import { CurrencyPairChip } from "@/components/currency/CurrencyPairChip";

export function CurrencyFavoriteList({
  favoriteCodes,
  favoritePairs,
  from,
  to,
  onSelectCode,
  onSelectPair,
}: {
  favoriteCodes: string[];
  favoritePairs: CurrencyPair[];
  from: string;
  to: string;
  onSelectCode: (code: string) => void;
  onSelectPair: (pair: CurrencyPair) => void;
}) {
  const { accent, theme } = useAppTheme();

  if (favoriteCodes.length === 0 && favoritePairs.length === 0) {
    return null;
  }

  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <Text style={[styles.title, { color: theme.textPrimary }]}>
          Your favorites
        </Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          Saved currencies and pairs
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {favoriteCodes.map((code) => (
          <Pressable
            key={`fav-code-${code}`}
            onPress={() => onSelectCode(code)}
            accessibilityRole="button"
            accessibilityLabel={`Set target currency to ${code}`}
            style={({ pressed }) => [
              styles.codeChip,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
              },
              pressed && { opacity: 0.78 },
            ]}
          >
            <CurrencyFlag code={code} size={20} />
            <Text style={[styles.codeText, { color: theme.textPrimary }]}>
              {code}
            </Text>
            <Ionicons name="star" size={12} color={accent} />
          </Pressable>
        ))}

        {favoritePairs.map((pair) => (
          <CurrencyPairChip
            key={`fav-pair-${pair.from}-${pair.to}`}
            pair={pair}
            selected={pair.from === from && pair.to === to}
            onPress={() => onSelectPair(pair)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 8,
  },
  heading: {
    gap: 2,
  },
  title: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
  },
  subtitle: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
  },
  chips: {
    gap: 7,
    paddingVertical: 2,
  },
  codeChip: {
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
  },
  codeText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
  },
});
