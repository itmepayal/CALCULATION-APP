import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Platform, useColorScheme } from "react-native";
import { THEME_PREFERENCES_KEY } from "@/utils/appDataManager";
import * as Haptics from "expo-haptics";
import { setAudioModeAsync, useAudioPlayer } from "expo-audio";
import {
  ACCENT_THEMES,
  AccentConfig,
  AccentKey,
  buildActiveTheme,
  PREMIUM_THEME_KEYS,
  ThemePalette,
  ThemeSurfaceMode,
} from "@/constants/calc-theme";
import { AngleMode, PrecisionMode } from "@/utils/math";

import AsyncStorage from "@react-native-async-storage/async-storage";
const STORAGE_KEY = THEME_PREFERENCES_KEY;
const ACCENT_KEYS = PREMIUM_THEME_KEYS;
const THEME_MODES: ThemeSurfaceMode[] = ["dark", "amoled", "glass", "light", "system"];
const PRECISION_MODES: PrecisionMode[] = [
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
const FONT_SCALES = [0.9, 1, 1.15] as const;

export type SciLayoutMode = "standard" | "compact" | "extended";

interface PersistedPrefs {
  isDark: boolean;
  themeMode: ThemeSurfaceMode;
  accentKey: AccentKey;
  fontSizeIdx: number;
  soundEnabled: boolean;
  hapticEnabled: boolean;
  memoryEnabled: boolean;
  animationsEnabled: boolean;
  precision: PrecisionMode;
  defaultAngleMode: AngleMode;
  sciLayout: SciLayoutMode;
}

const DEFAULT_PREFS: PersistedPrefs = {
  isDark: true,
  themeMode: "dark",
  accentKey: "Emerald",
  fontSizeIdx: 1,
  soundEnabled: true,
  hapticEnabled: true,
  memoryEnabled: true,
  animationsEnabled: true,
  precision: "auto",
  defaultAngleMode: "RAD",
  sciLayout: "standard",
};

interface ThemeContextValue {
  isDark: boolean;
  themeMode: ThemeSurfaceMode;
  accentKey: AccentKey;
  accentConfig: AccentConfig;
  accent: string;
  accentText: string;
  theme: ThemePalette;
  fontSizeIdx: number;
  fontScale: number;
  isThemeReady: boolean;
  soundEnabled: boolean;
  hapticEnabled: boolean;
  memoryEnabled: boolean;
  animationsEnabled: boolean;
  precision: PrecisionMode;
  defaultAngleMode: AngleMode;
  sciLayout: SciLayoutMode;
  memoryValue: string;
  setMemoryValue: (val: string) => void;
  setIsDark: (val: boolean) => void;
  setThemeMode: (mode: ThemeSurfaceMode) => void;
  cycleThemeMode: () => void;
  setAccentKey: (key: AccentKey) => void;
  cycleAccent: () => void;
  setFontSizeIdx: (idx: number) => void;
  cycleFontSize: () => void;
  setSoundEnabled: (val: boolean) => void;
  setHapticEnabled: (val: boolean) => void;
  setMemoryEnabled: (val: boolean) => void;
  setAnimationsEnabled: (val: boolean) => void;
  setPrecision: (precision: PrecisionMode) => void;
  cyclePrecision: () => void;
  setDefaultAngleMode: (mode: AngleMode) => void;
  setSciLayout: (layout: SciLayoutMode) => void;
  resetPreferences: (persist?: boolean) => void;
  triggerHaptic: (style?: "light" | "medium" | "error") => void;
  triggerSound: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function CalcThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const calculatorSound = useAudioPlayer(
    require("../../assets/audio/calculator-key.wav"),
  );
  const systemColorScheme = useColorScheme();
  const [prefs, setPrefs] = useState<PersistedPrefs>(DEFAULT_PREFS);
  const [isThemeReady, setIsThemeReady] = useState(false);
  const [memoryValue, setMemoryValue] = useState("0");

  useEffect(() => {
    if (Platform.OS === "web") return;
    setAudioModeAsync({ playsInSilentMode: false }).catch(() => {});
  }, []);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!mounted || !raw) return;
        const parsed = JSON.parse(raw) as Partial<PersistedPrefs>;
        setPrefs((prev) => {
          const nextMode: ThemeSurfaceMode =
            parsed.themeMode && THEME_MODES.includes(parsed.themeMode)
              ? parsed.themeMode
              : typeof parsed.isDark === "boolean"
                ? parsed.isDark
                  ? "dark"
                  : "light"
                : prev.themeMode;
          return {
            ...prev,
            themeMode: nextMode,
            isDark: nextMode !== "light",
            accentKey:
              parsed.accentKey && parsed.accentKey in ACCENT_THEMES
                ? parsed.accentKey
                : prev.accentKey,
            fontSizeIdx:
              typeof parsed.fontSizeIdx === "number" &&
              parsed.fontSizeIdx >= 0 &&
              parsed.fontSizeIdx < FONT_SCALES.length
                ? parsed.fontSizeIdx
                : prev.fontSizeIdx,
            soundEnabled:
              typeof parsed.soundEnabled === "boolean"
                ? parsed.soundEnabled
                : prev.soundEnabled,
            hapticEnabled:
              typeof parsed.hapticEnabled === "boolean"
                ? parsed.hapticEnabled
                : prev.hapticEnabled,
            memoryEnabled:
              typeof parsed.memoryEnabled === "boolean"
                ? parsed.memoryEnabled
                : prev.memoryEnabled,
            animationsEnabled:
              typeof parsed.animationsEnabled === "boolean"
                ? parsed.animationsEnabled
                : prev.animationsEnabled,
            precision:
              parsed.precision !== undefined &&
              PRECISION_MODES.includes(parsed.precision)
                ? parsed.precision
                : prev.precision,
            defaultAngleMode:
              parsed.defaultAngleMode === "DEG" ||
              parsed.defaultAngleMode === "RAD" ||
              parsed.defaultAngleMode === "GRAD"
                ? parsed.defaultAngleMode
                : prev.defaultAngleMode,
            sciLayout:
              parsed.sciLayout === "standard" ||
              parsed.sciLayout === "compact" ||
              parsed.sciLayout === "extended"
                ? parsed.sciLayout
                : prev.sciLayout,
          };
        });
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setIsThemeReady(true);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const updatePrefs = useCallback(
    (updater: (prev: PersistedPrefs) => PersistedPrefs) => {
      setPrefs((prev) => {
        const next = updater(prev);
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
        return next;
      });
    },
    [],
  );

  const setThemeMode = useCallback(
    (mode: ThemeSurfaceMode) => {
      updatePrefs((prev) => ({
        ...prev,
        themeMode: mode,
        isDark: mode === "system" ? systemColorScheme !== "light" : mode !== "light",
      }));
    },
    [systemColorScheme, updatePrefs],
  );

  const setIsDark = useCallback(
    (val: boolean) => {
      setThemeMode(val ? "dark" : "light");
    },
    [setThemeMode],
  );

  const cycleThemeMode = useCallback(() => {
    updatePrefs((prev) => {
      const idx = THEME_MODES.indexOf(prev.themeMode);
      const nextMode = THEME_MODES[(idx + 1) % THEME_MODES.length];
      return { ...prev, themeMode: nextMode, isDark: nextMode === "system" ? systemColorScheme !== "light" : nextMode !== "light" };
    });
  }, [systemColorScheme, updatePrefs]);

  const setAccentKey = useCallback(
    (key: AccentKey) => {
      updatePrefs((prev) => ({ ...prev, accentKey: key }));
    },
    [updatePrefs],
  );

  const cycleAccent = useCallback(() => {
    updatePrefs((prev) => {
      const idx = ACCENT_KEYS.indexOf(prev.accentKey);
      return { ...prev, accentKey: ACCENT_KEYS[(idx + 1) % ACCENT_KEYS.length] };
    });
  }, [updatePrefs]);

  const setFontSizeIdx = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(FONT_SCALES.length - 1, idx));
      updatePrefs((prev) => ({ ...prev, fontSizeIdx: clamped }));
    },
    [updatePrefs],
  );

  const cycleFontSize = useCallback(() => {
    updatePrefs((prev) => ({
      ...prev,
      fontSizeIdx: (prev.fontSizeIdx + 1) % FONT_SCALES.length,
    }));
  }, [updatePrefs]);

  const setSoundEnabled = useCallback(
    (val: boolean) => updatePrefs((prev) => ({ ...prev, soundEnabled: val })),
    [updatePrefs],
  );
  const setHapticEnabled = useCallback(
    (val: boolean) => updatePrefs((prev) => ({ ...prev, hapticEnabled: val })),
    [updatePrefs],
  );
  const setMemoryEnabled = useCallback(
    (val: boolean) => updatePrefs((prev) => ({ ...prev, memoryEnabled: val })),
    [updatePrefs],
  );
  const setAnimationsEnabled = useCallback(
    (val: boolean) =>
      updatePrefs((prev) => ({ ...prev, animationsEnabled: val })),
    [updatePrefs],
  );

  const setPrecision = useCallback(
    (nextPrecision: PrecisionMode) =>
      updatePrefs((prev) => ({ ...prev, precision: nextPrecision })),
    [updatePrefs],
  );

  const cyclePrecision = useCallback(() => {
    updatePrefs((prev) => {
      const idx = PRECISION_MODES.indexOf(prev.precision);
      return {
        ...prev,
        precision: PRECISION_MODES[(idx + 1) % PRECISION_MODES.length],
      };
    });
  }, [updatePrefs]);

  const setDefaultAngleMode = useCallback(
    (mode: AngleMode) =>
      updatePrefs((prev) => ({ ...prev, defaultAngleMode: mode })),
    [updatePrefs],
  );

  const setSciLayout = useCallback(
    (layout: SciLayoutMode) =>
      updatePrefs((prev) => ({ ...prev, sciLayout: layout })),
    [updatePrefs],
  );

  const resetPreferences = useCallback((persist = true) => {
    setPrefs(DEFAULT_PREFS);
    setMemoryValue("0");
    if (persist) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_PREFS)).catch(
        () => {},
      );
    }
  }, []);

  const triggerHaptic = useCallback(
    (style: "light" | "medium" | "error" = "light") => {
      if (!prefs.hapticEnabled || Platform.OS === "web") return;
      try {
        if (style === "error") {
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Error,
          ).catch(() => {});
          return;
        }
        Haptics.impactAsync(
          style === "medium"
            ? Haptics.ImpactFeedbackStyle.Medium
            : Haptics.ImpactFeedbackStyle.Light,
        ).catch(() => {});
      } catch {
        // Ignore on unsupported devices
      }
    },
    [prefs.hapticEnabled],
  );

  const triggerSound = useCallback(() => {
    if (!prefs.soundEnabled || Platform.OS === "web" || !calculatorSound.isLoaded)
      return;
    try {
      calculatorSound.seekTo(0).catch(() => {});
      calculatorSound.play();
    } catch {
      return;
    }
  }, [calculatorSound, prefs.soundEnabled]);

  const value = useMemo<ThemeContextValue>(() => {
    const resolvedMode = prefs.themeMode === "system"
      ? (systemColorScheme === "light" ? "light" : "dark")
      : prefs.themeMode;
    const theme = buildActiveTheme(resolvedMode, prefs.accentKey);
    const accentConfig = ACCENT_THEMES[prefs.accentKey];
    return {
      isDark: resolvedMode !== "light",
      themeMode: prefs.themeMode,
      accentKey: prefs.accentKey,
      accentConfig,
      accent: theme.primary,
      accentText: theme.primaryForeground,
      theme,
      fontSizeIdx: prefs.fontSizeIdx,
      fontScale: FONT_SCALES[prefs.fontSizeIdx],
      isThemeReady,
      soundEnabled: prefs.soundEnabled,
      hapticEnabled: prefs.hapticEnabled,
      memoryEnabled: prefs.memoryEnabled,
      animationsEnabled: prefs.animationsEnabled,
      precision: prefs.precision,
      defaultAngleMode: prefs.defaultAngleMode,
      sciLayout: prefs.sciLayout,
      memoryValue,
      setMemoryValue,
      setIsDark,
      setThemeMode,
      cycleThemeMode,
      setAccentKey,
      cycleAccent,
      setFontSizeIdx,
      cycleFontSize,
      setSoundEnabled,
      setHapticEnabled,
      setMemoryEnabled,
      setAnimationsEnabled,
      setPrecision,
      cyclePrecision,
      setDefaultAngleMode,
      setSciLayout,
      resetPreferences,
      triggerHaptic,
      triggerSound,
    };
  }, [
    cycleAccent,
    cycleFontSize,
    cyclePrecision,
    cycleThemeMode,
    isThemeReady,
    memoryValue,
    prefs,
    systemColorScheme,
    setAccentKey,
    setAnimationsEnabled,
    setDefaultAngleMode,
    setFontSizeIdx,
    setHapticEnabled,
    setIsDark,
    setMemoryEnabled,
    setPrecision,
    setSciLayout,
    setSoundEnabled,
    setThemeMode,
    resetPreferences,
    triggerHaptic,
    triggerSound,
  ]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useAppTheme must be used inside CalcThemeProvider");
  }
  return ctx;
}

export const SettingsProvider = CalcThemeProvider;
export const useSettings = useAppTheme;
