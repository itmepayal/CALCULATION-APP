import AsyncStorage from "@react-native-async-storage/async-storage";
import { Decimal } from "decimal.js";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AuroraHeaderBg } from "@/components/AuroraHeaderBg";
import {
  CalculatorHero,
  ScreenHeader,
  ThemedInputField,
  ThemedResultCard,
} from "@/components/ui/CalcUI";
import { IconButton } from "@/components/ui/Primitives";
import {
  CurrencyErrorState,
  CurrencyFlag,
  CurrencyLoadingSkeleton,
  CurrencyRateStatus,
  CurrencySelectionSheet,
} from "@/components/currency";
import { FormErrorMessage } from "@/components/ui/FeedbackHost";
import { BorderWidth, ControlHeight, Radius, ScreenId, Spacing } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import {
  convertCurrencyDecimal,
  CURRENCY_PREFERENCES_KEY,
  CURRENCY_RATES_CACHE_KEY,
  CurrencyOption,
  CurrencyPair,
  CurrencyPreferences,
  CurrencyRatesCache,
  currencyRateDate,
  DEFAULT_CURRENCY_PREFERENCES,
  fetchCurrencyRates,
  formatCurrencyAmount,
  formatCurrencyRate,
  parseCurrencyAmount,
  validateCurrencyRatesCache,
} from "@/utils/currency";
import { getCurrencyMetadata } from "@/utils/currencyMetadata";

interface Props {
  onNavigate: (screen: ScreenId) => void;
}

const POPULAR_PAIRS: CurrencyPair[] = [
  { from: "USD", to: "INR" },
  { from: "EUR", to: "INR" },
  { from: "GBP", to: "INR" },
  { from: "AED", to: "INR" },
  { from: "USD", to: "EUR" },
  { from: "USD", to: "GBP" },
  { from: "USD", to: "JPY" },
];

function normalizePreferences(value: unknown): CurrencyPreferences {
  if (!value || typeof value !== "object") return DEFAULT_CURRENCY_PREFERENCES;
  const saved = value as Partial<CurrencyPreferences>;
  const isIso = (c: unknown): c is string => typeof c === "string" && /^[A-Z]{3}$/.test(c);
  return {
    favoriteCodes: Array.isArray(saved.favoriteCodes) ? [...new Set(saved.favoriteCodes.filter(isIso))].slice(0, 50) : [],
    favoritePairs: [],
    recentCodes: Array.isArray(saved.recentCodes) ? [...new Set(saved.recentCodes.filter(isIso))].slice(0, 10) : [],
    history: [],
  };
}

