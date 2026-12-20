import { AuroraHeaderBg } from "@/components/AuroraHeaderBg";
import { CategoryChipRow, ScreenHeader } from "@/components/ui/CalcUI";
import {
  AppAlert,
  AppToast,
  ThemedBottomSheet,
} from "@/components/ui/FeedbackHost";
import { AppSwitch, EmptyState, IconButton } from "@/components/ui/Primitives";
import { AnimatedPressable as Pressable } from "@/components/ui/AnimatedPressable";
import { AnimatedListItem } from "@/components/ui/animation/AnimatedListItem";
import { PRIVACY_POLICY_URL } from "@/constants/appInfo";
import {
  ACCENT_THEMES,
  BorderWidth,
  getThemeGradients,
  HistoryItem,
  PREMIUM_THEME_KEYS,
  Radius,
  ScreenId,
  Shadows,
  Spacing,
  ThemeSurfaceMode,
} from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { isValidExternalHttpUrl } from "@/utils/appInfoHelpers";
import { SciLayoutMode, useAppTheme } from "@/context/ThemeContext";
import { AngleMode, formatNumber, PrecisionMode } from "@/utils/math";
import { Decimal } from "decimal.js";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import { useCallback, useMemo, useState } from "react";
import {
  FlatList,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";

/* -------------------------------------------------------------------------- */
/*                             HISTORY & FAVORITES                            */
/* -------------------------------------------------------------------------- */

const TOOL_LABELS: Partial<Record<ScreenId, { title: string; icon: keyof typeof Ionicons.glyphMap }>> = {
  Calculator: { title: "Standard Calculator", icon: "calculator-outline" },
  Scientific: { title: "Scientific Calculator", icon: "flask-outline" },
  Graph: { title: "Graph Calculator", icon: "analytics-outline" },
  MathSolver: { title: "Smart Math Solver", icon: "git-branch-outline" },
  UnitConverter: { title: "Unit Converter", icon: "resize-outline" },
  CurrencyConverter: { title: "Currency Converter", icon: "cash-outline" },
  Loan: { title: "Loan Calculator", icon: "home-outline" },
  PercentageTip: { title: "Percentage Calculator", icon: "pricetag-outline" },
  Tip: { title: "Tip Calculator", icon: "restaurant-outline" },
  BMI: { title: "BMI Calculator", icon: "heart-outline" },
  Age: { title: "Age Calculator", icon: "person-outline" },
  GSTCalculator: { title: "GST Calculator", icon: "receipt-outline" },
  SIPCalculator: { title: "SIP Calculator", icon: "trending-up-outline" },
  BusinessCalculator: { title: "Business Calculator", icon: "briefcase-outline" },
  InterestCalculator: { title: "Interest & FD Calculator", icon: "wallet-outline" },
  SpecializedHub: { title: "Specialized Hub", icon: "grid-outline" },
};

function formatHistoryResult(raw: string, precision: PrecisionMode): string {
  const trimmed = raw.trim();
  if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(trimmed)) {
    return raw;
  }
  try {
    return formatNumber(new Decimal(trimmed), precision);
  } catch {
    return raw;
  }
}

