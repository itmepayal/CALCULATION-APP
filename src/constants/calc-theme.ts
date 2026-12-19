import { Platform } from "react-native";

export type AccentKey =
  | "Emerald"
  | "Ocean"
  | "Purple"
  | "Sunset"
  | "Ruby"
  | "Gold"
  | "Teal"
  | "Neon"
  | "Violet"
  | "Amber";
export type ThemeSurfaceMode = "dark" | "amoled" | "glass" | "light" | "system";

export interface AccentConfig {
  label: string;
  primary: string;
  secondary: string;
  primaryLightMode: string;
  primaryTextOnAccent: string;
  glow: string;
  softBg: string;
  softBorder: string;
  darkBg: string;
  darkSurface: string;
  darkCard: string;
  darkMuted: string;
}

export const PREMIUM_THEME_KEYS: readonly AccentKey[] = [
  "Emerald",
  "Ocean",
  "Purple",
  "Sunset",
  "Ruby",
  "Gold",
  "Teal",
];

export const ACCENT_THEMES: Record<AccentKey, AccentConfig> = {
  Emerald: {
    label: "Emerald Green",
    primary: "#1FE08F",
    secondary: "#0B3A25",
    primaryLightMode: "#059669",
    primaryTextOnAccent: "#041A11",
    glow: "rgba(31, 224, 143, 0.28)",
    softBg: "rgba(31, 224, 143, 0.14)",
    softBorder: "rgba(31, 224, 143, 0.36)",
    darkBg: "#08130F",
    darkSurface: "#0B1B15",
    darkCard: "#10211A",
    darkMuted: "#9DB5AA",
  },
  Ocean: {
    label: "Ocean Blue",
    primary: "#45B8FF",
    secondary: "#0D4A73",
    primaryLightMode: "#0284C7",
    primaryTextOnAccent: "#041826",
    glow: "rgba(69, 184, 255, 0.28)",
    softBg: "rgba(69, 184, 255, 0.14)",
    softBorder: "rgba(69, 184, 255, 0.36)",
    darkBg: "#07121C",
    darkSurface: "#0B1B29",
    darkCard: "#102333",
    darkMuted: "#9CB7C9",
  },
  Purple: {
    label: "Royal Purple",
    primary: "#B38AFF",
    secondary: "#4C2E7A",
    primaryLightMode: "#7C3AED",
    primaryTextOnAccent: "#160B2E",
    glow: "rgba(179, 138, 255, 0.28)",
    softBg: "rgba(179, 138, 255, 0.14)",
    softBorder: "rgba(179, 138, 255, 0.36)",
    darkBg: "#100B19",
    darkSurface: "#181122",
    darkCard: "#21172E",
    darkMuted: "#B8A6CC",
  },
  Sunset: {
    label: "Sunset Orange",
    primary: "#FFAA5C",
    secondary: "#7A4216",
    primaryLightMode: "#EA580C",
    primaryTextOnAccent: "#241203",
    glow: "rgba(255, 170, 92, 0.28)",
    softBg: "rgba(255, 170, 92, 0.14)",
    softBorder: "rgba(255, 170, 92, 0.36)",
    darkBg: "#17100B",
    darkSurface: "#20160F",
    darkCard: "#2A1D14",
    darkMuted: "#C9AE98",
  },
  Ruby: {
    label: "Ruby Red",
    primary: "#FF647C",
    secondary: "#781E2E",
    primaryLightMode: "#E11D48",
    primaryTextOnAccent: "#26050B",
    glow: "rgba(255, 100, 124, 0.28)",
    softBg: "rgba(255, 100, 124, 0.14)",
    softBorder: "rgba(255, 100, 124, 0.36)",
    darkBg: "#170B10",
    darkSurface: "#201018",
    darkCard: "#2A151D",
    darkMuted: "#C9A0AC",
  },
  Gold: {
    label: "Graphite Gold",
    primary: "#E5BD70",
    secondary: "#6E5523",
    primaryLightMode: "#B45309",
    primaryTextOnAccent: "#1E1605",
    glow: "rgba(229, 189, 112, 0.28)",
    softBg: "rgba(229, 189, 112, 0.14)",
    softBorder: "rgba(229, 189, 112, 0.36)",
    darkBg: "#10100E",
    darkSurface: "#191811",
    darkCard: "#22211B",
    darkMuted: "#BDB49B",
  },
  Teal: {
    label: "Ocean Teal",
    primary: "#40D6D0",
    secondary: "#135956",
    primaryLightMode: "#0D9488",
    primaryTextOnAccent: "#041C1B",
    glow: "rgba(64, 214, 208, 0.28)",
    softBg: "rgba(64, 214, 208, 0.14)",
    softBorder: "rgba(64, 214, 208, 0.36)",
    darkBg: "#071513",
    darkSurface: "#0B1E1B",
    darkCard: "#102723",
    darkMuted: "#9FC5BF",
  },
  Neon: {
    label: "Neon Green",
    primary: "#39FF14",
    secondary: "#15803D",
    primaryLightMode: "#15803D",
    primaryTextOnAccent: "#031A02",
    glow: "rgba(57, 255, 20, 0.32)",
    softBg: "rgba(57, 255, 20, 0.12)",
    softBorder: "rgba(57, 255, 20, 0.42)",
    darkBg: "#05090C",
    darkSurface: "#0B1015",
    darkCard: "#111820",
    darkMuted: "#64748B",
  },
  Violet: {
    label: "Violet",
    primary: "#A78BFA",
    secondary: "#5B21B6",
    primaryLightMode: "#7C3AED",
    primaryTextOnAccent: "#160B2E",
    glow: "rgba(167, 139, 250, 0.28)",
    softBg: "rgba(167, 139, 250, 0.12)",
    softBorder: "rgba(167, 139, 250, 0.35)",
    darkBg: "#100B19",
    darkSurface: "#181122",
    darkCard: "#21172E",
    darkMuted: "#B8A6CC",
  },
  Amber: {
    label: "Amber",
    primary: "#FBBF24",
    secondary: "#92400E",
    primaryLightMode: "#D97706",
    primaryTextOnAccent: "#241602",
    glow: "rgba(251, 191, 36, 0.28)",
    softBg: "rgba(251, 191, 36, 0.12)",
    softBorder: "rgba(251, 191, 36, 0.35)",
    darkBg: "#10100E",
    darkSurface: "#191811",
    darkCard: "#22211B",
    darkMuted: "#BDB49B",
  },
};

