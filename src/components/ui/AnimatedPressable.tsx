import { useMotionPreferences } from "@/components/ui/useMotionPreferences";
import { MOTION } from "@/constants/motion";
import React from "react";
import {
  Animated,
  Pressable,
  type PressableProps,
  type PressableStateCallbackType,
} from "react-native";

type Props = PressableProps & { pressedScale?: number };

const AnimatedPressableBase = Animated.createAnimatedComponent(Pressable);

export const AnimatedPressable = React.forwardRef<
  React.ComponentRef<typeof Pressable>,
  Props
>(function AnimatedPressable(
  {
    children,
    onPressIn,
    onPressOut,
    disabled,
    style,
    pressedScale = MOTION.pressScale,
    ...props
  },
  ref,
) {
  const { motionEnabled } = useMotionPreferences();
  const scale = React.useRef(new Animated.Value(1)).current;
  const [pressed, setPressed] = React.useState(false);
  const usesStyleFn = typeof style === "function";

  // Motion OFF hone par ya unmount par animation rok do aur scale reset karo
  React.useEffect(() => {
    if (!motionEnabled) {
      scale.stopAnimation();
      scale.setValue(1);
    }
    return () => scale.stopAnimation();
  }, [motionEnabled, scale]);

  const animateTo = (toValue: number) => {
    Animated.spring(scale, {
      toValue,
      friction: MOTION.spring.friction,
      tension: MOTION.spring.tension,
      useNativeDriver: true,
    }).start();
  };

  // Animated component function-style support nahi karta, isliye yahin resolve karte hain
  const resolvedStyle = usesStyleFn
    ? (style as (state: PressableStateCallbackType) => any)({
        pressed,
        hovered: false,
      } as PressableStateCallbackType)
    : style;

  return (
    <AnimatedPressableBase
      {...props}
      ref={ref as React.Ref<any>}
      disabled={disabled}
      style={[resolvedStyle, { transform: [{ scale }] }]}
      onPressIn={(event) => {
        if (usesStyleFn) setPressed(true);
        if (!disabled && motionEnabled) animateTo(pressedScale);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        if (usesStyleFn) setPressed(false);
        if (motionEnabled) animateTo(1);
        else scale.setValue(1);
        onPressOut?.(event);
      }}
    >
      {children}
    </AnimatedPressableBase>
  );
});
