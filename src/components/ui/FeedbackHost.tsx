import { AnimatedPressable } from "@/components/ui/AnimatedPressable";
import { MOTION } from "@/constants/motion";
import {
  BorderWidth,
  ControlHeight,
  Radius,
  Shadows,
  Spacing,
} from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import { useMotionPreferences } from "@/components/ui/useMotionPreferences";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  ReduceMotion,
  runOnJS,
  SlideInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  ZoomIn,
} from "react-native-reanimated";

/* -------------------------------------------------------------------------- */
/*                                   TYPES                                    */
/* -------------------------------------------------------------------------- */

export type AlertType = "success" | "error" | "warning" | "info" | "neutral";
export type ToastType = "success" | "error" | "warning" | "info" | "loading";
export type FeedbackTone = "error" | "warning" | "success" | "info";

export function InlineFeedback({
  message,
  tone = "error",
}: {
  message: string;
  tone?: FeedbackTone;
}) {
  const { theme } = useAppTheme();
  const { motionEnabled } = useMotionPreferences();
  const color =
    tone === "error"
      ? theme.error
      : tone === "warning"
        ? theme.warning
        : tone === "success"
          ? theme.success
          : theme.info;
  const icon =
    tone === "error"
      ? "alert-circle-outline"
      : tone === "warning"
        ? "warning-outline"
        : tone === "success"
          ? "checkmark-circle-outline"
          : "information-circle-outline";
  return (
    <Animated.View
      entering={
        motionEnabled
          ? FadeIn.duration(MOTION.fastMs).reduceMotion(ReduceMotion.System)
          : undefined
      }
      accessibilityRole="alert"
      style={[
        styles.inlineFeedback,
        {
          backgroundColor: tintColor(color, theme.isDark ? 0.11 : 0.07),
          borderColor: tintColor(color, theme.isDark ? 0.28 : 0.2),
        },
      ]}
    >
      <Ionicons name={icon} size={16} color={color} />
      <Text style={[styles.inlineFeedbackText, { color }]}>{message}</Text>
    </Animated.View>
  );
}

export function FieldValidationError({ message }: { message: string }) {
  return <InlineFeedback message={message} tone="error" />;
}

export function FormErrorMessage({ message }: { message: string }) {
  return <InlineFeedback message={message} tone="error" />;
}

export function ApiErrorMessage({ message }: { message: string }) {
  return <InlineFeedback message={message} tone="error" />;
}

export function NetworkErrorMessage({ message }: { message: string }) {
  return <InlineFeedback message={message} tone="warning" />;
}

export function SuccessMessage({ message }: { message: string }) {
  return <InlineFeedback message={message} tone="success" />;
}

export function WarningMessage({ message }: { message: string }) {
  return <InlineFeedback message={message} tone="warning" />;
}

function tintColor(color: string, opacity: number) {
  const match = /^#([\da-f]{6})$/i.exec(color);
  if (!match) return color;
  const value = Number.parseInt(match[1], 16);
  return `rgba(${value >> 16}, ${(value >> 8) & 255}, ${value & 255}, ${opacity})`;
}

export interface AlertOptions {
  type?: AlertType;
  title: string;
  message: string;
  confirmText?: string;
  loadingText?: string;
  cancelText?: string;
  destructive?: boolean;
  onConfirm?: () => void | boolean | string | Promise<void | boolean | string>;
  onCancel?: () => void;
}

export interface ToastOptions {
  type?: ToastType;
  message: string;
  durationMs?: number;
  position?: "top" | "bottom";
  actionLabel?: string;
  onAction?: () => void;
}

/* -------------------------------------------------------------------------- */
/*                           IMPERATIVE EVENT BUS                             */
/* -------------------------------------------------------------------------- */

type AlertListener = (opts: AlertOptions | null) => void;
type ToastListener = (opts: ToastOptions | null) => void;

let alertListener: AlertListener | null = null;
let toastListener: ToastListener | null = null;

export const AppAlert = {
  show(opts: Omit<AlertOptions, "cancelText">) {
    alertListener?.({ ...opts });
  },
  confirm(opts: AlertOptions) {
    alertListener?.({
      type: opts.type ?? "warning",
      confirmText: opts.confirmText ?? "Confirm",
      cancelText: opts.cancelText ?? "Cancel",
      ...opts,
    });
  },
  dismiss() {
    alertListener?.(null);
  },
};

