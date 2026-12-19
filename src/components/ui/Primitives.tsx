import { TactilePressable3D } from "@/components/ui/Dramatic3D";
import { AnimatedPressable } from "@/components/ui/AnimatedPressable";
import { AnimatedSkeleton } from "@/components/ui/animation/AnimatedSkeleton";
import { useMotionPreferences } from "@/components/ui/useMotionPreferences";
import { MOTION } from "@/constants/motion";
import {
  BorderWidth,
  ControlHeight,
  Radius,
  Shadows,
  Spacing,
} from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleProp,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  ViewStyle,
} from "react-native";
import Animated, { FadeInDown, ReduceMotion } from "react-native-reanimated";

/* -------------------------------------------------------------------------- */
/*                                 APP BUTTON                                 */
/* -------------------------------------------------------------------------- */

export type AppButtonVariant =
  | "primary"
  | "secondary"
  | "outlined"
  | "ghost"
  | "destructive"
  | "success";

export interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: AppButtonVariant;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  compact?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function AppButton({
  title,
  onPress,
  variant = "primary",
  leftIcon,
  rightIcon,
  loading = false,
  disabled = false,
  fullWidth = true,
  compact = false,
  accessibilityLabel,
  style,
}: AppButtonProps) {
  const { accent, accentText, theme } = useAppTheme();
  const isDisabled = disabled || loading;

  const palette = (() => {
    if (isDisabled) {
      return {
        bg: theme.disabled,
        fg: theme.disabledText,
        border: theme.border,
      };
    }
    switch (variant) {
      case "secondary":
        return {
          bg: theme.card,
          fg: theme.textPrimary,
          border: theme.border,
        };
      case "outlined":
        return {
          bg: theme.background,
          fg: accent,
          border: accent,
        };
      case "ghost":
        return {
          bg: theme.background,
          fg: theme.textSecondary,
          border: theme.background,
        };
      case "destructive":
        return {
          bg: theme.error,
          fg: theme.switchThumb,
          border: theme.error,
        };
      case "success":
        return {
          bg: theme.success,
          fg: accentText,
          border: theme.success,
        };
      default:
        return {
          bg: accent,
          fg: accentText,
          border: accent,
        };
    }
  })();

  const content = (
    <>
      {loading ? (
        <ActivityIndicator size="small" color={palette.fg} />
      ) : leftIcon ? (
        <Ionicons name={leftIcon} size={compact ? 16 : 18} color={palette.fg} />
      ) : null}
      <Text
        style={[
          styles.btnText,
          compact && styles.btnTextCompact,
          { color: palette.fg },
        ]}
      >
        {title}
      </Text>
      {rightIcon && !loading ? (
        <Ionicons
          name={rightIcon}
          size={compact ? 16 : 18}
          color={palette.fg}
        />
      ) : null}
    </>
  );

  const btnStyle = [
    styles.btnBase,
    compact && styles.btnCompact,
    !fullWidth && styles.btnInline,
    !theme.isDark && variant !== "ghost" && !isDisabled && Shadows.key,
    {
      backgroundColor: palette.bg,
      borderColor: palette.border,
    },
    style,
  ];

  if (isDisabled) {
    return (
      <View
        accessibilityRole="button"
        accessibilityState={{ disabled: true }}
        accessibilityLabel={accessibilityLabel ?? title}
        style={btnStyle}
      >
        {content}
      </View>
    );
  }

  return (
    <TactilePressable3D
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      style={btnStyle}
    >
      {content}
    </TactilePressable3D>
  );
}

/* -------------------------------------------------------------------------- */
/*                                ICON BUTTON                                 */
/* -------------------------------------------------------------------------- */

export function IconButton({
  icon,
  onPress,
  size = 36,
  iconSize = 18,
  color,
  accessibilityLabel,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  size?: number;
  iconSize?: number;
  color?: string;
  accessibilityLabel: string;
}) {
  const { accent, theme } = useAppTheme();

  return (
    <AnimatedPressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.iconBtn,
        {
          width: size,
          height: size,
          borderRadius: Radius.sm + 2,
          backgroundColor: theme.card,
          borderColor: theme.border,
        },
      ]}
    >
      <Ionicons name={icon} size={iconSize} color={color ?? accent} />
    </AnimatedPressable>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  APP CARD                                  */