export interface TileColorToken {
  tint: string;
  bg: string;
}

export interface ThemePalette {
  isDark: boolean;
  // Core semantic tokens
  background: string;
  backgroundSecondary: string;
  surface: string;
  surfaceElevated: string;
  card: string;
  cardSecondary: string;
  primary: string;
  primaryForeground: string;
  accentSoftBg: string;
  accentSoftBorder: string;
  secondary: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderSubtle: string;
  divider: string;
  inputBackground: string;
  inputBorder: string;
  buttonPrimary: string;
  buttonSecondary: string;
  disabled: string;
  disabledText: string;
  success: string;
  warning: string;
  error: string;
  info: string;
  icon: string;
  tabBarBackground: string;
  tabBarActive: string;
  tabBarInactive: string;
  modalBackground: string;
  overlay: string;

  // Compatibility aliases & calculator-specific semantic tokens
  bg: string;
  bgElevated: string;
  cardAlt: string;
  text: string;
  keyUtil: string;
  keySci: string;
  tabBar: string;
  danger: string;
  modalOverlay: string;
  gold: string;
  goldBg: string;
  goldBorder: string;
  emiCardBg: string;
  heroCardBg: string;
  heroIconBg: string;
  heroCellBg: string;
  swapBg: string;
  plotBtnBg: string;
  switchTrackOff: string;
  switchThumb: string;
  gridLine: string;
  axisLine: string;
  auroraWaveSecondary: string;
  splashIconBg: string;
  splashCellBg: string;
  splashSpinnerTrack: string;
  loanHouseFill: string;
  coinGold: string;
  coinGoldLight: string;
  coinGoldDark: string;
  graphSwatches: readonly [string, string, string, string];
  tileColors: Record<
    | "scientific"
    | "currency"
    | "unit"
    | "loan"
    | "percentage"
    | "tip"
    | "bmi"
    | "age"
    | "more",
    TileColorToken
  >;
}

