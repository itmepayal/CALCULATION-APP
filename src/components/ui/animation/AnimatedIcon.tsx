import React, { useEffect } from "react";
import { type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { MOTION } from "@/constants/motion";
import { useMotionPreferences } from "@/components/ui/useMotionPreferences";

export interface AnimatedIconProps {
  children: React.ReactNode;
  active?: boolean;
  rotateDeg?: number;
  activeScale?: number;
  trigger?: unknown;
  style?: StyleProp<ViewStyle>;
}

/**
 * Reusable icon container with UI-thread spring bounce & rotation micro-interactions.
 */
export function AnimatedIcon({
  children,
  active = false,
  rotateDeg = 0,
  activeScale = 1.12,
  trigger,
  style,
}: AnimatedIconProps) {
  const { motionEnabled } = useMotionPreferences();
  const scale = useSharedValue(1);
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (!motionEnabled) {
      cancelAnimation(scale);
      cancelAnimation(rotation);
      scale.set(1);
      rotation.set(0);
      return;
    }

    if (active) {
      scale.set(
        withSequence(
          withSpring(activeScale, MOTION.springs.bouncy),
          withSpring(1, MOTION.springs.snappy),
        ),
      );
    } else {
      scale.set(withSpring(1, MOTION.springs.snappy));
    }

    return () => {
      cancelAnimation(scale);
      cancelAnimation(rotation);
    };
  }, [active, activeScale, motionEnabled, rotation, scale]);

  useEffect(() => {
    if (trigger === undefined) return;
    if (!motionEnabled) {
      rotation.set(0);
      return;
    }
    if (rotateDeg !== 0) {
      rotation.set(0);
      rotation.set(
        withTiming(rotateDeg, {
          duration: MOTION.normalMs,
          easing: MOTION.easing.decelerate,
        }),
      );
    } else {
      scale.set(
        withSequence(
          withSpring(activeScale, MOTION.springs.bouncy),
          withSpring(1, MOTION.springs.snappy),
        ),
      );
    }
  }, [activeScale, motionEnabled, rotateDeg, rotation, scale, trigger]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { rotate: `${rotation.value}deg` },
    ],
  }));

  return (
    <Animated.View style={[animatedStyle, style]}>
      {children}
    </Animated.View>
  );
}
