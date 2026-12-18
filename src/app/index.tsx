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
import {
  NaturalMathScreen,
  NotebookScreen,
} from "@/components/ProductivityScreens";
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
import { DramaticIcon3D, TactilePressable3D } from "@/components/ui/Dramatic3D";
import { AppAlert, AppToast } from "@/components/ui/FeedbackHost";
import { useMotionPreferences } from "@/components/ui/useMotionPreferences";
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
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInRight, FadeOutLeft, ReduceMotion } from "react-native-reanimated";
import { MOTION } from "@/constants/motion";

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
  "Favorites",
  "Settings",
]);

const HISTORY_STORAGE_KEY = "@calcpro/history_v1";
const FAVORITE_TOOLS_KEY = "@calcpro/favorite_tools_v1";

export default function CalcProApp() {
  const { isDark, accent, accentText, accentConfig, theme, resetPreferences } = useAppTheme();
  const { motionEnabled } = useMotionPreferences();
  const gradients = getThemeGradients(theme, accentConfig);
  const [showSplash, setShowSplash] = useState(true);
  const [screen, setScreen] = useState<ScreenId>("Home");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [favoriteTools, setFavoriteTools] = useState<ScreenId[]>([]);
  const [seedExpr, setSeedExpr] = useState("");

  useEffect(() => {
    AsyncStorage.getItem(HISTORY_STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as HistoryItem[];
        if (Array.isArray(parsed)) setHistory(parsed);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(FAVORITE_TOOLS_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as ScreenId[];
        if (Array.isArray(parsed)) setFavoriteTools(parsed);
      })
      .catch(() => {});
  }, []);

  const toggleFavoriteTool = (id: ScreenId) => {
    setFavoriteTools((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      AsyncStorage.setItem(FAVORITE_TOOLS_KEY, JSON.stringify(next)).catch(
        () => {},
      );
      return next;
    });
  };

  const updateHistory = (updater: (prev: HistoryItem[]) => HistoryItem[]) => {
    setHistory((prev) => {
      const next = updater(prev);
      AsyncStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next)).catch(
        () => {},
      );
      return next;
    });
  };

  const saveHistory = (
    expression: string,
    result: string,
    category = "Standard",
  ) => {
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
  };

  const toggleFavorite = (id: string) => {
    updateHistory((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, favorite: !item.favorite } : item,
      ),
    );
  };

  const togglePin = (id: string) => {
    updateHistory((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, pinned: !item.pinned } : item,
      ),
    );
  };

  const deleteEntry = (id: string) => {
    updateHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const clearHistory = () => {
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
  };

  const clearAllData = async () => {
    await AsyncStorage.clear();
    setHistory([]);
    setFavoriteTools([]);
    setSeedExpr("");
    resetPreferences();
    setScreen("Home");
    AppToast.success("All app data cleared from this device");
  };

  const renderHome = () => (
    <View style={styles.homeRoot}>
      <AuroraHeaderBg height={200} />

      {/* Greeting Header */}
      <View style={styles.greetingHeaderRow}>
        <DynamicGreeting />
      </View>

      {/* Featured Standard Calculator Card */}
      <TactilePressable3D
        onPress={() => {
          setSeedExpr("");
          setScreen("Calculator");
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

      {/* 3x3 Equal-Size Tool Grid */}
      <View style={styles.grid}>
        {[0, 3, 6].map((rowStart) => (
          <View key={rowStart} style={styles.gridRow}>
            {HOME_TILES.slice(rowStart, rowStart + 3).map((tile, idx) => {
              const tileColor = theme.tileColors[tile.colorKey];
              return (
                <View
                  key={`${tile.label}-${rowStart + idx}`}
                  style={styles.tileWrap}
                >
                  <TactilePressable3D
                    onPress={() => {
                      setSeedExpr("");
                      setScreen(tile.id);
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
                    <Pressable
                      onPress={() => toggleFavoriteTool(tile.id)}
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
                    </Pressable>
                  )}
                </View>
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
              {
                id: "Notebook",
                label: "Notebook",
                icon: "document-text-outline",
              },
              {
                id: "NaturalMath",
                label: "NL Math",
                icon: "chatbubble-ellipses-outline",
              },
            ] as {
              id: ScreenId;
              label: string;
              icon: keyof typeof Ionicons.glyphMap;
            }[]
          ).map((m) => (
            <TactilePressable3D
              key={m.id}
              onPress={() => setScreen(m.id)}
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
            mode={screen}
            initialExpression={seedExpr}
            onNavigate={(s) => {
              setSeedExpr("");
              setScreen(s);
            }}
            onSaveHistory={saveHistory}
          />
        );
      case "Graph":
        return <GraphCalculator onNavigate={setScreen} />;
      case "History":
      case "Favorites":
        return (
          <HistoryScreen
            mode={screen}
            history={history}
            onBack={() => setScreen("Home")}
            onToggleFavorite={toggleFavorite}
            onTogglePin={togglePin}
            onDeleteEntry={deleteEntry}
            onSelectExpression={(expr) => {
              setSeedExpr(expr);
              setScreen("Calculator");
            }}
            onClearHistory={clearHistory}
          />
        );
      case "Settings":
        return (
          <SettingsScreen
            onNavigate={setScreen}
            onClearAllData={clearAllData}
          />
        );
      case "UnitConverter":
        return <UnitConverterScreen onNavigate={setScreen} />;
      case "CurrencyConverter":
        return <CurrencyConverterScreen onNavigate={setScreen} />;
      case "Loan":
        return (
          <LoanCalculatorScreen
            onNavigate={setScreen}
            isFavorite={favoriteTools.includes("Loan")}
            onToggleFavorite={() => toggleFavoriteTool("Loan")}
          />
        );
      case "PercentageTip":
        return (
          <PercentageTipScreen initialTab="Percentage" onNavigate={setScreen} />
        );
      case "Tip":
        return <PercentageTipScreen initialTab="Tip" onNavigate={setScreen} />;
      case "BMI":
        return <BMICalculatorScreen onNavigate={setScreen} />;
      case "Age":
        return <AgeCalculatorScreen onNavigate={setScreen} />;
      case "MoreTools":
        return <MoreToolsScreen onNavigate={setScreen} />;
      case "MathSolver":
        return <MathSolverScreen onNavigate={setScreen} />;
      case "GSTCalculator":
        return <GSTCalculatorScreen onNavigate={setScreen} />;
      case "SIPCalculator":
        return <SIPCalculatorScreen onNavigate={setScreen} />;
      case "BusinessCalculator":
        return <BusinessCalculatorScreen onNavigate={setScreen} />;
      case "InterestCalculator":
        return <InterestCalculatorScreen onNavigate={setScreen} />;
      case "SpecializedHub":
        return <SpecializedHubScreen onNavigate={setScreen} />;
      case "Notebook":
        return <NotebookScreen onNavigate={setScreen} />;
      case "NaturalMath":
        return <NaturalMathScreen onNavigate={setScreen} />;
      case "AboutApp":
        return <AboutAppScreen onNavigate={setScreen} />;
      case "ShareApp":
        return <ShareAppScreen onNavigate={setScreen} />;
      case "RateUs":
        return <RateUsScreen onNavigate={setScreen} />;
      case "PrivacyPolicy":
        return <PrivacyPolicyScreen onNavigate={setScreen} />;
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <View
          style={[styles.phoneFrame, { backgroundColor: theme.background }]}
        >
          <View style={styles.screenTransitionHost}>
            <Animated.View
              key={screen}
              entering={motionEnabled ? FadeInRight.duration(MOTION.screenEnterMs).reduceMotion(ReduceMotion.System) : undefined}
              exiting={motionEnabled ? FadeOutLeft.duration(MOTION.screenExitMs).reduceMotion(ReduceMotion.System) : undefined}
              style={styles.screenTransition}
            >
              {renderActiveScreen()}
            </Animated.View>
          </View>
          {TAB_SCREENS.has(screen) && (
            <BottomTabBar activeScreen={screen} onNavigate={setScreen} />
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
