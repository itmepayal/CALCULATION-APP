import React, { useEffect, useState } from "react";
import { Animated, StyleSheet } from "react-native";
import { AppCard } from "@/components/ui/Primitives";
import { Radius, Spacing } from "@/constants/calc-theme";
import { useAppTheme } from "@/context/ThemeContext";
import { useMotionPreferences } from "@/components/ui/useMotionPreferences";

export function CurrencyLoadingSkeleton() {
  const { theme } = useAppTheme();
  const { motionEnabled } = useMotionPreferences();
  const [pulse] = useState(() => new Animated.Value(0.5));

  useEffect(() => {
    if (!motionEnabled) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 750,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [motionEnabled, pulse]);

  const blockStyle = {
    backgroundColor: theme.cardSecondary,
    opacity: pulse,
  };

  return (
    <AppCard variant="elevated" style={styles.card}>
      <Animated.View style={[styles.barShort, blockStyle]} />
      <Animated.View style={[styles.panel, blockStyle]} />
      <Animated.View style={[styles.circle, blockStyle]} />
      <Animated.View style={[styles.panel, blockStyle]} />
      <Animated.View style={[styles.barLong, blockStyle]} />
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.md,
    gap: 12,
  },
  barShort: {
    height: 16,
    width: "45%",
    borderRadius: Radius.sm,
  },
  panel: {
    height: 98,
    borderRadius: Radius.md,
  },
  circle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignSelf: "center",
  },
  barLong: {
    height: 40,
    borderRadius: Radius.sm + 2,
  },
});
