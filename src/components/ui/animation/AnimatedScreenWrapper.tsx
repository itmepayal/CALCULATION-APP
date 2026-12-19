import React from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  FadeIn,
  FadeInLeft,
  FadeInRight,
  FadeOut,
  FadeOutLeft,
  FadeOutRight,
  ReduceMotion,
} from "react-native-reanimated";
import { MOTION } from "@/constants/motion";
import { useMotionPreferences } from "@/components/ui/useMotionPreferences";

export type ScreenTransitionType = "tab" | "push" | "pop";

export interface AnimatedScreenWrapperProps {
  screenKey: string;
  transitionType?: ScreenTransitionType;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Direction-aware screen transition wrapper:
 * - "tab": crisp cross-fade without jarring horizontal slide
 * - "push": smooth forward slide-in from right + fade
 * - "pop": smooth back slide-in from left + fade
 */
export function AnimatedScreenWrapper({
  screenKey,
  transitionType = "push",
  children,
  style,
}: AnimatedScreenWrapperProps) {
  const { motionEnabled } = useMotionPreferences();

  const entering = !motionEnabled
    ? undefined
    : transitionType === "tab"
      ? FadeIn.duration(MOTION.tabEnterMs).reduceMotion(ReduceMotion.System)
      : transitionType === "pop"
        ? FadeInLeft.duration(MOTION.screenEnterMs).reduceMotion(
            ReduceMotion.System,
          )
        : FadeInRight.duration(MOTION.screenEnterMs).reduceMotion(
            ReduceMotion.System,
          );

  const exiting = !motionEnabled
    ? undefined
    : transitionType === "tab"
      ? FadeOut.duration(MOTION.tabExitMs).reduceMotion(ReduceMotion.System)
      : transitionType === "pop"
        ? FadeOutRight.duration(MOTION.screenExitMs).reduceMotion(
            ReduceMotion.System,
          )
        : FadeOutLeft.duration(MOTION.screenExitMs).reduceMotion(
            ReduceMotion.System,
          );

  return (
    <Animated.View
      key={screenKey}
      entering={entering}
      exiting={exiting}
      style={[styles.fill, style]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFill,
  },
});