export const AppToast = {
  show(opts: ToastOptions) {
    toastListener?.(opts);
  },
  success(message: string, actionLabel?: string, onAction?: () => void) {
    toastListener?.({ type: "success", message, actionLabel, onAction });
  },
  error(message: string) {
    toastListener?.({ type: "error", message });
  },
  warning(message: string) {
    toastListener?.({ type: "warning", message });
  },
  info(message: string) {
    toastListener?.({ type: "info", message });
  },
  loading(message: string) {
    toastListener?.({ type: "loading", message, durationMs: 4000 });
  },
  dismiss() {
    toastListener?.(null);
  },
};

/* -------------------------------------------------------------------------- */
/*                         REUSABLE MODAL & BOTTOM SHEET                      */
/* -------------------------------------------------------------------------- */

export function ThemedModal({
  visible,
  onClose,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { theme } = useAppTheme();
  const { motionEnabled } = useMotionPreferences();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        style={[
          styles.centerBackdrop,
          {
            backgroundColor: theme.overlay,
            paddingTop: Math.max(Spacing.lg, insets.top),
            paddingBottom: Math.max(Spacing.lg, insets.bottom),
          },
        ]}
        onPress={onClose}
      >
        <Animated.View
          entering={
            motionEnabled
              ? ZoomIn.duration(MOTION.modalEnterMs)
                  .withInitialValues({ transform: [{ scale: 0.94 }] })
                  .reduceMotion(ReduceMotion.System)
              : undefined
          }
          style={{ width: "100%", maxWidth: 380 }}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.modalBackground,
                borderColor: theme.border,
              },
              !theme.isDark && Shadows.card,
            ]}
          >
            <ScrollView
              bounces={false}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalScroll}
            >
              {children}
            </ScrollView>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

export function ThemedBottomSheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  const { theme } = useAppTheme();
  const { motionEnabled } = useMotionPreferences();
  const dragY = useSharedValue(0);

  const panGesture = Gesture.Pan()
    .activeOffsetY([8, 999])
    .onUpdate((event) => {
      if (event.translationY > 0) {
        dragY.set(event.translationY);
      }
    })
    .onEnd((event) => {
      if (event.translationY > 90 || event.velocityY > 600) {
        runOnJS(onClose)();
      } else {
        dragY.set(withSpring(0, MOTION.springs.sheet));
      }
    });

  useEffect(() => {
    if (visible) {
      dragY.set(0);
    }
  }, [dragY, visible]);

  const sheetDragStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: dragY.value }],
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        style={[styles.sheetBackdrop, { backgroundColor: theme.overlay }]}
        onPress={onClose}
      >
        <GestureDetector gesture={panGesture}>
          <Animated.View
            entering={
              motionEnabled
                ? SlideInDown.duration(MOTION.sheetEnterMs).reduceMotion(
                    ReduceMotion.System,
                  )
                : undefined
            }
            style={sheetDragStyle}
          >
            <Pressable
              onPress={(e) => e.stopPropagation()}
              style={[
                styles.sheetCard,
                {
                  backgroundColor: theme.modalBackground,
                  borderColor: theme.border,
                },
                !theme.isDark && Shadows.card,
              ]}
            >
              <View
                style={[styles.sheetHandle, { backgroundColor: theme.border }]}
              />
              {title ? (
                <Text
                  style={[styles.sheetTitle, { color: theme.textSecondary }]}
                  numberOfLines={1}
                >
                  {title}
                </Text>
              ) : null}
              {children}
            </Pressable>
          </Animated.View>
        </GestureDetector>
      </Pressable>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/*                               FEEDBACK HOST                                */
/* -------------------------------------------------------------------------- */

