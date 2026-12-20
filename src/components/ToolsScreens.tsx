import { AuroraHeaderBg } from "@/components/AuroraHeaderBg";
import { AnimatedPressable } from "@/components/ui/AnimatedPressable";
import {
  CalculatorHero,
  ScreenHeader,
  ThemedDropdown,
  ThemedInputField,
  ThemedPrimaryButton,
  ThemedResultCard,
  ThemedSegmentedControl,
} from "@/components/ui/CalcUI";
import {
  AppToast,
  FieldValidationError,
  FormErrorMessage,
} from "@/components/ui/FeedbackHost";
import { IconButton } from "@/components/ui/Primitives";
import { useMotionPreferences } from "@/components/ui/useMotionPreferences";
import {
  BorderWidth,
  Radius,
  ScreenId,
  Shadows,
  Spacing,
} from "@/constants/calc-theme";
import { MOTION } from "@/constants/motion";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import { UNIT_PREFS_KEY } from "@/utils/appDataManager";
import {
  calculateAge,
  calculateBmi,
  calculatePercentage,
  calculateTip,
  HeightUnit,
  KG_PER_LB,
  parseBmiInput,
  PercentageMode,
  validateBmiInputs,
} from "@/utils/featureCalculations";
import { calculateEMI } from "@/utils/finance";
import { formatToolNumber } from "@/utils/precision";
import {
  convertUnitDecimal,
  EXTENDED_UNITS,
  formatUnitValue,
  normalizeUnitInput,
  UnitCategory,
  validateUnitInput,
} from "@/utils/specialized";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import Svg, { Circle, Path, Rect } from "react-native-svg";

interface ToolScreenProps {
  onNavigate: (s: ScreenId) => void;
}

/* -------------------------------------------------------------------------- */
/*                               UNIT CONVERTER                               */
/* -------------------------------------------------------------------------- */
const UNIT_CATEGORIES = Object.keys(EXTENDED_UNITS) as UnitCategory[];
// Uses shared UNIT_PREFS_KEY from appDataManager
type UnitPair = { category: UnitCategory; from: string; to: string };
type RecentConversion = UnitPair & { value: string };
type UnitPrefs = {
  category: UnitCategory;
  from: string;
  to: string;
  value: string;
  recents: RecentConversion[];
  favorites: UnitPair[];
  favoriteCategories: UnitCategory[];
};
const DEFAULT_UNIT_PREFS: UnitPrefs = {
  category: "Length",
  from: "km",
  to: "m",
  value: "1",
  recents: [],
  favorites: [],
  favoriteCategories: [],
};