const DARK_BASE: Omit<
  ThemePalette,
  | "primary"
  | "primaryForeground"
  | "accentSoftBg"
  | "accentSoftBorder"
  | "tabBarActive"
  | "buttonPrimary"
  | "emiCardBg"
  | "heroIconBg"
  | "swapBg"
  | "plotBtnBg"
> = {
  isDark: true,
  background: "#05090C",
  backgroundSecondary: "#080D11",
  surface: "#0B1015",
  surfaceElevated: "#111820",
  card: "#111820",
  cardSecondary: "#161E27",
  secondary: "#0D9488",
  textPrimary: "#F8FAFC",
  textSecondary: "#94A3B8",
  textMuted: "#64748B",
  border: "#1C2733",
  borderSubtle: "#141D26",
  divider: "rgba(255,255,255,0.08)",
  inputBackground: "#111820",
  inputBorder: "#1C2733",
  buttonSecondary: "#161E27",
  disabled: "#1E293B",
  disabledText: "#475569",
  success: "#14F195",
  warning: "#F5B82E",
  error: "#EF4444",
  info: "#38BDF8",
  icon: "#94A3B8",
  tabBarBackground: "#080D11",
  tabBarInactive: "#64748B",
  modalBackground: "#111820",
  overlay: "rgba(2, 6, 10, 0.78)",

  bg: "#05090C",
  bgElevated: "#0B1015",
  cardAlt: "#161E27",
  text: "#F8FAFC",
  keyUtil: "#1B2430",
  keySci: "#10171F",
  tabBar: "#080D11",
  danger: "#EF4444",
  modalOverlay: "rgba(2, 6, 10, 0.78)",
  gold: "#F5B82E",
  goldBg: "#261E0C",
  goldBorder: "#5A4312",
  heroCardBg: "#0E171D",
  heroCellBg: "#1B2E38",
  switchTrackOff: "#25313D",
  switchThumb: "#FFFFFF",
  gridLine: "#19232E",
  axisLine: "#3B4A59",
  auroraWaveSecondary: "#0D9488",
  splashIconBg: "#0C141A",
  splashCellBg: "#16212B",
  splashSpinnerTrack: "rgba(255,255,255,0.12)",
  loanHouseFill: "#182734",
  coinGold: "#F5B82E",
  coinGoldLight: "#FCD34D",
  coinGoldDark: "#F59E0B",
  graphSwatches: ["#14F195", "#38BDF8", "#8B5CF6", "#FB923C"],
  tileColors: {
    scientific: { tint: "#14F195", bg: "#0B2922" },
    currency: { tint: "#38BDF8", bg: "#0D2336" },
    unit: { tint: "#2DD4BF", bg: "#0C292A" },
    loan: { tint: "#60A5FA", bg: "#122038" },
    percentage: { tint: "#14F195", bg: "#0B2922" },
    tip: { tint: "#A78BFA", bg: "#1E1938" },
    bmi: { tint: "#34D399", bg: "#0C2A21" },
    age: { tint: "#38BDF8", bg: "#0D2336" },
    more: { tint: "#94A3B8", bg: "#16202A" },
  },
};

const LIGHT_BASE: Omit<
  ThemePalette,
  | "primary"
  | "primaryForeground"
  | "accentSoftBg"
  | "accentSoftBorder"
  | "tabBarActive"
  | "buttonPrimary"
  | "emiCardBg"
  | "heroIconBg"
  | "swapBg"
  | "plotBtnBg"
