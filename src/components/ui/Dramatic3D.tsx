import { AnimatedPressable } from "@/components/ui/AnimatedPressable";
import { BorderWidth } from "@/constants/calc-theme";
import { MOTION } from "@/constants/motion";
import { useAppTheme } from "@/context/ThemeContext";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";

export function TactilePressable3D({
  onPress,
  style,
  children,
  hitSlop,
  accessibilityRole,
  accessibilityLabel,
}: {
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
  hitSlop?: number;
  accessibilityRole?: "button";
  accessibilityLabel?: string;
}) {
  return (
    <AnimatedPressable
      onPress={onPress}
      hitSlop={hitSlop}
      pressedScale={MOTION.cardPressScale}
      pressTranslateY={MOTION.depth3D.pressTranslateY}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      style={style}
    >
      {children}
    </AnimatedPressable>
  );
}

export function DramaticIcon3D({
  name,
  tint,
  bg,
  size = 44,
  iconSize = 23,
}: {
  name: keyof typeof MaterialCommunityIcons.glyphMap;
  tint: string;
  bg: string;
  size?: number;
  iconSize?: number;
}) {
  const { theme } = useAppTheme();

  return (
    <View
      style={[
        styles.iconOuter,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.28),
          backgroundColor: bg,
          borderColor: theme.borderSubtle,
        },
      ]}
    >
      <MaterialCommunityIcons name={name} size={iconSize} color={tint} />
    </View>
  );
}

const styles = StyleSheet.create({
  iconOuter: {
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
});