export function FeedbackHost() {
  const { accent, accentText, theme } = useAppTheme();
  const { motionEnabled } = useMotionPreferences();
  const insets = useSafeAreaInsets();
  const [alertState, setAlertState] = useState<AlertOptions | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [toastState, setToastState] = useState<ToastOptions | null>(null);

  useEffect(() => {
    alertListener = (opts) => {
      setConfirmError(null);
      setConfirmLoading(false);
      setAlertState(opts);
    };
    toastListener = setToastState;
    return () => {
      alertListener = null;
      toastListener = null;
    };
  }, []);

  useEffect(() => {
    if (!toastState) return;
    const timer = setTimeout(
      () => setToastState(null),
      toastState.durationMs ?? 2500,
    );
    return () => clearTimeout(timer);
  }, [toastState]);

  const getAlertMeta = (type: AlertType = "info") => {
    switch (type) {
      case "success":
        return { icon: "checkmark-circle" as const, color: theme.success };
      case "error":
        return { icon: "close-circle" as const, color: theme.error };
      case "warning":
        return { icon: "alert-circle" as const, color: theme.warning };
      case "neutral":
        return { icon: "information-circle" as const, color: theme.textSecondary };
      default:
        return { icon: "information-circle" as const, color: accent };
    }
  };

  const getToastMeta = (type: ToastType = "info") => {
    switch (type) {
      case "success":
        return { icon: "checkmark-circle" as const, color: theme.success };
      case "error":
        return { icon: "close-circle" as const, color: theme.error };
      case "warning":
        return { icon: "alert-circle" as const, color: theme.warning };
      default:
        return { icon: "sparkles" as const, color: accent };
    }
  };

  const alertMeta = getAlertMeta(alertState?.type);
  const alertIconColor =
    alertState?.destructive && alertState?.type === "warning"
      ? theme.error
      : alertMeta.color;
  const toastMeta = getToastMeta(toastState?.type);

  return (
    <>
      {/* Global Alert / Confirmation Dialog */}
      <ThemedModal
        visible={alertState !== null}
        onClose={() => {
          if (confirmLoading) return;
          setConfirmError(null);
          alertState?.onCancel?.();
          setAlertState(null);
        }}
      >
        {alertState && (
          <Animated.View
            entering={
              motionEnabled
                ? FadeIn.duration(MOTION.fastMs).reduceMotion(ReduceMotion.System)
                : undefined
            }
            style={styles.alertWrap}
          >
            <View
              style={[
                styles.alertIconBadge,
                { backgroundColor: theme.cardSecondary, borderColor: theme.border },
              ]}
            >
              <Ionicons name={alertMeta.icon} size={28} color={alertIconColor} />
            </View>

            <Text style={[styles.alertTitle, { color: theme.textPrimary }]}>
              {alertState.title}
            </Text>
            <Text style={[styles.alertMessage, { color: theme.textSecondary }]}>
              {alertState.message}
            </Text>

            {confirmLoading ? (
              <View
                style={[
                  styles.alertStatusBox,
                  {
                    backgroundColor: theme.cardSecondary,
                    borderColor: theme.border,
                  },
                ]}
              >
                <ActivityIndicator size="small" color={accent} />
                <Text
                  style={[styles.alertStatusText, { color: theme.textPrimary }]}
                >
                  {alertState.loadingText ?? "Clearing all data..."}
                </Text>
              </View>
            ) : confirmError ? (
              <View
                style={[
                  styles.alertStatusBox,
                  {
                    backgroundColor: theme.cardSecondary,
                    borderColor: theme.error,
                  },
                ]}
              >
                <Ionicons name="alert-circle" size={16} color={theme.error} />
                <Text
                  style={[styles.alertStatusText, { color: theme.error }]}
                >
                  {confirmError}
                </Text>
              </View>
            ) : null}

            <View style={styles.alertActions}>
              {alertState.cancelText ? (
                <AnimatedPressable
                  disabled={confirmLoading}
                  onPress={() => {
                    if (confirmLoading) return;
                    setConfirmError(null);
                    alertState.onCancel?.();
                    setAlertState(null);
                  }}
                  style={[
                    styles.alertBtn,
                    {
                      backgroundColor: theme.buttonSecondary,
                      borderColor: theme.border,
                      opacity: confirmLoading ? 0.5 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[styles.alertBtnText, { color: theme.textPrimary }]}
                    numberOfLines={2}
                  >
                    {alertState.cancelText}
                  </Text>
                </AnimatedPressable>
              ) : null}

              <AnimatedPressable
                disabled={confirmLoading}
                onPress={async () => {
                  if (confirmLoading) return;
                  const cb = alertState.onConfirm;
                  if (!cb) {
                    setAlertState(null);
                    return;
                  }
                  setConfirmError(null);
                  const maybePromise = cb();
                  if (
                    maybePromise &&
                    typeof (maybePromise as Promise<unknown>).then === "function"
                  ) {
                    setConfirmLoading(true);
                    try {
                      const outcome = await maybePromise;
                      if (typeof outcome === "string") {
                        setConfirmError(outcome);
                      } else if (outcome !== false) {
                        setAlertState(null);
                      }
                    } catch (err) {
                      setConfirmError(
                        err instanceof Error && err.message
                          ? err.message
                          : "Operation failed. Please try again.",
                      );
                    } finally {
                      setConfirmLoading(false);
                    }
                  } else {
                    setAlertState(null);
                  }
                }}
                style={[
                  styles.alertBtn,
                  {
                    backgroundColor: alertState.destructive
                      ? theme.error
                      : accent,
                    borderColor: alertState.destructive ? theme.error : accent,
                    opacity: confirmLoading ? 0.55 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.alertBtnText,
                    {
                      color: alertState.destructive
                        ? theme.switchThumb
                        : accentText,
                    },
                  ]}
                  numberOfLines={2}
                >
                  {alertState.confirmText ?? "OK"}
                </Text>
              </AnimatedPressable>
            </View>
          </Animated.View>
        )}
      </ThemedModal>

      {/* Global Toast / Snackbar */}
      {toastState && (
        <Animated.View
          entering={
            motionEnabled
              ? FadeInDown.duration(MOTION.normalMs).reduceMotion(
                  ReduceMotion.System,
                )
              : undefined
          }
          exiting={
            motionEnabled
              ? FadeOut.duration(MOTION.fastMs).reduceMotion(
                  ReduceMotion.System,
                )
              : undefined
          }
          pointerEvents="box-none"
          style={[
            styles.toastWrap,
            toastState.position === "top"
              ? { top: Math.max(56, insets.top + 12) }
              : { bottom: Math.max(24, insets.bottom + 16) },
          ]}
        >
          <View
            style={[
              styles.toastCard,
              {
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
              },
              !theme.isDark && Shadows.card,
            ]}
          >
            {toastState.type === "loading" ? (
              <ActivityIndicator size="small" color={accent} />
            ) : (
              <Ionicons
                name={toastMeta.icon}
                size={19}
                color={toastMeta.color}
              />
            )}
            <Text
              style={[styles.toastText, { color: theme.textPrimary }]}
              numberOfLines={2}
            >
              {toastState.message}
            </Text>
            {toastState.actionLabel ? (
              <AnimatedPressable
                onPress={() => {
                  toastState.onAction?.();
                  setToastState(null);
                }}
                hitSlop={8}
              >
                <Text style={[styles.toastAction, { color: accent }]}>
                  {toastState.actionLabel}
                </Text>
              </AnimatedPressable>
            ) : (
              <AnimatedPressable onPress={() => setToastState(null)} hitSlop={8}>
                <Ionicons name="close" size={16} color={theme.textMuted} />
              </AnimatedPressable>
            )}
          </View>
        </Animated.View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  inlineFeedback: {
    marginTop: 6,
    marginBottom: 4,
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: BorderWidth.hairline,
    borderRadius: Radius.sm,
  },
  inlineFeedbackText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 12,
    lineHeight: 17,
  },
  centerBackdrop: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
  },
  modalCard: {
    width: "100%",
    maxWidth: 380,
    maxHeight: "82%",
    borderRadius: Radius.xl,
    borderWidth: BorderWidth.hairline,
    padding: Spacing.xl,
  },
  modalScroll: {
    flexGrow: 1,
  },
  sheetBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheetCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.xl,
    paddingTop: 10,
    paddingBottom: 28,
    gap: 4,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 10,
  },
  sheetTitle: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    marginBottom: 8,
  },
  alertWrap: {
    alignItems: "center",
    gap: 10,
  },
  alertIconBadge: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  alertTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 18,
    textAlign: "center",
  },
  alertMessage: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  alertStatusBox: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    marginTop: 4,
  },
  alertStatusText: {
    flexShrink: 1,
    fontFamily: FontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
  },
  alertActions: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
    marginTop: 8,
  },
  alertBtn: {
    flex: 1,
    minHeight: ControlHeight.segment,
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  alertBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
  },
  toastWrap: {
    position: "absolute",
    left: Spacing.lg,
    right: Spacing.lg,
    alignItems: "center",
    zIndex: 200,
  },
  toastTop: {
    top: 56,
  },
  toastBottom: {
    bottom: 86,
  },
  toastCard: {
    width: "100%",
    maxWidth: 420,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  toastText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: 13,
  },
  toastAction: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
  },
});
