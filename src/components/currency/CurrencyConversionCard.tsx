import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppCard } from "@/components/ui/Primitives";
import { FormErrorMessage } from "@/components/ui/FeedbackHost";
import { BorderWidth, Radius, Spacing } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import { CurrencyOption } from "@/utils/currency";
import { CurrencyInputCard } from "@/components/currency/CurrencyInputCard";
import { CurrencyResultCard } from "@/components/currency/CurrencyResultCard";
import { CurrencySwapButton } from "@/components/currency/CurrencySwapButton";

export function CurrencyConversionCard({
  fromCurrency,
  toCurrency,
  amount,
  output,
  error,
  hasValidResult,
  pairRateText,
  inverseRateText,
  isPairFavorite,
  onChangeAmount,
  onOpenFromSelector,
  onOpenToSelector,
  onSwap,
  onTogglePairFavorite,
  onCopyResult,
  onCopyConversion,
  onSave,
  onShare,
}: {
  fromCurrency: CurrencyOption;
  toCurrency: CurrencyOption;
  amount: string;
  output: string;
  error: string;
  hasValidResult: boolean;
  pairRateText: string;
  inverseRateText?: string;
  isPairFavorite: boolean;
  onChangeAmount: (text: string) => void;
  onOpenFromSelector: () => void;
  onOpenToSelector: () => void;
  onSwap: () => void;
  onTogglePairFavorite: () => void;
  onCopyResult: () => void;
  onCopyConversion: () => void;
  onSave: () => void;
  onShare: () => void;
}) {
  const { accent, theme } = useAppTheme();

  return (
    <AppCard variant="elevated" style={styles.card}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>
            Convert currency
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            Enter an amount and choose both currencies
          </Text>
        </View>
        <Pressable
          onPress={onTogglePairFavorite}
          accessibilityRole="button"
          accessibilityLabel={`${isPairFavorite ? "Remove" : "Add"} favorite pair`}
          style={({ pressed }) => [
            styles.savePairPill,
            {
              backgroundColor: theme.accentSoftBg,
              borderColor: theme.accentSoftBorder,
            },
            pressed && { opacity: 0.78 },
          ]}
        >
          <Ionicons
            name={isPairFavorite ? "star" : "star-outline"}
            size={14}
            color={accent}
          />
          <Text style={[styles.savePairText, { color: accent }]}>
            {isPairFavorite ? "Saved" : "Save pair"}
          </Text>
        </Pressable>
      </View>

      <CurrencyInputCard
        currency={fromCurrency}
        amount={amount}
        onChangeAmount={onChangeAmount}
        onOpenSelector={onOpenFromSelector}
      />

      <CurrencySwapButton onPress={onSwap} />

      <CurrencyResultCard
        currency={toCurrency}
        output={output}
        hasValidResult={hasValidResult}
        onOpenSelector={onOpenToSelector}
      />

      {error ? <FormErrorMessage message={error} /> : null}

      <View
        style={[
          styles.rateBanner,
          {
            backgroundColor: theme.cardSecondary,
            borderColor: theme.borderSubtle,
          },
        ]}
      >
        <Ionicons name="swap-horizontal" size={15} color={accent} />
        <View style={styles.rateTextWrap}>
          <Text
            numberOfLines={1}
            style={[styles.rateText, { color: theme.textPrimary }]}
          >
            {pairRateText}
          </Text>
          {inverseRateText ? (
            <Text
              numberOfLines={1}
              style={[styles.inverseText, { color: theme.textMuted }]}
            >
              {inverseRateText}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.actionGrid}>
        <ActionChip icon="copy-outline" label="Copy" onPress={onCopyResult} />
        <ActionChip
          icon="document-text-outline"
          label="Equation"
          onPress={onCopyConversion}
        />
        <ActionChip icon="bookmark-outline" label="Save" onPress={onSave} />
        <ActionChip icon="share-outline" label="Share" onPress={onShare} />
      </View>
    </AppCard>
  );
}

function ActionChip({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  const { accent, theme } = useAppTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.actionBtn,
        {
          backgroundColor: theme.cardSecondary,
          borderColor: theme.border,
        },
        pressed && { opacity: 0.78 },
      ]}
    >
      <Ionicons name={icon} size={15} color={accent} />
      <Text style={[styles.actionLabel, { color: theme.textPrimary }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.md,
    gap: 10,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingBottom: 2,
  },
  title: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
  },
  subtitle: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    marginTop: 2,
  },
  savePairPill: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    borderWidth: BorderWidth.hairline,
    borderRadius: Radius.pill,
  },
  savePairText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
  },
  rateBanner: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: Radius.sm + 2,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  rateTextWrap: {
    flex: 1,
    gap: 1,
  },
  rateText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
  inverseText: {
    fontFamily: FontFamily.regular,
    fontSize: 10,
    fontVariant: ["tabular-nums"],
  },
  actionGrid: {
    flexDirection: "row",
    gap: 6,
  },
  actionBtn: {
    flex: 1,
    minWidth: 0,
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 6,
    borderWidth: BorderWidth.hairline,
    borderRadius: Radius.sm + 2,
  },
  actionLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 11,
  },
});
