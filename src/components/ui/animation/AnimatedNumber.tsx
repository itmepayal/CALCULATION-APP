import React, { useEffect, useRef } from "react";
import { type StyleProp, type TextProps, type TextStyle } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { MOTION } from "@/constants/motion";
import { useMotionPreferences } from "@/components/ui/useMotionPreferences";

export interface AnimatedNumberProps extends TextProps {
  value: string;
  /** Only trigger the pop animation when this key/boolean changes or on every value change if omitted */
  animateKey?: unknown;
  fromScale?: number;
  style?: StyleProp<TextStyle>;
}

/**
 * Smooth UI-thread animated number/result text.
 * Never blocks user input or triggers React state updates per frame.
 */
export function AnimatedNumber({
  value,
  animateKey,
  fromScale = 0.96,
  style,
  ...textProps
}: AnimatedNumberProps) {
  const { motionEnabled } = useMotionPreferences();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const isFirstRender = useRef(true);
  const trigger = animateKey !== undefined ? animateKey : value;

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (!motionEnabled) {
      cancelAnimation(scale);
      cancelAnimation(opacity);
      scale.value = 1;
      opacity.value = 1;
      return;
    }
    scale.value = fromScale;
    opacity.value = 0.72;
    scale.value = withSpring(1, MOTION.springs.snappy);
    opacity.value = withTiming(1, {
      duration: MOTION.fastMs,
      easing: MOTION.easing.decelerate,
    });
    return () => {
      cancelAnimation(scale);
      cancelAnimation(opacity);
    };
  }, [fromScale, motionEnabled, opacity, scale, trigger]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.Text {...textProps} style={[style, animatedStyle]}>
      {value}
    </Animated.Text>
  );
}