> = {
  isDark: false,
  background: "#F4F7FA",
  backgroundSecondary: "#EDF2F7",
  surface: "#FFFFFF",
  surfaceElevated: "#FFFFFF",
  card: "#FFFFFF",
  cardSecondary: "#EEF2F6",
  secondary: "#0D9488",
  textPrimary: "#0F172A",
  textSecondary: "#475569",
  textMuted: "#64748B",
  border: "#E2E8F0",
  borderSubtle: "#EDF2F7",
  divider: "rgba(15, 23, 42, 0.08)",
  inputBackground: "#FFFFFF",
  inputBorder: "#E2E8F0",
  buttonSecondary: "#EEF2F6",
  disabled: "#E2E8F0",
  disabledText: "#94A3B8",
  success: "#059669",
  warning: "#D97706",
  error: "#DC2626",
  info: "#0284C7",
  icon: "#475569",
  tabBarBackground: "#FFFFFF",
  tabBarInactive: "#64748B",
  modalBackground: "#FFFFFF",
  overlay: "rgba(15, 23, 42, 0.45)",

  bg: "#F4F7FA",
  bgElevated: "#FFFFFF",
  cardAlt: "#EEF2F6",
  text: "#0F172A",
  keyUtil: "#E2E8F0",
  keySci: "#F1F5F9",
  tabBar: "#FFFFFF",
  danger: "#DC2626",
  modalOverlay: "rgba(15, 23, 42, 0.45)",
  gold: "#B45309",
  goldBg: "#FEF3C7",
  goldBorder: "#FDE68A",
  heroCardBg: "#FFFFFF",
  heroCellBg: "#D1FAE5",
  switchTrackOff: "#CBD5E1",
  switchThumb: "#FFFFFF",
  gridLine: "#E2E8F0",
  axisLine: "#94A3B8",
  auroraWaveSecondary: "#0D9488",
  splashIconBg: "#FFFFFF",
  splashCellBg: "#EEF2F6",
  splashSpinnerTrack: "rgba(15,23,42,0.12)",
  loanHouseFill: "#FFFFFF",
  coinGold: "#F5B82E",
  coinGoldLight: "#FCD34D",
  coinGoldDark: "#F59E0B",
  graphSwatches: ["#059669", "#0284C7", "#7C3AED", "#EA580C"],
  tileColors: {
    scientific: { tint: "#059669", bg: "#D1FAE5" },
    currency: { tint: "#0284C7", bg: "#E0F2FE" },
    unit: { tint: "#0D9488", bg: "#CCFBF1" },
    loan: { tint: "#2563EB", bg: "#DBEAFE" },
    percentage: { tint: "#059669", bg: "#D1FAE5" },
    tip: { tint: "#7C3AED", bg: "#EDE9FE" },
    bmi: { tint: "#059669", bg: "#D1FAE5" },
    age: { tint: "#0284C7", bg: "#E0F2FE" },
    more: { tint: "#475569", bg: "#F1F5F9" },
  },
};

