import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { AppBadge, AppCard } from "@/components/ui/Primitives";
import { NetworkErrorMessage } from "@/components/ui/FeedbackHost";
import { Spacing } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import { CURRENCY_RATE_PROVIDER } from "@/utils/currency";

export type CurrencyRateStatus =
  | "loading"
  | "updated"
  | "cached"
  | "offline"
  | "unavailable"
  | "historical";

export function CurrencyRateInfo({
  rateStatus,
  rateDate,
  historicalDate,
  fetchedAt,
  historicalLoading,
  hasRates,
}: {
  rateStatus: CurrencyRateStatus;
  rateDate: string;
  historicalDate: string;
  fetchedAt?: number;
  historicalLoading: boolean;
  hasRates: boolean;
}) {
  const { accent, theme } = useAppTheme();

  const statusLabel =
    rateStatus === "updated"
      ? "Reference rates"
      : rateStatus === "cached"
        ? "Cached reference rates"
        : rateStatus === "offline"
          ? "Offline · cached"
          : rateStatus === "historical"
            ? "Historical rates"
            : rateStatus === "unavailable"
              ? "Rates unavailable"
              : "Loading rates";

  const badgeTone =
    rateStatus === "updated"
      ? "success"
      : rateStatus === "offline" || rateStatus === "unavailable"
        ? "warning"
        : "accent";

  const dotColor =
    rateStatus === "updated"
      ? theme.success
      : rateStatus === "offline" || rateStatus === "unavailable"
        ? theme.warning
        : accent;

  const warningMessage =
    rateStatus === "unavailable"
      ? "Rates are unavailable. Check your connection and retry."
      : rateStatus === "offline"
        ? "Using cached reference rates. Values may be stale."
        : "";

  return (
    <View style={styles.wrap}>
      <AppCard variant="basic" style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.statusLeft}>
            <View style={[styles.dot, { backgroundColor: dotColor }]} />
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              {statusLabel}
            </Text>
            {historicalLoading ? (
              <ActivityIndicator size="small" color={accent} />
            ) : null}
          </View>
          <AppBadge label={CURRENCY_RATE_PROVIDER} tone={badgeTone} />
        </View>

        {hasRates ? (
          <Text style={[styles.meta, { color: theme.textSecondary }]}>
            {rateStatus === "historical"
              ? `Requested ${historicalDate} · observation ${rateDate}`
              : fetchedAt
                ? `Observation ${rateDate} · saved ${new Date(fetchedAt).toLocaleString()}`
                : `Observation ${rateDate}`}
          </Text>
        ) : (
          <Text style={[styles.meta, { color: theme.textSecondary }]}>
            Loading supported currencies and reference rates…
          </Text>
        )}
      </AppCard>

      {warningMessage ? <NetworkErrorMessage message={warningMessage} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
  },
  card: {
    padding: Spacing.md,
    gap: 6,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  statusLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  title: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
  },
  meta: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    lineHeight: 16,
  },
});