export function HistoryScreen({
  mode,
  history,
  favoriteTools = [],
  onToggleFavorite,
  onToggleFavoriteTool,
  onTogglePin,
  onDeleteEntry,
  onSelectExpression,
  onOpenTool,
  onClearHistory,
  onBack,
}: {
  mode: "History" | "Favorites";
  history: HistoryItem[];
  favoriteTools?: ScreenId[];
  onToggleFavorite: (id: string) => void;
  onToggleFavoriteTool?: (id: ScreenId) => void;
  onTogglePin?: (id: string) => void;
  onDeleteEntry: (id: string) => void;
  onSelectExpression: (expr: string, category?: string) => void;
  onOpenTool?: (id: ScreenId) => void;
  onClearHistory: () => void;
  onBack?: () => void;
}) {
  const { accent, accentConfig, theme, fontScale, precision, triggerHaptic } = useAppTheme();
  const gradients = getThemeGradients(theme, accentConfig);
  const [filter, setFilter] = useState<
    "All" | "Recent" | "Favorites" | "Pinned"
  >(mode === "Favorites" ? "Favorites" : "All");
  const [selectedItem, setSelectedItem] = useState<HistoryItem | null>(null);

  const activeFilter = mode === "Favorites" ? "Favorites" : filter;

  const items = useMemo(() => {
    const base =
      activeFilter === "Favorites"
        ? history.filter((h) => h.favorite)
        : activeFilter === "Pinned"
          ? history.filter((h) => h.pinned)
          : activeFilter === "Recent"
            ? history.slice(0, 8)
            : history;

    return [...base].sort(
      (a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)),
    );
  }, [activeFilter, history]);

  const handleCopy = async (text: string, label: string) => {
    await Clipboard.setStringAsync(text);
    setSelectedItem(null);
    AppToast.info(`${label} copied`);
  };

  const handleShare = async (item: HistoryItem) => {
    setSelectedItem(null);
    try {
      await Share.share({
        message: `${item.expression} = ${item.result} (Calculation)`,
      });
    } catch {
      AppToast.error("Unable to share calculation");
    }
  };

  const renderHistoryItem = useCallback(
    ({ item, index }: { item: HistoryItem; index: number }) => {
      const formattedResult = formatHistoryResult(item.result, precision);
      return (
      <AnimatedListItem index={index}>
        <Pressable
          onPress={() => {
            triggerHaptic("light");
            onSelectExpression(item.expression, item.category);
          }}
          onLongPress={() => {
            triggerHaptic("medium");
            AppAlert.confirm({
              type: "warning",
              title: "Delete Entry?",
              message: `Remove "${item.expression} = ${formattedResult}"?`,
              confirmText: "Delete",
              cancelText: "Cancel",
              destructive: true,
              onConfirm: () => {
                onDeleteEntry(item.id);
                AppToast.info("Entry deleted");
              },
            });
          }}
          style={({ pressed }) => [
            styles.historyCard,
            { backgroundColor: theme.card, borderColor: theme.border },
            !theme.isDark && Shadows.card,
            pressed && { opacity: 0.85 },
          ]}
        >
          <LinearGradient
            colors={gradients.iconContainer}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.iconTile,
              {
                borderColor: theme.accentSoftBorder,
              },
            ]}
          >
            <Ionicons
              name={mode === "Favorites" ? "heart" : "time-outline"}
              size={19}
              color={accent}
            />
          </LinearGradient>
          <View style={{ flex: 1, gap: 2 }}>
            <Text
              style={[
                styles.historyExpr,
                { color: theme.textSecondary, fontSize: Math.round(13 * fontScale) },
              ]}
              numberOfLines={1}
            >
              {item.expression}
            </Text>
            <Text
              style={[
                styles.historyRes,
                { color: theme.textPrimary, fontSize: Math.round(17 * fontScale) },
              ]}
              numberOfLines={1}
            >
              = {formattedResult}
            </Text>
            <View style={styles.timeRow}>
              <Text style={[styles.historyTime, { color: theme.textMuted }]}>
                {item.time}
              </Text>
              {item.category ? (
                <Text style={[styles.categoryTag, { color: accent }]}>
                  · {item.category}
                </Text>
              ) : null}
              {item.pinned && <Ionicons name="pin" size={11} color={accent} />}
              {mode === "History" && item.favorite && (
                <Ionicons name="heart" size={11} color={accent} />
              )}
            </View>
          </View>
          {mode === "Favorites" ? (
            <Pressable
              onPress={() => {
                triggerHaptic("light");
                onToggleFavorite(item.id);
                AppToast.info("Removed from Favorites");
              }}
              hitSlop={10}
              accessibilityLabel="Remove from favorites"
              style={styles.moreDots}
            >
              <Ionicons name="heart" size={18} color={accent} />
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => setSelectedItem(item)}
            hitSlop={10}
            style={styles.moreDots}
          >
            <Ionicons
              name="ellipsis-vertical"
              size={18}
              color={theme.textMuted}
            />
          </Pressable>
        </Pressable>
      </AnimatedListItem>
      );
    },
    [
      accent,
      fontScale,
      gradients.iconContainer,
      mode,
      onDeleteEntry,
      onSelectExpression,
      onToggleFavorite,
      precision,
      theme.accentSoftBorder,
      theme.border,
      theme.card,
      theme.isDark,
      theme.textMuted,
      theme.textPrimary,
      theme.textSecondary,
      triggerHaptic,
    ],
  );

  const listHeader = useMemo(
    () => (
      <View style={styles.listHeaderWrap}>
        <AuroraHeaderBg height={140} />
        <ScreenHeader
          title={mode === "Favorites" ? "Favorites" : "History"}
          onBack={onBack ?? (() => {})}
          rightSlot={
            mode === "History" && history.length > 0 ? (
              <IconButton
                icon="trash-outline"
                onPress={onClearHistory}
                accessibilityLabel="Clear all history"
              />
            ) : undefined
          }
        />

        {mode === "History" && (
          <CategoryChipRow
            categories={["All", "Recent", "Favorites", "Pinned"] as const}
            selected={activeFilter}
            onSelect={(tab) => {
              triggerHaptic("light");
              setFilter(tab);
            }}
          />
        )}

        {mode === "Favorites" && favoriteTools.length > 0 && (
          <View style={{ gap: Spacing.sm }}>
            <Text style={[styles.groupTitle, { color: theme.textMuted }]}>
              FAVORITE TOOLS
            </Text>
            {favoriteTools.map((toolId) => {
              const info = TOOL_LABELS[toolId] ?? { title: toolId, icon: "apps-outline" as const };
              return (
                <Pressable
                  key={toolId}
                  onPress={() => {
                    triggerHaptic("light");
                    onOpenTool?.(toolId);
                  }}
                  style={({ pressed }) => [
                    styles.historyCard,
                    { backgroundColor: theme.card, borderColor: theme.border },
                    !theme.isDark && Shadows.card,
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <LinearGradient
                    colors={gradients.iconContainer}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[styles.iconTile, { borderColor: theme.accentSoftBorder }]}
                  >
                    <Ionicons name={info.icon} size={19} color={accent} />
                  </LinearGradient>
                  <Text
                    style={[styles.historyRes, { color: theme.textPrimary, flex: 1, fontSize: Math.round(15 * fontScale) }]}
                    numberOfLines={1}
                  >
                    {info.title}
                  </Text>
                  <Pressable
                    onPress={() => {
                      triggerHaptic("light");
                      onToggleFavoriteTool?.(toolId);
                      AppToast.info("Removed from Favorites");
                    }}
                    hitSlop={10}
                    accessibilityLabel={`Remove ${info.title} from favorites`}
                    style={styles.moreDots}
                  >
                    <Ionicons name="star" size={18} color={accent} />
                  </Pressable>
                </Pressable>
              );
            })}
          </View>
        )}

        {mode === "Favorites" && items.length > 0 && (
          <Text style={[styles.groupTitle, { color: theme.textMuted }]}>
            FAVORITE CALCULATIONS
          </Text>
        )}
      </View>
    ),
    [
      accent,
      activeFilter,
      favoriteTools,
      fontScale,
      gradients.iconContainer,
      history.length,
      items.length,
      mode,
      onBack,
      onClearHistory,
      onOpenTool,
      onToggleFavoriteTool,
      theme.accentSoftBorder,
      theme.border,
      theme.card,
      theme.isDark,
      theme.textMuted,
      theme.textPrimary,
      triggerHaptic,
    ],
  );

  return (
    <View style={styles.flex1}>
      <FlatList
        style={styles.flex1}
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={renderHistoryItem}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          mode === "Favorites" && favoriteTools.length > 0 ? undefined : (
            <EmptyState
              icon={mode === "Favorites" ? "heart-outline" : "time-outline"}
              title={
                mode === "Favorites"
                  ? "No favorites yet"
                  : "No calculations yet"
              }
              message={
                activeFilter === "Favorites"
                  ? "Star a tool or favorite a calculation in History to see it here."
                  : "Your recent calculations will appear here."
              }
            />
          )
        }
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={12}
        maxToRenderPerBatch={10}
        windowSize={7}
        removeClippedSubviews={Platform.OS === "android"}
      />

      {/* Bottom Sheet Action Modal */}
      <ThemedBottomSheet
        visible={selectedItem !== null}
        onClose={() => setSelectedItem(null)}
        title={
          selectedItem
            ? `${selectedItem.expression} = ${selectedItem.result}`
            : undefined
        }
      >
        {selectedItem && (
          <>
            <Pressable
              onPress={() => {
                onSelectExpression(selectedItem.expression);
                setSelectedItem(null);
              }}
              style={[styles.sheetAction, { borderColor: theme.borderSubtle }]}
            >
              <Ionicons name="calculator-outline" size={19} color={accent} />
              <Text style={[styles.sheetActionText, { color: theme.text }]}>
                Edit & Recalculate
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                onSelectExpression(selectedItem.result);
                setSelectedItem(null);
              }}
              style={[styles.sheetAction, { borderColor: theme.borderSubtle }]}
            >
              <Ionicons
                name="return-down-forward-outline"
                size={19}
                color={accent}
              />
              <Text style={[styles.sheetActionText, { color: theme.text }]}>
                Reuse Result ({selectedItem.result})
              </Text>
            </Pressable>

            <Pressable
              onPress={() => handleCopy(selectedItem.result, "Result")}
              style={[styles.sheetAction, { borderColor: theme.borderSubtle }]}
            >
              <Ionicons name="copy-outline" size={19} color={accent} />
              <Text style={[styles.sheetActionText, { color: theme.text }]}>
                Copy Result
              </Text>
            </Pressable>

            <Pressable
              onPress={() => handleShare(selectedItem)}
              style={[styles.sheetAction, { borderColor: theme.borderSubtle }]}
            >
              <Ionicons name="share-social-outline" size={19} color={accent} />
              <Text style={[styles.sheetActionText, { color: theme.text }]}>
                Share Calculation
              </Text>
            </Pressable>

            {onTogglePin ? (
              <Pressable
                onPress={() => {
                  const wasPinned = selectedItem.pinned;
                  onTogglePin(selectedItem.id);
                  setSelectedItem(null);
                  AppToast.info(wasPinned ? "Unpinned" : "Pinned to top");
                }}
                style={[
                  styles.sheetAction,
                  { borderColor: theme.borderSubtle },
                ]}
              >
                <Ionicons
                  name={selectedItem.pinned ? "pin-outline" : "pin"}
                  size={19}
                  color={accent}
                />
                <Text style={[styles.sheetActionText, { color: theme.text }]}>
                  {selectedItem.pinned
                    ? "Unpin Calculation"
                    : "Pin Calculation"}
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={() => {
                const wasFav = selectedItem.favorite;
                onToggleFavorite(selectedItem.id);
                setSelectedItem(null);
                AppToast.info(
                  wasFav ? "Removed from Favorites" : "Added to Favorites",
                );
              }}
              style={[styles.sheetAction, { borderColor: theme.borderSubtle }]}
            >
              <Ionicons
                name={
                  selectedItem.favorite
                    ? "heart-dislike-outline"
                    : "heart-outline"
                }
                size={19}
                color={accent}
              />
              <Text style={[styles.sheetActionText, { color: theme.text }]}>
                {selectedItem.favorite
                  ? "Remove from Favorites"
                  : "Add to Favorites"}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                onDeleteEntry(selectedItem.id);
                setSelectedItem(null);
                AppToast.info("Entry deleted");
              }}
              style={styles.sheetAction}
            >
              <Ionicons name="trash-outline" size={19} color={theme.danger} />
              <Text style={[styles.sheetActionText, { color: theme.danger }]}>
                Delete Entry
              </Text>
            </Pressable>
          </>
        )}
      </ThemedBottomSheet>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  SETTINGS                                  */