export function buildActiveTheme(
  isDarkOrMode: boolean | ThemeSurfaceMode,
  accentKey: AccentKey,
): ThemePalette {
  const mode: ThemeSurfaceMode =
    typeof isDarkOrMode === "boolean"
      ? isDarkOrMode
        ? "dark"
        : "light"
      : isDarkOrMode;
  const isDark = mode !== "light";
  const base = isDark ? DARK_BASE : LIGHT_BASE;
  const accentCfg = ACCENT_THEMES[accentKey] ?? ACCENT_THEMES.Emerald;
  const primary = isDark ? accentCfg.primary : accentCfg.primaryLightMode;
  const primaryForeground = isDark ? accentCfg.primaryTextOnAccent : "#FFFFFF";

  const surfaceOverrides: Partial<ThemePalette> =
    mode === "amoled"
      ? {
          background: "#000000",
          backgroundSecondary: "#000000",
          bg: "#000000",
          surface: "#06080A",
          surfaceElevated: "#0A0E13",
          bgElevated: "#080B0E",
          card: "#0A0E13",
          cardSecondary: "#10161D",
          cardAlt: "#10161D",
          inputBackground: "#0A0E13",
          modalBackground: "#0A0E13",
          heroCardBg: "#0A0E13",
          heroCellBg: accentCfg.softBg,
          keyUtil: "#10161D",
          keySci: "#080B0E",
          splashIconBg: "#0A0E13",
          splashCellBg: "#10161D",
          loanHouseFill: "#0A0E13",
          tabBarBackground: "#000000",
          tabBar: "#000000",
          border: "#1A222C",
          borderSubtle: "#11171E",
          inputBorder: "#1A222C",
          textSecondary: accentCfg.darkMuted,
          textMuted: accentCfg.darkMuted,
          tabBarInactive: accentCfg.darkMuted,
          secondary: accentCfg.secondary,
          auroraWaveSecondary: accentCfg.secondary,
          axisLine: accentCfg.darkMuted,
        }
      : mode === "glass"
        ? {
            background: "#071018",
            backgroundSecondary: "#0B1622",
            bg: "#071018",
            surface: "rgba(18, 28, 38, 0.72)",
            surfaceElevated: "rgba(22, 34, 46, 0.78)",
            bgElevated: "rgba(16, 26, 36, 0.76)",
            card: "rgba(18, 29, 40, 0.68)",
            cardSecondary: "rgba(25, 39, 53, 0.72)",
            cardAlt: "rgba(25, 39, 53, 0.72)",
            modalBackground: "rgba(16, 26, 36, 0.94)",
            heroCardBg: "rgba(18, 29, 40, 0.68)",
            heroCellBg: accentCfg.softBg,
            keyUtil: "rgba(255, 255, 255, 0.09)",
            keySci: "rgba(255, 255, 255, 0.05)",
            border: "rgba(255, 255, 255, 0.14)",
            borderSubtle: "rgba(255, 255, 255, 0.08)",
            inputBackground: "rgba(16, 26, 36, 0.72)",
            inputBorder: "rgba(255, 255, 255, 0.16)",
            textSecondary: accentCfg.darkMuted,
            textMuted: accentCfg.darkMuted,
            tabBarInactive: accentCfg.darkMuted,
            secondary: accentCfg.secondary,
            auroraWaveSecondary: accentCfg.secondary,
            axisLine: accentCfg.darkMuted,
          }
        : {};

  const darkThemeOverrides: Partial<ThemePalette> =
    mode === "dark"
      ? {
          background: accentCfg.darkBg,
          backgroundSecondary: accentCfg.darkSurface,
          bg: accentCfg.darkBg,
          surface: accentCfg.darkSurface,
          surfaceElevated: accentCfg.darkCard,
          bgElevated: accentCfg.darkSurface,
          card: accentCfg.darkCard,
          cardSecondary: accentCfg.darkSurface,
          cardAlt: accentCfg.darkSurface,
          inputBackground: accentCfg.darkCard,
          tabBarBackground: accentCfg.darkSurface,
          tabBar: accentCfg.darkSurface,
          modalBackground: accentCfg.darkCard,
          heroCardBg: accentCfg.darkCard,
          heroCellBg: accentCfg.softBg,
          keyUtil: accentCfg.darkCard,
          keySci: accentCfg.darkSurface,
          splashIconBg: accentCfg.darkCard,
          splashCellBg: accentCfg.darkSurface,
          loanHouseFill: accentCfg.darkCard,
          border: "rgba(255, 255, 255, 0.10)",
          borderSubtle: "rgba(255, 255, 255, 0.06)",
          inputBorder: "rgba(255, 255, 255, 0.12)",
          switchTrackOff: "rgba(255, 255, 255, 0.18)",
          gridLine: "rgba(255, 255, 255, 0.07)",
          axisLine: accentCfg.darkMuted,
          textSecondary: accentCfg.darkMuted,
          textMuted: accentCfg.darkMuted,
          tabBarInactive: accentCfg.darkMuted,
          secondary: accentCfg.secondary,
          auroraWaveSecondary: accentCfg.secondary,
        }
      : {};

  const lightThemeOverrides: Partial<ThemePalette> = !isDark
    ? {
        secondary: accentCfg.secondary,
        auroraWaveSecondary: accentCfg.secondary,
        heroCellBg: accentCfg.softBg,
      }
    : {};

  const tileToken: TileColorToken = {
    tint: primary,
    bg: accentCfg.softBg,
  };

  return {
    ...base,
    ...darkThemeOverrides,
    ...lightThemeOverrides,
    ...surfaceOverrides,
    primary,
    primaryForeground,
    accentSoftBg: accentCfg.softBg,
    accentSoftBorder: accentCfg.softBorder,
    tabBarActive: primary,
    buttonPrimary: primary,
    emiCardBg: accentCfg.softBg,
    heroIconBg: accentCfg.softBg,
    swapBg: accentCfg.softBg,
    plotBtnBg: accentCfg.softBg,
    graphSwatches: [
      primary,
      base.info,
      accentKey === "Purple" || accentKey === "Violet"
        ? base.success
        : "#8B5CF6",
      base.warning,
    ],
    tileColors: {
      scientific: tileToken,
      currency: tileToken,
      unit: tileToken,
      loan: tileToken,
      percentage: tileToken,
      tip: tileToken,
      bmi: tileToken,
      age: tileToken,
      more: tileToken,
    },
  };
}

