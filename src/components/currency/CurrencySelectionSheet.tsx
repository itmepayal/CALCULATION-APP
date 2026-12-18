import React, { useMemo, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BorderWidth, Radius, Shadows, Spacing } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import { CurrencyOption, currencySearchText } from "@/utils/currency";
import { getCurrencyMetadata } from "@/utils/currencyMetadata";
import { CurrencyFlag } from "@/components/currency/CurrencyFlag";
import { CurrencySearchBar } from "@/components/currency/CurrencySearchBar";

const POPULAR_CODES = [
  "USD",
  "EUR",
  "GBP",
  "INR",
  "AED",
  "JPY",
  "CAD",
  "AUD",
  "CHF",
  "CNY",
  "SAR",
  "SGD",
];

export function CurrencySelectionSheet({
  visible,
  currencyOptions,
  currentCode,
  favoriteCodes,
  recentCodes,
  onClose,
  onSelect,
  onToggleFavorite,
}: {
  visible: boolean;
  currencyOptions: CurrencyOption[];
  currentCode: string;
  favoriteCodes: string[];
  recentCodes: string[];
  onClose: () => void;
  onSelect: (option: CurrencyOption) => void;
  onToggleFavorite: (code: string) => void;
}) {
  const { accent, theme } = useAppTheme();
  const [query, setQuery] = useState("");

  const ordered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return currencyOptions
      .filter(
        (currency) =>
          !normalized || currencySearchText(currency).includes(normalized),
      )
      .sort((a, b) => {
        const aFav = favoriteCodes.includes(a.code) ? 0 : 1;
        const bFav = favoriteCodes.includes(b.code) ? 0 : 1;
        if (aFav !== bFav) return aFav - bFav;
        const aPop = POPULAR_CODES.indexOf(a.code);
        const bPop = POPULAR_CODES.indexOf(b.code);
        if (aPop !== bPop) return (aPop < 0 ? 99 : aPop) - (bPop < 0 ? 99 : bPop);
        return a.name.localeCompare(b.name);
      });
  }, [currencyOptions, favoriteCodes, query]);

  const byCode = useMemo(
    () => new Map(currencyOptions.map((item) => [item.code, item])),
    [currencyOptions],
  );

  const renderQuickGroup = (title: string, codes: string[]) => {
    const items = codes
      .map((code) => byCode.get(code))
      .filter((item): item is CurrencyOption => Boolean(item));
    if (items.length === 0) return null;

    return (
      <View style={styles.quickGroup}>
        <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
          {title}
        </Text>
        <View style={styles.quickChips}>
          {items.map((option) => {
            const active = option.code === currentCode;
            return (
              <Pressable
                key={`${title}-${option.code}`}
                onPress={() => onSelect(option)}
                accessibilityRole="button"
                accessibilityLabel={`Select ${option.name}, ${option.code}`}
                style={({ pressed }) => [
                  styles.quickChip,
                  {
                    backgroundColor: active
                      ? theme.accentSoftBg
                      : theme.cardSecondary,
                    borderColor: active
                      ? theme.accentSoftBorder
                      : theme.border,
                  },
                  pressed && { opacity: 0.78 },
                ]}
              >
                <CurrencyFlag code={option.code} size={20} />
                <Text
                  style={[
                    styles.quickChipText,
                    { color: active ? accent : theme.textPrimary },
                  ]}
                >
                  {option.code}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  };

  const listHeader = (
    <View>
      {!query.trim() ? (
        <>
          {renderQuickGroup("FAVORITES", favoriteCodes)}
          {renderQuickGroup(
            "RECENTLY USED",
            recentCodes.filter((c) => !favoriteCodes.includes(c)).slice(0, 6),
          )}
          {renderQuickGroup(
            "POPULAR",
            POPULAR_CODES.filter(
              (c) => !favoriteCodes.includes(c) && !recentCodes.includes(c),
            ).slice(0, 8),
          )}
        </>
      ) : null}
      <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
        {query.trim()
          ? `SEARCH RESULTS (${ordered.length})`
          : `ALL CURRENCIES (${ordered.length})`}
      </Text>
    </View>
  );

  const renderCurrency = ({ item }: { item: CurrencyOption }) => {
    const meta = getCurrencyMetadata(item.code);
    const symbol = item.symbol?.trim() || meta?.symbol;
    const territory = meta?.territory;
    const favorite = favoriteCodes.includes(item.code);
    const selected = item.code === currentCode;

    return (
      <View
        style={[
          styles.row,
          { borderBottomColor: theme.borderSubtle },
          selected && { backgroundColor: theme.accentSoftBg },
        ]}
      >
        <Pressable
          onPress={() => onSelect(item)}
          accessibilityRole="button"
          accessibilityState={{ selected }}
          accessibilityLabel={`Select ${item.name}, ${item.code}`}
          style={styles.rowMain}
        >
          <CurrencyFlag code={item.code} size={38} />
          <View style={styles.rowText}>
            <Text
              numberOfLines={1}
              style={[styles.rowName, { color: theme.textPrimary }]}
            >
              {item.name}
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.rowMeta, { color: theme.textMuted }]}
            >
              {item.code}
              {symbol ? ` · ${symbol}` : ""}
              {territory ? ` · ${territory}` : ""}
            </Text>
          </View>
          {selected ? (
            <Ionicons name="checkmark-circle" size={20} color={accent} />
          ) : null}
        </Pressable>

        <Pressable
          onPress={() => onToggleFavorite(item.code)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`${favorite ? "Remove" : "Add"} ${item.code} ${favorite ? "from" : "to"} favorite currencies`}
          style={styles.favBtn}
        >
          <Ionicons
            name={favorite ? "star" : "star-outline"}
            size={18}
            color={favorite ? accent : theme.textMuted}
          />
        </Pressable>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={[styles.backdrop, { backgroundColor: theme.overlay }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Close currency selection"
        />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.modalBackground,
              borderColor: theme.border,
            },
            !theme.isDark && Shadows.card,
          ]}
        >
          <View style={styles.handleRow}>
            <View
              style={[styles.handle, { backgroundColor: theme.border }]}
            />
          </View>

          <View style={styles.headingRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: theme.textPrimary }]}>
                Select currency
              </Text>
              <Text style={[styles.subtitle, { color: theme.textMuted }]}>
                Search by country, currency name, ISO code, or symbol
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close"
              style={[
                styles.closeBtn,
                { backgroundColor: theme.cardSecondary },
              ]}
            >
              <Ionicons name="close" size={19} color={theme.textPrimary} />
            </Pressable>
          </View>

          <CurrencySearchBar value={query} onChangeText={setQuery} />

          <FlatList
            data={ordered}
            keyExtractor={(item) => item.code}
            renderItem={renderCurrency}
            extraData={`${currentCode}|${favoriteCodes.join(",")}`}
            ListHeaderComponent={listHeader}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Ionicons
                  name="search-outline"
                  size={28}
                  color={theme.textMuted}
                />
                <Text
                  style={[styles.emptyTitle, { color: theme.textPrimary }]}
                >
                  No matching currencies
                </Text>
                <Text
                  style={[styles.emptySub, { color: theme.textSecondary }]}
                >
                  Try searching by country (e.g. India), currency name (e.g.
                  Euro), or ISO code (e.g. USD).
                </Text>
              </View>
            }
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            initialNumToRender={16}
            maxToRenderPerBatch={18}
            windowSize={7}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    height: "88%",
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  handleRow: {
    height: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  headingRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 12,
  },
  title: {
    fontFamily: FontFamily.semiBold,
    fontSize: 18,
  },
  subtitle: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  quickGroup: {
    marginBottom: 10,
  },
  quickChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    marginTop: 6,
  },
  quickChip: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 9,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
  },
  quickChipText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
  },
  sectionLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 10,
    letterSpacing: 0.9,
    marginTop: 4,
    marginBottom: 4,
  },
  row: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: BorderWidth.hairline,
    borderRadius: Radius.sm,
    paddingHorizontal: 4,
  },
  rowMain: {
    flex: 1,
    minWidth: 0,
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowName: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
  },
  rowMeta: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
  },
  favBtn: {
    width: 42,
    minHeight: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyWrap: {
    alignItems: "center",
    paddingVertical: 36,
    paddingHorizontal: 20,
    gap: 6,
  },
  emptyTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
  },
  emptySub: {
    textAlign: "center",
    fontFamily: FontFamily.regular,
    fontSize: 12,
    lineHeight: 17,
  },
});
