import React from "react";
import { type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  FadeInDown,
  FadeOut,
  LinearTransition,
  ReduceMotion,
} from "react-native-reanimated";
import { MOTION } from "@/constants/motion";
import { useMotionPreferences } from "@/components/ui/useMotionPreferences";

export interface AnimatedListItemProps {
  children: React.ReactNode;
  index?: number;
  style?: StyleProp<ViewStyle>;
  enableLayout?: boolean;
}

/**
 * Staggered list item entrance & smooth layout reflow for FlatList / ScrollView items.
 */
export function AnimatedListItem({
  children,
  index = 0,
  style,
  enableLayout = true,
}: AnimatedListItemProps) {
  const { motionEnabled } = useMotionPreferences();
  const delay = Math.min(index, MOTION.maxStaggerIndex) * MOTION.staggerStepMs;

  return (
    <Animated.View
      entering={
        motionEnabled
          ? FadeInDown.delay(delay)
              .duration(MOTION.normalMs)
              .reduceMotion(ReduceMotion.System)
          : undefined
      }
      exiting={
        motionEnabled
          ? FadeOut.duration(MOTION.fastMs).reduceMotion(ReduceMotion.System)
          : undefined
      }
      layout={
        motionEnabled && enableLayout
          ? LinearTransition.springify()
              .damping(20)
              .stiffness(240)
              .reduceMotion(ReduceMotion.System)
          : undefined
      }
      style={style}
    >
      {children}
    </Animated.View>
  );
}
