import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  AppState,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BorderWidth, Radius, Spacing } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import {
  getGreetingInfo,
  getMsUntilNextGreetingBoundary,
  GreetingInfo,
  GreetingLocale,
} from "@/utils/greeting";

export interface DynamicGreetingProps {
  displayName?: string | null;
  subtitle?: string;
  locale?: GreetingLocale;
}

export function DynamicGreeting({
  displayName,
  subtitle,
  locale = "en",
}: DynamicGreetingProps) {
  const { isDark, theme, animationsEnabled } = useAppTheme();
  const [now, setNow] = useState<Date>(() => new Date());
  const [reduceMotion, setReduceMotion] = useState(false);
  const [fadeAnim] = useState(() => new Animated.Value(1));

  const info: GreetingInfo = useMemo(
    () => getGreetingInfo(now, { displayName, subtitle, locale }),
    [displayName, locale, now, subtitle],
  );

  const prevPeriodRef = useRef(info.period);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(enabled);
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduceMotion,
    );
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const refreshNow = useCallback(() => {
    setNow(new Date());
  }, []);

  // Keep a single low-frequency check so clock and timezone changes made while
  // the app is open are picked up. The next greeting boundary remains the
  // primary wake-up time; the cap also detects system clock changes promptly.
  useEffect(() => {
    const ms = Math.min(getMsUntilNextGreetingBoundary(now), 60_000);
    const timer = setTimeout(() => {
      refreshNow();
    }, ms);
    return () => clearTimeout(timer);
  }, [now, refreshNow]);

  // Recalculate immediately when the app returns to foreground (handles sleep, midnight, timezone changes)
  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        refreshNow();
      }
    });
    return () => sub.remove();
  }, [refreshNow]);

  // Subtle fade transition only when the greeting period changes
  useEffect(() => {
    if (prevPeriodRef.current === info.period) return;
    prevPeriodRef.current = info.period;

    if (!animationsEnabled || reduceMotion) return;
    fadeAnim.setValue(0.35);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 280,
      useNativeDriver: true,
    }).start();
  }, [animationsEnabled, fadeAnim, info.period, reduceMotion]);

  const periodAccent = isDark ? info.visual.accentDark : info.visual.accentLight;
  const periodBg = isDark ? info.visual.softBgDark : info.visual.softBgLight;

  return (
    <Animated.View
      style={[styles.container, { opacity: fadeAnim }]}
      accessible
      accessibilityRole="header"
      accessibilityLabel={info.accessibilityLabel}
    >
      <View
        style={[
          styles.iconBadge,
          {
            backgroundColor: periodBg,
            borderColor: theme.borderSubtle,
          },
        ]}
      >
        <Ionicons name={info.icon} size={20} color={periodAccent} />
      </View>

      <View style={styles.textCol}>
        <Text
          style={[styles.title, { color: theme.textPrimary }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
        >
          {info.title}
        </Text>
        <Text
          style={[styles.subtitle, { color: theme.textSecondary }]}
          numberOfLines={1}
        >
          {info.subtitle}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  textCol: {
    flex: 1,
    justifyContent: "center",
    gap: 1,
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: 21,
    lineHeight: 26,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    lineHeight: 16,
  },
});
