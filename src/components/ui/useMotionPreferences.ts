import { useReducedMotion } from "react-native-reanimated";
import { useAppTheme } from "@/context/ThemeContext";

export function useMotionPreferences() {
  const { animationsEnabled } = useAppTheme();
  const systemPrefersReducedMotion = useReducedMotion();
  return {
    animationsEnabled,
    motionEnabled: animationsEnabled && !systemPrefersReducedMotion,
  };
}
