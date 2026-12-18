import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BorderWidth, Radius, Spacing } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";

export function CurrencyHistoricalLookup({
  historicalDate,
  historicalLoading,
  hasHistoricalRates,
  onChangeDate,
  onLoadDate,
  onResetLatest,
}: {
  historicalDate: string;
  historicalLoading: boolean;
  hasHistoricalRates: boolean;
  onChangeDate: (text: string) => void;
  onLoadDate: () => void;
  onResetLatest: () => void;
}) {
  const { accent, theme } = useAppTheme();
  const [expanded, setExpanded] = useState(false);

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => setExpanded((prev) => !prev)}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        style={[
          styles.toggle,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={styles.toggleLeft}>
          <Ionicons
            name="calendar-outline"
            size={18}
            color={accent}
          />
          <View style={{ flex: 1 }}>
            <Text style={[styles.toggleTitle, { color: theme.textPrimary }]}>
              Historical rates
            </Text>
            <Text style={[styles.toggleHint, { color: theme.textMuted }]}>
              Look up a past reference date
            </Text>
          </View>
        </View>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={17}
          color={theme.textMuted}
        />
      </Pressable>

      {expanded ? (
        <View
          style={[
            styles.panel,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.infoText, { color: theme.textSecondary }]}>
            Enter a past date as YYYY-MM-DD; the provider returns the nearest
            available business-day observation.
          </Text>
          <View style={styles.controls}>
            <TextInput
              value={historicalDate}
              onChangeText={onChangeDate}
              placeholder="2025-01-15"
              placeholderTextColor={theme.textMuted}
              keyboardType="numbers-and-punctuation"
              autoCapitalize="none"
              accessibilityLabel="Historical exchange-rate date"
              style={[
                styles.dateInput,
                {
                  backgroundColor: theme.inputBackground,
                  borderColor: theme.inputBorder,
                  color: theme.textPrimary,
                },
              ]}
            />
            <Pressable
              onPress={onLoadDate}
              disabled={historicalLoading}
              accessibilityRole="button"
              style={[styles.loadBtn, { backgroundColor: accent }]}
            >
              {historicalLoading ? (
                <ActivityIndicator
                  size="small"
                  color={theme.primaryForeground}
                />
              ) : (
                <Text
                  style={[
                    styles.loadBtnText,
                    { color: theme.primaryForeground },
                  ]}
                >
                  Load date
                </Text>
              )}
            </Pressable>
          </View>
          {hasHistoricalRates ? (
            <Pressable onPress={onResetLatest} accessibilityRole="button">
              <Text style={[styles.resetLink, { color: accent }]}>
                Return to latest rates
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
  },
  toggle: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    borderWidth: BorderWidth.hairline,
    borderRadius: Radius.md,
  },
  toggleLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  toggleTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
  },
  toggleHint: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
  },
  panel: {
    borderWidth: BorderWidth.hairline,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 10,
  },
  infoText: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    lineHeight: 16,
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dateInput: {
    flex: 1,
    minHeight: 44,
    borderWidth: BorderWidth.hairline,
    borderRadius: Radius.sm + 2,
    paddingHorizontal: 10,
    fontFamily: FontFamily.medium,
    fontSize: 13,
  },
  loadBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: Radius.sm + 2,
    alignItems: "center",
    justifyContent: "center",
  },
  loadBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
  },
  resetLink: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
  },
});
