import React from "react";
import { type StyleProp, type ViewStyle } from "react-native";
import Animated from "react-native-reanimated";
import { usePulseAnimation } from "@/components/ui/animation/hooks";
import { Radius } from "@/constants/calc-theme";
import { useAppTheme } from "@/context/ThemeContext";

export interface AnimatedSkeletonProps {
  height?: number;
  width?: number | `${number}%`;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * UI-thread Reanimated skeleton shimmer/pulse placeholder.
 */
export function AnimatedSkeleton({
  height = 56,
  width = "100%",
  borderRadius = Radius.md,
  style,
}: AnimatedSkeletonProps) {
  const { theme } = useAppTheme();
  const pulseStyle = usePulseAnimation();

  return (
    <Animated.View
      style={[
        {
          height,
          width,
          borderRadius,
          backgroundColor: theme.cardSecondary,
        },
        pulseStyle,
        style,
      ]}
    />
  );
}