export const DARK_THEME: ThemePalette = buildActiveTheme(true, "Emerald");
export const LIGHT_THEME: ThemePalette = buildActiveTheme(false, "Emerald");
export const PALETTE = DARK_THEME;

export interface ThemeGradients {
  background: readonly [string, string];
  card: readonly [string, string];
  highlightCard: readonly [string, string];
  primaryButton: readonly [string, string];
  iconContainer: readonly [string, string];
  header: readonly [string, string];
}

export function getThemeGradients(
  theme: ThemePalette,
  accentConfig: AccentConfig,
): ThemeGradients {
  if (!theme.isDark) {
    return {
      background: [theme.background, theme.backgroundSecondary],
      card: [theme.card, theme.cardSecondary],
      highlightCard: [accentConfig.softBg, theme.card],
      primaryButton: [theme.primary, theme.secondary],
      iconContainer: [accentConfig.softBg, theme.surface],
      header: [accentConfig.softBg, "transparent"],
    };
  }
  return {
    background: [theme.background, theme.surface],
    card: [theme.cardSecondary, theme.card],
    highlightCard: [accentConfig.softBg, theme.card],
    primaryButton: [theme.primary, theme.secondary],
    iconContainer: [accentConfig.softBg, theme.surfaceElevated],
    header: [accentConfig.softBg, "transparent"],
  };
}

export const BorderWidth = {
  hairline: 1,
  accent: 1.5,
} as const;

export const ControlHeight = {
  input: 50,
  button: 50,
  segment: 44,
  header: 52,
  navBar: 64,
  searchBar: 44,
  keyStd: 62,
  keySci: 48,
} as const;

export const IconSize = {
  sm: 16,
  md: 20,
  lg: 24,
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
  massive: 48,
} as const;

export const Radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  modal: 22,
  sheet: 24,
  pill: 999,
} as const;

export const Shadows = {
  card: Platform.select({
    ios: {
      shadowColor: "#000",
      shadowOpacity: 0.08,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
    },
    android: { elevation: 3 },
    default: {},
  }),
  key: Platform.select({
    ios: {
      shadowColor: "#000",
      shadowOpacity: 0.06,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 2 },
    },
    android: { elevation: 1 },
    default: {},
  }),
} as const;

export type ScreenId =
  | "Home"
  | "Calculator"
  | "Scientific"
  | "Tools"
  | "Graph"
  | "History"
  | "Favorites"
  | "Settings"
  | "UnitConverter"
  | "CurrencyConverter"
  | "Loan"
  | "PercentageTip"
  | "Tip"
  | "BMI"
  | "Age"
  | "MoreTools"
  | "MathSolver"
  | "GSTCalculator"
  | "SIPCalculator"
  | "BusinessCalculator"
  | "InterestCalculator"
  | "SpecializedHub"
  | "Notebook"
  | "NaturalMath"
  | "AboutApp"
  | "ShareApp"
  | "RateUs"
  | "PrivacyPolicy";

export interface HistoryItem {
  id: string;
  expression: string;
  result: string;
  time: string;
  favorite?: boolean;
  pinned?: boolean;
  category?: string;
}

export const INITIAL_HISTORY: HistoryItem[] = [
  {
    id: "1",
    expression: "(25 × 4) + 10",
    result: "110",
    time: "Today, 9:41 PM",
    favorite: true,
  },
  {
    id: "2",
    expression: "sin(90°)",
    result: "1",
    time: "Today, 9:40 PM",
    favorite: true,
  },
  {
    id: "3",
    expression: "78 + 24",
    result: "102",
    time: "Today, 9:38 PM",
    favorite: false,
  },
  {
    id: "4",
    expression: "√144",
    result: "12",
    time: "Today, 9:36 PM",
    favorite: false,
  },
  {
    id: "5",
    expression: "100 ÷ 4",
    result: "25",
    time: "Today, 9:33 PM",
    favorite: false,
  },
];
