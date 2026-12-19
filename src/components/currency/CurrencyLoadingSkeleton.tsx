import React from "react";
import { StyleSheet } from "react-native";
import { AppCard } from "@/components/ui/Primitives";
import { AnimatedSkeleton } from "@/components/ui/animation/AnimatedSkeleton";
import { Radius, Spacing } from "@/constants/calc-theme";

export function CurrencyLoadingSkeleton() {
  return (
    <AppCard variant="elevated" style={styles.card}>
      <AnimatedSkeleton height={16} width="45%" borderRadius={Radius.sm} />
      <AnimatedSkeleton height={98} borderRadius={Radius.md} />
      <AnimatedSkeleton
        height={40}
        width={40}
        borderRadius={20}
        style={styles.circle}
      />
      <AnimatedSkeleton height={98} borderRadius={Radius.md} />
      <AnimatedSkeleton height={40} borderRadius={Radius.sm + 2} />
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.md,
    gap: 12,
  },
  circle: {
    alignSelf: "center",
  },
});
