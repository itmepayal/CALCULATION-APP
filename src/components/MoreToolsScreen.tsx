import { AuroraHeaderBg } from "@/components/AuroraHeaderBg";
import {
  CategoryChipRow,
  CompactToolRow,
  ScreenHeader,
} from "@/components/ui/CalcUI";
import { ScreenId, Spacing } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

type ToolCategory =
  | "All Tools"
  | "Basic Math"
  | "Finance"
  | "Conversion"
  | "Advanced";

const TOOL_CATEGORIES: readonly ToolCategory[] = [
  "All Tools",
  "Basic Math",
  "Finance",
  "Conversion",
  "Advanced",
];

interface ToolItem {
  id: ScreenId;
  category: Exclude<ToolCategory, "All Tools">;
  title: string;
  sub: string;
  icon: keyof typeof Ionicons.glyphMap;
  badge?: string;
}

const ALL_TOOLS: ToolItem[] = [
  {
    id: "SpecializedHub",
    category: "Advanced",
    title: "Specialized Hub",
    sub: "Geometry, Stats, Engineering, Dev & Health",
    icon: "grid-outline",
    badge: "10 Categories",
  },
  {
    id: "Calculator",
    category: "Basic Math",
    title: "Standard Calculator",
    sub: "Everyday arithmetic & quick calculations",
    icon: "calculator-outline",
  },
  {
    id: "PercentageTip",
    category: "Basic Math",
    title: "Percentage Calculator",
    sub: "Percentage of, increase, decrease & change",
    icon: "pricetag-outline",
  },
  {
    id: "Tip",
    category: "Basic Math",
    title: "Tip Calculator",
    sub: "Calculate tip & split bill between people",
    icon: "restaurant-outline",
  },
  {
    id: "BMI",
    category: "Basic Math",
    title: "BMI Calculator",
    sub: "Body mass index & healthy weight range",
    icon: "heart-outline",
  },
  {
    id: "Age",
    category: "Basic Math",
    title: "Age Calculator",
    sub: "Exact age in years, months, days & birthday",
    icon: "person-outline",
  },
  {
    id: "Scientific",
    category: "Advanced",
    title: "Scientific Calculator",
    sub: "Trig, log, roots, powers & factorials",
    icon: "flask-outline",
  },
  {
    id: "Graph",
    category: "Advanced",
    title: "Graph Calculator",
    sub: "Plot f(x) curves, roots & intersections",
    icon: "analytics-outline",
  },
  {
    id: "MathSolver",
    category: "Advanced",
    title: "Smart Math Solver",
    sub: "Equations, polynomials & step-by-step solutions",
    icon: "git-branch-outline",
  },
  {
    id: "UnitConverter",
    category: "Conversion",
    title: "Unit Converter",
    sub: "24 unit categories including length & temp",
    icon: "resize-outline",
  },
  {
    id: "CurrencyConverter",
    category: "Conversion",
    title: "Currency Converter",
    sub: "USD, INR, EUR & global exchange rates",
    icon: "cash-outline",
  },
  {
    id: "Loan",
    category: "Finance",
    title: "Loan Calculator",
    sub: "Monthly EMI, interest & repayment schedule",
    icon: "home-outline",
  },
  {
    id: "GSTCalculator",
    category: "Finance",
    title: "GST Calculator",
    sub: "CGST, SGST, IGST & reverse GST",
    icon: "receipt-outline",
  },
  {
    id: "SIPCalculator",
    category: "Finance",
    title: "SIP Calculator",
    sub: "Mutual fund investment & wealth estimate",
    icon: "trending-up-outline",
  },
  {
    id: "BusinessCalculator",
    category: "Finance",
    title: "Business Calculator",
    sub: "Profit, margin, markup & sales tax",
    icon: "briefcase-outline",
  },
  {
    id: "InterestCalculator",
    category: "Finance",
    title: "Interest & FD Calculator",
    sub: "Simple & compound interest returns",
    icon: "wallet-outline",
  },
];

export function MoreToolsScreen({
  onNavigate,
  favoriteTools = [],
  onToggleFavoriteTool,
}: {
  onNavigate: (s: ScreenId) => void;
  favoriteTools?: ScreenId[];
  onToggleFavoriteTool?: (id: ScreenId) => void;
}) {
  const { theme, triggerHaptic } = useAppTheme();
  const [selectedCategory, setSelectedCategory] =
    useState<ToolCategory>("All Tools");

  const filteredTools = useMemo(
    () =>
      selectedCategory === "All Tools"
        ? ALL_TOOLS
        : ALL_TOOLS.filter((tool) => tool.category === selectedCategory),
    [selectedCategory],
  );

  const specializedItem = filteredTools.find((t) => t.id === "SpecializedHub");
  const regularTools = filteredTools.filter((t) => t.id !== "SpecializedHub");

  return (
    <ScrollView
      style={styles.flex1}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <AuroraHeaderBg height={140} />
      <ScreenHeader title="More Tools" onBack={() => onNavigate("Home")} />

      <CategoryChipRow
        categories={TOOL_CATEGORIES}
        selected={selectedCategory}
        onSelect={(cat) => {
          triggerHaptic("light");
          setSelectedCategory(cat);
        }}
      />

      <View style={styles.listWrap}>
        {specializedItem ? (
          <CompactToolRow
            title={specializedItem.title}
            subtitle={specializedItem.sub}
            icon={specializedItem.icon}
            badge={specializedItem.badge}
            isFavorite={favoriteTools.includes(specializedItem.id)}
            onToggleFavorite={
              onToggleFavoriteTool
                ? () => {
                    triggerHaptic("light");
                    onToggleFavoriteTool(specializedItem.id);
                  }
                : undefined
            }
            onPress={() => {
              triggerHaptic("light");
              onNavigate(specializedItem.id);
            }}
          />
        ) : null}

        {regularTools.length > 0 && (
          <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>
            {selectedCategory === "All Tools"
              ? `ALL TOOLS (${regularTools.length})`
              : `${selectedCategory.toUpperCase()} (${regularTools.length})`}
          </Text>
        )}

        {regularTools.map((tool, index) => (
          <CompactToolRow
            key={tool.id}
            title={tool.title}
            subtitle={tool.sub}
            icon={tool.icon}
            animationIndex={index}
            isFavorite={favoriteTools.includes(tool.id)}
            onToggleFavorite={
              onToggleFavoriteTool
                ? () => {
                    triggerHaptic("light");
                    onToggleFavoriteTool(tool.id);
                  }
                : undefined
            }
            onPress={() => {
              triggerHaptic("light");
              onNavigate(tool.id);
            }}
          />
        ))}
      </View>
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
  listWrap: {
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
    letterSpacing: 0.7,
    marginTop: Spacing.xs,
    marginLeft: 2,
  },
});