/* -------------------------------------------------------------------------- */

type PickerKind =
  | "surface"
  | "theme"
  | "fontSize"
  | "precision"
  | "angle"
  | "layout"
  | null;

const FONT_SIZES = ["Small", "Medium", "Large"] as const;
const SURFACE_MODES: ThemeSurfaceMode[] = ["dark", "amoled", "glass", "light", "system"];
const PRECISION_OPTIONS: PrecisionMode[] = [
  "auto",
  0,
  1,
  2,
  3,
  4,
  5,
  6,
  7,
  8,
  9,
  10,
  11,
  12,
  13,
  14,
  15,
];
const ANGLE_MODES: AngleMode[] = ["DEG", "RAD", "GRAD"];
const SCI_LAYOUTS: { id: SciLayoutMode; label: string }[] = [
  { id: "standard", label: "Standard" },
  { id: "compact", label: "Compact" },
  { id: "extended", label: "Extended" },
];

const THEME_MODE_LABELS: Record<ThemeSurfaceMode, string> = {
  dark: "Dark",
  amoled: "Amoled",
  glass: "Glass",
  light: "Light",
  system: "System",
};

function SettingsRow({
  icon,
  label,
  trailing,
  onPress,
  isLast = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  trailing: React.ReactNode;
  onPress?: () => void;
  isLast?: boolean;
}) {
  const { accent, accentConfig, theme, fontScale } = useAppTheme();
  const gradients = getThemeGradients(theme, accentConfig);
  const rowStyle = [
    styles.settingRow,
    !isLast && { borderBottomWidth: 1, borderBottomColor: theme.borderSubtle },
  ];
  const content = (
    <>
      <LinearGradient
        colors={gradients.iconContainer}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.settingIconBox,
          {
            borderColor: theme.accentSoftBorder,
          },
        ]}
      >
        <Ionicons name={icon} size={24} color={accent} />
      </LinearGradient>
      <Text
        style={[
          styles.settingLabel,
          { color: theme.textPrimary, fontSize: Math.round(14 * fontScale) },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
      <View style={styles.trailingSlot}>{trailing}</View>
    </>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [rowStyle, pressed && { opacity: 0.78 }]}
      >
        {content}
      </Pressable>
    );
  }
  return <View style={rowStyle}>{content}</View>;
}

