import { AnimatedPressable } from "@/components/ui/AnimatedPressable";
import { AnimatedNumber } from "@/components/ui/animation/AnimatedNumber";
import { useMotionPreferences } from "@/components/ui/useMotionPreferences";
import {
  BorderWidth,
  ControlHeight,
  getThemeGradients,
  IconSize,
  Radius,
  Shadows,
  Spacing,
} from "@/constants/calc-theme";
import { MOTION } from "@/constants/motion";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
  KeyboardTypeOptions,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  FadeInDown,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

export function ScreenHeader({
  title,
  onBack,
  rightSlot,
}: {
  title: string;
  onBack: () => void;
  rightSlot?: React.ReactNode;
}) {
  const { theme } = useAppTheme();
  return (
    <View style={styles.header}>
      <AnimatedPressable
        onPress={onBack}
        style={[
          styles.backBtn,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      >
        <Ionicons
          name="chevron-back"
          size={IconSize.md}
          color={theme.textPrimary}
        />
      </AnimatedPressable>
      <Text
        style={[styles.headerTitle, { color: theme.textPrimary }]}
        numberOfLines={1}
        accessibilityRole="header"
      >
        {title}
      </Text>
      <View style={styles.headerRight}>{rightSlot ?? null}</View>
    </View>
  );
}

export function ThemedSegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly T[];
  value: T;
  onChange: (next: T) => void;
}) {
  const { accent, accentText, theme, triggerHaptic } = useAppTheme();
  const { motionEnabled } = useMotionPreferences();
  const [boxWidth, setBoxWidth] = useState(0);
  const activeIdx = Math.max(0, options.indexOf(value));
  const pillX = useSharedValue(0);
  const innerWidth = boxWidth > 8 ? boxWidth - 8 : 0;
  const pillWidth = options.length > 0 ? innerWidth / options.length : 0;

  useEffect(() => {
    if (pillWidth <= 0) return;
    const target = activeIdx * pillWidth;
    if (!motionEnabled) {
      pillX.value = target;
      return;
    }
    pillX.value = withSpring(target, MOTION.springs.snappy);
  }, [activeIdx, motionEnabled, pillWidth, pillX]);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillX.value }],
  }));

  return (
    <View
      onLayout={(e) => setBoxWidth(e.nativeEvent.layout.width)}
      style={[
        styles.segmentBox,
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      {pillWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.segmentActivePill,
            { width: pillWidth, backgroundColor: accent },
            pillStyle,
          ]}
        />
      )}
      {options.map((opt) => {
        const active = opt === value;
        return (
          <AnimatedPressable
            key={opt}
            onPress={() => {
              if (!active) {
                triggerHaptic("light");
                onChange(opt);
              }
            }}
            pressedScale={MOTION.pillPressScale}
            style={styles.segmentBtn}
          >
            <Text
              style={[
                styles.segmentBtnText,
                { color: active ? accentText : theme.textSecondary },
                active && { fontFamily: FontFamily.semiBold },
              ]}
            >
              {opt}
            </Text>
          </AnimatedPressable>
        );
      })}
    </View>
  );
}

