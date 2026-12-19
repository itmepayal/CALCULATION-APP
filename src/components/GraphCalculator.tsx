import { AuroraHeaderBg } from "@/components/AuroraHeaderBg";
import { AnimatedPressable } from "@/components/ui/AnimatedPressable";
import { ScreenHeader, ThemedSegmentedControl } from "@/components/ui/CalcUI";
import { IconButton } from "@/components/ui/Primitives";
import { AppToast, FieldValidationError } from "@/components/ui/FeedbackHost";
import { ControlHeight, Radius, ScreenId, Shadows, Spacing } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import {
  evaluateGraphPoint,
  findIntersectionsInRange,
  findRootsInRange,
  mathToScreen,
  sampleGraphCurve,
  validateGraphExpression,
} from "@/utils/math";
import { GRAPH_HISTORY_KEY } from "@/utils/appDataManager";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";

interface Props {
  onNavigate: (screen: ScreenId) => void;
}

interface GraphFn {
  id: string;
  expr: string;
  swatchIdx: number;
  visible: boolean;
}

// Uses shared GRAPH_HISTORY_KEY from appDataManager

export function GraphCalculator({ onNavigate }: Props) {
  const { accent, theme } = useAppTheme();
  const [mode, setMode] = useState<"fx" | "Parametric">("fx");
  const [functions, setFunctions] = useState<GraphFn[]>([
    { id: "1", expr: "y = x^2 - 2", swatchIdx: 0, visible: true },
  ]);
  const [newExpr, setNewExpr] = useState("y = x");
  const [xCenter, setXCenter] = useState(0);
  const [yCenter, setYCenter] = useState(0);
  const [halfSpan, setHalfSpan] = useState(5);
  const [inspectX, setInspectX] = useState<number | null>(null);
  const [plotContainerWidth, setPlotContainerWidth] = useState(320);
  const touchRef = useRef({ x: 0, y: 0, distance: 0, span: 5, moved: false });
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(GRAPH_HISTORY_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setHistory(parsed.slice(0, 10));
      })
      .catch(() => {});
  }, []);

  const saveToHistory = (expr: string) => {
    const clean = expr.trim();
    if (!clean) return;
    setHistory((prev) => {
      const next = [clean, ...prev.filter((p) => p !== clean)].slice(0, 10);
      AsyncStorage.setItem(GRAPH_HISTORY_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const width = 320;
  const height = 240;
  const pad = 24;
  const plotW = width - pad * 2;
  const plotH = height - pad * 2;

  const minX = xCenter - halfSpan;
  const maxX = xCenter + halfSpan;
  const minY = yCenter - halfSpan;
  const maxY = yCenter + halfSpan;

  const { curves, xTicks, yTicks, roots, intersections } = useMemo(() => {
    const viewport = { minX, maxX, minY, maxY, pad, plotW, plotH };
    const builtCurves = functions
      .filter((fn) => fn.visible && fn.expr.trim())
      .map((fn) => {
        const sampled = sampleGraphCurve(
          fn.expr,
          viewport,
          280,
          mode === "fx" ? undefined : (x) => Math.sin(x * 2) * (halfSpan * 0.6),
        );
        return {
          ...fn,
          color: theme.graphSwatches[fn.swatchIdx % theme.graphSwatches.length] ?? accent,
          pathD: sampled.pathD,
        };
      });

    const { sx: yOriginX, sy: xOriginY } = mathToScreen(0, 0, viewport);

    const step =
      halfSpan <= 2 ? 1 : halfSpan <= 6 ? 2 : halfSpan <= 15 ? 5 : halfSpan <= 30 ? 10 : 20;
    const xt: { val: number; x: number }[] = [];
    for (
      let v = Math.ceil(minX / step) * step;
      v <= maxX;
      v += step
    ) {
      if (Math.abs(v) > 0.01) {
        xt.push({
          val: Number(v.toFixed(1)),
          x: pad + ((v - minX) / (maxX - minX)) * plotW,
        });
      }
    }

    const yt: { val: number; y: number }[] = [];
    for (
      let v = Math.ceil(minY / step) * step;
      v <= maxY;
      v += step
    ) {
      if (Math.abs(v) > 0.01) {
        yt.push({
          val: Number(v.toFixed(1)),
          y: pad + (1 - (v - minY) / (maxY - minY)) * plotH,
        });
      }
    }

    const visibleFns = functions.filter((f) => f.visible && f.expr.trim());
    const foundRoots =
      mode === "fx" && visibleFns[0]
        ? findRootsInRange(visibleFns[0].expr, minX, maxX)
        : [];
    const foundIntersections =
      mode === "fx" && visibleFns.length >= 2
        ? findIntersectionsInRange(visibleFns[0].expr, visibleFns[1].expr, minX, maxX)
        : [];

    return {
      curves: builtCurves,
      xTicks: { items: xt, axisY: Math.min(height - pad, Math.max(pad, xOriginY)) },
      yTicks: { items: yt, axisX: Math.min(width - pad, Math.max(pad, yOriginX)) },
      roots: foundRoots,
      intersections: foundIntersections,
    };
  }, [accent, functions, halfSpan, maxX, maxY, minX, minY, mode, plotH, plotW, theme.graphSwatches]);

  const invalidExpressions = useMemo(
    () => mode === "fx"
      ? functions.filter((fn) => fn.visible && fn.expr.trim().length > 0 && !validateGraphExpression(fn.expr))
      : [],
    [functions, mode],
  );

  const addFunction = () => {
    const clean = newExpr.trim();
    if (!clean) return;
    if (functions.length >= 3) {
      AppToast.warning("Maximum 3 functions can be plotted at once");
      return;
    }
    const nextIdx = functions.length % theme.graphSwatches.length;
    setFunctions((prev) => [
      ...prev,
      { id: String(Date.now()), expr: clean, swatchIdx: nextIdx, visible: true },
    ]);
    saveToHistory(clean);
    AppToast.success(`Added ${clean}`);
  };

  const handleShareGraph = async () => {
    const summary = functions
      .map((f, i) => `f${i + 1}(x): ${f.expr}`)
      .join("\n");
    const rootsStr =
      roots.length > 0 ? `\nRoots of f1: ${roots.map((r) => r.x).join(", ")}` : "";
    try {
      await Share.share({
        message: `Calculation Graph\n${summary}\nRange: [${minX}, ${maxX}]${rootsStr}`,
      });
    } catch {
      AppToast.error("Unable to share graph");
    }
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <AuroraHeaderBg height={160} />
      <ScreenHeader
        title="Graph Calculator"
        onBack={() => onNavigate("Home")}
        rightSlot={
          <IconButton
            icon="share-social-outline"
            onPress={handleShareGraph}
            color={accent}
            accessibilityLabel="Share graph"
          />
        }
      />

      <ThemedSegmentedControl
        options={["f(x)", "Parametric"] as const}
        value={mode === "fx" ? "f(x)" : "Parametric"}
        onChange={(next) => setMode(next === "f(x)" ? "fx" : "Parametric")}
      />

      {/* Coordinate Plane */}
      <Pressable
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w > 0) setPlotContainerWidth(w);
        }}
        onPress={(e) => {
          if (touchRef.current.moved) {
            touchRef.current.moved = false;
            return;
          }
          const lx = e.nativeEvent.locationX * (width / plotContainerWidth);
          const approxRatio = Math.max(0, Math.min(1, (lx - pad) / plotW));
          setInspectX(Number((minX + approxRatio * (maxX - minX)).toFixed(2)));
        }}
        onTouchStart={(event) => {
          const touches = event.nativeEvent.touches;
          const first = touches[0];
          const second = touches[1];
          touchRef.current = {
            x: first?.pageX ?? 0,
            y: first?.pageY ?? 0,
            distance: first && second ? Math.hypot(first.pageX - second.pageX, first.pageY - second.pageY) : 0,
            span: halfSpan,
            moved: false,
          };
        }}
        onTouchMove={(event) => {
          const touches = event.nativeEvent.touches;
          const first = touches[0];
          if (!first) return;
          if (touches.length > 1) {
            const second = touches[1];
            const distance = Math.hypot(first.pageX - second.pageX, first.pageY - second.pageY);
            const startDistance = touchRef.current.distance;
            if (startDistance > 0 && distance > 0) {
              setHalfSpan(Math.max(1, Math.min(50, touchRef.current.span * startDistance / distance)));
              touchRef.current.moved = true;
            }
            touchRef.current.x = first.pageX;
            touchRef.current.y = first.pageY;
            return;
          }
          const deltaX = first.pageX - touchRef.current.x;
          const deltaY = first.pageY - touchRef.current.y;
          if (Math.abs(deltaX) + Math.abs(deltaY) > 3) touchRef.current.moved = true;
          setXCenter((center) => center - deltaX * (2 * halfSpan / plotW));
          setYCenter((center) => center + deltaY * (2 * halfSpan / plotH));
          touchRef.current.x = first.pageX;
          touchRef.current.y = first.pageY;
        }}
        onTouchEnd={() => {
          touchRef.current.distance = 0;
        }}
        style={[
          styles.graphCard,
          { backgroundColor: theme.bgElevated, borderColor: theme.border },
          !theme.isDark && Shadows.card,
        ]}
      >
        <Svg width="100%" height={240} viewBox={`0 0 ${width} ${height}`}>
          <Defs>
            <ClipPath id="plot-clip">
              <Rect x={pad} y={pad} width={plotW} height={plotH} />
            </ClipPath>
          </Defs>
          {xTicks.items.map((t) => (
            <Line
              key={`gx-${t.val}`}
              x1={t.x}
              y1={pad}
              x2={t.x}
              y2={height - pad}
              stroke={theme.gridLine}
              strokeWidth="1"
            />
          ))}
          {yTicks.items.map((t) => (
            <Line
              key={`gy-${t.val}`}
              x1={pad}
              y1={t.y}
              x2={width - pad}
              y2={t.y}
              stroke={theme.gridLine}
              strokeWidth="1"
            />
          ))}

          <Line
            x1={pad}
            y1={xTicks.axisY}
            x2={width - pad}
            y2={xTicks.axisY}
            stroke={theme.axisLine}
            strokeWidth="1.4"
          />
          <Line
            x1={yTicks.axisX}
            y1={pad}
            x2={yTicks.axisX}
            y2={height - pad}
            stroke={theme.axisLine}
            strokeWidth="1.4"
          />

          {xTicks.items.map((t) => (
            <SvgText
              key={`tx-${t.val}`}
              x={t.x}
              y={Math.min(height - 6, xTicks.axisY + 13)}
              fill={theme.textMuted}
              fontSize="9"
              textAnchor="middle"
            >
              {t.val}
            </SvgText>
          ))}
          {yTicks.items.map((t) => (
            <SvgText
              key={`ty-${t.val}`}
              x={Math.max(14, yTicks.axisX - 6)}
              y={t.y + 3}
              fill={theme.textMuted}
              fontSize="9"
              textAnchor="end"
            >
              {t.val}
            </SvgText>
          ))}

          <G clipPath="url(#plot-clip)">
            {curves.map((c) =>
              c.pathD ? (
                <Path
                  key={c.id}
                  d={c.pathD}
                  stroke={c.color}
                  strokeWidth="2.5"
                  fill="none"
                  strokeLinecap="round"
                />
              ) : null,
            )}
          </G>

          {/* Root markers */}
          {roots.map((r, i) => {
            const sx = pad + ((r.x - minX) / (maxX - minX)) * plotW;
            const sy = pad + (1 - (0 - minY) / (maxY - minY)) * plotH;
            return (
              <Circle
                key={`r-${i}`}
                cx={sx}
                cy={sy}
                r={4}
                fill={accent}
                stroke={theme.bgElevated}
                strokeWidth={1.5}
              />
            );
          })}

          {/* Intersection markers */}
          {intersections.map((pt, i) => {
            const sx = pad + ((pt.x - minX) / (maxX - minX)) * plotW;
            const sy = pad + (1 - (pt.y - minY) / (maxY - minY)) * plotH;
            return (
              <Circle
                key={`int-${i}`}
                cx={sx}
                cy={sy}
                r={4.5}
                fill={theme.warning}
                stroke={theme.bgElevated}
                strokeWidth={1.5}
              />
            );
          })}

          {/* Inspect crosshair */}
          {inspectX != null && (
            <Line
              x1={pad + ((inspectX - minX) / (maxX - minX)) * plotW}
              y1={pad}
              x2={pad + ((inspectX - minX) / (maxX - minX)) * plotW}
              y2={height - pad}
              stroke={accent}
              strokeDasharray="3,3"
              strokeWidth="1"
            />
          )}
        </Svg>
      </Pressable>
      {invalidExpressions.map((fn) => <FieldValidationError key={`invalid-${fn.id}`} message={`Unable to plot “${fn.expr}”. Check the expression and try again.`} />)}

      {/* Zoom & Pan Controls */}
      <View style={styles.controlsRow}>
        <AnimatedPressable
          onPress={() => setHalfSpan((s) => Math.max(1, Number((s * 0.7).toFixed(1))))}
          style={[styles.ctrlBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <Ionicons name="add" size={18} color={theme.text} />
        </AnimatedPressable>
        <AnimatedPressable
          onPress={() => setHalfSpan((s) => Math.min(50, Number((s * 1.4).toFixed(1))))}
          style={[styles.ctrlBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <Ionicons name="remove" size={18} color={theme.text} />
        </AnimatedPressable>
        <AnimatedPressable
          onPress={() => setXCenter((c) => c - halfSpan * 0.4)}
          style={[styles.ctrlBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <Ionicons name="arrow-back" size={16} color={theme.text} />
        </AnimatedPressable>
        <AnimatedPressable
          onPress={() => setXCenter((c) => c + halfSpan * 0.4)}
          style={[styles.ctrlBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <Ionicons name="arrow-forward" size={16} color={theme.text} />
        </AnimatedPressable>
        <AnimatedPressable
          onPress={() => setYCenter((c) => c + halfSpan * 0.4)}
          style={[styles.ctrlBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <Ionicons name="arrow-up" size={16} color={theme.text} />
        </AnimatedPressable>
        <AnimatedPressable
          onPress={() => setYCenter((c) => c - halfSpan * 0.4)}
          style={[styles.ctrlBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <Ionicons name="arrow-down" size={16} color={theme.text} />
        </AnimatedPressable>
        <AnimatedPressable
          onPress={() => {
            setXCenter(0);
            setYCenter(0);
            setHalfSpan(5);
            setInspectX(null);
          }}
          style={[styles.ctrlBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <Ionicons name="refresh" size={16} color={accent} />
        </AnimatedPressable>
      </View>

      {/* Coordinate Inspector / Roots / Intersections */}
      {(inspectX != null || roots.length > 0 || intersections.length > 0) && (
        <View
          style={[
            styles.infoCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          {inspectX != null && (
            <Text style={[styles.infoText, { color: theme.text }]}>
              x = {inspectX} →{" "}
              {functions
                .filter((f) => f.visible)
                .map((f, i) => {
                  const y = evaluateGraphPoint(f.expr, inspectX);
                  return `f${i + 1}: ${Number.isFinite(y) ? y.toFixed(2) : "undef"}`;
                })
                .join(" · ")}
            </Text>
          )}
          {roots.length > 0 && (
            <Text style={[styles.infoText, { color: accent }]}>
              Roots (f₁=0): {roots.map((r) => `(${r.x}, 0)`).join(", ")}
            </Text>
          )}
          {intersections.length > 0 && (
            <Text style={[styles.infoText, { color: theme.warning }]}>
              Intersections: {intersections.map((p) => `(${p.x}, ${p.y})`).join(", ")}
            </Text>
          )}
        </View>
      )}

      {/* Active Functions */}
      {functions.map((fn, idx) => {
        const col =
          theme.graphSwatches[fn.swatchIdx % theme.graphSwatches.length] ?? accent;
        return (
          <View
            key={fn.id}
            style={[
              styles.fnRow,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={[styles.fnDot, { backgroundColor: col }]} />
            <Text style={[styles.fnIdx, { color: theme.textMuted }]}>
              f{idx + 1}
            </Text>
            <TextInput
              value={fn.expr}
              onChangeText={(txt) =>
                setFunctions((prev) =>
                  prev.map((item) =>
                    item.id === fn.id ? { ...item, expr: txt } : item,
                  ),
                )
              }
              onSubmitEditing={() => saveToHistory(fn.expr)}
              placeholder="y = x^2"
              placeholderTextColor={theme.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              style={[styles.fnInput, { color: theme.text }]}
            />
            <AnimatedPressable
              onPress={() =>
                setFunctions((prev) =>
                  prev.map((item) =>
                    item.id === fn.id
                      ? { ...item, visible: !item.visible }
                      : item,
                  ),
                )
              }
              hitSlop={8}
            >
              <Ionicons
                name={fn.visible ? "eye-outline" : "eye-off-outline"}
                size={18}
                color={theme.textSecondary}
              />
            </AnimatedPressable>
            {functions.length > 1 && (
              <AnimatedPressable
                onPress={() =>
                  setFunctions((prev) => prev.filter((item) => item.id !== fn.id))
                }
                hitSlop={8}
              >
                <Ionicons name="trash-outline" size={17} color={theme.danger} />
              </AnimatedPressable>
            )}
          </View>
        );
      })}

      {/* Add Function */}
      <View style={styles.addRow}>
        <TextInput
          value={newExpr}
          onChangeText={setNewExpr}
          placeholder="Add f(x), e.g. y = sin(x)"
          placeholderTextColor={theme.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          style={[
            styles.addInput,
            {
              backgroundColor: theme.inputBackground,
              borderColor: theme.inputBorder,
              color: theme.text,
            },
          ]}
        />
        <AnimatedPressable
          onPress={addFunction}
          style={[
            styles.addBtn,
            { backgroundColor: theme.plotBtnBg, borderColor: accent },
          ]}
        >
          <Ionicons name="add" size={20} color={accent} />
          <Text style={[styles.addBtnText, { color: accent }]}>Add</Text>
        </AnimatedPressable>
      </View>

      {/* Graph History Chips */}
      {history.length > 0 && (
        <View style={styles.historyWrap}>
          <Text style={[styles.historyLabel, { color: theme.textSecondary }]}>
            Recent Equations
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.historyRow}
          >
            {history.map((item) => (
              <AnimatedPressable
                key={item}
                onPress={() =>
                  setFunctions((prev) => [
                    { ...prev[0], expr: item, visible: true },
                    ...prev.slice(1),
                  ])
                }
                style={[
                  styles.historyChip,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.historyChipText, { color: theme.text }]}>
                  {item}
                </Text>
              </AnimatedPressable>
            ))}
          </ScrollView>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  container: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  graphCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingVertical: Spacing.sm,
    alignItems: "center",
  },
  controlsRow: {
    flexDirection: "row",
    gap: 6,
  },
  ctrlBtn: {
    flex: 1,
    height: 38,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  infoCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  infoText: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
  },
  fnRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: ControlHeight.input,
  },
  fnDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  fnIdx: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
  },
  fnInput: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 15,
  },
  addRow: {
    flexDirection: "row",
    gap: 8,
  },
  addInput: {
    flex: 1,
    height: ControlHeight.input,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontFamily: FontFamily.regular,
    fontSize: 14,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 14,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  addBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
  },
  historyWrap: { gap: 6 },
  historyLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
  },
  historyRow: { gap: 8 },
  historyChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  historyChipText: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
  },
});
