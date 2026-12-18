import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BorderWidth, Radius, Spacing } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import { CurrencyHistoryEntry } from "@/utils/currency";
import { CurrencyFlag } from "@/components/currency/CurrencyFlag";

export function CurrencyHistoryList({
  history,
  onReuse,
  onCopy,
  onDelete,
  onClear,
}: {
  history: CurrencyHistoryEntry[];
  onReuse: (entry: CurrencyHistoryEntry) => void;
  onCopy: (result: string) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
}) {
  const { theme } = useAppTheme();

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <View style={styles.heading}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>
            Recent conversions
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            Saved conversions keep their original rate and date
          </Text>
        </View>
        {history.length > 0 ? (
          <Pressable
            onPress={onClear}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Clear conversion history"
          >
            <Text style={[styles.clearText, { color: theme.error }]}>
              Clear
            </Text>
          </Pressable>
        ) : null}
      </View>

      {history.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Ionicons name="time-outline" size={20} color={theme.textMuted} />
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
            Saved conversions will appear here.
          </Text>
        </View>
      ) : (
        history.slice(0, 8).map((entry) => (
          <View
            key={entry.id}
            style={[
              styles.card,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Pressable
              onPress={() => onReuse(entry)}
              accessibilityRole="button"
              accessibilityLabel={`Reuse ${entry.amount} ${entry.from} to ${entry.to} with current rates`}
              style={styles.main}
            >
              <View style={styles.topLine}>
                <View style={styles.pairRow}>
                  <CurrencyFlag code={entry.from} size={18} />
                  <Text style={[styles.pairText, { color: theme.textPrimary }]}>
                    {entry.from}
                  </Text>
                  <Ionicons
                    name="arrow-forward"
                    size={11}
                    color={theme.textMuted}
                  />
                  <CurrencyFlag code={entry.to} size={18} />
                  <Text style={[styles.pairText, { color: theme.textPrimary }]}>
                    {entry.to}
                  </Text>
                </View>
                <Text style={[styles.dateText, { color: theme.textMuted }]}>
                  {new Date(entry.createdAt).toLocaleDateString()}
                </Text>
              </View>

              <Text
                numberOfLines={1}
                style={[styles.conversionText, { color: theme.textSecondary }]}
              >
                {entry.amount} {entry.from} = {entry.result}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.rateText, { color: theme.textMuted }]}
              >
                1 {entry.from} = {entry.rate} {entry.to} · {entry.rateDate} ·{" "}
                {entry.rateStatus}
              </Text>
            </Pressable>

            <View style={styles.actions}>
              <Pressable
                onPress={() => onReuse(entry)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Recalculate with current rates"
                style={styles.iconBtn}
              >
                <Ionicons
                  name="refresh-outline"
                  size={16}
                  color={theme.textSecondary}
                />
              </Pressable>
              <Pressable
                onPress={() => onCopy(entry.result)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Copy saved result"
                style={styles.iconBtn}
              >
                <Ionicons
                  name="copy-outline"
                  size={16}
                  color={theme.textSecondary}
                />
              </Pressable>
              <Pressable
                onPress={() => onDelete(entry.id)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Delete saved conversion"
                style={styles.iconBtn}
              >
                <Ionicons
                  name="trash-outline"
                  size={16}
                  color={theme.error}
                />
              </Pressable>
            </View>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 8,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  heading: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
  },
  subtitle: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
  },
  clearText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
  },
  emptyCard: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: Spacing.md,
    borderWidth: BorderWidth.hairline,
    borderRadius: Radius.md,
  },
  emptyText: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: Spacing.md,
    borderWidth: BorderWidth.hairline,
    borderRadius: Radius.md,
  },
  main: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  topLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  pairRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  pairText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
  },
  dateText: {
    fontFamily: FontFamily.regular,
    fontSize: 10,
  },
  conversionText: {
    fontFamily: FontFamily.medium,
    fontVariant: ["tabular-nums"],
    fontSize: 12,
  },
  rateText: {
    fontFamily: FontFamily.regular,
    fontSize: 10,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconBtn: {
    width: 32,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
});
