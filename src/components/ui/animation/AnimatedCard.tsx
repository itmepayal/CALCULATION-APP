import React from "react";
import { type StyleProp, type ViewStyle } from "react-native";
import Animated from "react-native-reanimated";
import { AnimatedPressable } from "@/components/ui/AnimatedPressable";
import { useEntranceAnimation } from "@/components/ui/animation/hooks";
import { MOTION } from "@/constants/motion";

export interface AnimatedCardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  index?: number;
  animateEntrance?: boolean;
  pressedScale?: number;
  accessibilityRole?: "button" | "none";
  accessibilityLabel?: string;
}

/**
 * Reusable card with optional staggered UI-thread entrance and 3D-inspired tactile press.
 */
export function AnimatedCard({
  children,
  onPress,
  style,
  index = 0,
  animateEntrance = false,
  pressedScale = MOTION.cardPressScale,
  accessibilityRole,
  accessibilityLabel,
}: AnimatedCardProps) {
  const entranceStyle = useEntranceAnimation({
    index: animateEntrance ? index : 0,
    durationMs: animateEntrance ? MOTION.normalMs : 0,
    translateY: animateEntrance ? 10 : 0,
    initialScale: animateEntrance ? 0.985 : 1,
  });

  if (onPress) {
    return (
      <Animated.View style={animateEntrance ? entranceStyle : undefined}>
        <AnimatedPressable
          onPress={onPress}
          pressedScale={pressedScale}
          pressTranslateY={MOTION.depth3D.pressTranslateY}
          accessibilityRole={accessibilityRole ?? "button"}
          accessibilityLabel={accessibilityLabel}
          style={style}
        >
          {children}
        </AnimatedPressable>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[animateEntrance ? entranceStyle : undefined, style]}>
      {children}
    </Animated.View>
  );
}
