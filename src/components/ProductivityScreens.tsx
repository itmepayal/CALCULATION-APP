import React, { useEffect, useState } from "react";
import { AnimatedPressable as Pressable } from "@/components/ui/AnimatedPressable";
import {
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Ionicons } from "@expo/vector-icons";
import { BorderWidth, Radius, ScreenId, Spacing } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import { ScreenHeader, ThemedPrimaryButton } from "@/components/ui/CalcUI";
import { AppAlert, AppToast } from "@/components/ui/FeedbackHost";
import { evaluateExpression } from "@/utils/math";
import { parseNaturalMath } from "@/utils/nlMath";

/* -------------------------------------------------------------------------- */
/*                           1. CALCULATION NOTEBOOK                          */
/* -------------------------------------------------------------------------- */

const NOTEBOOK_KEY = "@calcpro/notebook_workspaces_v1";

interface Workspace {
  id: string;
  name: string;
  content: string;
}

const DEFAULT_WORKSPACES: Workspace[] = [
  {
    id: "ws-1",
    name: "Monthly Budget",
    content:
      "rent = 15000\ngroceries = 6500\nutilities = 2200\nrent + groceries + utilities",
  },
  {
    id: "ws-2",
    name: "Discount & Tax",
    content: "price = 2500\ndiscount = price * 0.15\n(price - discount) * 1.18",
  },
];

const FORMULA_LIBRARY = [
  { name: "Circle Area", expr: "π * 7^2" },
  { name: "Compound Interest", expr: "10000 * (1 + 0.08/4)^(4*5)" },
  { name: "Pythagorean", expr: "√(3^2 + 4^2)" },
  { name: "Quadratic Discriminant", expr: "(-5)^2 - 4 * 1 * 6" },
];

function evaluateNotebookLines(text: string): { line: string; value: string | null }[] {
  const vars: Record<string, string> = {};
  return text.split("\n").map((rawLine) => {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || line.startsWith("//")) {
      return { line: rawLine, value: null };
    }
    const assignMatch = line.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(.+)$/);
    let exprToEval = assignMatch ? assignMatch[2] : line;
    for (const [k, v] of Object.entries(vars)) {
      exprToEval = exprToEval.replace(new RegExp(`\\b${k}\\b`, "g"), `(${v})`);
    }
    try {
      const val = evaluateExpression(exprToEval, "DEG");
      if (assignMatch) {
        vars[assignMatch[1]] = val;
      }
      return { line: rawLine, value: val };
    } catch {
      return { line: rawLine, value: null };
    }
  });
}