/* -------------------------------------------------------------------------- */

export function AppCard({
  variant = "elevated",
  children,
  style,
}: {
  variant?: "basic" | "elevated" | "outlined" | "glass";
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { theme } = useAppTheme();

  return (
    <View
      style={[
        styles.cardBase,
        {
          backgroundColor:
            variant === "glass" ? theme.surfaceElevated : theme.card,
          borderColor: theme.border,
        },
        !theme.isDark && variant === "elevated" && Shadows.card,
        style,
      ]}
    >
      {children}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                        BADGE, DIVIDER & SWITCH                             */
/* -------------------------------------------------------------------------- */

export function AppBadge({
  label,
  tone = "accent",
}: {
  label: string;
  tone?: "accent" | "neutral" | "success" | "warning" | "error";
}) {
  const { accent, theme } = useAppTheme();
  const fg =
    tone === "success"
      ? theme.success
      : tone === "warning"
        ? theme.warning
        : tone === "error"
          ? theme.error
          : tone === "neutral"
            ? theme.textSecondary
            : accent;

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor:
            tone === "accent" ? theme.accentSoftBg : theme.cardSecondary,
          borderColor:
            tone === "accent" ? theme.accentSoftBorder : theme.border,
        },
      ]}
    >
      <Text style={[styles.badgeText, { color: fg }]}>{label}</Text>
    </View>
  );
}

export function AppDivider() {
  const { theme } = useAppTheme();
  return <View style={[styles.divider, { backgroundColor: theme.divider }]} />;
}

export function AppSwitch({
  value,
  onValueChange,
}: {
  value: boolean;
  onValueChange: (val: boolean) => void;
}) {
  const { accent, theme } = useAppTheme();
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: theme.switchTrackOff, true: accent }}
      thumbColor={theme.switchThumb}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*                             STATE COMPONENTS                               */
/* -------------------------------------------------------------------------- */

export function LoadingIndicator({ label = "Loading..." }: { label?: string }) {
  const { accent, theme } = useAppTheme();
  return (
    <View style={styles.stateWrap}>
      <ActivityIndicator size="large" color={accent} />
      <Text style={[styles.stateSub, { color: theme.textSecondary }]}>
        {label}
      </Text>
    </View>
  );
}