export function SettingsScreen({
  onNavigate,
  onClearAllData,
}: {
  onNavigate: (s: ScreenId) => void;
  onClearAllData: () => void;
}) {
  const {
    accent,
    accentKey,
    theme,
    themeMode,
    isDark,
    fontSizeIdx,
    fontScale,
    soundEnabled,
    hapticEnabled,
    memoryEnabled,
    animationsEnabled,
    precision,
    defaultAngleMode,
    sciLayout,
    setIsDark,
    setThemeMode,
    setAccentKey,
    setFontSizeIdx,
    setSoundEnabled,
    setHapticEnabled,
    setMemoryEnabled,
    setAnimationsEnabled,
    setPrecision,
    setDefaultAngleMode,
    setSciLayout,
    triggerHaptic,
  } = useAppTheme();

  const [activePicker, setActivePicker] = useState<PickerKind>(null);
  const mutedValStyle = [
    styles.rowValueMuted,
    { color: theme.textSecondary, fontSize: Math.round(13 * fontScale) },
  ];
  const accentValStyle = [
    styles.rowValue,
    { color: accent, fontSize: Math.round(13 * fontScale) },
  ];

  const openPrivacyPolicy = async () => {
    if (!isValidExternalHttpUrl(PRIVACY_POLICY_URL)) {
      onNavigate("PrivacyPolicy");
      return;
    }
    try {
      await Linking.openURL(PRIVACY_POLICY_URL);
    } catch {
      onNavigate("PrivacyPolicy");
    }
  };

  return (
    <ScrollView
      style={styles.flex1}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <AuroraHeaderBg height={140} />
      <ScreenHeader title="Settings" onBack={() => onNavigate("Home")} />

      {/* Appearance */}
      <Text style={[styles.groupTitle, { color: theme.textMuted, marginTop: 0 }]}>
        APPEARANCE
      </Text>
      <View
        style={[
          styles.groupCard,
          { backgroundColor: theme.card, borderColor: theme.border },
          !theme.isDark && Shadows.card,
        ]}
      >
        <SettingsRow
          icon="moon-outline"
          label="Dark Mode"
          trailing={
            <AppSwitch
              value={isDark}
              onValueChange={(val) => {
                triggerHaptic("light");
                setIsDark(val);
              }}
            />
          }
        />
        <SettingsRow
          icon="layers-outline"
          label="Surface Style"
          onPress={() => setActivePicker("surface")}
          trailing={
            <View style={styles.rowRight}>
              <Text style={mutedValStyle}>{THEME_MODE_LABELS[themeMode]}</Text>
              <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
            </View>
          }
        />
        <SettingsRow
          icon="color-palette-outline"
          label="Theme"
          onPress={() => setActivePicker("theme")}
          trailing={
            <View style={styles.rowRight}>
              <View style={[styles.themeDot, { backgroundColor: accent }]} />
              <Text style={accentValStyle}>
                {ACCENT_THEMES[accentKey]?.label ?? accentKey}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
            </View>
          }
        />
        <SettingsRow
          icon="text-outline"
          label="Font Size"
          isLast
          onPress={() => setActivePicker("fontSize")}
          trailing={
            <View style={styles.rowRight}>
              <Text style={mutedValStyle}>{FONT_SIZES[fontSizeIdx]}</Text>
              <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
            </View>
          }
        />
      </View>

      {/* Calculator Preferences */}
      <Text style={[styles.groupTitle, { color: theme.textMuted }]}>
        CALCULATOR PREFERENCES
      </Text>
      <View
        style={[
          styles.groupCard,
          { backgroundColor: theme.card, borderColor: theme.border },
          !theme.isDark && Shadows.card,
        ]}
      >
        <SettingsRow
          icon="volume-medium-outline"
          label="Calculator Sound"
          trailing={
            <AppSwitch
              value={soundEnabled}
              onValueChange={(val) => {
                triggerHaptic("light");
                setSoundEnabled(val);
              }}
            />
          }
        />
        <SettingsRow
          icon="phone-portrait-outline"
          label="Haptic Feedback"
          trailing={
            <AppSwitch
              value={hapticEnabled}
              onValueChange={(val) => {
                setHapticEnabled(val);
                if (val) triggerHaptic("light");
              }}
            />
          }
        />
        <SettingsRow
          icon="albums-outline"
          label="Memory Keys (MC/MR/M+/M−)"
          trailing={
            <AppSwitch
              value={memoryEnabled}
              onValueChange={(val) => {
                triggerHaptic("light");
                setMemoryEnabled(val);
              }}
            />
          }
        />
        <SettingsRow
          icon="sparkles-outline"
          label="Animations"
          trailing={
            <AppSwitch
              value={animationsEnabled}
              onValueChange={(val) => {
                triggerHaptic("light");
                setAnimationsEnabled(val);
              }}
            />
          }
        />
        <SettingsRow
          icon="options-outline"
          label="Decimal Precision"
          onPress={() => setActivePicker("precision")}
          trailing={
            <View style={styles.rowRight}>
              <Text style={mutedValStyle}>
                {precision === "auto" ? "Auto" : `${precision} digits`}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
            </View>
          }
        />
        <SettingsRow
          icon="compass-outline"
          label="Default Angle Mode"
          onPress={() => setActivePicker("angle")}
          trailing={
            <View style={styles.rowRight}>
              <Text style={accentValStyle}>{defaultAngleMode}</Text>
              <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
            </View>
          }
        />
        <SettingsRow
          icon="grid-outline"
          label="Scientific Keypad Layout"
          isLast
          onPress={() => setActivePicker("layout")}
          trailing={
            <View style={styles.rowRight}>
              <Text style={mutedValStyle}>
                {SCI_LAYOUTS.find((l) => l.id === sciLayout)?.label ?? "Standard"}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
            </View>
          }
        />
      </View>

      {/* About & Support */}
      <Text style={[styles.groupTitle, { color: theme.textMuted }]}>
        ABOUT & SUPPORT
      </Text>
      <View
        style={[
          styles.groupCard,
          { backgroundColor: theme.card, borderColor: theme.border },
          !theme.isDark && Shadows.card,
        ]}
      >
        {(
          [
            { label: "About App", leading: "information-circle-outline", target: "AboutApp" },
            { label: "Share App", leading: "share-social-outline", target: "ShareApp" },
            { label: "Rate Us", leading: "star-outline", target: "RateUs" },
            { label: "Privacy Policy", leading: "shield-checkmark-outline", target: "PrivacyPolicy" },
          ] as const
        ).map((item, idx, arr) => (
          <SettingsRow
            key={item.label}
            icon={item.leading}
            label={item.label}
            isLast={idx === arr.length - 1}
            onPress={() => {
              triggerHaptic("light");
              if (item.target === "PrivacyPolicy") {
                void openPrivacyPolicy();
              } else {
                onNavigate(item.target);
              }
            }}
            trailing={
              <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
            }
          />
        ))}
      </View>

      <Text style={[styles.groupTitle, { color: theme.textMuted }]}>DATA</Text>
      <View
        style={[
          styles.groupCard,
          { backgroundColor: theme.card, borderColor: theme.border },
          !theme.isDark && Shadows.card,
        ]}
      >
        <SettingsRow
          icon="trash-outline"
          label="Clear All App Data"
          isLast
          onPress={onClearAllData}
          trailing={
            <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
          }
        />
      </View>

      {/* Settings Picker Bottom Sheet */}
      <ThemedBottomSheet
        visible={activePicker !== null}
        onClose={() => setActivePicker(null)}
        title={
          activePicker === "surface"
            ? "Surface Style"
            : activePicker === "theme"
              ? "Accent Theme"
              : activePicker === "fontSize"
                ? "Font Size"
                : activePicker === "precision"
                  ? "Decimal Precision"
                  : activePicker === "angle"
                    ? "Default Angle Mode"
                    : activePicker === "layout"
                      ? "Scientific Keypad Layout"
                      : undefined
        }
      >
        {activePicker === "surface" &&
          SURFACE_MODES.map((m) => (
            <Pressable
              key={m}
              onPress={() => {
                triggerHaptic("light");
                setThemeMode(m);
                setActivePicker(null);
              }}
              style={[styles.sheetAction, { borderColor: theme.borderSubtle }]}
            >
              <Text style={[styles.sheetActionText, { color: theme.text, flex: 1 }]}>
                {THEME_MODE_LABELS[m]}
              </Text>
              {themeMode === m && <Ionicons name="checkmark-circle" size={20} color={accent} />}
            </Pressable>
          ))}

        {activePicker === "theme" && (
          <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
            <View style={{ gap: Spacing.sm }}>
              {PREMIUM_THEME_KEYS.map((key) => {
                const cfg = ACCENT_THEMES[key];
                const selected = accentKey === key;
                return (
                  <Pressable
                    key={key}
                    onPress={() => {
                      triggerHaptic("light");
                      setAccentKey(key);
                      setActivePicker(null);
                    }}
                    style={[
                      styles.themePreviewCard,
                      {
                        backgroundColor: cfg.darkCard,
                        borderColor: selected ? cfg.primary : theme.border,
                      },
                    ]}
                  >
                    <View style={[styles.themeSwatchTrio, { backgroundColor: cfg.darkBg }]}>
                      <View style={[styles.themeSwatchDot, { backgroundColor: cfg.primary }]} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.sheetActionText, { color: "#FFFFFF" }]}>
                        {cfg.label}
                      </Text>
                      <Text style={{ fontFamily: FontFamily.regular, fontSize: 11, color: cfg.darkMuted }}>
                        {cfg.primary}
                      </Text>
                    </View>
                    {selected && (
                      <Ionicons name="checkmark-circle" size={22} color={cfg.primary} />
                    )}
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        )}

        {activePicker === "fontSize" &&
          FONT_SIZES.map((label, idx) => (
            <Pressable
              key={label}
              onPress={() => {
                triggerHaptic("light");
                setFontSizeIdx(idx);
                setActivePicker(null);
              }}
              style={[styles.sheetAction, { borderColor: theme.borderSubtle }]}
            >
              <Text style={[styles.sheetActionText, { color: theme.text, flex: 1 }]}>
                {label}
              </Text>
              {fontSizeIdx === idx && <Ionicons name="checkmark-circle" size={20} color={accent} />}
            </Pressable>
          ))}

        {activePicker === "precision" && (
          <ScrollView style={{ maxHeight: 340 }} showsVerticalScrollIndicator={false}>
            {PRECISION_OPTIONS.map((p) => (
              <Pressable
                key={String(p)}
                onPress={() => {
                  triggerHaptic("light");
                  setPrecision(p);
                  setActivePicker(null);
                }}
                style={[styles.sheetAction, { borderColor: theme.borderSubtle }]}
              >
                <Text style={[styles.sheetActionText, { color: theme.text, flex: 1 }]}>
                  {p === "auto" ? "Auto (up to 12 sig. digits)" : `${p} decimal ${p === 1 ? "digit" : "digits"}`}
                </Text>
                {precision === p && <Ionicons name="checkmark-circle" size={20} color={accent} />}
              </Pressable>
            ))}
          </ScrollView>
        )}

        {activePicker === "angle" &&
          ANGLE_MODES.map((m) => (
            <Pressable
              key={m}
              onPress={() => {
                triggerHaptic("light");
                setDefaultAngleMode(m);
                setActivePicker(null);
              }}
              style={[styles.sheetAction, { borderColor: theme.borderSubtle }]}
            >
              <Text style={[styles.sheetActionText, { color: theme.text, flex: 1 }]}>
                {m === "DEG" ? "DEG (Degrees)" : m === "RAD" ? "RAD (Radians)" : "GRAD (Gradians)"}
              </Text>
              {defaultAngleMode === m && <Ionicons name="checkmark-circle" size={20} color={accent} />}
            </Pressable>
          ))}

        {activePicker === "layout" &&
          SCI_LAYOUTS.map((l) => (
            <Pressable
              key={l.id}
              onPress={() => {
                triggerHaptic("light");
                setSciLayout(l.id);
                setActivePicker(null);
              }}
              style={[styles.sheetAction, { borderColor: theme.borderSubtle }]}
            >
              <Text style={[styles.sheetActionText, { color: theme.text, flex: 1 }]}>
                {l.label}
              </Text>
              {sciLayout === l.id && <Ionicons name="checkmark-circle" size={20} color={accent} />}
            </Pressable>
          ))}
      </ThemedBottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  listHeaderWrap: {
    gap: Spacing.md,
  },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm + 2,
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  settingIconBox: {
    width: 56,
    height: 56,
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  categoryTag: {
    fontFamily: FontFamily.medium,
    fontSize: 11,
  },
  filterPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignItems: "center",
  },
  filterText: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
  },
  historyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  clockCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  historyExpr: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
  },
  historyRes: {
    fontFamily: FontFamily.semiBold,
    fontVariant: ["tabular-nums"],
    fontSize: 18,
  },
  historyTime: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  moreDots: {
    padding: 6,
  },
  emptyCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 28,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
  },
  emptySub: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    textAlign: "center",
  },
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingVertical: 14,
    marginTop: 4,
  },
  clearBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
    gap: 4,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 10,
  },
  sheetExpr: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    marginBottom: 8,
  },
  sheetAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "transparent",
  },
  sheetActionText: {
    fontFamily: FontFamily.medium,
    fontSize: 15,
  },
  settingsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.sm,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  settingsTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 18,
  },
  groupTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
    letterSpacing: 0.7,
    marginTop: 2,
    marginLeft: 2,
  },
  groupCard: {
    width: "100%",
    borderRadius: Radius.lg,
    borderWidth: BorderWidth.hairline,
    overflow: "hidden",
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    height: 88,
    paddingHorizontal: Spacing.xl,
  },
  settingLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    flex: 1,
    paddingRight: Spacing.md,
  },
  trailingSlot: {
    alignItems: "flex-end",
    justifyContent: "center",
  },
  rowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  themeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  themePreviewCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.md,
    borderWidth: 1.5,
  },
  themeSwatchTrio: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  themeSwatchDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  rowValue: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
  },
  rowValueMuted: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
  },
});
