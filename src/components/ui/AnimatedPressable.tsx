import React from "react";
import {
  Pressable,
  type PressableProps,
  type PressableStateCallbackType,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, { type WithSpringConfig } from "react-native-reanimated";
import { MOTION } from "@/constants/motion";
import { usePressAnimation } from "@/components/ui/animation/hooks";

export type AnimatedPressableProps = PressableProps & {
  pressedScale?: number;
  pressTranslateY?: number;
  springConfig?: WithSpringConfig;
};

const AnimatedPressableBase = Animated.createAnimatedComponent(Pressable);

export const AnimatedPressable = React.forwardRef<
  React.ComponentRef<typeof Pressable>,
  AnimatedPressableProps
>(function AnimatedPressable(
  {
    children,
    onPressIn,
    onPressOut,
    disabled,
    style,
    pressedScale = MOTION.pressScale,
    pressTranslateY = 0,
    springConfig,
    ...props
  },
  ref,
) {
  const { animatedStyle, onPressIn: startPress, onPressOut: endPress } =
    usePressAnimation({
      pressedScale,
      translateY: pressTranslateY,
      springConfig,
    });

  const [pressed, setPressed] = React.useState(false);
  const usesStyleFn = typeof style === "function";

  const resolvedStyle: StyleProp<ViewStyle> = usesStyleFn
    ? (style as (state: PressableStateCallbackType) => StyleProp<ViewStyle>)({
        pressed,
        hovered: false,
      } as PressableStateCallbackType)
    : (style as StyleProp<ViewStyle>);

  return (
    <AnimatedPressableBase
      {...props}
      ref={ref as React.Ref<any>}
      disabled={disabled}
      style={[resolvedStyle, animatedStyle]}
      onPressIn={(event) => {
        if (usesStyleFn) setPressed(true);
        if (!disabled) startPress();
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        if (usesStyleFn) setPressed(false);
        endPress();
        onPressOut?.(event);
      }}
    >
      {children}
    </AnimatedPressableBase>
  );
});
