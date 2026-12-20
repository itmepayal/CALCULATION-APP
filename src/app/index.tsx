import { AuroraHeaderBg } from "@/components/AuroraHeaderBg";
import { BottomTabBar } from "@/components/BottomTabBar";
import { Calculators } from "@/components/Calculators";
import { DynamicGreeting } from "@/components/DynamicGreeting";
import {
  BusinessCalculatorScreen,
  GSTCalculatorScreen,
  InterestCalculatorScreen,
  SIPCalculatorScreen,
} from "@/components/FinanceScreens";
import { GraphCalculator } from "@/components/GraphCalculator";
import { HistoryScreen, SettingsScreen } from "@/components/HistoryAndSettings";
import {
  AboutAppScreen,
  PrivacyPolicyScreen,
  RateUsScreen,
  ShareAppScreen,
} from "@/components/InfoScreens";
import { MathSolverScreen } from "@/components/MathSolverScreen";
import { SpecializedHubScreen } from "@/components/SpecializedHub";
import { SplashOverlay } from "@/components/SplashOverlay";
import {
  AgeCalculatorScreen,
  BMICalculatorScreen,
  CurrencyConverterScreen,
  LoanCalculatorScreen,
  MoreToolsScreen,
  PercentageTipScreen,
  UnitConverterScreen,
} from "@/components/ToolsScreens";
import { AnimatedPressable } from "@/components/ui/AnimatedPressable";
import {
  AnimatedListItem,
  AnimatedScreenWrapper,
  type ScreenTransitionType,
} from "@/components/ui/animation";
import { DramaticIcon3D, TactilePressable3D } from "@/components/ui/Dramatic3D";
import { AppAlert, AppToast } from "@/components/ui/FeedbackHost";
import {
  getThemeGradients,
  HistoryItem,
  Radius,
  ScreenId,
  Shadows,
  Spacing,
  ThemePalette,
} from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import {
  clearAllAppData,
  FAVORITE_TOOLS_KEY,
  HISTORY_STORAGE_KEY,
} from "@/utils/appDataManager";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type HomeTile = {
  id: ScreenId;
  label: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  colorKey: keyof ThemePalette["tileColors"];
};

const HOME_TILES: HomeTile[] = [
  {
    id: "Scientific",
    label: "Scientific",
    icon: "atom",
    colorKey: "scientific",
  },
  {
    id: "CurrencyConverter",
    label: "Currency\nConverter",
    icon: "currency-usd",
    colorKey: "currency",
  },
  {
    id: "UnitConverter",
    label: "Unit\nConverter",
    icon: "ruler",
    colorKey: "unit",
  },
  {
    id: "Loan",
    label: "Loan\nCalculator",
    icon: "home-analytics",
    colorKey: "loan",
  },
  {
    id: "PercentageTip",
    label: "Percentage\nCalculator",
    icon: "percent-outline",
    colorKey: "percentage",
  },
  {
    id: "Tip",
    label: "Tip\nCalculator",
    icon: "piggy-bank-outline",
    colorKey: "tip",
  },
  {
    id: "BMI",
    label: "BMI\nCalculator",
    icon: "heart-pulse",
    colorKey: "bmi",
  },
  {
    id: "Age",
    label: "Age\nCalculator",
    icon: "account-clock-outline",
    colorKey: "age",
  },
  {
    id: "MoreTools",
    label: "More Tools",
    icon: "view-grid-outline",
    colorKey: "more",
  },
];

const TAB_SCREENS = new Set<ScreenId>([
  "Home",
  "History",
  "Tools",
  "Favorites",
  "Settings",
]);

// Uses shared HISTORY_STORAGE_KEY and FAVORITE_TOOLS_KEY from appDataManager