export function UnitConverterScreen({ onNavigate }: ToolScreenProps) {
  const { accent, accentText, theme, precision, hapticEnabled } = useAppTheme();
  const { motionEnabled } = useMotionPreferences();
  const [prefs, setPrefs] = useState<UnitPrefs>(DEFAULT_UNIT_PREFS);
  const [hydrated, setHydrated] = useState(false);
  const [picker, setPicker] = useState<"from" | "to" | null>(null);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const rotation = useSharedValue(0);
  const categoryScale = useSharedValue(1);

  useEffect(() => {
    return () => {
      cancelAnimation(rotation);
      cancelAnimation(categoryScale);
    };
  }, [categoryScale, rotation]);
  const categoryScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const categoryChipOffsets = useRef<Partial<Record<UnitCategory, number>>>({});
  const [tab, setTab] = useState<"Convert" | "All & Saved">("Convert");
  const {
    category,
    from: fromShort,
    to: toShort,
    value: val,
    recents,
    favorites,
    favoriteCategories,
  } = prefs;

  useEffect(() => {
    AsyncStorage.getItem(UNIT_PREFS_KEY)
      .then((raw) => {
        if (!raw) return;
        try {
          const saved = JSON.parse(raw) as Partial<UnitPrefs>;
          const legacyCategory =
            (saved.category as string) === "Fuel Economy"
              ? "Fuel Consumption"
              : (saved.category as UnitCategory);
          const savedCategory = UNIT_CATEGORIES.includes(legacyCategory)
            ? legacyCategory
            : DEFAULT_UNIT_PREFS.category;
          const savedUnits = EXTENDED_UNITS[savedCategory];
          setPrefs({
            category: savedCategory,
            from: savedUnits.some((item) => item.short === saved.from)
              ? saved.from!
              : savedUnits[0].short,
            to: savedUnits.some((item) => item.short === saved.to)
              ? saved.to!
              : savedUnits[1].short,
            value:
              typeof saved.value === "string"
                ? saved.value
                : DEFAULT_UNIT_PREFS.value,
            recents: Array.isArray(saved.recents)
              ? (saved.recents.slice(0, 10).map((item) => ({
                  ...item,
                  category:
                    ((item as UnitPair).category as string) === "Fuel Economy"
                      ? "Fuel Consumption"
                      : (item as UnitPair).category,
                  value:
                    typeof (item as RecentConversion).value === "string"
                      ? (item as RecentConversion).value
                      : "",
                })) as RecentConversion[])
              : [],
            favorites: Array.isArray(saved.favorites) ? saved.favorites : [],
            favoriteCategories: Array.isArray(saved.favoriteCategories)
              ? saved.favoriteCategories.filter((item): item is UnitCategory =>
                  UNIT_CATEGORIES.includes(item as UnitCategory),
                )
              : [],
          });
        } catch {
          setPrefs(DEFAULT_UNIT_PREFS);
        }
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (hydrated)
      AsyncStorage.setItem(UNIT_PREFS_KEY, JSON.stringify(prefs)).catch(
        () => {},
      );
  }, [hydrated, prefs]);
  const update = useCallback(
    (next: Partial<UnitPrefs>) =>
      setPrefs((current) => ({ ...current, ...next })),
    [],
  );
  const units = EXTENDED_UNITS[category];
  const fromUnit = units.find((item) => item.short === fromShort) ?? units[0];
  const toUnit = units.find((item) => item.short === toShort) ?? units[1];
  const inputError = validateUnitInput(val, category, fromShort);
  const conversion = useMemo(() => {
    if (!val.trim() || inputError) return { result: "", error: "" };
    try {
      return {
        result: convertUnitDecimal(val, category, fromUnit.short, toUnit.short),
        error: "",
      };
    } catch (error) {
      return {
        result: "",
        error:
          error instanceof Error
            ? error.message
            : "Unable to convert this value.",
      };
    }
  }, [category, fromUnit.short, inputError, toUnit.short, val]);
  const converted = conversion.result;
  const displayPrecision = precision === "auto" ? "auto" : precision;
  const formatResult = (value: string) =>
    category === "Number Systems"
      ? value
      : formatUnitValue(value, displayPrecision);
  const formatted = formatResult(converted);
  const changeCategory = (next: UnitCategory) => {
    const nextUnits = EXTENDED_UNITS[next];
    update({
      category: next,
      from: nextUnits[0].short,
      to: nextUnits[1].short,
    });
    if (motionEnabled) {
      categoryScale.set(0.96);
      categoryScale.set(withSpring(1, MOTION.springs.snappy));
    }
    requestAnimationFrame(() => {
      const offset = categoryChipOffsets.current[next];
      if (offset !== undefined) {
        categoryScrollRef.current?.scrollTo({
          x: Math.max(0, offset - 8),
          animated: true,
        });
      }
    });
  };
  const pulse = () => {
    if (hapticEnabled) Haptics.selectionAsync().catch(() => {});
  };
  const showToast = (message: string) => {
    setToast(message);
    AppToast.info(message);
    setTimeout(() => setToast(""), 1800);
  };
  const swap = () => {
    pulse();
    if (motionEnabled) {
      rotation.set(withSpring(rotation.value + 180, MOTION.springs.snappy));
    }
    update({ from: toShort, to: fromShort, value: converted || val });
  };
  const setInput = (raw: string, side: "from" | "to") => {
    const nextValue = normalizeUnitInput(raw);
    if (
      nextValue === "!invalid" ||
      (nextValue &&
        validateUnitInput(
          nextValue,
          category,
          side === "from" ? fromShort : toShort,
        ))
    ) {
      if (side === "from") update({ value: raw });
      return;
    }
    if (side === "from") update({ value: nextValue });
    else {
      if (!nextValue) {
        update({ value: "" });
        return;
      }
      try {
        update({
          value: convertUnitDecimal(nextValue, category, toShort, fromShort),
        });
      } catch {
        update({ value: nextValue });
      }
    }
  };
  const pair = { category, from: fromShort, to: toShort } as UnitPair;
  const pairKey = (item: UnitPair) =>
    `${item.category}|${item.from}|${item.to}`;
  const reusePair = (item: UnitPair) =>
    update({ category: item.category, from: item.from, to: item.to });
  const saveRecent = () => {
    if (!converted || inputError) return;
    update({
      recents: [
        { ...pair, value: val },
        ...recents.filter((item) => pairKey(item) !== pairKey(pair)),
      ].slice(0, 10),
    });
    showToast("Conversion saved");
  };
  const shareConversion = () => {
    if (!formatted) return;
    Share.share({
      message: `${val} ${fromShort} = ${formatted} ${toShort}`,
    }).catch(() => showToast("Unable to share right now"));
  };
  const copy = async (text: string, message: string) => {
    await Clipboard.setStringAsync(text).catch(() => {});
    pulse();
    showToast(message);
  };
  const formula = converted
    ? category === "Temperature"
      ? "Temperature converted via absolute Kelvin"
      : category === "Shoe Size Conversion" ||
          category === "Clothing Size Conversion"
        ? "Approximate standard sizing; sizing varies by brand and region"
        : category === "Number Systems"
          ? "Integer converted between numeral bases"
          : `1 ${fromUnit.short} = ${formatResult(convertUnitDecimal("1", category, fromShort, toShort))} ${toUnit.short}`
    : "";
  const filteredUnits = units.filter((item) =>
    `${item.label} ${item.short} ${item.group}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const angleStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));
  const categoryScaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: categoryScale.value }],
  }));

  return (
    <KeyboardAvoidingView
      style={styles.flex1}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={styles.flex1}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onScrollBeginDrag={Keyboard.dismiss}
      >
        <AuroraHeaderBg height={160} />
        <ScreenHeader
          title="Unit Converter"
          onBack={() => onNavigate("Home")}
          rightSlot={
            <IconButton
              icon="refresh"
              onPress={() => {
                changeCategory("Length");
                update({ value: "1" });
                AppToast.info("Unit converter reset");
              }}
              accessibilityLabel="Reset Unit Converter"
            />
          }
        />

        <CalculatorHero
          icon={
            <MaterialCommunityIcons name="ruler" size={22} color={accentText} />
          }
          subtitle="Convert Units & Measurements"
        />

        <ThemedSegmentedControl
          options={["Convert", "All & Saved"] as const}
          value={tab}
          onChange={setTab}
        />

        {/* Category Pills */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            Category
          </Text>
          <ScrollView
            ref={categoryScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.unitCategoryScroll}
            contentContainerStyle={styles.unitCategoryRow}
          >
            {UNIT_CATEGORIES.map((cat) => {
              const active = cat === category;
              return (
                <Animated.View
                  key={cat}
                  onLayout={(event) => {
                    categoryChipOffsets.current[cat] =
                      event.nativeEvent.layout.x;
                  }}
                  style={[
                    styles.unitCategoryChipWrap,
                    active && motionEnabled && categoryScaleStyle,
                  ]}
                >
                  <AnimatedPressable
                    onPress={() => changeCategory(cat)}
                    pressedScale={MOTION.pillPressScale}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`${cat} conversion category`}
                    style={[
                      styles.unitCategoryChip,
                      {
                        backgroundColor: active ? accent : theme.card,
                        borderColor: active ? accent : theme.border,
                      },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.unitCategoryChipText,
                        { color: active ? accentText : theme.textSecondary },
                        active && { fontFamily: FontFamily.semiBold },
                      ]}
                    >
                      {cat === "Weight" ? "Weight / Mass" : cat}
                    </Text>
                  </AnimatedPressable>
                </Animated.View>
              );
            })}
          </ScrollView>
        </View>

        {tab === "Convert" ? (
          <>
            <View style={styles.fieldGroup}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Text
                  style={[styles.fieldLabel, { color: theme.textSecondary }]}
                >
                  From Unit
                </Text>
                <AnimatedPressable
                  onPress={swap}
                  pressedScale={MOTION.pillPressScale}
                  accessibilityRole="button"
                  accessibilityLabel={`Swap ${fromUnit.label} and ${toUnit.label}`}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: Radius.pill,
                    borderWidth: BorderWidth.hairline,
                    backgroundColor: theme.accentSoftBg,
                    borderColor: theme.accentSoftBorder,
                  }}
                >
                  <Animated.View style={angleStyle}>
                    <Ionicons name="swap-vertical" size={14} color={accent} />
                  </Animated.View>
                  <Text
                    style={{
                      fontFamily: FontFamily.semiBold,
                      fontSize: 12,
                      color: accent,
                    }}
                  >
                    Swap
                  </Text>
                </AnimatedPressable>
              </View>
              <ThemedDropdown
                label=""
                value={fromUnit.label}
                onPress={() => {
                  setPicker("from");
                  setSearch("");
                  Keyboard.dismiss();
                }}
              />
            </View>

            <ThemedDropdown
              label="To Unit"
              value={toUnit.label}
              onPress={() => {
                setPicker("to");
                setSearch("");
                Keyboard.dismiss();
              }}
            />

            <ThemedInputField
              label={`Amount (${fromUnit.short})`}
              value={val}
              onChangeText={(text) => setInput(text, "from")}
              suffix={fromUnit.short}
              keyboardType={
                category === "Number Systems" ? "default" : "decimal-pad"
              }
              placeholder="Enter value"
            />

            {!!inputError && !!val.trim() && (
              <FieldValidationError message={inputError} />
            )}
            {!!conversion.error && (
              <FormErrorMessage message={conversion.error} />
            )}

            <ThemedResultCard
              label={`Converted (${toUnit.short})`}
              value={formatted || "—"}
              subtitle={formula || undefined}
              metrics={[
                { label: "From", value: `${val || "0"} ${fromUnit.short}` },
                { label: "To", value: `${formatted || "—"} ${toUnit.short}` },
              ]}
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.unitActions}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Copy converted result"
                onPress={() => copy(formatted, "Result copied")}
                disabled={!formatted}
                style={[
                  styles.unitAction,
                  { borderColor: theme.border, backgroundColor: theme.card },
                ]}
              >
                <Ionicons name="copy-outline" size={17} color={accent} />
                <Text
                  style={{
                    color: theme.textPrimary,
                    fontFamily: FontFamily.medium,
                  }}
                >
                  Copy result
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Copy conversion formula"
                onPress={() =>
                  copy(
                    `${val} ${fromShort} = ${formatted} ${toShort}`,
                    "Conversion copied",
                  )
                }
                disabled={!formatted}
                style={[
                  styles.unitAction,
                  { borderColor: theme.border, backgroundColor: theme.card },
                ]}
              >
                <Ionicons name="share-outline" size={17} color={accent} />
                <Text
                  style={{
                    color: theme.textPrimary,
                    fontFamily: FontFamily.medium,
                  }}
                >
                  Copy conversion
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Share conversion"
                onPress={shareConversion}
                style={[
                  styles.unitAction,
                  { borderColor: theme.border, backgroundColor: theme.card },
                ]}
              >
                <Ionicons
                  name="share-social-outline"
                  size={17}
                  color={accent}
                />
                <Text
                  style={{
                    color: theme.textPrimary,
                    fontFamily: FontFamily.medium,
                  }}
                >
                  Share
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Save recent conversion"
                onPress={saveRecent}
                style={[
                  styles.unitAction,
                  { borderColor: theme.border, backgroundColor: theme.card },
                ]}
              >
                <Ionicons name="time-outline" size={17} color={accent} />
                <Text
                  style={{
                    color: theme.textPrimary,
                    fontFamily: FontFamily.medium,
                  }}
                >
                  Recent
                </Text>
              </Pressable>
            </ScrollView>
          </>
        ) : (
          <>
            <Text style={[styles.sectionLabel, { color: theme.textPrimary }]}>
              {category === "Weight"
                ? "All Weight / Mass units"
                : `All ${category} units`}
            </Text>
            <View
              style={[
                styles.listCard,
                { backgroundColor: theme.card, borderColor: theme.border },
                !theme.isDark && Shadows.card,
              ]}
            >
              {units
                .filter((u) => u.short !== toUnit.short)
                .map((u, idx, arr) => {
                  let v = "";
                  try {
                    v = val.trim()
                      ? convertUnitDecimal(val, category, fromShort, u.short)
                      : "";
                  } catch {
                    v = "";
                  }
                  return (
                    <Pressable
                      key={u.label}
                      onPress={() => {
                        update({ to: u.short });
                        setTab("Convert");
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`${formatUnitValue(v, displayPrecision)} ${u.label}; set as output unit`}
                      style={[
                        styles.popularRow,
                        idx < arr.length - 1 && {
                          borderBottomWidth: 1,
                          borderBottomColor: theme.borderSubtle,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.popularLabel,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {u.label}
                      </Text>
                      <Text
                        style={[
                          styles.popularVal,
                          {
                            color: theme.textPrimary,
                            flexShrink: 1,
                            textAlign: "right",
                          },
                        ]}
                      >
                        {formatResult(v)}
                      </Text>
                    </Pressable>
                  );
                })}
            </View>

            {favoriteCategories.length > 0 && (
              <>
                <Text
                  style={[styles.sectionLabel, { color: theme.textPrimary }]}
                >
                  Favorite categories
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.unitCategoryScroll}
                  contentContainerStyle={styles.unitCategoryRow}
                  accessibilityLabel="Favorite categories"
                >
                  {favoriteCategories.map((item) => {
                    const active = item === category;
                    return (
                      <Pressable
                        key={item}
                        onPress={() => {
                          changeCategory(item);
                          setTab("Convert");
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Open favorite category ${item}`}
                        style={[
                          styles.unitCategoryChip,
                          {
                            backgroundColor: active ? accent : theme.card,
                            borderColor: active ? accent : theme.border,
                          },
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.unitCategoryChipText,
                            {
                              color: active ? accentText : theme.textSecondary,
                            },
                            active && { fontFamily: FontFamily.semiBold },
                          ]}
                        >
                          {item === "Weight" ? "Weight / Mass" : item}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </>
            )}

            {favorites.length > 0 && (
              <>
                <Text
                  style={[styles.sectionLabel, { color: theme.textPrimary }]}
                >
                  Favorite pairs
                </Text>
                <View
                  style={[
                    styles.listCard,
                    { backgroundColor: theme.card, borderColor: theme.border },
                  ]}
                >
                  {favorites.map((item) => (
                    <View key={pairKey(item)} style={styles.popularRow}>
                      <Pressable
                        onPress={() => {
                          reusePair(item);
                          setTab("Convert");
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Use favorite ${item.from} to ${item.to}`}
                        style={{ flex: 1, justifyContent: "center" }}
                      >
                        <Text
                          style={[
                            styles.popularVal,
                            { color: theme.textPrimary },
                          ]}
                        >
                          {item.category}: {item.from} → {item.to}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() =>
                          update({
                            favorites: favorites.filter(
                              (saved) => pairKey(saved) !== pairKey(item),
                            ),
                          })
                        }
                        accessibilityRole="button"
                        accessibilityLabel="Remove favorite"
                        style={{
                          minWidth: 48,
                          minHeight: 48,
                          alignItems: "flex-end",
                          justifyContent: "center",
                        }}
                      >
                        <Ionicons
                          name="close-circle-outline"
                          size={20}
                          color={theme.textMuted}
                        />
                      </Pressable>
                    </View>
                  ))}
                </View>
              </>
            )}

            {recents.length > 0 && (
              <>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Text
                    style={[styles.sectionLabel, { color: theme.textPrimary }]}
                  >
                    Recent conversions
                  </Text>
                  <Pressable
                    onPress={() => update({ recents: [] })}
                    accessibilityRole="button"
                    accessibilityLabel="Clear recent conversions"
                    hitSlop={8}
                  >
                    <Text
                      style={{ color: accent, fontFamily: FontFamily.medium }}
                    >
                      Clear
                    </Text>
                  </Pressable>
                </View>
                <View
                  style={[
                    styles.listCard,
                    { backgroundColor: theme.card, borderColor: theme.border },
                  ]}
                >
                  {recents.map((item, idx) => (
                    <Pressable
                      key={`${pairKey(item)}-${idx}`}
                      onPress={() => {
                        update({
                          category: item.category,
                          from: item.from,
                          to: item.to,
                          value: item.value || val,
                        });
                        setTab("Convert");
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Reuse ${item.value || "saved"} ${item.from} to ${item.to} in ${item.category}`}
                      style={[
                        styles.popularRow,
                        idx < recents.length - 1 && {
                          borderBottomWidth: 1,
                          borderBottomColor: theme.borderSubtle,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.popularVal,
                          { color: theme.textPrimary },
                        ]}
                      >
                        {item.value
                          ? `${item.value} ${item.from} → ${item.to} (${item.category})`
                          : `${item.category}: ${item.from} → ${item.to}`}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </>
            )}
          </>
        )}
        {toast ? (
          <Text
            accessibilityLiveRegion="polite"
            style={{
              color: accent,
              textAlign: "center",
              fontFamily: FontFamily.medium,
            }}
          >
            {toast}
          </Text>
        ) : null}
      </ScrollView>
      <Modal
        visible={picker !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setPicker(null)}
      >
        <View
          style={[styles.pickerBackdrop, { backgroundColor: theme.overlay }]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setPicker(null)}
            accessibilityLabel="Close unit picker"
          />
          <View
            style={[
              styles.pickerSheet,
              {
                backgroundColor: theme.modalBackground,
                borderColor: theme.border,
              },
            ]}
          >
            <View style={styles.pickerHeader}>
              <Text
                style={[
                  styles.sectionLabel,
                  { color: theme.textPrimary, marginTop: 0 },
                ]}
              >
                {picker === "from" ? "Choose input unit" : "Choose output unit"}
              </Text>
              <Pressable
                onPress={() => setPicker(null)}
                accessibilityRole="button"
                accessibilityLabel="Close unit picker"
              >
                <Ionicons name="close" size={24} color={theme.textPrimary} />
              </Pressable>
            </View>
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search name, symbol or group"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.pickerSearch,
                { color: theme.textPrimary, borderColor: theme.border },
              ]}
              accessibilityLabel="Search units"
            />
            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={{ maxHeight: 420 }}
            >
              {(["Metric", "Imperial", "US", "Other"] as const).map((group) => {
                const groupUnits = filteredUnits.filter(
                  (item) => item.group === group,
                );
                if (!groupUnits.length) return null;
                return (
                  <View key={group}>
                    <Text
                      style={[
                        styles.sectionLabel,
                        { color: theme.textSecondary, fontSize: 13 },
                      ]}
                    >
                      {group}
                    </Text>
                    {groupUnits.map((item) => {
                      const selected =
                        (picker === "from" ? fromShort : toShort) ===
                        item.short;
                      return (
                        <Pressable
                          key={item.short}
                          onPress={() => {
                            update(
                              picker === "from"
                                ? { from: item.short }
                                : { to: item.short },
                            );
                            setPicker(null);
                          }}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          accessibilityLabel={`${item.label}, ${item.short}${selected ? ", selected" : ""}`}
                          style={[
                            styles.pickerOption,
                            { borderBottomColor: theme.borderSubtle },
                          ]}
                        >
                          <View>
                            <Text
                              style={{
                                color: theme.textPrimary,
                                fontFamily: FontFamily.medium,
                              }}
                            >
                              {item.label}
                            </Text>
                            <Text
                              style={{
                                color: theme.textSecondary,
                                fontSize: 12,
                              }}
                            >
                              {item.short}
                            </Text>
                          </View>
                          {selected && (
                            <Ionicons
                              name="checkmark-circle"
                              size={20}
                              color={accent}
                            />
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                               LOAN CALCULATOR                              */
/* -------------------------------------------------------------------------- */

export function LoanCalculatorScreen({
  onNavigate,
  isFavorite = false,
  onToggleFavorite,
}: ToolScreenProps & { isFavorite?: boolean; onToggleFavorite?: () => void }) {
  const { accent, theme, precision } = useAppTheme();
  const [amount, setAmount] = useState("500000");
  const [rate, setRate] = useState("8.5");
  const [tenure, setTenure] = useState("5");
  const [tenureUnit, setTenureUnit] = useState<"Years" | "Months">("Years");
  const [showSchedule, setShowSchedule] = useState(false);
  const [scheduleVisibleCount, setScheduleVisibleCount] = useState(12);
  const [expandedMonth, setExpandedMonth] = useState<number | null>(null);
  const [progressMonth, setProgressMonth] = useState(0);
  const [touched, setTouched] = useState(false);
  const initialLoan = {
    amount: "500000",
    rate: "8.5",
    tenure: "5",
    tenureUnit: "Years" as const,
  };

  const numericInput = (raw: string) =>
    /^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw.trim());
  const validAmountSyntax =
    /^-?(?:(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.\d*)?|\.\d+)$/.test(
      amount.trim(),
    );
  const principalValue = validAmountSyntax
    ? Number(amount.replace(/,/g, ""))
    : Number.NaN;
  const rateValue = numericInput(rate) ? Number(rate) : Number.NaN;
  const tenureValue = numericInput(tenure) ? Number(tenure) : Number.NaN;
  const tenureMonths =
    tenureUnit === "Years" ? Math.round(tenureValue * 12) : tenureValue;
  const validationError =
    !amount.trim() ||
    !Number.isFinite(principalValue) ||
    principalValue <= 0 ||
    principalValue > 1e15
      ? "Enter a loan amount greater than zero and no more than ₹1 quadrillion."
      : !rate.trim() ||
          !Number.isFinite(rateValue) ||
          rateValue < 0 ||
          rateValue > 1000
        ? "Enter an interest rate from 0% to 1000%."
        : !tenure.trim() ||
            !Number.isFinite(tenureValue) ||
            tenureValue <= 0 ||
            tenureMonths > 1200
          ? "Enter a valid tenure greater than zero and no longer than 100 years."
          : tenureUnit === "Months" && !Number.isInteger(tenureValue)
            ? "Enter whole months for the loan tenure."
            : tenureMonths < 1
              ? "Loan tenure must be at least one month."
              : "";

  const emiData = useMemo(() => {
    if (validationError)
      return {
        monthlyEmi: 0,
        totalInterest: 0,
        totalPayment: 0,
        principalPct: 0,
        interestPct: 0,
        schedule: [],
      };
    return calculateEMI(principalValue, rateValue, tenureMonths);
  }, [principalValue, rateValue, tenureMonths, validationError]);

  const emi = emiData.monthlyEmi;
  const totalInterest = emiData.totalInterest;
  const totalAmount = emiData.totalPayment;
  const selectedProgressMonth = Math.min(
    progressMonth,
    emiData.schedule.length,
  );
  const projectedInstallment =
    selectedProgressMonth > 0
      ? emiData.schedule[selectedProgressMonth - 1]
      : undefined;
  const projectedPrincipalPaid = projectedInstallment
    ? principalValue - projectedInstallment.balance
    : 0;
  const projectedBalance = projectedInstallment?.balance ?? principalValue;
  const projectedProgressPct =
    principalValue > 0
      ? Math.min(
          100,
          Math.max(0, (projectedPrincipalPaid / principalValue) * 100),
        )
      : 0;

  const fmtINR = (n: number) => {
    const digits = precision === "auto" ? 2 : precision;
    return `₹ ${n.toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
  };
  const toggleTenureUnit = (next: "Years" | "Months") => {
    if (next === tenureUnit) return;
    const currentTenure = Number(tenure);
    if (Number.isFinite(currentTenure)) {
      setTenure(
        next === "Months"
          ? String(Math.round(currentTenure * 12))
          : String(Number((currentTenure / 12).toFixed(4))),
      );
    }
    setTenureUnit(next);
  };
  const resetLoan = () => {
    setAmount(initialLoan.amount);
    setRate(initialLoan.rate);
    setTenure(initialLoan.tenure);
    setTenureUnit(initialLoan.tenureUnit);
    setTouched(false);
    setShowSchedule(false);
    setScheduleVisibleCount(12);
    setExpandedMonth(null);
    setProgressMonth(0);
  };
  const copyEmi = async () => {
    if (validationError) {
      AppToast.warning("Enter valid loan details before copying the EMI.");
      return;
    }
    try {
      await Clipboard.setStringAsync(formatToolNumber(emi, precision, 2));
      AppToast.success("Monthly EMI copied");
    } catch {
      AppToast.error("Unable to copy the EMI right now.");
    }
  };
  const shareLoan = () => {
    if (validationError) {
      AppToast.warning("Enter valid loan details before sharing.");
      return;
    }
    Share.share({
      message: `Loan estimate\nLoan amount: ${fmtINR(principalValue)}\nAnnual interest rate: ${rateValue}%\nTenure: ${tenureMonths} months\nMonthly EMI: ${fmtINR(emi)}\nTotal interest: ${fmtINR(totalInterest)}\nTotal repayment: ${fmtINR(totalAmount)}`,
    }).catch(() => AppToast.error("Unable to share this estimate right now."));
  };

  return (
    <ScrollView
      style={styles.flex1}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
    >
      <AuroraHeaderBg height={160} />
      <ScreenHeader
        title="Loan Calculator"
        onBack={() => onNavigate("Home")}
        rightSlot={
          <IconButton
            icon="refresh"
            onPress={() => {
              resetLoan();
              AppToast.info("Loan calculator reset");
            }}
            accessibilityLabel="Reset Loan Calculator"
          />
        }
      />

      <CalculatorHero
        illustration={
          <Svg width={96} height={74} viewBox="0 0 96 74">
            <Path d="M18 38 L46 14 L74 38 Z" fill={accent} />
            <Rect
              x="24"
              y="38"
              width="44"
              height="28"
              rx="4"
              fill={theme.loanHouseFill}
              stroke={accent}
              strokeWidth="1.5"
            />
            <Rect x="40" y="48" width="12" height="18" rx="2" fill={accent} />
            <Circle cx="74" cy="56" r="10" fill={theme.coinGold} />
            <Circle cx="74" cy="48" r="10" fill={theme.coinGoldLight} />
            <Circle cx="62" cy="60" r="8" fill={theme.coinGoldDark} />
          </Svg>
        }
        subtitle="Plan Your Dreams"
      />

      <ThemedInputField
        label="Loan Amount"
        value={amount}
        onChangeText={setAmount}
        onBlur={() => {
          setTouched(true);
          if (validAmountSyntax && Number.isFinite(principalValue)) {
            setAmount(
              principalValue.toLocaleString("en-IN", {
                maximumFractionDigits: 2,
              }),
            );
          }
        }}
        prefix="₹"
        keyboardType="numeric"
      />
      <View style={styles.loanQuickPicks}>
        <Text style={[styles.loanQuickLabel, { color: theme.textMuted }]}>
          Quick amount
        </Text>
        {[
          { label: "₹1L", value: "100000" },
          { label: "₹5L", value: "500000" },
          { label: "₹10L", value: "1000000" },
        ].map((option) => (
          <Pressable
            key={option.value}
            onPress={() => setAmount(option.value)}
            accessibilityRole="button"
            accessibilityLabel={`Set loan amount to ${option.label}`}
            style={[
              styles.loanQuickChip,
              {
                backgroundColor:
                  principalValue === Number(option.value)
                    ? theme.accentSoftBg
                    : theme.card,
                borderColor:
                  principalValue === Number(option.value)
                    ? theme.accentSoftBorder
                    : theme.border,
              },
            ]}
          >
            <Text
              style={[
                styles.loanQuickChipText,
                {
                  color:
                    principalValue === Number(option.value)
                      ? accent
                      : theme.textSecondary,
                },
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <ThemedInputField
        label="Interest Rate (%)"
        value={rate}
        onChangeText={setRate}
        onBlur={() => setTouched(true)}
        suffix="%"
      />
      <View style={styles.loanQuickPicks}>
        <Text style={[styles.loanQuickLabel, { color: theme.textMuted }]}>
          Rate presets
        </Text>
        {["7.5", "8.5", "10"].map((option) => (
          <Pressable
            key={option}
            onPress={() => setRate(option)}
            accessibilityRole="button"
            accessibilityLabel={`Set annual interest rate to ${option}%`}
            style={[
              styles.loanQuickChip,
              {
                backgroundColor:
                  rate === option ? theme.accentSoftBg : theme.card,
                borderColor:
                  rate === option ? theme.accentSoftBorder : theme.border,
              },
            ]}
          >
            <Text
              style={[
                styles.loanQuickChipText,
                { color: rate === option ? accent : theme.textSecondary },
              ]}
            >
              {option}%
            </Text>
          </Pressable>
        ))}
      </View>

      <ThemedSegmentedControl
        options={["Years", "Months"] as const}
        value={tenureUnit}
        onChange={toggleTenureUnit}
      />
      <ThemedInputField
        label={`Loan Tenure (${tenureUnit.toLowerCase()})`}
        value={tenure}
        onChangeText={setTenure}
        onBlur={() => setTouched(true)}
        keyboardType="decimal-pad"
      />
      <View style={styles.loanQuickPicks}>
        <Text style={[styles.loanQuickLabel, { color: theme.textMuted }]}>
          Common terms
        </Text>
        {[1, 5, 10, 20].map((years) => {
          const value =
            tenureUnit === "Years" ? String(years) : String(years * 12);
          const label =
            tenureUnit === "Years" ? `${years} yr` : `${years * 12} mo`;
          return (
            <Pressable
              key={years}
              onPress={() => setTenure(value)}
              accessibilityRole="button"
              accessibilityLabel={`Set tenure to ${label}`}
              style={[
                styles.loanQuickChip,
                {
                  backgroundColor:
                    tenure === value ? theme.accentSoftBg : theme.card,
                  borderColor:
                    tenure === value ? theme.accentSoftBorder : theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.loanQuickChipText,
                  { color: tenure === value ? accent : theme.textSecondary },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {validationError && touched ? (
        <FormErrorMessage message={validationError} />
      ) : null}

      <View
        style={[
          styles.loanSummaryCard,
          { backgroundColor: theme.card, borderColor: theme.border },
          !theme.isDark && Shadows.card,
        ]}
      >
        <Text style={[styles.loanSectionEyebrow, { color: theme.textMuted }]}>
          LOAN OVERVIEW
        </Text>
        <Text style={[styles.loanEmiLabel, { color: theme.textSecondary }]}>
          Monthly EMI
        </Text>
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[styles.loanEmiValue, { color: theme.textPrimary }]}
        >
          {validationError ? "—" : fmtINR(emi)}
        </Text>
        <View style={styles.loanSummaryGrid}>
          {[
            {
              label: "Loan amount",
              value: validationError ? "—" : fmtINR(principalValue),
            },
            {
              label: "Annual rate",
              value: validationError ? "—" : `${rateValue}%`,
            },
            {
              label: "Tenure",
              value: validationError ? "—" : `${tenureMonths} months`,
            },
            {
              label: "Total interest",
              value: validationError ? "—" : fmtINR(totalInterest),
            },
            {
              label: "Total repayment",
              value: validationError ? "—" : fmtINR(totalAmount),
            },
          ].map((metric) => (
            <View
              key={metric.label}
              style={[
                styles.loanMetricCell,
                { borderTopColor: theme.borderSubtle },
              ]}
            >
              <Text
                style={[styles.loanMetricLabel, { color: theme.textMuted }]}
              >
                {metric.label}
              </Text>
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                style={[styles.loanMetricValue, { color: theme.textPrimary }]}
              >
                {metric.value}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View
        style={[
          styles.loanBreakdownCard,
          { backgroundColor: theme.card, borderColor: theme.border },
          !theme.isDark && Shadows.card,
        ]}
      >
        <View style={styles.loanSectionHeading}>
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.loanSectionTitle, { color: theme.textPrimary }]}
            >
              Repayment breakdown
            </Text>
            <Text
              style={[styles.loanSectionCaption, { color: theme.textMuted }]}
            >
              Principal and interest across the full term
            </Text>
          </View>
          <Text
            adjustsFontSizeToFit
            numberOfLines={1}
            style={[styles.loanTotalEmi, { color: theme.textPrimary }]}
          >
            {validationError ? "—" : fmtINR(totalAmount)}
          </Text>
        </View>
        <View
          style={[styles.loanBreakdownBar, { backgroundColor: theme.cardAlt }]}
        >
          <View
            style={{
              width: `${Math.min(100, emiData.principalPct)}%`,
              backgroundColor: accent,
            }}
          />
          <View style={{ flex: 1, backgroundColor: theme.warning }} />
        </View>
        <View style={styles.loanLegendRow}>
          <View style={styles.loanLegendItem}>
            <View style={[styles.loanLegendDot, { backgroundColor: accent }]} />
            <View style={styles.loanLegendText}>
              <Text
                style={[styles.loanLegendLabel, { color: theme.textSecondary }]}
              >
                Principal
              </Text>
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                style={[styles.loanLegendValue, { color: theme.textPrimary }]}
              >
                {validationError
                  ? "—"
                  : `${fmtINR(principalValue)} · ${emiData.principalPct.toFixed(1)}%`}
              </Text>
            </View>
          </View>
          <View style={styles.loanLegendItem}>
            <View
              style={[styles.loanLegendDot, { backgroundColor: theme.warning }]}
            />
            <View style={styles.loanLegendText}>
              <Text
                style={[styles.loanLegendLabel, { color: theme.textSecondary }]}
              >
                Interest
              </Text>
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                style={[styles.loanLegendValue, { color: theme.textPrimary }]}
              >
                {validationError
                  ? "—"
                  : `${fmtINR(totalInterest)} · ${emiData.interestPct.toFixed(1)}%`}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.loanActionRow}>
        <Pressable
          onPress={resetLoan}
          accessibilityRole="button"
          accessibilityLabel="Reset loan calculator"
          style={[
            styles.loanActionButton,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Ionicons
            name="refresh-outline"
            size={16}
            color={theme.textSecondary}
          />
          <Text
            style={[styles.loanActionLabel, { color: theme.textSecondary }]}
          >
            Reset
          </Text>
        </Pressable>
        <Pressable
          onPress={copyEmi}
          accessibilityRole="button"
          accessibilityLabel="Copy monthly EMI"
          style={[
            styles.loanActionButton,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Ionicons name="copy-outline" size={16} color={theme.textSecondary} />
          <Text
            style={[styles.loanActionLabel, { color: theme.textSecondary }]}
          >
            Copy EMI
          </Text>
        </Pressable>
        <Pressable
          onPress={shareLoan}
          accessibilityRole="button"
          accessibilityLabel="Share loan estimate"
          style={[
            styles.loanActionButton,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Ionicons
            name="share-outline"
            size={16}
            color={theme.textSecondary}
          />
          <Text
            style={[styles.loanActionLabel, { color: theme.textSecondary }]}
          >
            Share
          </Text>
        </Pressable>
      </View>

      <ThemedPrimaryButton
        title={
          showSchedule
            ? "Hide Amortization Schedule"
            : "View Amortization Schedule"
        }
        onPress={() => setShowSchedule((s) => !s)}
      />

      {!validationError && showSchedule && (
        <View
          style={[
            styles.loanProgressCard,
            { backgroundColor: theme.card, borderColor: theme.border },
            !theme.isDark && Shadows.card,
          ]}
        >
          <View style={styles.loanSectionHeading}>
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.loanSectionTitle, { color: theme.textPrimary }]}
              >
                Repayment progress
              </Text>
              <Text
                style={[styles.loanSectionCaption, { color: theme.textMuted }]}
              >
                Projection after installment {selectedProgressMonth} of{" "}
                {tenureMonths}
              </Text>
            </View>
            <Text style={[styles.loanProgressPercent, { color: accent }]}>
              {projectedProgressPct.toFixed(1)}%
            </Text>
          </View>
          <View
            style={[
              styles.loanProgressTrack,
              { backgroundColor: theme.cardAlt },
            ]}
          >
            <View
              style={[
                styles.loanProgressFill,
                {
                  width: `${projectedProgressPct}%`,
                  backgroundColor: accent,
                },
              ]}
            />
          </View>
          <View style={styles.loanProgressValues}>
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.loanMetricLabel, { color: theme.textMuted }]}
              >
                Principal repaid
              </Text>
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                style={[styles.loanMetricValue, { color: theme.textPrimary }]}
              >
                {fmtINR(projectedPrincipalPaid)}
              </Text>
            </View>
            <View style={{ flex: 1, alignItems: "flex-end" }}>
              <Text
                style={[styles.loanMetricLabel, { color: theme.textMuted }]}
              >
                Principal remaining
              </Text>
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                style={[styles.loanMetricValue, { color: theme.textPrimary }]}
              >
                {fmtINR(projectedBalance)}
              </Text>
            </View>
          </View>
          <Text
            style={[styles.loanProgressFootnote, { color: theme.textMuted }]}
          >
            {selectedProgressMonth} installments projected ·{" "}
            {tenureMonths - selectedProgressMonth} remaining · not actual
            payment history
          </Text>
        </View>
      )}

      {!validationError && showSchedule && emiData.schedule.length > 0 && (
        <View style={styles.loanScheduleSection}>
          <View style={styles.loanScheduleHeading}>
            <View>
              <Text
                style={[styles.loanSectionTitle, { color: theme.textPrimary }]}
              >
                Amortization schedule
              </Text>
              <Text
                style={[styles.loanSectionCaption, { color: theme.textMuted }]}
              >
                {tenureMonths} monthly installments
              </Text>
            </View>
            <Text
              style={[styles.loanSectionCaption, { color: theme.textMuted }]}
            >
              INR
            </Text>
          </View>
          {emiData.schedule.slice(0, scheduleVisibleCount).map((row) => {
            const expanded = expandedMonth === row.month;
            return (
              <View
                key={row.month}
                style={[
                  styles.loanInstallmentCard,
                  {
                    backgroundColor: theme.card,
                    borderColor: expanded ? accent : theme.border,
                  },
                  !theme.isDark && Shadows.card,
                ]}
              >
                <Pressable
                  onPress={() => {
                    setExpandedMonth(expanded ? null : row.month);
                    setProgressMonth(row.month);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                  accessibilityLabel={`Installment ${row.month}, closing balance ${fmtINR(row.balance)}${expanded ? ", expanded" : ""}`}
                  style={styles.loanInstallmentHeader}
                >
                  <View
                    style={[
                      styles.loanMonthBadge,
                      { backgroundColor: theme.cardAlt },
                    ]}
                  >
                    <Text
                      style={[styles.loanMonthBadgeText, { color: accent }]}
                    >
                      {String(row.month).padStart(2, "0")}
                    </Text>
                  </View>
                  <View style={styles.loanInstallmentHeadingText}>
                    <Text
                      style={[
                        styles.loanInstallmentTitle,
                        { color: theme.textPrimary },
                      ]}
                    >
                      Installment {row.month}
                    </Text>
                    <Text
                      style={[
                        styles.loanMetricLabel,
                        { color: theme.textMuted },
                      ]}
                    >
                      Closing balance
                    </Text>
                  </View>
                  <Text
                    adjustsFontSizeToFit
                    numberOfLines={1}
                    style={[
                      styles.loanClosingBalance,
                      { color: theme.textPrimary },
                    ]}
                  >
                    {fmtINR(row.balance)}
                  </Text>
                  <Ionicons
                    name={expanded ? "chevron-up" : "chevron-down"}
                    size={17}
                    color={theme.textMuted}
                  />
                </Pressable>
                {expanded && (
                  <View
                    style={[
                      styles.loanInstallmentDetails,
                      { borderTopColor: theme.borderSubtle },
                    ]}
                  >
                    {[
                      { label: "Opening balance", value: row.openingBalance },
                      { label: "Principal paid", value: row.principal },
                      { label: "Interest paid", value: row.interest },
                      { label: "Total EMI", value: row.emi },
                    ].map((detail) => (
                      <View key={detail.label} style={styles.loanDetailRow}>
                        <Text
                          style={[
                            styles.loanDetailLabel,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {detail.label}
                        </Text>
                        <Text
                          adjustsFontSizeToFit
                          numberOfLines={1}
                          style={[
                            styles.loanDetailValue,
                            { color: theme.textPrimary },
                          ]}
                        >
                          {fmtINR(detail.value)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })}
          {scheduleVisibleCount < emiData.schedule.length && (
            <Pressable
              onPress={() =>
                setScheduleVisibleCount((count) =>
                  Math.min(count + 12, emiData.schedule.length),
                )
              }
              accessibilityRole="button"
              style={[
                styles.loanLoadMore,
                { borderColor: theme.border, backgroundColor: theme.card },
              ]}
            >
              <Text style={[styles.loanLoadMoreText, { color: accent }]}>
                Show next installments
              </Text>
              <Ionicons name="chevron-down" size={16} color={accent} />
            </Pressable>
          )}
          {scheduleVisibleCount > 12 && (
            <Pressable
              onPress={() => {
                setScheduleVisibleCount(12);
                setExpandedMonth(null);
              }}
              accessibilityRole="button"
              style={styles.loanShowLess}
            >
              <Text
                style={[styles.loanLoadMoreText, { color: theme.textMuted }]}
              >
                Show fewer
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </ScrollView>
  );
}

/* -------------------------------------------------------------------------- */
/*                             PERCENTAGE & TIP                               */
/* -------------------------------------------------------------------------- */

export function PercentageTipScreen({
  initialTab = "Percentage",
  onNavigate,
}: ToolScreenProps & { initialTab?: "Percentage" | "Tip" }) {
  const { accent, accentText, theme, precision } = useAppTheme();
  const [tab, setTab] = useState<"Percentage" | "Tip">(initialTab);

  const [calcMode, setCalcMode] = useState<PercentageMode>("of");
  const [firstVal, setFirstVal] = useState("20");
  const [secondVal, setSecondVal] = useState("500");

  const [bill, setBill] = useState("1200");
  const [tipPct, setTipPct] = useState("15");
  const [people, setPeople] = useState("2");

  const percentageModes: { id: PercentageMode; label: string }[] = [
    { id: "of", label: "X% of Y" },
    { id: "whatPercent", label: "X is what % of Y" },
    { id: "increase", label: "Increase Y by X%" },
    { id: "decrease", label: "Decrease Y by X%" },
    { id: "change", label: "% change from A to B" },
  ];
  const parseStrictFinite = (raw: string): number => {
    const trimmed = raw.trim();
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(trimmed))
      return Number.NaN;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : Number.NaN;
  };

  const pctResult = useMemo(() => {
    if (!firstVal.trim() || !secondVal.trim()) {
      return { value: null, error: "Enter both values to calculate." };
    }
    try {
      return {
        value: calculatePercentage(
          calcMode,
          parseStrictFinite(firstVal),
          parseStrictFinite(secondVal),
        ),
        error: "",
      };
    } catch (error) {
      return {
        value: null,
        error: error instanceof Error ? error.message : "Unable to calculate.",
      };
    }
  }, [calcMode, firstVal, secondVal]);

  const tipResult = useMemo(() => {
    if (!bill.trim() || !tipPct.trim() || !people.trim()) {
      return {
        data: null,
        error: "Enter bill amount, tip percentage, and number of people.",
      };
    }
    try {
      return {
        data: calculateTip(
          parseStrictFinite(bill),
          parseStrictFinite(tipPct),
          parseStrictFinite(people),
        ),
        error: "",
      };
    } catch (error) {
      return {
        data: null,
        error:
          error instanceof Error ? error.message : "Unable to calculate tip.",
      };
    }
  }, [bill, tipPct, people]);

  const handleReset = () => {
    if (tab === "Percentage") {
      setCalcMode("of");
      setFirstVal("20");
      setSecondVal("500");
      AppToast.info("Percentage calculator reset");
      return;
    }
    setBill("1200");
    setTipPct("15");
    setPeople("2");
    AppToast.info("Tip calculator reset");
  };

  return (
    <ScrollView
      style={styles.flex1}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <AuroraHeaderBg height={160} />
      <ScreenHeader
        title="Percentage & Tip"
        onBack={() => onNavigate("Home")}
        rightSlot={
          <IconButton
            icon="refresh"
            onPress={handleReset}
            accessibilityLabel="Reset Calculator"
          />
        }
      />

      <CalculatorHero symbol="%" subtitle="Calculate Percentage, Tip & More" />

      <ThemedSegmentedControl
        options={["Percentage", "Tip"] as const}
        value={tab}
        onChange={setTab}
      />

      {tab === "Percentage" ? (
        <>
          <ThemedDropdown
            label="Calculate"
            value={
              percentageModes.find((item) => item.id === calcMode)?.label ??
              "X% of Y"
            }
            onPress={() =>
              setCalcMode(
                (mode) =>
                  percentageModes[
                    (percentageModes.findIndex((item) => item.id === mode) +
                      1) %
                      percentageModes.length
                  ].id,
              )
            }
          />

          <ThemedInputField
            label={
              calcMode === "change"
                ? "Starting value (A)"
                : calcMode === "whatPercent"
                  ? "Value (X)"
                  : "Percentage (X%)"
            }
            value={firstVal}
            onChangeText={setFirstVal}
          />

          <ThemedInputField
            label={
              calcMode === "change"
                ? "New value (B)"
                : calcMode === "of" || calcMode === "whatPercent"
                  ? "Total (Y)"
                  : "Original value (Y)"
            }
            value={secondVal}
            onChangeText={setSecondVal}
          />
          {pctResult.error ? (
            <FormErrorMessage message={pctResult.error} />
          ) : null}

          <ThemedResultCard
            label="Result"
            value={
              pctResult.value === null
                ? "—"
                : `${calcMode === "change" && pctResult.value > 0 ? "+" : ""}${formatToolNumber(pctResult.value, precision, 4)}${calcMode === "whatPercent" || calcMode === "change" ? "%" : ""}`
            }
          />
        </>
      ) : (
        <>
          <ThemedInputField
            label="Bill Amount"
            value={bill}
            onChangeText={setBill}
            prefix="₹"
          />

          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              Tip Percentage
            </Text>
            <View style={styles.pillRow}>
              {["10", "15", "18", "20"].map((p) => {
                const active = tipPct === p;
                return (
                  <Pressable
                    key={p}
                    onPress={() => setTipPct(p)}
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
                      {p}%
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <ThemedInputField
            label="Custom Tip (%)"
            value={tipPct}
            onChangeText={setTipPct}
            suffix="%"
          />

          <ThemedInputField
            label="Split Between (People)"
            value={people}
            onChangeText={setPeople}
            keyboardType="number-pad"
          />
          {tipResult.error ? (
            <FormErrorMessage message={tipResult.error} />
          ) : null}

          <ThemedResultCard
            label="Per Person"
            value={
              tipResult.data
                ? `₹ ${formatToolNumber(tipResult.data.totalPerPerson, precision, 2)}`
                : "—"
            }
            metrics={
              tipResult.data
                ? [
                    {
                      label: "Tip / Person",
                      value: `₹ ${formatToolNumber(tipResult.data.tipPerPerson, precision, 2)}`,
                    },
                    {
                      label: "Total Tip",
                      value: `₹ ${formatToolNumber(tipResult.data.tipAmount, precision, 2)}`,
                    },
                    {
                      label: "Total Bill",
                      value: `₹ ${formatToolNumber(tipResult.data.totalBill, precision, 2)}`,
                    },
                  ]
                : [
                    { label: "Tip / Person", value: "—" },
                    { label: "Total Tip", value: "—" },
                    { label: "Total Bill", value: "—" },
                  ]
            }
          />
        </>
      )}
    </ScrollView>
  );
}

/* -------------------------------------------------------------------------- */
/*                     CURRENCY, BMI, AGE & MORE TOOLS                        */
/* -------------------------------------------------------------------------- */

export { CurrencyConverterScreen } from "./CurrencyConverterScreen";

export function BMICalculatorScreen({ onNavigate }: ToolScreenProps) {
  const { accentText, theme, precision } = useAppTheme();
  const [height, setHeight] = useState("170");
  const [weight, setWeight] = useState("65");
  const [inches, setInches] = useState("0");
  const [weightUnit, setWeightUnit] = useState<"kg" | "lb">("kg");
  const [heightUnit, setHeightUnit] = useState<HeightUnit>("cm");
  const [weightTouched, setWeightTouched] = useState(false);
  const [heightTouched, setHeightTouched] = useState(false);

  const parsedWeight = parseBmiInput(weight);
  const parsedHeight = parseBmiInput(height);
  const parsedInches =
    heightUnit === "ft-in"
      ? inches.trim() === ""
        ? Number.NaN
        : parseBmiInput(inches)
      : 0;

  const validation = useMemo(
    () =>
      validateBmiInputs(
        parsedWeight,
        weightUnit,
        parsedHeight,
        heightUnit,
        parsedInches,
      ),
    [heightUnit, parsedHeight, parsedInches, parsedWeight, weightUnit],
  );
  const bmiResult = useMemo(() => {
    if (validation.weight || validation.height)
      return { result: null, error: "" };
    try {
      return {
        result: calculateBmi(
          parsedWeight,
          weightUnit,
          parsedHeight,
          heightUnit,
          parsedInches,
        ),
        error: "",
      };
    } catch (error) {
      return {
        result: null,
        error:
          error instanceof Error ? error.message : "Enter valid measurements.",
      };
    }
  }, [
    heightUnit,
    parsedHeight,
    parsedInches,
    parsedWeight,
    validation.height,
    validation.weight,
    weightUnit,
  ]);

  const toggleWeightUnit = (next: "kg" | "lb") => {
    if (next === weightUnit) return;
    const current = parseBmiInput(weight);
    setWeight(
      Number.isFinite(current)
        ? String(next === "lb" ? current / KG_PER_LB : current * KG_PER_LB)
        : "",
    );
    setWeightUnit(next);
  };

  const toggleHeightUnit = (next: HeightUnit) => {
    if (next === heightUnit) return;
    const h = parseBmiInput(height);
    const inc =
      heightUnit === "ft-in"
        ? inches.trim() === ""
          ? Number.NaN
          : parseBmiInput(inches)
        : 0;
    if (
      !Number.isFinite(h) ||
      (heightUnit === "ft-in" && !Number.isFinite(inc))
    ) {
      setHeight("");
      setInches("0");
      setHeightUnit(next);
      return;
    }
    const cm =
      heightUnit === "cm"
        ? h
        : heightUnit === "m"
          ? h * 100
          : (h * 12 + inc) * 2.54;
    if (next === "cm") {
      setHeight(String(cm));
      setInches("0");
    } else if (next === "m") {
      setHeight(String(cm / 100));
      setInches("0");
    } else {
      const totalInches = cm / 2.54;
      let feet = Math.floor(totalInches / 12);
      let remInches = totalInches % 12;
      if (remInches >= 12) {
        feet += 1;
        remInches = 0;
      }
      setHeight(String(feet));
      setInches(String(remInches));
    }
    setHeightUnit(next);
  };

  const handleReset = () => {
    setWeightUnit("kg");
    setHeightUnit("cm");
    setWeight("65");
    setHeight("170");
    setInches("0");
    setWeightTouched(false);
    setHeightTouched(false);
    AppToast.info("BMI calculator reset");
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex1}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={styles.flex1}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <AuroraHeaderBg height={160} />
        <ScreenHeader
          title="BMI Calculator"
          onBack={() => onNavigate("Home")}
          rightSlot={
            <IconButton
              icon="refresh"
              onPress={handleReset}
              accessibilityLabel="Reset BMI Calculator"
            />
          }
        />

        <CalculatorHero
          icon={
            <MaterialCommunityIcons
              name="heart-pulse"
              size={22}
              color={accentText}
            />
          }
          subtitle="Adults only (18+). BMI isn't body fat."
        />

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            Weight Unit
          </Text>
          <ThemedSegmentedControl
            options={["kg", "lb"] as const}
            value={weightUnit}
            onChange={toggleWeightUnit}
          />
        </View>

        <ThemedInputField
          label="Weight"
          value={weight}
          onChangeText={setWeight}
          onBlur={() => setWeightTouched(true)}
          suffix={weightUnit}
          keyboardType="decimal-pad"
        />
        {weightTouched && validation.weight ? (
          <FieldValidationError message={validation.weight} />
        ) : null}

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            Height Unit
          </Text>
          <ThemedSegmentedControl
            options={["cm", "m", "ft-in"] as const}
            value={heightUnit}
            onChange={toggleHeightUnit}
          />
        </View>

        {heightUnit === "cm" || heightUnit === "m" ? (
          <ThemedInputField
            label="Height"
            value={height}
            onChangeText={setHeight}
            onBlur={() => setHeightTouched(true)}
            suffix={heightUnit}
            keyboardType="decimal-pad"
          />
        ) : (
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={styles.flex1}>
              <ThemedInputField
                label="Feet"
                value={height}
                onChangeText={setHeight}
                onBlur={() => setHeightTouched(true)}
                suffix="ft"
                keyboardType="number-pad"
              />
            </View>
            <View style={styles.flex1}>
              <ThemedInputField
                label="Inches"
                value={inches}
                onChangeText={setInches}
                onBlur={() => setHeightTouched(true)}
                suffix="in"
                keyboardType="decimal-pad"
              />
            </View>
          </View>
        )}
        {heightTouched && validation.height ? (
          <FieldValidationError message={validation.height} />
        ) : null}
        {bmiResult.error && (weightTouched || heightTouched) ? (
          <FormErrorMessage message={bmiResult.error} />
        ) : null}

        {bmiResult.result ? (
          <ThemedResultCard
            label={`${bmiResult.result.category} (Adult)`}
            value={formatToolNumber(bmiResult.result.value, precision, 2)}
            subtitle={`Adult reference weight: ${formatToolNumber(18.5 * bmiResult.result.meters ** 2, precision, 1)} to <${formatToolNumber(25 * bmiResult.result.meters ** 2, precision, 1)} kg. BMI is a screening measure, not a body-fat measurement.`}
            metrics={[
              {
                label: "Weight",
                value: `${formatToolNumber(bmiResult.result.kilograms, precision, 1)} kg`,
              },
              {
                label: "Height",
                value: `${formatToolNumber(bmiResult.result.meters, precision, 2)} m`,
              },
            ]}
          />
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function AgeCalculatorScreen({ onNavigate }: ToolScreenProps) {
  const { accentText, theme } = useAppTheme();
  const [touched, setTouched] = useState(false);
  const [birthDay, setBirthDay] = useState("01");
  const [birthMonth, setBirthMonth] = useState("01");
  const [birthYear, setBirthYear] = useState("2000");
  const ageData = useMemo(() => {
    const dStr = birthDay.trim();
    const mStr = birthMonth.trim();
    const yStr = birthYear.trim();
    if (!/^\d+$/.test(dStr) || !/^\d+$/.test(mStr) || !/^\d+$/.test(yStr)) {
      return { result: null, error: "Enter a valid day, month and year." };
    }
    const day = Number(dStr);
    const month = Number(mStr);
    const year = Number(yStr);
    if (
      !Number.isInteger(day) ||
      !Number.isInteger(month) ||
      !Number.isInteger(year) ||
      year < 1900 ||
      month < 1 ||
      month > 12 ||
      day < 1
    ) {
      return {
        result: null,
        error: "Enter a valid date (year 1900 or later).",
      };
    }
    const birth = new Date(year, month - 1, day);
    if (
      birth.getFullYear() !== year ||
      birth.getMonth() !== month - 1 ||
      birth.getDate() !== day
    ) {
      return { result: null, error: "That date does not exist." };
    }
    try {
      return { result: calculateAge(birth), error: "" };
    } catch (error) {
      return {
        result: null,
        error:
          error instanceof Error ? error.message : "Unable to calculate age.",
      };
    }
  }, [birthDay, birthMonth, birthYear]);

  const handleReset = () => {
    setBirthDay("01");
    setBirthMonth("01");
    setBirthYear("2000");
    setTouched(false);
    AppToast.info("Age calculator reset");
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex1}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={styles.flex1}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <AuroraHeaderBg height={160} />
        <ScreenHeader
          title="Age Calculator"
          onBack={() => onNavigate("Home")}
          rightSlot={
            <IconButton
              icon="refresh"
              onPress={handleReset}
              accessibilityLabel="Reset Age Calculator"
            />
          }
        />

        <CalculatorHero
          icon={
            <Ionicons name="calendar-outline" size={22} color={accentText} />
          }
          subtitle="Exact Age & Next Birthday"
        />

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            Date of Birth
          </Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <View style={styles.flex1}>
              <ThemedInputField
                label="Day"
                value={birthDay}
                onChangeText={setBirthDay}
                onBlur={() => setTouched(true)}
                keyboardType="number-pad"
                placeholder="DD"
              />
            </View>
            <View style={styles.flex1}>
              <ThemedInputField
                label="Month"
                value={birthMonth}
                onChangeText={setBirthMonth}
                onBlur={() => setTouched(true)}
                keyboardType="number-pad"
                placeholder="MM"
              />
            </View>
            <View style={styles.flex1}>
              <ThemedInputField
                label="Year"
                value={birthYear}
                onChangeText={setBirthYear}
                onBlur={() => setTouched(true)}
                keyboardType="number-pad"
                placeholder="YYYY"
              />
            </View>
          </View>
        </View>
        {ageData.error && touched ? (
          <FieldValidationError message={ageData.error} />
        ) : null}

        {ageData.result ? (
          <ThemedResultCard
            label="Your Age"
            value={`${ageData.result.years}y ${ageData.result.months}m ${ageData.result.days}d`}
            subtitle={`Next birthday: ${ageData.result.nextBirthday.toLocaleDateString(undefined, { timeZone: "UTC" })} (${ageData.result.daysUntilBirthday} days)`}
            metrics={[
              {
                label: "Total Days",
                value: ageData.result.totalDays.toLocaleString(),
              },
              {
                label: "Total Weeks",
                value: Math.floor(
                  ageData.result.totalDays / 7,
                ).toLocaleString(),
              },
              {
                label: "Total Months",
                value: (
                  ageData.result.years * 12 +
                  ageData.result.months
                ).toLocaleString(),
              },
            ]}
          />
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export { MoreToolsScreen } from "./MoreToolsScreen";

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  loanSummaryCard: {
    borderRadius: Radius.lg,
    borderWidth: BorderWidth.hairline,
    padding: Spacing.lg,
    gap: 5,
  },
  loanSectionEyebrow: {
    fontFamily: FontFamily.semiBold,
    fontSize: 10,
    letterSpacing: 1.1,
    marginBottom: 3,
  },
  loanEmiLabel: { fontFamily: FontFamily.medium, fontSize: 13 },
  loanEmiValue: {
    fontFamily: FontFamily.bold,
    fontVariant: ["tabular-nums"],
    fontSize: 29,
    marginBottom: 9,
  },
  loanSummaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -8,
  },
  loanMetricCell: {
    width: "50%",
    minWidth: 130,
    borderTopWidth: BorderWidth.hairline,
    paddingHorizontal: 8,
    paddingTop: 10,
    paddingBottom: 5,
    gap: 3,
  },
  loanQuickPicks: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
    marginTop: -5,
  },
  loanQuickLabel: { width: 82, fontFamily: FontFamily.medium, fontSize: 10 },
  loanQuickChip: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
  },
  loanQuickChipText: { fontFamily: FontFamily.semiBold, fontSize: 11 },
  loanMetricLabel: { fontFamily: FontFamily.regular, fontSize: 11 },
  loanMetricValue: {
    fontFamily: FontFamily.semiBold,
    fontVariant: ["tabular-nums"],
    fontSize: 13,
  },
  loanBreakdownCard: {
    borderRadius: Radius.lg,
    borderWidth: BorderWidth.hairline,
    padding: Spacing.lg,
    gap: 14,
  },
  loanSectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  loanSectionTitle: { fontFamily: FontFamily.semiBold, fontSize: 15 },
  loanSectionCaption: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    marginTop: 3,
  },
  loanTotalEmi: {
    fontFamily: FontFamily.semiBold,
    fontVariant: ["tabular-nums"],
    fontSize: 14,
    flexShrink: 1,
    textAlign: "right",
  },
  loanBreakdownBar: {
    height: 9,
    borderRadius: Radius.pill,
    flexDirection: "row",
    overflow: "hidden",
  },
  loanLegendRow: { flexDirection: "row", gap: 12 },
  loanLegendItem: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 7,
  },
  loanLegendDot: { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
  loanLegendText: { flex: 1, minWidth: 0, gap: 3 },
  loanLegendLabel: { fontFamily: FontFamily.medium, fontSize: 11 },
  loanLegendValue: {
    fontFamily: FontFamily.semiBold,
    fontVariant: ["tabular-nums"],
    fontSize: 11,
  },
  loanActionRow: { flexDirection: "row", gap: 8 },
  loanActionButton: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 5,
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
  },
  loanActionLabel: { fontFamily: FontFamily.semiBold, fontSize: 11 },
  loanProgressCard: {
    borderRadius: Radius.lg,
    borderWidth: BorderWidth.hairline,
    padding: Spacing.lg,
    gap: 12,
  },
  loanProgressPercent: {
    fontFamily: FontFamily.bold,
    fontVariant: ["tabular-nums"],
    fontSize: 20,
  },
  loanProgressTrack: {
    height: 8,
    borderRadius: Radius.pill,
    overflow: "hidden",
  },
  loanProgressFill: { height: "100%", borderRadius: Radius.pill },
  loanProgressValues: { flexDirection: "row", gap: 12 },
  loanProgressFootnote: { fontFamily: FontFamily.regular, fontSize: 10 },
  loanScheduleSection: { gap: 9 },
  loanScheduleHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 2,
    paddingTop: 5,
    paddingBottom: 2,
  },
  loanInstallmentCard: {
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    overflow: "hidden",
  },
  loanInstallmentHeader: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  loanMonthBadge: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  loanMonthBadgeText: {
    fontFamily: FontFamily.bold,
    fontVariant: ["tabular-nums"],
    fontSize: 12,
  },
  loanInstallmentHeadingText: { flex: 1, minWidth: 72, gap: 3 },
  loanInstallmentTitle: { fontFamily: FontFamily.semiBold, fontSize: 12 },
  loanClosingBalance: {
    maxWidth: "42%",
    flexShrink: 1,
    fontFamily: FontFamily.semiBold,
    fontVariant: ["tabular-nums"],
    fontSize: 12,
    textAlign: "right",
  },
  loanInstallmentDetails: {
    borderTopWidth: BorderWidth.hairline,
    marginHorizontal: 11,
    paddingVertical: 8,
    gap: 1,
  },
  loanDetailRow: {
    minHeight: 32,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  loanDetailLabel: { flex: 1, fontFamily: FontFamily.regular, fontSize: 12 },
  loanDetailValue: {
    maxWidth: "62%",
    flexShrink: 1,
    textAlign: "right",
    fontFamily: FontFamily.medium,
    fontVariant: ["tabular-nums"],
    fontSize: 12,
  },
  loanLoadMore: {
    minHeight: 46,
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  loanLoadMoreText: { fontFamily: FontFamily.semiBold, fontSize: 12 },
  loanShowLess: {
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  headerActionBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm + 2,
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  pillRow: {
    flexDirection: "row",
    gap: 8,
  },
  catPill: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 12,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
  },
  unitCategoryScroll: {
    flexGrow: 0,
    width: "100%",
  },
  unitCategoryRow: {
    flexDirection: "row",
    flexWrap: "nowrap",
    alignItems: "center",
    gap: 8,
    paddingVertical: 2,
  },
  unitCategoryChipWrap: {
    flexGrow: 0,
    flexShrink: 0,
  },
  unitCategoryChip: {
    height: 40,
    flexGrow: 0,
    flexShrink: 0,
    paddingHorizontal: 16,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  unitCategoryChipText: {
    flexShrink: 0,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    includeFontPadding: false,
  },
  catPillText: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
  },
  converterStack: {
    gap: 10,
    position: "relative",
  },
  unitCard: {
    borderRadius: Radius.lg,
    borderWidth: BorderWidth.hairline,
    padding: Spacing.lg,
    gap: 12,
  },
  unitPickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  unitName: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    flex: 1,
  },
  unitInput: {
    fontFamily: FontFamily.bold,
    fontVariant: ["tabular-nums"],
    fontSize: 28,
    paddingVertical: 4,
    minHeight: 48,
  },
  unitOutput: {
    fontFamily: FontFamily.bold,
    fontVariant: ["tabular-nums"],
    fontSize: 28,
    paddingVertical: 4,
    minHeight: 48,
    includeFontPadding: false,
  },
  unitActions: { flexDirection: "row", alignItems: "center", gap: 6 },
  unitAction: {
    minHeight: 44,
    flexShrink: 0,
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
  },
  pickerBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  pickerSheet: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxl,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderWidth: BorderWidth.hairline,
  },
  pickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 48,
    marginBottom: 8,
  },
  pickerSearch: {
    borderWidth: BorderWidth.hairline,
    borderRadius: Radius.md,
    minHeight: 48,
    paddingHorizontal: 14,
    marginBottom: 10,
    fontFamily: FontFamily.regular,
  },
  pickerOption: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: BorderWidth.hairline,
  },
  swapBtn: {
    position: "absolute",
    alignSelf: "center",
    top: "43%",
    zIndex: 10,
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: BorderWidth.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    marginTop: 6,
  },
  listCard: {
    borderRadius: Radius.lg - 2,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.lg,
  },
  popularRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 14,
  },
  popularLabel: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
  },
  popularVal: {
    fontFamily: FontFamily.semiBold,
    fontVariant: ["tabular-nums"],
    fontSize: 14,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
  },
});
