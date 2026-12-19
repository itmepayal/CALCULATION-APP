import { useMotionPreferences } from "@/components/ui/useMotionPreferences";
import { BorderWidth } from "@/constants/calc-theme";
import { MOTION } from "@/constants/motion";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import {
  getGreetingInfo,
  getMsUntilNextGreetingBoundary,
  GreetingInfo,
  GreetingLocale,
} from "@/utils/greeting";
import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, StyleSheet, Text, View } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

export interface DynamicGreetingProps {
  displayName?: string | null;
  subtitle?: string;
  locale?: GreetingLocale;
}

const GAP = 14;
const BADGE_SIZE = 46;
const BADGE_RADIUS = 15;

export function DynamicGreeting({
  displayName,
  subtitle,
  locale = "en",
}: DynamicGreetingProps) {
  const { isDark, theme } = useAppTheme();
  const { motionEnabled } = useMotionPreferences();
  const [now, setNow] = useState<Date>(() => new Date());
  const fadeAnim = useSharedValue(1);

  const info: GreetingInfo = useMemo(
    () => getGreetingInfo(now, { displayName, subtitle, locale }),
    [displayName, locale, now, subtitle],
  );

  const prevPeriodRef = useRef(info.period);

  const refreshNow = useCallback(() => {
    setNow(new Date());
  }, []);

  useEffect(() => {
    const ms = Math.min(getMsUntilNextGreetingBoundary(now), 60_000);
    const timer = setTimeout(refreshNow, ms);
    return () => clearTimeout(timer);
  }, [now, refreshNow]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") refreshNow();
    });
    return () => sub.remove();
  }, [refreshNow]);

  useEffect(() => {
    if (prevPeriodRef.current === info.period) return;
    prevPeriodRef.current = info.period;

    if (!motionEnabled) {
      cancelAnimation(fadeAnim);
      fadeAnim.value = 1;
      return;
    }
    fadeAnim.value = 0.35;
    fadeAnim.value = withTiming(1, {
      duration: 280,
      easing: MOTION.easing.decelerate,
    });
    return () => cancelAnimation(fadeAnim);
  }, [fadeAnim, info.period, motionEnabled]);

  const fadeStyle = useAnimatedStyle(() => ({
    opacity: fadeAnim.value,
  }));

  const periodAccent = isDark
    ? info.visual.accentDark
    : info.visual.accentLight;
  const periodBg = isDark ? info.visual.softBgDark : info.visual.softBgLight;

  return (
    <Animated.View
      style={[styles.container, fadeStyle]}
      accessible
      accessibilityRole="header"
      accessibilityLabel={info.accessibilityLabel}
    >
      <View
        style={[
          styles.iconBadge,
          {
            backgroundColor: periodBg,
            borderColor: periodAccent + "33", // soft accent ring (20% alpha)
          },
        ]}
      >
        <Ionicons name={info.icon} size={22} color={periodAccent} />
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
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: GAP,
  },
  iconBadge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: BADGE_RADIUS,
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  textCol: {
    flex: 1,
    justifyContent: "center",
    gap: 2,
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.1,
  },
});