export function NotebookScreen({
  onNavigate,
}: {
  onNavigate: (s: ScreenId) => void;
}) {
  const { accent, accentText, theme } = useAppTheme();
  const [workspaces, setWorkspaces] = useState<Workspace[]>(DEFAULT_WORKSPACES);
  const [activeId, setActiveId] = useState("ws-1");
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(NOTEBOOK_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as Workspace[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setWorkspaces(parsed);
          setActiveId(parsed[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const persist = (next: Workspace[]) => {
    AsyncStorage.setItem(NOTEBOOK_KEY, JSON.stringify(next)).catch(() => {});
  };

  const activeWs =
    workspaces.find((w) => w.id === activeId) ?? workspaces[0];

  const updateContent = (nextText: string) => {
    setUndoStack((prev) => [...prev.slice(-19), activeWs.content]);
    setRedoStack([]);
    const next = workspaces.map((w) =>
      w.id === activeWs.id ? { ...w, content: nextText } : w,
    );
    setWorkspaces(next);
    persist(next);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r, activeWs.content]);
    const next = workspaces.map((w) =>
      w.id === activeWs.id ? { ...w, content: prev } : w,
    );
    setWorkspaces(next);
    persist(next);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nextVal = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, activeWs.content]);
    const next = workspaces.map((w) =>
      w.id === activeWs.id ? { ...w, content: nextVal } : w,
    );
    setWorkspaces(next);
    persist(next);
  };

  const evaluated = evaluateNotebookLines(activeWs.content);

  const handleExportPdf = async () => {
    try {
      const rowsHtml = evaluated
        .map(
          (r) =>
            `<tr><td style="padding:6px 8px;border-bottom:1px solid #ddd;">${r.line || "&nbsp;"}</td><td style="padding:6px 8px;border-bottom:1px solid #ddd;text-align:right;font-weight:bold;">${r.value ?? ""}</td></tr>`,
        )
        .join("");
      const html = `<html><body style="font-family:sans-serif;padding:24px;"><h2>Calculation Notebook — ${activeWs.name}</h2><table style="width:100%;border-collapse:collapse;">${rowsHtml}</table></body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri);
      } else {
        AppToast.success("PDF generated");
      }
    } catch {
      AppToast.error("Unable to export PDF on this platform");
    }
  };

  const handleCopyAll = async () => {
    const text = evaluated
      .map((r) => (r.value != null ? `${r.line}  =>  ${r.value}` : r.line))
      .join("\n");
    await Clipboard.setStringAsync(text);
    AppToast.info("Notebook copied");
  };

  const addWorkspace = () => {
    const id = `ws-${Date.now()}`;
    const next = [
      ...workspaces,
      { id, name: `Workspace ${workspaces.length + 1}`, content: "100 + 250" },
    ];
    setWorkspaces(next);
    setActiveId(id);
    persist(next);
  };

  const clearNotebook = () => {
    AppAlert.confirm({
      type: "warning",
      title: "Clear Notebook?",
      message: "All notebook entries on this device will be permanently removed.",
      confirmText: "Clear",
      cancelText: "Cancel",
      destructive: true,
      onConfirm: () => {
        const cleared = workspaces.map((workspace) => ({
          ...workspace,
          content: "",
        }));
        setWorkspaces(cleared);
        setUndoStack([]);
        setRedoStack([]);
        persist(cleared);
        AppToast.success("Notebook entries cleared");
      },
    });
  };

  return (
    <ScrollView
      style={styles.flex1}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader
        title="Calculation Notebook"
        onBack={() => onNavigate("Home")}
        rightSlot={
          <Pressable onPress={addWorkspace} hitSlop={10}>
            <Ionicons name="add-circle-outline" size={22} color={accent} />
          </Pressable>
        }
      />

      {/* Workspaces */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {workspaces.map((ws) => {
          const active = ws.id === activeWs.id;
          return (
            <Pressable
              key={ws.id}
              onPress={() => {
                setActiveId(ws.id);
                setUndoStack([]);
                setRedoStack([]);
              }}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? accent : theme.card,
                  borderColor: active ? accent : theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: active ? accentText : theme.textSecondary },
                ]}
              >
                {ws.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Toolbar: Undo / Redo / Copy / PDF / Clear */}
      <View style={styles.toolbar}>
        <Pressable
          onPress={handleUndo}
          style={[styles.toolBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <Ionicons name="arrow-undo" size={16} color={theme.text} />
        </Pressable>
        <Pressable
          onPress={handleRedo}
          style={[styles.toolBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <Ionicons name="arrow-redo" size={16} color={theme.text} />
        </Pressable>
        <Pressable
          onPress={handleCopyAll}
          style={[styles.toolBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <Ionicons name="copy-outline" size={16} color={theme.text} />
        </Pressable>
        <Pressable
          onPress={handleExportPdf}
          style={[styles.toolBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <Ionicons name="document-outline" size={16} color={accent} />
          <Text style={[styles.toolBtnText, { color: accent }]}>PDF</Text>
        </Pressable>
        <Pressable
          onPress={clearNotebook}
          accessibilityRole="button"
          accessibilityLabel="Clear notebook entries"
          style={[styles.toolBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <Ionicons name="trash-outline" size={16} color={theme.danger} />
          <Text style={[styles.toolBtnText, { color: theme.danger }]}>Clear</Text>
        </Pressable>
      </View>

      {/* Editor */}
      <TextInput
        value={activeWs.content}
        onChangeText={updateContent}
        multiline
        textAlignVertical="top"
        placeholder="Write variables & math lines, e.g. x = 25"
        placeholderTextColor={theme.textMuted}
        style={[
          styles.editor,
          {
            backgroundColor: theme.inputBackground,
            borderColor: theme.inputBorder,
            color: theme.textPrimary,
          },
        ]}
      />

      {/* Live Line Results */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
          Evaluated Lines
        </Text>
        {evaluated.map((row, idx) => (
          <View
            key={idx}
            style={[
              styles.evalRow,
              idx < evaluated.length - 1 && {
                borderBottomWidth: BorderWidth.hairline,
                borderBottomColor: theme.borderSubtle,
              },
            ]}
          >
            <Text style={[styles.evalExpr, { color: theme.textSecondary }]}>
              {row.line || " "}
            </Text>
            <Text style={[styles.evalVal, { color: accent }]}>
              {row.value != null ? `= ${row.value}` : ""}
            </Text>
          </View>
        ))}
      </View>

      {/* Formula Library */}
      <Text style={[styles.cardTitle, { color: theme.textSecondary }]}>
        Formula Library (Tap to Insert)
      </Text>
      <View style={styles.formulaGrid}>
        {FORMULA_LIBRARY.map((f) => (
          <Pressable
            key={f.name}
            onPress={() => updateContent(`${activeWs.content}\n${f.expr}`)}
            style={[
              styles.formulaChip,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.formulaName, { color: theme.textPrimary }]}>
              {f.name}
            </Text>
            <Text style={[styles.formulaExpr, { color: accent }]}>
              {f.expr}
            </Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

/* -------------------------------------------------------------------------- */
/*                      2. NATURAL LANGUAGE MATH PARSER                       */
/* -------------------------------------------------------------------------- */

const NL_EXAMPLES = [
  "2500 ka 18 percent batao",
  "1500 me 12 percent jodo",
  "25% of 800",
  "square root of 144",
  "2 power 8",
];

export function NaturalMathScreen({
  onNavigate,
}: {
  onNavigate: (s: ScreenId) => void;
}) {
  const { accent, theme, defaultAngleMode } = useAppTheme();
  const [query, setQuery] = useState("2500 ka 18 percent batao");
  const [output, setOutput] = useState(() =>
    parseNaturalMath("2500 ka 18 percent batao", defaultAngleMode),
  );

  const runParse = (q = query) => {
    setOutput(parseNaturalMath(q, defaultAngleMode));
  };

  return (
    <ScrollView
      style={styles.flex1}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader
        title="Natural Language Math"
        onBack={() => onNavigate("Home")}
      />

      <Text style={[styles.nlHint, { color: theme.textSecondary }]}>
        Type math queries in English or Hinglish/Hindi. Works 100% offline.
      </Text>

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder='e.g. "2500 ka 18 percent batao"'
        placeholderTextColor={theme.textMuted}
        style={[
          styles.nlInput,
          {
            backgroundColor: theme.inputBackground,
            borderColor: theme.inputBorder,
            color: theme.textPrimary,
          },
        ]}
      />

      <ThemedPrimaryButton title="Calculate" onPress={() => runParse()} />

      <View
        style={[
          styles.card,
          {
            backgroundColor: output.success ? theme.accentSoftBg : theme.card,
            borderColor: output.success ? accent : theme.danger,
          },
        ]}
      >
        <View style={styles.nlResHeader}>
          <Text
            style={[
              styles.nlResLabel,
              { color: output.success ? accent : theme.danger },
            ]}
          >
            {output.success ? "RESULT" : "UNSUPPORTED PHRASE"}
          </Text>
          {output.success && (
            <Pressable
              onPress={() =>
                Share.share({
                  message: `${query} → ${output.expression} = ${output.result}`,
                }).catch(() => {})
              }
            >
              <Ionicons name="share-social-outline" size={18} color={accent} />
            </Pressable>
          )}
        </View>
        {output.success && (
          <Text style={[styles.nlAnswer, { color: theme.textPrimary }]}>
            {output.result}
          </Text>
        )}
        <Text style={[styles.nlExplain, { color: theme.textSecondary }]}>
          {output.explanation}
        </Text>
      </View>

      <Text style={[styles.cardTitle, { color: theme.textSecondary }]}>
        Try Examples
      </Text>
      {NL_EXAMPLES.map((ex) => (
        <Pressable
          key={ex}
          onPress={() => {
            setQuery(ex);
            runParse(ex);
          }}
          style={[
            styles.exampleRow,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.exampleText, { color: theme.textPrimary }]}>
            {ex}
          </Text>
          <Ionicons name="arrow-forward" size={16} color={accent} />
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: 12,
  },
  chipRow: { gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  chipText: { fontFamily: FontFamily.medium, fontSize: 13 },
  toolbar: { flexDirection: "row", gap: 8 },
  toolBtn: {
    flex: 1,
    height: 38,
    borderRadius: Radius.sm,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  toolBtnText: { fontFamily: FontFamily.semiBold, fontSize: 12 },
  editor: {
    minHeight: 130,
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 12,
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 21,
  },
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: 8,
  },
  cardTitle: { fontFamily: FontFamily.semiBold, fontSize: 14 },
  evalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    gap: 10,
  },
  evalExpr: { fontFamily: FontFamily.regular, fontSize: 13, flex: 1 },
  evalVal: { fontFamily: FontFamily.semiBold, fontSize: 13 },
  formulaGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  formulaChip: {
    width: "48%",
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 10,
    gap: 2,
  },
  formulaName: { fontFamily: FontFamily.semiBold, fontSize: 12 },
  formulaExpr: { fontFamily: FontFamily.regular, fontSize: 12 },
  nlHint: { fontFamily: FontFamily.regular, fontSize: 13, lineHeight: 19 },
  nlInput: {
    height: 48,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontFamily: FontFamily.regular,
    fontSize: 15,
  },
  nlResHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  nlResLabel: { fontFamily: FontFamily.semiBold, fontSize: 12 },
  nlAnswer: { fontFamily: FontFamily.bold, fontSize: 28 },
  nlExplain: { fontFamily: FontFamily.regular, fontSize: 13, lineHeight: 19 },
  exampleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  exampleText: { fontFamily: FontFamily.medium, fontSize: 13 },
});