export function EmptyState({
  icon = "time-outline",
  title,
  message,
  actionLabel,
  onAction,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { theme } = useAppTheme();
  const { motionEnabled } = useMotionPreferences();
  return (
    <Animated.View
      entering={
        motionEnabled
          ? FadeInDown.duration(MOTION.normalMs).reduceMotion(ReduceMotion.System)
          : undefined
      }
    >
      <AppCard style={styles.stateCard}>
        <Ionicons name={icon} size={32} color={theme.textMuted} />
        <Text style={[styles.stateTitle, { color: theme.textPrimary }]}>
          {title}
        </Text>
        <Text style={[styles.stateSub, { color: theme.textMuted }]}>
          {message}
        </Text>
        {actionLabel && onAction ? (
          <AppButton
            title={actionLabel}
            onPress={onAction}
            variant="secondary"
            compact
            fullWidth={false}
          />
        ) : null}
      </AppCard>
    </Animated.View>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  const { theme } = useAppTheme();
  const { motionEnabled } = useMotionPreferences();
  return (
    <Animated.View
      entering={
        motionEnabled
          ? FadeInDown.duration(MOTION.normalMs).reduceMotion(ReduceMotion.System)
          : undefined
      }
    >
      <AppCard style={styles.stateCard}>
        <Ionicons name="alert-circle-outline" size={34} color={theme.error} />
        <Text style={[styles.stateTitle, { color: theme.textPrimary }]}>
          {title}
        </Text>
        <Text style={[styles.stateSub, { color: theme.textSecondary }]}>
          {message}
        </Text>
        {onRetry ? (
          <AppButton
            title="Try Again"
            leftIcon="refresh"
            onPress={onRetry}
            compact
            fullWidth={false}
          />
        ) : null}
      </AppCard>
    </Animated.View>
  );
}

export function SuccessState({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  const { theme } = useAppTheme();
  const { motionEnabled } = useMotionPreferences();
  return (
    <Animated.View
      entering={
        motionEnabled
          ? FadeInDown.duration(MOTION.normalMs).reduceMotion(ReduceMotion.System)
          : undefined
      }
    >
      <AppCard style={styles.stateCard}>
        <Ionicons
          name="checkmark-circle-outline"
          size={34}
          color={theme.success}
        />
        <Text style={[styles.stateTitle, { color: theme.textPrimary }]}>
          {title}
        </Text>
        <Text style={[styles.stateSub, { color: theme.textSecondary }]}>
          {message}
        </Text>
      </AppCard>
    </Animated.View>
  );
}

/* -------------------------------------------------------------------------- */
/*                  LAYOUT, SECTION, SEARCH & SKELETON HELPERS                */
/* -------------------------------------------------------------------------- */

export function ScreenContainer({
  children,
  keyboardAware = false,
  contentContainerStyle,
}: {
  children: React.ReactNode;
  keyboardAware?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
}) {
  const scroll = (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[styles.screenScroll, contentContainerStyle]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );

  if (!keyboardAware) return scroll;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {scroll}
    </KeyboardAvoidingView>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { accent, theme } = useAppTheme();
  return (
    <View style={styles.sectionHeaderRow}>
      <Text style={[styles.sectionHeaderTitle, { color: theme.textSecondary }]}>
        {title}
      </Text>
      {actionLabel && onAction ? (
        <AnimatedPressable onPress={onAction} hitSlop={8}>
          <Text style={[styles.sectionHeaderAction, { color: accent }]}>
            {actionLabel}
          </Text>
        </AnimatedPressable>
      ) : null}
    </View>
  );
}

export function SearchField({
  value,
  onChangeText,
  placeholder = "Search...",
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}) {
  const { theme } = useAppTheme();
  return (
    <View
      style={[
        styles.searchBar,
        {
          backgroundColor: theme.inputBackground,
          borderColor: theme.inputBorder,
        },
      ]}
    >
      <Ionicons name="search" size={16} color={theme.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.textMuted}
        style={[styles.searchInput, { color: theme.textPrimary }]}
        accessibilityLabel={placeholder}
      />
      {value.length > 0 ? (
        <AnimatedPressable
          onPress={() => onChangeText("")}
          hitSlop={8}
          accessibilityLabel="Clear search"
        >
          <Ionicons name="close-circle" size={16} color={theme.textMuted} />
        </AnimatedPressable>
      ) : null}
    </View>
  );
}

export function SkeletonLoader({
  height = 56,
  width = "100%",
  borderRadius = Radius.md,
}: {
  height?: number;
  width?: number | `${number}%`;
  borderRadius?: number;
}) {
  return (
    <AnimatedSkeleton height={height} width={width} borderRadius={borderRadius} />
  );
}

const styles = StyleSheet.create({
  btnBase: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    minHeight: ControlHeight.button,
    paddingHorizontal: Spacing.lg,
  },
  btnCompact: {
    minHeight: 40,
    paddingHorizontal: 14,
  },
  btnInline: {
    alignSelf: "center",
  },
  btnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
  },
  btnTextCompact: {
    fontSize: 13,
  },
  iconBtn: {
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBase: {
    borderRadius: Radius.lg,
    borderWidth: BorderWidth.hairline,
    padding: Spacing.lg,
  },
  badge: {
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
  },
  divider: {
    width: "100%",
    height: 1,
  },
  stateWrap: {
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xxl,
    gap: 10,
  },
  stateCard: {
    alignItems: "center",
    padding: Spacing.xxl,
    gap: 8,
  },
  stateTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    textAlign: "center",
  },
  stateSub: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    textAlign: "center",
  },
  screenScroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: 14,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: Spacing.xs,
    paddingHorizontal: 2,
  },
  sectionHeaderTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
  },
  sectionHeaderAction: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.md,
    height: ControlHeight.searchBar,
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: 14,
  },
});
