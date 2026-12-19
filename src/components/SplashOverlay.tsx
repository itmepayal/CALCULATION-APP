import { FontFamily } from "@/constants/typography";
import { MOTION } from "@/constants/motion";
import { useAppTheme } from "@/context/ThemeContext";
import { useMotionPreferences } from "@/components/ui/useMotionPreferences";
import { useCallback, useEffect, useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

interface Props {
  onFinish: () => void;
}

export function SplashOverlay({ onFinish }: Props) {
  const { accent, accentText, accentConfig, theme, isDark } = useAppTheme();
  const { motionEnabled } = useMotionPreferences();
  const spin = useSharedValue(0);
  const fade = useSharedValue(1);
  const logoScale = useSharedValue(motionEnabled ? 0.92 : 1);
  const dismissedRef = useRef(false);

  const dismiss = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    if (!motionEnabled) {
      onFinish();
      return;
    }
    fade.set(
      withTiming(
        0,
        { duration: 280, easing: Easing.out(Easing.cubic) },
        (finished) => {
          if (finished) {
            runOnJS(onFinish)();
          }
        },
      ),
    );
  }, [fade, motionEnabled, onFinish]);

  useEffect(() => {
    if (motionEnabled) {
      logoScale.value = withSpring(1, MOTION.springs.gentle);
      spin.value = withRepeat(
        withTiming(360, { duration: 1050, easing: Easing.linear }),
        -1,
        false,
      );
    }

    const timer = setTimeout(() => {
      dismiss();
    }, 1450);

    return () => {
      clearTimeout(timer);
      cancelAnimation(spin);
      cancelAnimation(fade);
      cancelAnimation(logoScale);
    };
  }, [dismiss, fade, logoScale, motionEnabled, spin]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: fade.value,
  }));

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
  }));

  const spinnerStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
  }));

  return (
    <Animated.View
      style={[
        styles.container,
        { backgroundColor: theme.background },
        containerStyle,
      ]}
    >
      <Pressable style={styles.pressable} onPress={dismiss}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%" viewBox="0 0 400 840" preserveAspectRatio="none">
            <Defs>
              <RadialGradient id="splashGlow" cx="50%" cy="38%" r="48%">
                <Stop
                  offset="0%"
                  stopColor={accent}
                  stopOpacity={isDark ? "0.34" : "0.18"}
                />
                <Stop
                  offset="55%"
                  stopColor={theme.auroraWaveSecondary}
                  stopOpacity={isDark ? "0.12" : "0.06"}
                />
                <Stop offset="100%" stopColor={theme.background} stopOpacity="0" />
              </RadialGradient>
              <LinearGradient id="splashWave" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop
                  offset="0%"
                  stopColor={accent}
                  stopOpacity={isDark ? "0.26" : "0.12"}
                />
                <Stop offset="100%" stopColor={theme.background} stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="400" height="840" fill={theme.background} />
            <Rect x="0" y="0" width="400" height="840" fill="url(#splashGlow)" />
            <Path
              d="M-30 330 C 90 220, 260 440, 430 280 L 430 560 C 260 660, 120 490, -30 590 Z"
              fill="url(#splashWave)"
            />
            <Path
              d="M-30 540 C 110 470, 280 650, 430 560"
              stroke={accent}
              strokeOpacity="0.25"
              strokeWidth="2"
              fill="none"
            />
          </Svg>
        </View>

        <Animated.View style={[styles.centerContent, logoStyle]}>
          <View style={styles.logoStage}>
            <View
              style={[
                styles.orbitRing,
                { borderColor: accent, shadowColor: accent },
              ]}
            />
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: theme.splashIconBg,
                  borderColor: accentConfig.softBorder,
                  shadowColor: accent,
                },
              ]}
            >
              <View style={styles.iconGrid}>
                <View style={[styles.cell, { backgroundColor: theme.splashCellBg }]}>
                  <Text style={[styles.cellSymbol, { color: theme.textPrimary }]}>+</Text>
                </View>
                <View style={[styles.cell, { backgroundColor: theme.splashCellBg }]}>
                  <Text style={[styles.cellSymbol, { color: theme.textPrimary }]}>−</Text>
                </View>
                <View style={[styles.cell, { backgroundColor: theme.splashCellBg }]}>
                  <Text style={[styles.cellSymbol, { color: theme.textPrimary }]}>×</Text>
                </View>
                <View style={[styles.cell, { backgroundColor: accent }]}>
                  <Text style={[styles.cellSymbol, { color: accentText }]}>=</Text>
                </View>
              </View>
            </View>
          </View>

          <Text style={styles.brandTitle}>
            <Text style={{ color: theme.textPrimary }}>Cal</Text>
            <Text style={{ color: accent }}>culation</Text>
          </Text>
          <Text
            style={[styles.tagline, { color: theme.textSecondary }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            Smart Calculator for a Smarter You
          </Text>
        </Animated.View>

        <View style={styles.footer}>
          <Animated.View style={spinnerStyle}>
            <Svg width={36} height={36} viewBox="0 0 36 36">
              <Circle
                cx="18"
                cy="18"
                r="14"
                stroke={theme.splashSpinnerTrack}
                strokeWidth="3"
                fill="none"
              />
              <Path
                d="M18 4 A 14 14 0 0 1 32 18"
                stroke={accent}
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />
            </Svg>
          </Animated.View>
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Loading...
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
  },
  pressable: {
    flex: 1,
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 70,
  },
  centerContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  logoStage: {
    width: 148,
    height: 148,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 26,
  },
  orbitRing: {
    position: "absolute",
    width: 138,
    height: 62,
    borderRadius: 69,
    borderWidth: 1.5,
    opacity: 0.45,
    transform: [{ rotate: "-18deg" }],
  },
  iconBox: {
    width: 96,
    height: 96,
    borderRadius: 24,
    borderWidth: 1.5,
    padding: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  iconGrid: {
    width: "100%",
    height: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  cell: {
    width: "44%",
    height: "44%",
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  cellSymbol: {
    fontSize: 20,
    fontFamily: FontFamily.bold,
    lineHeight: 22,
  },
  brandTitle: {
    fontSize: 38,
    fontFamily: FontFamily.bold,
    letterSpacing: -0.5,
    marginBottom: 10,
  },
  tagline: {
    width: "100%",
    fontFamily: FontFamily.regular,
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
  footer: {
    alignItems: "center",
    gap: 10,
  },
  loadingText: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
  },
});
