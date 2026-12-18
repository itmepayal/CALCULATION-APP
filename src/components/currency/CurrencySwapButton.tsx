import React, { useState } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BorderWidth } from "@/constants/calc-theme";
import { useAppTheme } from "@/context/ThemeContext";
import { useMotionPreferences } from "@/components/ui/useMotionPreferences";

export function CurrencySwapButton({ onPress }: { onPress: () => void }) {
  const { accent, theme, triggerHaptic } = useAppTheme();
  const { motionEnabled } = useMotionPreferences();
  const [rotation] = useState(() => new Animated.Value(0));

  const handlePress = () => {
    triggerHaptic("light");
    if (motionEnabled) {
      rotation.setValue(0);
      Animated.timing(rotation, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) rotation.setValue(0);
      });
    }
    onPress();
  };

  const spin = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  return (
    <View style={styles.row}>
      <View style={[styles.line, { backgroundColor: theme.divider }]} />
      <Pressable
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel="Swap source and target currencies"
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: theme.accentSoftBg,
            borderColor: theme.accentSoftBorder,
          },
        pressed && motionEnabled && { opacity: 0.78, transform: [{ scale: 0.96 }] },
        ]}
      >
        <Animated.View style={{ transform: [{ rotate: spin }] }}>
          <Ionicons name="swap-vertical" size={19} color={accent} />
        </Animated.View>
      </Pressable>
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