export default function CalcProApp() {
  const {
    isDark,
    accent,
    accentText,
    accentConfig,
    theme,
    triggerHaptic,
    resetPreferences,
  } = useAppTheme();
  const gradients = getThemeGradients(theme, accentConfig);
  const [showSplash, setShowSplash] = useState(true);
  const [screen, setScreen] = useState<ScreenId>("Home");
  const [transitionType, setTransitionType] =
    useState<ScreenTransitionType>("tab");
  const historyStackRef = useRef<ScreenId[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [favoriteTools, setFavoriteTools] = useState<ScreenId[]>([]);
  const [seedExpr, setSeedExpr] = useState("");
  const dataResetVersion = useRef(0);

  const navigateTo = useCallback((next: ScreenId) => {
    setScreen((prev) => {
      if (prev === next) return prev;
      if (TAB_SCREENS.has(next)) {
        historyStackRef.current = [];
        setTransitionType("tab");
        return next;
      }
      if (next === "Home") {
        historyStackRef.current = [];
        setTransitionType("pop");
        return "Home";
      }
      // Prevent duplicate back-to-back entries in stack
      const stack = historyStackRef.current;
      if (stack.length > 0 && stack[stack.length - 1] === next) {
        stack.pop();
        setTransitionType("pop");
      } else {
        stack.push(prev);
        setTransitionType("push");
      }
      return next;
    });
  }, []);

  const goBack = useCallback(() => {
    setScreen((prev) => {
      if (prev === "Home") return prev;
      const previous = historyStackRef.current.pop() ?? "Home";
      setTransitionType(
        TAB_SCREENS.has(prev) && TAB_SCREENS.has(previous) ? "tab" : "pop",
      );
      return previous;
    });
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (screen === "Home") {
        return false;
      }
      goBack();
      return true;
    });
    return () => sub.remove();
  }, [goBack, screen]);

  useEffect(() => {
    const version = dataResetVersion.current;
    AsyncStorage.getItem(HISTORY_STORAGE_KEY)
      .then((raw) => {
        if (version !== dataResetVersion.current) return;
        if (!raw) return;
        const parsed = JSON.parse(raw) as HistoryItem[];
        if (Array.isArray(parsed)) setHistory(parsed);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const version = dataResetVersion.current;
    AsyncStorage.getItem(FAVORITE_TOOLS_KEY)
      .then((raw) => {
        if (version !== dataResetVersion.current) return;
        if (!raw) return;
        const parsed = JSON.parse(raw) as ScreenId[];
        if (Array.isArray(parsed)) setFavoriteTools(parsed);
      })
      .catch(() => {});
  }, []);

  const toggleFavoriteTool = useCallback((id: ScreenId) => {
    setFavoriteTools((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      AsyncStorage.setItem(FAVORITE_TOOLS_KEY, JSON.stringify(next)).catch(
        () => {},
      );
      return next;
    });
  }, []);

  const updateHistory = useCallback(
    (updater: (prev: HistoryItem[]) => HistoryItem[]) => {
      setHistory((prev) => {
        const next = updater(prev);
        AsyncStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next)).catch(
          () => {},
        );
        return next;
      });
    },
    [],
  );

  const saveHistory = useCallback(
    (expression: string, result: string, category = "Standard") => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      });
      updateHistory((prev) => [
        {
          id: String(Date.now()),
          expression,
          result,
          time: `Today, ${timeStr}`,
          favorite: false,
          pinned: false,
          category,
        },
        ...prev,
      ]);
    },
    [updateHistory],
  );

  const toggleFavorite = useCallback(
    (id: string) => {
      updateHistory((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, favorite: !item.favorite } : item,
        ),
      );
    },
    [updateHistory],
  );

  const togglePin = useCallback(
    (id: string) => {
      updateHistory((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, pinned: !item.pinned } : item,
        ),
      );
    },
    [updateHistory],
  );

  const deleteEntry = useCallback(
    (id: string) => {
      updateHistory((prev) => prev.filter((item) => item.id !== id));
    },
    [updateHistory],
  );

  const clearHistory = useCallback(() => {
    AppAlert.confirm({
      type: "warning",
      title: "Clear History?",
      message: "Remove all saved calculations? This action cannot be undone.",
      confirmText: "Clear",
      cancelText: "Cancel",
      destructive: true,
      onConfirm: () => {
        updateHistory(() => []);
        AppToast.success("Calculation history cleared");
      },
    });
  }, [updateHistory]);

  const clearAllData = useCallback(() => {
    AppAlert.confirm({
      type: "warning",
      title: "Clear All App Data?",
      message:
        "This removes calculation history, favorites, saved tool data, cached rates, and app preferences from this device. This cannot be undone.",
      confirmText: "Clear All",
      cancelText: "Cancel",
      destructive: true,
      onConfirm: async () => {
        const outcome = await clearAllAppData({
          onResetMemoryState: () => {
            dataResetVersion.current += 1;
            setHistory([]);
            setFavoriteTools([]);
            setSeedExpr("");
            resetPreferences(false);
          },
        });
        if (!outcome.success) {
          return outcome.error ?? "Could not clear app data. Please try again.";
        }
        AppToast.success("All app data cleared");
      },
    });
  }, [resetPreferences]);

  const renderHome = () => (
    <View style={styles.homeRoot}>
      <AuroraHeaderBg height={200} />

      {/* Greeting Header */}
      <View style={styles.greetingHeaderRow}>
        <DynamicGreeting />
      </View>

      {/* Featured Standard Calculator Card */}
      <AnimatedListItem index={0} enableLayout={false}>
        <TactilePressable3D
          onPress={() => {
            triggerHaptic("light");
            setSeedExpr("");
            navigateTo("Calculator");
          }}
          style={[
            styles.heroCard,
            {
              backgroundColor: theme.heroCardBg,
              borderColor: accentConfig.softBorder,
            },
            !isDark && Shadows.card,
          ]}
        >
          <LinearGradient
            colors={gradients.iconContainer}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.heroIconWrap,
              {
                borderColor: accentConfig.softBorder,
              },
            ]}
          >
            <View style={styles.miniCalcGrid}>
              <View
                style={[styles.miniCell, { backgroundColor: theme.heroCellBg }]}
              >
                <Text style={[styles.miniSym, { color: theme.text }]}>+</Text>
              </View>
              <View
                style={[styles.miniCell, { backgroundColor: theme.heroCellBg }]}
              >
                <Text style={[styles.miniSym, { color: theme.text }]}>−</Text>
              </View>
              <View
                style={[styles.miniCell, { backgroundColor: theme.heroCellBg }]}
              >
                <Text style={[styles.miniSym, { color: theme.text }]}>×</Text>
              </View>
              <View style={[styles.miniCell, { backgroundColor: accent }]}>
                <Text style={[styles.miniSym, { color: accentText }]}>=</Text>
              </View>
            </View>
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.heroTitle, { color: theme.text }]}
              numberOfLines={1}
            >
              Standard Calculator
            </Text>
            <Text
              style={[styles.heroSubtitle, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              Quick & Easy
            </Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={20}
            color={theme.textSecondary}
          />
        </TactilePressable3D>
      </AnimatedListItem>

      {/* 3x3 Equal-Size Tool Grid */}
      <View style={styles.grid}>
        {[0, 3, 6].map((rowStart) => (
          <View key={rowStart} style={styles.gridRow}>
            {HOME_TILES.slice(rowStart, rowStart + 3).map((tile, idx) => {
              const tileColor = theme.tileColors[tile.colorKey];
              const tileIndex = rowStart + idx;
              return (
                <AnimatedListItem
                  key={`${tile.label}-${tileIndex}`}
                  index={Math.min(tileIndex + 1, 6)}
                  enableLayout={false}
                  style={styles.tileWrap}
                >
                  <TactilePressable3D
                    onPress={() => {
                      triggerHaptic("light");
                      setSeedExpr("");
                      navigateTo(tile.id);
                    }}
                    style={[
                      styles.tileCard,
                      {
                        backgroundColor: theme.card,
                        borderColor: theme.border,
                      },
                      !isDark && Shadows.card,
                    ]}
                  >
                    <DramaticIcon3D
                      name={tile.icon}
                      tint={tileColor.tint}
                      bg={tileColor.bg}
                      size={42}
                      iconSize={21}
                    />
                    <View style={styles.tileLabelBox}>
                      <Text
                        style={[styles.tileLabel, { color: theme.text }]}
                        numberOfLines={2}
                      >
                        {tile.label}
                      </Text>
                    </View>
                  </TactilePressable3D>
                  {favoriteTools.includes(tile.id) && (
                    <AnimatedPressable
                      onPress={() => {
                        triggerHaptic("light");
                        toggleFavoriteTool(tile.id);
                      }}
                      hitSlop={8}
                      accessibilityLabel={`Remove ${tile.label.replace("\n", " ")} from favorites`}
                      style={{
                        position: "absolute",
                        top: 7,
                        right: 7,
                        zIndex: 2,
                        padding: 4,
                      }}
                    >
                      <Ionicons name="star" size={17} color={accent} />
                    </AnimatedPressable>
                  )}
                </AnimatedListItem>
              );
            })}
          </View>
        ))}
      </View>

      {/* Bottom Horizontal Shortcut Row */}
      <View style={styles.shortcutRowWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.shortcutRowContent}
        >
          {(
            [
              {
                id: "MathSolver",
                label: "Math Solver",
                icon: "git-branch-outline",
              },
              { id: "Graph", label: "Graph", icon: "analytics-outline" },
              { id: "GSTCalculator", label: "GST", icon: "receipt-outline" },
              {
                id: "SIPCalculator",
                label: "SIP",
                icon: "trending-up-outline",
              },
              {
                id: "SpecializedHub",
                label: "10-Cat Hub",
                icon: "grid-outline",
              },
            ] as {
              id: ScreenId;
              label: string;
              icon: keyof typeof Ionicons.glyphMap;
            }[]
          ).map((m) => (
            <TactilePressable3D
              key={m.id}
              onPress={() => {
                triggerHaptic("light");
                navigateTo(m.id);
              }}
              style={[
                styles.quickModulePill,
                {
                  backgroundColor: theme.card,
                  borderColor: accentConfig.softBorder,
                },
              ]}
            >
              <Ionicons name={m.icon} size={14} color={accent} />
              <Text
                style={[styles.quickModuleText, { color: theme.textPrimary }]}
              >
                {m.label}
              </Text>
            </TactilePressable3D>
          ))}
        </ScrollView>
      </View>
    </View>
  );

  const renderActiveScreen = () => {
    switch (screen) {
      case "Home":
        return renderHome();
      case "Calculator":
      case "Scientific":
        return (
          <Calculators
            key={`calc-${screen}`}
            mode={screen}
            initialExpression={seedExpr}
            onNavigate={(s) => {
              setSeedExpr("");
              navigateTo(s);
            }}
            onSaveHistory={saveHistory}
          />
        );
      case "Graph":
        return <GraphCalculator onNavigate={navigateTo} />;
      case "History":
      case "Favorites":
        return (
          <HistoryScreen
            mode={screen}
            history={history}
            favoriteTools={favoriteTools}
            onBack={goBack}
            onToggleFavorite={toggleFavorite}
            onToggleFavoriteTool={toggleFavoriteTool}
            onTogglePin={togglePin}
            onDeleteEntry={deleteEntry}
            onSelectExpression={(expr, category) => {
              setSeedExpr(expr);
              navigateTo(category === "Scientific" ? "Scientific" : "Calculator");
            }}
            onOpenTool={(toolId) => {
              setSeedExpr("");
              navigateTo(toolId);
            }}
            onClearHistory={clearHistory}
          />
        );
      case "Settings":
        return (
          <SettingsScreen
            onNavigate={navigateTo}
            onClearAllData={clearAllData}
          />
        );
      case "UnitConverter":
        return <UnitConverterScreen onNavigate={navigateTo} />;
      case "CurrencyConverter":
        return <CurrencyConverterScreen onNavigate={navigateTo} />;
      case "Loan":
        return (
          <LoanCalculatorScreen
            onNavigate={navigateTo}
            isFavorite={favoriteTools.includes("Loan")}
            onToggleFavorite={() => toggleFavoriteTool("Loan")}
          />
        );
      case "PercentageTip":
        return (
          <PercentageTipScreen
            initialTab="Percentage"
            onNavigate={navigateTo}
          />
        );
      case "Tip":
        return <PercentageTipScreen initialTab="Tip" onNavigate={navigateTo} />;
      case "BMI":
        return <BMICalculatorScreen onNavigate={navigateTo} />;
      case "Age":
        return <AgeCalculatorScreen onNavigate={navigateTo} />;
      case "Tools":
      case "MoreTools":
        return (
          <MoreToolsScreen
            onNavigate={navigateTo}
            favoriteTools={favoriteTools}
            onToggleFavoriteTool={toggleFavoriteTool}
          />
        );
      case "MathSolver":
        return <MathSolverScreen onNavigate={navigateTo} />;
      case "GSTCalculator":
        return <GSTCalculatorScreen onNavigate={navigateTo} />;
      case "SIPCalculator":
        return <SIPCalculatorScreen onNavigate={navigateTo} />;
      case "BusinessCalculator":
        return <BusinessCalculatorScreen onNavigate={navigateTo} />;
      case "InterestCalculator":
        return <InterestCalculatorScreen onNavigate={navigateTo} />;
      case "SpecializedHub":
        return <SpecializedHubScreen onNavigate={navigateTo} />;
      case "AboutApp":
        return <AboutAppScreen onNavigate={navigateTo} />;
      case "ShareApp":
        return <ShareAppScreen onNavigate={navigateTo} />;
      case "RateUs":
        return <RateUsScreen onNavigate={navigateTo} />;
      case "PrivacyPolicy":
        return <PrivacyPolicyScreen onNavigate={navigateTo} />;
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <View
          style={[styles.phoneFrame, { backgroundColor: theme.background }]}
        >
          <View style={styles.screenTransitionHost}>
            <AnimatedScreenWrapper
              screenKey={screen}
              transitionType={transitionType}
            >
              {renderActiveScreen()}
            </AnimatedScreenWrapper>
          </View>
          {TAB_SCREENS.has(screen) && (
            <BottomTabBar activeScreen={screen} onNavigate={navigateTo} />
          )}
        </View>
      </SafeAreaView>

      {showSplash && <SplashOverlay onFinish={() => setShowSplash(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    alignItems: "center",
  },
  phoneFrame: {
    flex: 1,
    width: "100%",
    maxWidth: 460,
  },
  flex1: {
    flex: 1,
  },
  screenTransitionHost: {
    flex: 1,
    position: "relative",
  },
  screenTransition: {
    ...StyleSheet.absoluteFill,
  },
  homeRoot: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    gap: 10,
  },
  greetingHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
  },
  greeting: {
    fontFamily: FontFamily.bold,
    fontSize: 25,
    letterSpacing: -0.4,
    textAlign: "left",
  },
  subGreeting: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    textAlign: "left",
  },
  heroCard: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  heroIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    padding: 6,
  },
  miniCalcGrid: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
  },
  miniCell: {
    width: "44%",
    height: "44%",
    borderRadius: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  miniSym: {
    fontFamily: FontFamily.bold,
    fontSize: 12,
    lineHeight: 13,
  },
  heroTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 17,
    lineHeight: 21,
  },
  heroSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    marginTop: 1,
  },
  grid: {
    flex: 1,
    width: "100%",
    gap: 10,
  },
  gridRow: {
    flex: 1,
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  tileWrap: {
    flex: 1,
  },
  tileCard: {
    flex: 1,
    width: "100%",
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  tileLabelBox: {
    minHeight: 30,
    justifyContent: "center",
    alignItems: "center",
  },
  tileLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 11.5,
    textAlign: "center",
    lineHeight: 15,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
  shortcutRowWrap: {
    flexGrow: 0,
    flexShrink: 0,
  },
  shortcutRowContent: {
    gap: 8,
    paddingVertical: 2,
    paddingRight: 16,
  },
  quickModulePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  quickModuleText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
  },
});