export function ThemedInputField({
  label,
  value,
  onChangeText,
  prefix,
  suffix,
  keyboardType = "decimal-pad",
  placeholder,
  onBlur,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  prefix?: string;
  suffix?: string;
  keyboardType?: KeyboardTypeOptions;
  placeholder?: string;
  onBlur?: () => void;
}) {
  const { accent, theme } = useAppTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.fieldGroup}>
      <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
        {label}
      </Text>
      <View
        style={[
          styles.inputShell,
          {
            backgroundColor: theme.inputBackground,
            borderColor: focused ? accent : theme.inputBorder,
          },
        ]}
      >
        {prefix ? (
          <Text style={[styles.affix, { color: theme.textSecondary }]}>
            {prefix}
          </Text>
        ) : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          keyboardType={keyboardType}
          placeholder={placeholder}
          placeholderTextColor={theme.textMuted}
          style={[styles.fieldInput, { color: theme.textPrimary }]}
        />
        {suffix ? (
          <Text style={[styles.affix, { color: theme.textSecondary }]}>
            {suffix}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export function ThemedDropdown({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress: () => void;
}) {
  const { theme } = useAppTheme();
  return (
    <View style={styles.fieldGroup}>
      <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
        {label}
      </Text>
      <AnimatedPressable
        onPress={onPress}
        style={[
          styles.dropdownShell,
          {
            backgroundColor: theme.inputBackground,
            borderColor: theme.inputBorder,
          },
        ]}
      >
        <Text style={[styles.dropdownText, { color: theme.textPrimary }]}>
          {value}
        </Text>
        <Ionicons name="chevron-down" size={18} color={theme.textSecondary} />
      </AnimatedPressable>
    </View>
  );
}

export function ThemedResultCard({
  label,
  value,
  subtitle,
  metrics,
}: {
  label: string;
  value: string;
  subtitle?: string;
  metrics?: { label: string; value: string }[];
}) {
  const { accent, accentConfig, theme } = useAppTheme();
  const { motionEnabled } = useMotionPreferences();
  const gradients = getThemeGradients(theme, accentConfig);
  return (
    <Animated.View
      entering={
        motionEnabled
          ? FadeInDown.duration(MOTION.resultEnterMs).reduceMotion(
              ReduceMotion.System,
            )
          : undefined
      }
    >
      <LinearGradient
        colors={gradients.highlightCard}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.resultCard,
          {
            borderColor: accent,
          },
          !theme.isDark && Shadows.card,
        ]}
      >
        <Text style={[styles.resultLabel, { color: accent }]}>{label}</Text>
        <AnimatedNumber
          value={value}
          style={[styles.resultValue, { color: accent }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        />
        {subtitle ? (
          <Text style={[styles.resultSub, { color: theme.textSecondary }]}>
            {subtitle}
          </Text>
        ) : null}
        {metrics && metrics.length > 0 ? (
          <>
            <View
              style={[styles.divider, { backgroundColor: theme.divider }]}
            />
            <View style={styles.metricsRow}>
              {metrics.map((m, idx) => (
                <React.Fragment key={m.label}>
                  {idx > 0 && (
                    <View
                      style={[
                        styles.metricDivider,
                        { backgroundColor: theme.divider },
                      ]}
                    />
                  )}
                  <View style={styles.metricCol}>
                    <Text
                      style={[
                        styles.metricLabel,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {m.label}
                    </Text>
                    <Text
                      style={[styles.metricVal, { color: theme.textPrimary }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {m.value}
                    </Text>
                  </View>
                </React.Fragment>
              ))}
            </View>
          </>
        ) : null}
      </LinearGradient>
    </Animated.View>
  );
}

export function ThemedPrimaryButton({
  title,
  onPress,
  icon,
}: {
  title: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const { accentText, accentConfig, theme } = useAppTheme();
  const gradients = getThemeGradients(theme, accentConfig);
  return (
    <AnimatedPressable onPress={onPress}>
      <LinearGradient
        colors={gradients.primaryButton}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.primaryBtn}
      >
        {icon ? <Ionicons name={icon} size={18} color={accentText} /> : null}
        <Text style={[styles.primaryBtnText, { color: accentText }]}>
          {title}
        </Text>
      </LinearGradient>
    </AnimatedPressable>
  );
}

export function CalculatorHero({
  symbol,
  icon,
  illustration,
  subtitle,
}: {
  symbol?: string;
  icon?: React.ReactNode;
  illustration?: React.ReactNode;
  subtitle: string;
}) {
  const { accent, accentText, theme } = useAppTheme();
  return (
    <View style={styles.heroWrap}>
      <View style={styles.heroStage}>
        {illustration ?? (
          <View style={styles.badgeStage}>
            <Svg
              width={64}
              height={64}
              viewBox="0 0 74 74"
              style={styles.badgeSvg}
            >
              <Path
                d="M37 3 L43 9 L51 6 L54 14 L63 14 L62 23 L70 27 L66 35 L71 42 L64 48 L66 57 L57 59 L55 68 L47 66 L41 72 L37 66 L33 72 L27 66 L19 68 L17 59 L8 57 L10 48 L3 42 L8 35 L4 27 L12 23 L11 14 L20 14 L23 6 L31 9 Z"
                fill={accent}
                fillOpacity={0.28}
                stroke={accent}
                strokeOpacity={0.65}
                strokeWidth={1.5}
              />
            </Svg>
            <View
              style={[
                styles.badgeCircle,
                { backgroundColor: accent, shadowColor: accent },
              ]}
            >
              {icon ?? (
                <Text style={[styles.badgeSymbolText, { color: accentText }]}>
                  {symbol}
                </Text>
              )}
            </View>
          </View>
        )}
      </View>
      <View style={styles.heroSubtitleSlot}>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
          style={[styles.heroSub, { color: theme.textSecondary }]}
        >
          {subtitle}
        </Text>
      </View>
    </View>
  );
}

export function CategoryChipRow<T extends string>({
  categories,
  selected,
  onSelect,
}: {
  categories: readonly T[];
  selected: T;
  onSelect: (category: T) => void;
}) {
  const { accent, accentText, theme } = useAppTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.chipScroll}
      contentContainerStyle={styles.chipRow}
    >
      {categories.map((cat) => {
        const active = cat === selected;
        return (
          <AnimatedPressable
            key={cat}
            onPress={() => onSelect(cat)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[
              styles.chipPill,
              {
                backgroundColor: active ? accent : theme.card,
                borderColor: active ? accent : theme.border,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.chipText,
                { color: active ? accentText : theme.textSecondary },
                active && { fontFamily: FontFamily.semiBold },
              ]}
            >
              {cat}
            </Text>
          </AnimatedPressable>
        );
      })}
    </ScrollView>
  );
}

export function CompactToolRow({
  title,
  subtitle,
  icon,
  badge,
  onPress,
  animationIndex = 0,
  isFavorite,
  onToggleFavorite,
}: {
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  badge?: string;
  onPress: () => void;
  animationIndex?: number;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
}) {
  const { accent, accentConfig, theme, isDark } = useAppTheme();
  const { motionEnabled } = useMotionPreferences();
  const gradients = getThemeGradients(theme, accentConfig);
  return (
    <Animated.View
      entering={
        motionEnabled
          ? FadeInDown.delay(Math.min(animationIndex, 5) * 18)
              .duration(150)
              .reduceMotion(ReduceMotion.System)
          : undefined
      }
    >
      <AnimatedPressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${subtitle}`}
        style={[
          styles.compactRow,
          {
            backgroundColor: theme.card,
            borderColor: badge ? theme.accentSoftBorder : theme.border,
          },
          !isDark && Shadows.card,
        ]}
      >
        <LinearGradient
          colors={gradients.iconContainer}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.compactIconBox,
            {
              borderColor: theme.accentSoftBorder,
            },
          ]}
        >
          <Ionicons name={icon} size={19} color={accent} />
        </LinearGradient>
        <View style={styles.compactTextCol}>
          <View style={styles.compactTitleRow}>
            <Text
              style={[styles.compactTitle, { color: theme.textPrimary }]}
              numberOfLines={1}
            >
              {title}
            </Text>
            {badge ? (
              <View
                style={[
                  styles.compactBadge,
                  {
                    backgroundColor: theme.accentSoftBg,
                    borderColor: theme.accentSoftBorder,
                  },
                ]}
              >
                <Text style={[styles.compactBadgeText, { color: accent }]}>
                  {badge}
                </Text>
              </View>
            ) : null}
          </View>
          <Text
            style={[styles.compactSub, { color: theme.textMuted }]}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        </View>
        {onToggleFavorite ? (
          <AnimatedPressable
            onPress={onToggleFavorite}
            hitSlop={10}
            accessibilityLabel={
              isFavorite
                ? `Remove ${title} from favorites`
                : `Add ${title} to favorites`
            }
            style={{ padding: 4 }}
          >
            <Ionicons
              name={isFavorite ? "star" : "star-outline"}
              size={18}
              color={isFavorite ? accent : theme.textMuted}
            />
          </AnimatedPressable>
        ) : null}
        <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
      </AnimatedPressable>
    </Animated.View>
  );
}

export function ThemedSecondaryButton({
  title,
  onPress,
  icon,
}: {
  title: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const { theme } = useAppTheme();
  return (
    <AnimatedPressable
      onPress={onPress}
      style={[
        styles.secondaryBtn,
        {
          backgroundColor: theme.card,
          borderColor: theme.border,
        },
      ]}
    >
      {icon ? (
        <Ionicons name={icon} size={18} color={theme.textPrimary} />
      ) : null}
      <Text style={[styles.secondaryBtnText, { color: theme.textPrimary }]}>
        {title}
      </Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: ControlHeight.header,
    paddingVertical: Spacing.xs,
    gap: Spacing.sm,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.sm + 2,
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontFamily: FontFamily.semiBold,
    fontSize: 18,
  },
  headerRight: {
    minWidth: 38,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  segmentBox: {
    flexDirection: "row",
    borderRadius: Radius.md,
    padding: 4,
    borderWidth: BorderWidth.hairline,
    minHeight: ControlHeight.segment,
    position: "relative",
  },
  segmentActivePill: {
    position: "absolute",
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: Radius.sm,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentBtnText: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
  },
  inputShell: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: 14,
    minHeight: ControlHeight.input,
    gap: 8,
  },
  affix: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
  },
  fieldInput: {
    flex: 1,
    fontFamily: FontFamily.semiBold,
    fontVariant: ["tabular-nums"],
    fontSize: 17,
    paddingVertical: 8,
  },
  dropdownShell: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: 14,
    minHeight: ControlHeight.input,
  },
  dropdownText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
  },
  resultCard: {
    borderRadius: Radius.lg,
    borderWidth: BorderWidth.hairline,
    padding: Spacing.lg,
    alignItems: "center",
    gap: 4,
  },
  resultLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
  },
  resultValue: {
    fontFamily: FontFamily.bold,
    fontVariant: ["tabular-nums"],
    fontSize: 32,
    letterSpacing: -0.5,
  },
  resultSub: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    marginTop: 2,
  },
  divider: {
    width: "100%",
    height: 1,
    marginVertical: 8,
  },
  metricsRow: {
    flexDirection: "row",
    width: "100%",
    alignItems: "center",
  },
  metricCol: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  metricDivider: {
    width: 1,
    height: 28,
  },
  metricLabel: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
  },
  metricVal: {
    fontFamily: FontFamily.semiBold,
    fontVariant: ["tabular-nums"],
    fontSize: 15,
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: Radius.md,
    minHeight: ControlHeight.button,
    paddingHorizontal: Spacing.lg,
  },
  primaryBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
  },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    minHeight: ControlHeight.button,
    paddingHorizontal: Spacing.lg,
  },
  secondaryBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
  },
  heroWrap: {
    width: "100%",
    height: 112,
    alignItems: "center",
    justifyContent: "flex-start",
  },
  heroStage: {
    width: 96,
    height: 74,
    alignItems: "center",
    justifyContent: "center",
  },
  heroSubtitleSlot: {
    width: "100%",
    height: 24,
    marginTop: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeStage: {
    width: 64,
    height: 64,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeSvg: {
    position: "absolute",
  },
  badgeCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
  },
  badgeSymbolText: {
    fontFamily: FontFamily.bold,
    fontSize: 24,
  },
  heroSub: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    textAlign: "center",
    paddingHorizontal: Spacing.md,
  },
  chipScroll: {
    flexGrow: 0,
  },
  chipRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: 2,
  },
  chipPill: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  chipText: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
  },
  compactRow: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
  },
  compactIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm + 2,
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  compactTextCol: {
    flex: 1,
    gap: 2,
  },
  compactTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  compactTitle: {
    flexShrink: 1,
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
  },
  compactBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
  },
  compactBadgeText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 10,
  },
  compactSub: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
  },
});
