import React from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import { useAppTheme } from "@/context/ThemeContext";

interface Props {
  height?: number;
  variant?: "home" | "splash";
}

export function AuroraHeaderBg({ height = 260, variant = "home" }: Props) {
  const { accent, theme, isDark } = useAppTheme();

  return (
    <View style={[styles.wrap, { height }]} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 400 260" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="orb1" cx="50%" cy="35%" r="60%">
            <Stop
              offset="0%"
              stopColor={accent}
              stopOpacity={variant === "splash" ? "0.35" : isDark ? "0.22" : "0.14"}
            />
            <Stop offset="60%" stopColor={accent} stopOpacity={isDark ? "0.06" : "0.04"} />
            <Stop offset="100%" stopColor={theme.background} stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id="wave1" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={accent} stopOpacity={isDark ? "0.28" : "0.14"} />
            <Stop
              offset="50%"
              stopColor={theme.auroraWaveSecondary}
              stopOpacity={isDark ? "0.12" : "0.06"}
            />
            <Stop offset="100%" stopColor={theme.background} stopOpacity="0" />
          </LinearGradient>
        </Defs>

        <Rect x="0" y="0" width="400" height="260" fill="url(#orb1)" />
        <Path
          d="M-20 140 C 80 70, 210 210, 420 110 L 420 260 L -20 260 Z"
          fill="url(#wave1)"
        />
        <Path
          d="M-20 185 C 120 120, 260 230, 420 165"
          stroke={accent}
          strokeOpacity={isDark ? "0.22" : "0.18"}
          strokeWidth="1.6"
          fill="none"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    overflow: "hidden",
  },
});
