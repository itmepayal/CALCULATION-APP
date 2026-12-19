import { useEffect } from "react";
import {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type WithSpringConfig,
} from "react-native-reanimated";
import { MOTION } from "@/constants/motion";
import { useMotionPreferences } from "@/components/ui/useMotionPreferences";

/**
 * UI-thread spring press feedback with optional subtle 3D depth translation.
 */
export function usePressAnimation(options?: {
  pressedScale?: number;
  translateY?: number;
  springConfig?: WithSpringConfig;
}) {
  const { motionEnabled } = useMotionPreferences();
  const pressedScale = options?.pressedScale ?? MOTION.pressScale;
  const translateY = options?.translateY ?? 0;
  const springConfig = options?.springConfig ?? MOTION.springs.snappy;

  const progress = useSharedValue(0);

  const onPressIn = () => {
    if (!motionEnabled) return;
    progress.set(withSpring(1, springConfig));
  };

  const onPressOut = () => {
    if (!motionEnabled) {
      progress.set(0);
      return;
    }
    progress.set(withSpring(0, springConfig));
  };

  useEffect(() => {
    if (!motionEnabled) {
      cancelAnimation(progress);
      progress.set(0);
    }
    return () => {
      cancelAnimation(progress);
    };
  }, [motionEnabled, progress]);

  const animatedStyle = useAnimatedStyle(() => {
    const scale = 1 - (1 - pressedScale) * progress.value;
    if (translateY === 0) {
      return {
        transform: [{ scale }],
      };
    }
    return {
      transform: [
        { translateY: translateY * progress.value },
        { scale },
      ],
    };
  });

  return {
    progress,
    animatedStyle,
    onPressIn,
    onPressOut,
  };
}

/**
 * Smooth UI-thread entrance animation (fade + slide/scale) with optional stagger.
 */
export function useEntranceAnimation(options?: {
  index?: number;
  delayMs?: number;
  durationMs?: number;
  translateY?: number;
  initialScale?: number;
}) {
  const { motionEnabled } = useMotionPreferences();
  const staggerDelay =
    options?.delayMs ??
    Math.min(options?.index ?? 0, MOTION.maxStaggerIndex) * MOTION.staggerStepMs;
  const duration = options?.durationMs ?? MOTION.normalMs;
  const startY = options?.translateY ?? 10;
  const startScale = options?.initialScale ?? 0.985;

  const opacity = useSharedValue(motionEnabled ? 0 : 1);
  const offset = useSharedValue(motionEnabled ? startY : 0);
  const scale = useSharedValue(motionEnabled ? startScale : 1);

  useEffect(() => {
    if (!motionEnabled) {
      cancelAnimation(opacity);
      cancelAnimation(offset);
      cancelAnimation(scale);
      opacity.value = 1;
      offset.value = 0;
      scale.value = 1;
      return;
    }

    const timingCfg = { duration, easing: MOTION.easing.decelerate };
    opacity.value = withDelay(staggerDelay, withTiming(1, timingCfg));
    offset.value = withDelay(staggerDelay, withSpring(0, MOTION.springs.gentle));
    scale.value = withDelay(staggerDelay, withSpring(1, MOTION.springs.gentle));

    return () => {
      cancelAnimation(opacity);
      cancelAnimation(offset);
      cancelAnimation(scale);
    };
  }, [duration, motionEnabled, offset, opacity, scale, staggerDelay]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: offset.value }, { scale: scale.value }],
  }));

  return animatedStyle;
}

/**
 * Smooth UI-thread opacity fade tied to a boolean state.
 */
export function useFadeAnimation(
  visible: boolean,
  durationMs = MOTION.normalMs,
) {
  const { motionEnabled } = useMotionPreferences();
  const opacity = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    if (!motionEnabled) {
      cancelAnimation(opacity);
      opacity.value = visible ? 1 : 0;
      return;
    }
    opacity.value = withTiming(visible ? 1 : 0, {
      duration: durationMs,
      easing: MOTION.easing.standard,
    });
    return () => cancelAnimation(opacity);
  }, [durationMs, motionEnabled, opacity, visible]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return { opacity, animatedStyle };
}

/**
 * Pop/pulse spring animation when a key/value changes (e.g., calculation result).
 */
export function useScaleAnimation(
  trigger: unknown,
  options?: {
    fromScale?: number;
    springConfig?: WithSpringConfig;
  },
) {
  const { motionEnabled } = useMotionPreferences();
  const fromScale = options?.fromScale ?? 0.96;
  const springConfig = options?.springConfig ?? MOTION.springs.snappy;
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (!motionEnabled) {
      cancelAnimation(scale);
      cancelAnimation(opacity);
      scale.value = 1;
      opacity.value = 1;
      return;
    }
    scale.value = fromScale;
    opacity.value = 0.78;
    scale.value = withSpring(1, springConfig);
    opacity.value = withTiming(1, {
      duration: MOTION.fastMs,
      easing: MOTION.easing.decelerate,
    });
    return () => {
      cancelAnimation(scale);
      cancelAnimation(opacity);
    };
  }, [fromScale, motionEnabled, opacity, scale, springConfig, trigger]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return animatedStyle;
}

/**
 * General-purpose UI-thread spring value hook.
 */
export function useSpringAnimation(
  target: number,
  springConfig: WithSpringConfig = MOTION.springs.snappy,
) {
  const { motionEnabled } = useMotionPreferences();
  const value = useSharedValue(target);

  useEffect(() => {
    if (!motionEnabled) {
      cancelAnimation(value);
      value.value = target;
      return;
    }
    value.value = withSpring(target, springConfig);
    return () => cancelAnimation(value);
  }, [motionEnabled, springConfig, target, value]);

  return value;
}

/**
 * Smooth UI-thread pulse for skeleton loaders, auto-cancelled on unmount/reduced-motion.
 */
export function usePulseAnimation(minOpacity = 0.42, maxOpacity = 0.88) {
  const { motionEnabled } = useMotionPreferences();
  const opacity = useSharedValue(0.65);

  useEffect(() => {
    if (!motionEnabled) {
      cancelAnimation(opacity);
      opacity.value = 0.65;
      return;
    }
    opacity.value = minOpacity;
    opacity.value = withRepeat(
      withSequence(
        withTiming(maxOpacity, {
          duration: 720,
          easing: MOTION.easing.standard,
        }),
        withTiming(minOpacity, {
          duration: 720,
          easing: MOTION.easing.standard,
        }),
      ),
      -1,
      false,
    );
    return () => cancelAnimation(opacity);
  }, [maxOpacity, minOpacity, motionEnabled, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return animatedStyle;
}
