import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { AnimatedPressable } from "@/components/ui/AnimatedPressable";
import { BorderWidth } from "@/constants/calc-theme";
import { MOTION } from "@/constants/motion";
import { useAppTheme } from "@/context/ThemeContext";
import { useMotionPreferences } from "@/components/ui/useMotionPreferences";

export function CurrencySwapButton({ onPress }: { onPress: () => void }) {
  const { accent, theme, triggerHaptic } = useAppTheme();
  const { motionEnabled } = useMotionPreferences();
  const rotation = useSharedValue(0);

  const handlePress = () => {
    triggerHaptic("light");
    if (motionEnabled) {
      rotation.set(withSpring(rotation.value + 180, MOTION.springs.snappy));
    }
    onPress();
  };

  useEffect(() => {
    return () => cancelAnimation(rotation);
  }, [rotation]);

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <View style={styles.row}>
      <View style={[styles.line, { backgroundColor: theme.divider }]} />
      <AnimatedPressable
        onPress={handlePress}
        pressedScale={MOTION.pillPressScale}
        accessibilityRole="button"
        accessibilityLabel="Swap source and target currencies"
        style={[
          styles.button,
          {
            backgroundColor: theme.accentSoftBg,
            borderColor: theme.accentSoftBorder,
          },
        ]}
      >
        <Animated.View style={spinStyle}>
          <Ionicons name="swap-vertical" size={19} color={accent} />
        </Animated.View>
      </AnimatedPressable>
      <View style={[styles.line, { backgroundColor: theme.divider }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: -2,
  },
  line: {
    flex: 1,
    height: 1,
  },
  button: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
});
