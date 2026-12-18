import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppButton, AppCard } from "@/components/ui/Primitives";
import { Spacing } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";

export function CurrencyErrorState({
  onRetry,
  retrying,
}: {
  onRetry: () => void;
  retrying: boolean;
}) {
  const { theme } = useAppTheme();

  return (
    <AppCard variant="elevated" style={styles.card}>
      <View
        style={[
          styles.iconWrap,
          { backgroundColor: theme.cardSecondary },
        ]}
      >
        <Ionicons name="cloud-offline-outline" size={26} color={theme.warning} />
      </View>
      <Text style={[styles.title, { color: theme.textPrimary }]}>
        Exchange rates unavailable
      </Text>
      <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
        Could not reach the exchange-rate service and no cached rates are saved
        on this device yet.
      </Text>
      <AppButton
        title="Retry"
        leftIcon="refresh"
        onPress={onRetry}
        loading={retrying}
        compact
      />
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.lg,
    alignItems: "center",
    gap: 10,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
    marginBottom: 4,
  },
});