export function CurrencyConverterScreen({ onNavigate }: Props) {
  const { accent, accentText, theme, triggerHaptic } = useAppTheme();
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("INR");
  const [amount, setAmount] = useState("100");
  const [latestRates, setLatestRates] = useState<CurrencyRatesCache | null>(null);
  const [rateStatus, setRateStatus] = useState<CurrencyRateStatus>("loading");
  const [pickerFor, setPickerFor] = useState<"from" | "to" | null>(null);
  const [preferences, setPreferences] = useState<CurrencyPreferences>(DEFAULT_CURRENCY_PREFERENCES);
  const [preferencesReady, setPreferencesReady] = useState(false);

  const loadRates = useCallback(async () => {
    let cached: CurrencyRatesCache | null = null;
    try {
      const raw = await AsyncStorage.getItem(CURRENCY_RATES_CACHE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      if (validateCurrencyRatesCache(parsed)) cached = parsed;
    } catch {
      cached = null;
    }
    if (cached) {
      setLatestRates(cached);
      setRateStatus("cached");
    }
    try {
      const fresh = await fetchCurrencyRates();
      await AsyncStorage.setItem(CURRENCY_RATES_CACHE_KEY, JSON.stringify(fresh)).catch(() => {});
      setLatestRates(fresh);
      setRateStatus("updated");
    } catch {
      setRateStatus(cached ? "offline" : "unavailable");
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(CURRENCY_RATES_CACHE_KEY)
      .then((raw) => {
        const parsed: unknown = raw ? JSON.parse(raw) : null;
        return validateCurrencyRatesCache(parsed) ? parsed : null;
      })
      .catch(() => null)
      .then(async (cached) => {
        if (!mounted) return;
        if (cached) {
          setLatestRates(cached);
          setRateStatus("cached");
        }
        try {
          const fresh = await fetchCurrencyRates();
          if (!mounted) return;
          await AsyncStorage.setItem(CURRENCY_RATES_CACHE_KEY, JSON.stringify(fresh)).catch(() => {});
          setLatestRates(fresh);
          setRateStatus("updated");
        } catch {
          if (mounted) setRateStatus(cached ? "offline" : "unavailable");
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(CURRENCY_PREFERENCES_KEY)
      .then((raw) => {
        if (mounted && raw) setPreferences(normalizePreferences(JSON.parse(raw)));
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setPreferencesReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (preferencesReady) {
      AsyncStorage.setItem(CURRENCY_PREFERENCES_KEY, JSON.stringify(preferences)).catch(() => {});
    }
  }, [preferences, preferencesReady]);

  const activeRates = latestRates;
  const currencies = useMemo(() => activeRates?.currencies ?? [], [activeRates]);
  const byCode = useMemo(() => new Map(currencies.map((c) => [c.code, c])), [currencies]);
  const resolveCurrency = (code: string): CurrencyOption =>
    byCode.get(code) ?? { code, name: getCurrencyMetadata(code)?.name ?? code, symbol: getCurrencyMetadata(code)?.symbol };
  const fromCurrency = resolveCurrency(from);
  const toCurrency = resolveCurrency(to);

  const conversion = useMemo(() => {
    if (!amount.trim()) return { value: null as Decimal | null, error: "" };
    try {
      const parsed = parseCurrencyAmount(amount);
      if (!activeRates) return { value: null, error: "Exchange rates are not available yet." };
      return { value: convertCurrencyDecimal(parsed, from, to, activeRates.rates), error: "" };
    } catch (error) {
      return { value: null, error: error instanceof Error ? error.message : "Unable to convert this amount." };
    }
  }, [activeRates, amount, from, to]);

  const output = conversion.value ? formatCurrencyAmount(conversion.value, toCurrency) : "—";
  const unitRate = useMemo(() => {
    if (!activeRates) return null;
    try {
      return convertCurrencyDecimal(1, from, to, activeRates.rates);
    } catch {
      return null;
    }
  }, [activeRates, from, to]);
  const inverseRate = useMemo(() => {
    if (!activeRates) return null;
    try {
      return convertCurrencyDecimal(1, to, from, activeRates.rates);
    } catch {
      return null;
    }
  }, [activeRates, from, to]);

  const rateDate = activeRates ? currencyRateDate(activeRates, from, to) : "";

  const selectCurrency = (currency: CurrencyOption) => {
    if (pickerFor === "from") setFrom(currency.code);
    if (pickerFor === "to") setTo(currency.code);
    setPickerFor(null);
    setPreferences((cur) => ({
      ...cur,
      recentCodes: [currency.code, ...cur.recentCodes.filter((c) => c !== currency.code)].slice(0, 10),
    }));
  };

  const swapCurrencies = () => {
    if (conversion.value) setAmount(conversion.value.toString());
    setFrom(to);
    setTo(from);
  };

  const choosePair = (pair: CurrencyPair) => {
    triggerHaptic("light");
    setFrom(pair.from);
    setTo(pair.to);
  };

  const toggleCurrencyFavorite = (code: string) =>
    setPreferences((cur) => ({
      ...cur,
      favoriteCodes: cur.favoriteCodes.includes(code)
        ? cur.favoriteCodes.filter((c) => c !== code)
        : [code, ...cur.favoriteCodes],
    }));

  return (
    <KeyboardAvoidingView style={styles.flex1} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        style={styles.flex1}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        onScrollBeginDrag={Keyboard.dismiss}
      >
        <AuroraHeaderBg height={160} />
        <ScreenHeader
          title="Currency Converter"
          onBack={() => onNavigate("Home")}
          rightSlot={
            <IconButton
              icon="refresh"
              onPress={() => {
                triggerHaptic("light");
                void loadRates();
              }}
              accessibilityLabel="Refresh exchange rates"
            />
          }
        />

        <CalculatorHero symbol="$" subtitle="Convert Global Currencies" />

        {!activeRates && rateStatus === "loading" ? (
          <CurrencyLoadingSkeleton />
        ) : !activeRates && rateStatus === "unavailable" ? (
          <CurrencyErrorState onRetry={() => void loadRates()} retrying={false} />
        ) : (
          <>
                {/* From Currency Dropdown */}
                <View style={styles.fieldGroup}>
                  <View style={styles.labelRow}>
                    <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                      From Currency
                    </Text>
                    <Pressable
                      onPress={() => {
                        triggerHaptic("light");
                        swapCurrencies();
                      }}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={`Swap ${from} and ${to}`}
                      style={[
                        styles.swapInlineBtn,
                        { backgroundColor: theme.accentSoftBg, borderColor: theme.accentSoftBorder },
                      ]}
                    >
                      <Ionicons name="swap-vertical" size={14} color={accent} />
                      <Text style={[styles.swapInlineText, { color: accent }]}>Swap</Text>
                    </Pressable>
                  </View>
                  <Pressable
                    onPress={() => {
                      Keyboard.dismiss();
                      setPickerFor("from");
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Select source currency, currently ${fromCurrency.code}`}
                    style={({ pressed }) => [
                      styles.dropdownShell,
                      {
                        backgroundColor: theme.inputBackground,
                        borderColor: theme.inputBorder,
                      },
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <View style={styles.dropdownLeft}>
                      <CurrencyFlag code={fromCurrency.code} />
                      <Text style={[styles.dropdownText, { color: theme.textPrimary }]} numberOfLines={1}>
                        {fromCurrency.code} — {fromCurrency.name}
                      </Text>
                    </View>
                    <Ionicons name="chevron-down" size={18} color={theme.textSecondary} />
                  </Pressable>
                </View>

                {/* To Currency Dropdown */}
                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                    To Currency
                  </Text>
                  <Pressable
                    onPress={() => {
                      Keyboard.dismiss();
                      setPickerFor("to");
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Select target currency, currently ${toCurrency.code}`}
                    style={({ pressed }) => [
                      styles.dropdownShell,
                      {
                        backgroundColor: theme.inputBackground,
                        borderColor: theme.inputBorder,
                      },
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <View style={styles.dropdownLeft}>
                      <CurrencyFlag code={toCurrency.code} />
                      <Text style={[styles.dropdownText, { color: theme.textPrimary }]} numberOfLines={1}>
                        {toCurrency.code} — {toCurrency.name}
                      </Text>
                    </View>
                    <Ionicons name="chevron-down" size={18} color={theme.textSecondary} />
                  </Pressable>
                </View>

                {/* Amount Input */}
                <ThemedInputField
                  label="Amount"
                  value={amount}
                  onChangeText={setAmount}
                  prefix={fromCurrency.symbol || fromCurrency.code}
                  placeholder="Enter amount"
                />

                {/* Popular Pairs Pills */}
                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                    Popular Pairs
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.pillRow}
                  >
                    {POPULAR_PAIRS.map((pair) => {
                      const active = pair.from === from && pair.to === to;
                      return (
                        <Pressable
                          key={`${pair.from}-${pair.to}`}
                          onPress={() => choosePair(pair)}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          style={[
                            styles.catPill,
                            {
                              backgroundColor: active ? accent : theme.card,
                              borderColor: active ? accent : theme.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.catPillText,
                              { color: active ? accentText : theme.textSecondary },
                              active && { fontFamily: FontFamily.semiBold },
                            ]}
                          >
                            {pair.from} → {pair.to}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>

                {conversion.error ? <FormErrorMessage message={conversion.error} /> : null}

                {/* Result Card matching Percentage & Tip */}
                <ThemedResultCard
                  label="Converted Amount"
                  value={output}
                  subtitle={unitRate ? `1 ${from} = ${formatCurrencyRate(unitRate)} ${to}` : "Rate unavailable for this pair"}
                  metrics={[
                    {
                      label: "Inverse Rate",
                      value: inverseRate && from !== to ? `1 ${to} = ${formatCurrencyRate(inverseRate)} ${from}` : "—",
                    },
                    {
                      label: "Rate Date",
                      value: rateDate || "—",
                    },
                  ]}
                />
              </>
            )}

        <CurrencySelectionSheet
          key={`currency-picker-${pickerFor ?? "closed"}`}
          visible={pickerFor !== null}
          currencyOptions={currencies}
          currentCode={pickerFor === "from" ? from : to}
          favoriteCodes={preferences.favoriteCodes}
          recentCodes={preferences.recentCodes}
          onClose={() => setPickerFor(null)}
          onSelect={selectCurrency}
          onToggleFavorite={toggleCurrencyFavorite}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  fieldGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  fieldLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
  },
  swapInlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
  },
  swapInlineText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
  },
  dropdownShell: {
    height: ControlHeight.input,
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.md + 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dropdownLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingRight: 8,
  },
  dropdownText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 15,
  },
  pillRow: {
    flexDirection: "row",
    gap: 8,
  },
  catPill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
  },
  catPillText: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
  },
});
