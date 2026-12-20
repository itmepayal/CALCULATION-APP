import { ScreenHeader } from "@/components/ui/CalcUI";
import { AnimatedPressable as Pressable } from "@/components/ui/AnimatedPressable";
import { AppAlert, AppToast } from "@/components/ui/FeedbackHost";
import {
  BorderWidth,
  ControlHeight,
  Radius,
  ScreenId,
  Spacing,
} from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import {
  APP_NAME,
  POLICY_LAST_UPDATED,
  PRIVACY_POLICY_URL,
  SUPPORT_EMAIL,
} from "@/constants/appInfo";
import {
  buildShareMessage,
  invokeNativeShare,
  isValidExternalHttpUrl,
  isValidSupportEmail,
  openExternalUrlSafely,
  resolveAppVersion,
  resolveBuildNumber,
  resolveFeedbackEndpoint,
  resolvePlayStoreUrl,
} from "@/utils/appInfoHelpers";
import { useAppTheme } from "@/context/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import * as Linking from "expo-linking";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

const APP_VERSION = resolveAppVersion(Constants.expoConfig);

const BUILD_NUMBER: string | null = resolveBuildNumber(
  Constants.expoConfig,
  Platform.OS,
);

const PLAY_STORE_URL: string | null = resolvePlayStoreUrl(Constants.expoConfig);

const FEEDBACK_ENDPOINT: string | null = resolveFeedbackEndpoint(
  Constants.expoConfig,
);

function CalcProLogo({ size = 64 }: { size?: number }) {
  const { accent, accentText, accentConfig, theme } = useAppTheme();
  const radius = Math.round(size * 0.26);
  const pad = Math.round(size * 0.14);
  const gap = Math.max(4, Math.round(size * 0.07));
  const symSize = Math.round(size * 0.22);

  return (
    <View
      style={[
        styles.logoShell,
        {
          width: size,
          height: size,
          borderRadius: radius,
          padding: pad,
          backgroundColor: theme.heroIconBg,
          borderColor: accentConfig.softBorder,
        },
      ]}
    >
      <View style={[styles.logoGrid, { gap }]}>
        <View style={[styles.logoCell, { backgroundColor: theme.heroCellBg }]}>
          <Text
            style={[
              styles.logoSym,
              { fontSize: symSize, color: theme.textPrimary },
            ]}
          >
            +
          </Text>
        </View>
        <View style={[styles.logoCell, { backgroundColor: theme.heroCellBg }]}>
          <Text
            style={[
              styles.logoSym,
              { fontSize: symSize, color: theme.textPrimary },
            ]}
          >
            −
          </Text>
        </View>
        <View style={[styles.logoCell, { backgroundColor: theme.heroCellBg }]}>
          <Text
            style={[
              styles.logoSym,
              { fontSize: symSize, color: theme.textPrimary },
            ]}
          >
            ×
          </Text>
        </View>
        <View style={[styles.logoCell, { backgroundColor: accent }]}>
          <Text
            style={[styles.logoSym, { fontSize: symSize, color: accentText }]}
          >
            =
          </Text>
        </View>
      </View>
    </View>
  );
}

function FlatButton({
  title,
  onPress,
  icon,
  variant = "primary",
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  variant?: "primary" | "outlined";
  disabled?: boolean;
}) {
  const { accent, accentText, theme } = useAppTheme();
  const isPrimary = variant === "primary";

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.flatBtn,
        {
          backgroundColor: disabled
            ? theme.disabled
            : isPrimary
              ? accent
              : theme.card,
          borderColor: disabled
            ? theme.border
            : isPrimary
              ? accent
              : theme.border,
          opacity: pressed && !disabled ? 0.85 : 1,
        },
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={18}
          color={
            disabled
              ? theme.disabledText
              : isPrimary
                ? accentText
                : theme.textPrimary
          }
        />
      ) : null}
      <Text
        style={[
          styles.flatBtnText,
          {
            color: disabled
              ? theme.disabledText
              : isPrimary
                ? accentText
                : theme.textPrimary,
          },
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

/* -------------------------------------------------------------------------- */
/*                              1. ABOUT APP                                  */
/* -------------------------------------------------------------------------- */

const APP_FEATURES: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
}[] = [
  {
    icon: "calculator-outline",
    title: "Standard & Scientific Calculator",
    description:
      "Perform everyday arithmetic along with trigonometric, logarithmic, and power calculations.",
  },
  {
    icon: "analytics-outline",
    title: "Function Graphing",
    description:
      "Plot mathematical expressions on an interactive coordinate grid.",
  },
  {
    icon: "swap-horizontal-outline",
    title: "Unit & Currency Converters",
    description:
      "Convert common units of measurement and currency values in one place.",
  },
  {
    icon: "wallet-outline",
    title: "Finance & Health Tools",
    description:
      "Includes Loan EMI, Percentage, Tip, BMI, and Age calculators.",
  },
  {
    icon: "time-outline",
    title: "Calculation History & Favorites",
    description:
      "Review saved calculations, star favorites, and reload expressions.",
  },
  {
    icon: "color-palette-outline",
    title: "Theme Customization",
    description:
      "Switch between Dark and Light modes, accent palettes, and font sizes.",
  },
];

export function AboutAppScreen({
  onNavigate,
}: {
  onNavigate: (s: ScreenId) => void;
}) {
  const { accent, accentConfig, theme, fontScale } = useAppTheme();
  const supportEmailValid = isValidSupportEmail(SUPPORT_EMAIL);

  const infoRows: { label: string; value: string }[] = [
    { label: "App Version", value: `v${APP_VERSION}` },
    ...(BUILD_NUMBER ? [{ label: "Build Number", value: BUILD_NUMBER }] : []),
    {
      label: "Acknowledgements",
      value: "Expo, React Native, Ionicons, Saira Font",
    },
  ];

  const openPrivacyPolicy = async () => {
    if (!isValidExternalHttpUrl(PRIVACY_POLICY_URL)) {
      onNavigate("PrivacyPolicy");
      return;
    }
    const outcome = await openExternalUrlSafely(PRIVACY_POLICY_URL, Linking);
    if (!outcome.opened) {
      onNavigate("PrivacyPolicy");
    }
  };

  return (
    <View style={styles.flex1}>
      <ScrollView
        style={styles.flex1}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="About Calculation"
          onBack={() => onNavigate("Settings")}
        />

        {/* App Identity Card */}
        <View
          style={[
            styles.card,
            styles.identityCard,
            {
              backgroundColor: theme.card,
              borderColor: accentConfig.softBorder,
            },
          ]}
        >
          <CalcProLogo size={68} />
          <View style={styles.identityMeta}>
            <View style={styles.identityTitleRow}>
              <Text style={[styles.appName, { color: theme.textPrimary }]}>
                {APP_NAME}
              </Text>
              <View
                style={[
                  styles.versionBadge,
                  {
                    backgroundColor: accentConfig.softBg,
                    borderColor: accentConfig.softBorder,
                  },
                ]}
              >
                <Text style={[styles.versionBadgeText, { color: accent }]}>
                  v{APP_VERSION}
                  {BUILD_NUMBER ? ` (${BUILD_NUMBER})` : ""}
                </Text>
              </View>
            </View>
            <Text style={[styles.appTagline, { color: theme.textSecondary }]}>
              A clean, fast calculator and everyday utility toolkit built for
              accurate calculations and conversions.
            </Text>
          </View>
        </View>

        {/* Features Section */}
        <Text style={[styles.sectionHeading, { color: theme.textSecondary }]}>
          Features
        </Text>
        <View style={styles.featureList}>
          {APP_FEATURES.map((feat) => (
            <View
              key={feat.title}
              style={[
                styles.card,
                styles.featureCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}
            >
              <View
                style={[
                  styles.featureIconBox,
                  {
                    backgroundColor: accentConfig.softBg,
                    borderColor: accentConfig.softBorder,
                  },
                ]}
              >
                <Ionicons name={feat.icon} size={20} color={accent} />
              </View>
              <View style={styles.featureBody}>
                <Text
                  style={[styles.featureTitle, { color: theme.textPrimary }]}
                >
                  {feat.title}
                </Text>
                <Text
                  style={[styles.featureDesc, { color: theme.textSecondary }]}
                >
                  {feat.description}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Additional Information */}
        <Text style={[styles.sectionHeading, { color: theme.textSecondary }]}>
          Additional Information
        </Text>
        <View
          style={[
            styles.card,
            styles.infoGroupCard,
            {
              backgroundColor: theme.card,
              borderColor: theme.border,
            },
          ]}
        >
          {infoRows.map((row, idx) => (
            <View
              key={row.label}
              style={[
                styles.infoRow,
                idx < infoRows.length - 1 && {
                  borderBottomWidth: BorderWidth.hairline,
                  borderBottomColor: theme.borderSubtle,
                },
              ]}
            >
              <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>
                {row.label}
              </Text>
              <Text
                style={[styles.infoValue, { color: theme.textPrimary }]}
                numberOfLines={2}
              >
                {row.value}
              </Text>
            </View>
          ))}
          {supportEmailValid ? (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`Email support at ${SUPPORT_EMAIL}`}
              onPress={() => {
                void openExternalUrlSafely(
                  `mailto:${SUPPORT_EMAIL}`,
                  Linking,
                ).then((res) => {
                  if (!res.opened) {
                    AppToast.error("Could not open your email app.");
                  }
                });
              }}
              style={[
                styles.infoRow,
                { borderBottomWidth: BorderWidth.hairline, borderBottomColor: theme.borderSubtle },
              ]}
            >
              <Text style={[styles.infoLabel, { color: theme.textSecondary, fontSize: Math.round(13 * fontScale) }]}>
                Support Email
              </Text>
              <Text style={[styles.infoValue, { color: accent, fontSize: Math.round(13 * fontScale) }]} numberOfLines={2}>
                {SUPPORT_EMAIL}
              </Text>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Open Privacy Policy"
            onPress={() => void openPrivacyPolicy()}
            style={styles.infoRow}
          >
            <Text style={[styles.infoLabel, { color: theme.textSecondary, fontSize: Math.round(13 * fontScale) }]}>
              Privacy Policy
            </Text>
            <Text style={[styles.infoValue, { color: accent, fontSize: Math.round(13 * fontScale) }]}>
              Open policy
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                              2. SHARE APP                                  */
/* -------------------------------------------------------------------------- */

export function ShareAppScreen({
  onNavigate,
}: {
  onNavigate: (s: ScreenId) => void;
}) {
  const { accent, accentConfig, theme } = useAppTheme();
  const [sharing, setSharing] = useState(false);

  const shareMessage = buildShareMessage(APP_NAME, PLAY_STORE_URL);

  const handleShare = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      const outcome = await invokeNativeShare(Share.share, APP_NAME, shareMessage);
      if (outcome === "shared") {
        AppToast.success(`Thanks for sharing ${APP_NAME}`);
      } else if (outcome === "dismissed") {
        AppToast.info("Share cancelled");
      } else {
        AppToast.error("Unable to open the share sheet on this device");
      }
    } finally {
      setSharing(false);
    }
  };

  return (
    <View style={styles.flex1}>
      <ScrollView
        style={styles.flex1}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="Share Calculation"
          onBack={() => onNavigate("Settings")}
        />

        {/* Hero Section */}
        <View style={styles.heroBlock}>
          <CalcProLogo size={76} />
          <Text style={[styles.heroHeading, { color: theme.textPrimary }]}>
            Share Calculation
          </Text>
          <Text style={[styles.heroSubtitle, { color: theme.textSecondary }]}>
            Share a smarter calculation experience with your friends.
          </Text>
        </View>

        {/* Share Card */}
        <View
          style={[
            styles.card,
            styles.shareCard,
            {
              backgroundColor: theme.card,
              borderColor: accentConfig.softBorder,
            },
          ]}
        >
          <View
            style={[
              styles.shareIconCircle,
              {
                backgroundColor: accentConfig.softBg,
                borderColor: accentConfig.softBorder,
              },
            ]}
          >
            <Ionicons name="share-social-outline" size={26} color={accent} />
          </View>

          <Text style={[styles.shareCardTitle, { color: theme.textPrimary }]}>
            Invite Friends to Calculation
          </Text>
          <Text style={[styles.shareCardDesc, { color: theme.textSecondary }]}>
            Send a quick recommendation using your device&apos;s native share sheet.
          </Text>

          <View
            style={[
              styles.messagePreviewBox,
              {
                backgroundColor: theme.surface,
                borderColor: theme.borderSubtle,
              },
            ]}
          >
            <Text
              style={[styles.messagePreviewLabel, { color: theme.textMuted }]}
            >
              MESSAGE PREVIEW
            </Text>
            <Text
              style={[styles.messagePreviewText, { color: theme.textPrimary }]}
            >
              {shareMessage}
            </Text>
          </View>

          <FlatButton
            title={sharing ? "Opening Share Sheet..." : "Share App"}
            icon="share-social-outline"
            onPress={handleShare}
            disabled={sharing}
          />
        </View>
      </ScrollView>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                               3. RATE US                                   */
/* -------------------------------------------------------------------------- */

const RATING_LABELS = [
  "Tap a star to rate",
  "Needs work",
  "Fair",
  "Good",
  "Very good",
  "Excellent",
] as const;

const FEEDBACK_MAX_LENGTH = 500;

export function RateUsScreen({
  onNavigate,
}: {
  onNavigate: (s: ScreenId) => void;
}) {
  const { accent, accentConfig, theme } = useAppTheme();
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmitFeedback = async () => {
    if (rating === 0) {
      AppToast.warning("Please select a star rating first");
      return;
    }

    if (!FEEDBACK_ENDPOINT) {
      AppAlert.show({
        type: "info",
        title: "Feedback Endpoint Not Configured",
        message:
          "No feedback server or email destination is configured in this build yet. Your rating was not sent.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(FEEDBACK_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          feedback: feedback.trim(),
          appVersion: APP_VERSION,
        }),
      });
      if (!response.ok) {
        throw new Error("Request failed");
      }
      AppToast.success("Thank you for your feedback");
      setFeedback("");
      setRating(0);
    } catch {
      AppToast.error("Failed to send feedback. Please try again later.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRateOnPlayStore = async () => {
    if (!PLAY_STORE_URL) {
      AppAlert.show({
        type: "info",
        title: "Play Store Link Unavailable",
        message:
          "A Google Play Store package ID or URL is not configured in this build yet.",
      });
      return;
    }

    const outcome = await openExternalUrlSafely(PLAY_STORE_URL, Linking);
    if (!outcome.opened) {
      AppToast.error(
        outcome.reason === "unsupported"
          ? "Unable to open the Play Store on this device"
          : "Could not open Play Store",
      );
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex1}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        style={styles.flex1}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader
          title="Rate Calculation"
          onBack={() => onNavigate("Settings")}
        />

        {/* Hero Section */}
        <View style={styles.heroBlock}>
          <CalcProLogo size={72} />
          <Text style={[styles.heroHeading, { color: theme.textPrimary }]}>
            Enjoying Calculation?
          </Text>
          <Text style={[styles.heroSubtitle, { color: theme.textSecondary }]}>
            Your feedback helps us improve.
          </Text>
        </View>

        {/* Rating Card */}
        <View
          style={[
            styles.card,
            styles.rateCard,
            {
              backgroundColor: theme.card,
              borderColor: rating > 0 ? accentConfig.softBorder : theme.border,
            },
          ]}
        >
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((star) => {
              const active = star <= rating;
              return (
                <Pressable
                  key={star}
                  onPress={() => setRating(star)}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={`Rate ${star} ${star === 1 ? "star" : "stars"}`}
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => [
                    styles.starBtn,
                    {
                      backgroundColor: active
                        ? accentConfig.softBg
                        : theme.surface,
                      borderColor: active
                        ? accentConfig.softBorder
                        : theme.borderSubtle,
                      transform: [{ scale: pressed ? 0.94 : 1 }],
                    },
                  ]}
                >
                  <Ionicons
                    name={active ? "star" : "star-outline"}
                    size={28}
                    color={active ? accent : theme.textMuted}
                  />
                </Pressable>
              );
            })}
          </View>
          <Text
            style={[
              styles.ratingCaption,
              { color: rating > 0 ? accent : theme.textSecondary },
            ]}
          >
            {RATING_LABELS[rating]}
            {rating > 0 ? ` (${rating}/5)` : ""}
          </Text>
        </View>

        {/* Feedback Section */}
        <View style={styles.feedbackSection}>
          <View style={styles.feedbackHeaderRow}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              Feedback (Optional)
            </Text>
            <Text style={[styles.charCounter, { color: theme.textMuted }]}>
              {feedback.length}/{FEEDBACK_MAX_LENGTH}
            </Text>
          </View>
          <View
            style={[
              styles.textAreaContainer,
              {
                backgroundColor: theme.inputBackground,
                borderColor: theme.inputBorder,
              },
            ]}
          >
            <TextInput
              value={feedback}
              onChangeText={(text) =>
                setFeedback(text.slice(0, FEEDBACK_MAX_LENGTH))
              }
              placeholder="Share what you like or what could be better..."
              placeholderTextColor={theme.textMuted}
              multiline
              maxLength={FEEDBACK_MAX_LENGTH}
              textAlignVertical="top"
              style={[styles.textArea, { color: theme.textPrimary }]}
            />
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actionsCol}>
          <FlatButton
            title={submitting ? "Submitting..." : "Submit Feedback"}
            icon="send-outline"
            onPress={handleSubmitFeedback}
            disabled={submitting}
          />
          <FlatButton
            title={
              PLAY_STORE_URL
                ? "Rate on Play Store"
                : "Play Store Listing Unavailable"
            }
            icon="logo-google-playstore"
            variant="outlined"
            onPress={handleRateOnPlayStore}
            disabled={!PLAY_STORE_URL}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                            4. PRIVACY POLICY                               */
/* -------------------------------------------------------------------------- */

const PRIVACY_SECTIONS: { title: string; body: string }[] = [
  {
    title: "1. Overview",
    body: `${APP_NAME} does not require an account. The app contains no advertising or analytics SDK. Its currency converter contacts the Frankfurter API for exchange-rate data; this network request may be visible to the service and infrastructure that carry it.`,
  },
  {
    title: "2. Data stored on your device",
    body: `${APP_NAME} stores calculation history, favorite tools, graph history, unit-converter preferences, currency history and preferences, cached exchange rates, and app settings locally on your device using AsyncStorage. The app has no configured backend; currency requests are sent to Frankfurter as described below.`,
  },
  {
    title: "3. Network usage",
    body: "The currency converter requests exchange rates and currency names from the public Frankfurter API. The app request does not include the amount being converted, account details, or a device identifier. Frankfurter currently says it does not collect or log personal data, IP addresses, or request URLs, and describes aggregate traffic statistics; check its current privacy information for details. Cached exchange rates are used when you are offline. Feedback submission is not enabled in this build because no feedback destination is configured.",
  },
  {
    title: "4. Permissions",
    body: "The app configuration requests audio settings access and haptic feedback can vibrate your device. The generated Android manifest also contains network access and dependency-added storage and overlay entries; the production release manifest must be checked to confirm which permissions remain. The app does not request location, camera, microphone, contacts, or photo access in the inspected configuration.",
  },
  {
    title: "5. Data deletion",
    body: "You can clear calculation history from the History tab. Use Clear All App Data in Settings to remove saved calculations, favorites, tool data, cached rates, and app preferences from this device.",
  },
  {
    title: "6. Children",
    body: `${APP_NAME} is not directed at children and does not knowingly collect data from anyone, including children.`,
  },
  {
    title: "7. Changes to this policy",
    body: "We may update this policy when the app or its data practices change. The latest policy and its update date will be available in the app and at the hosted policy URL.",
  },
  {
    title: "8. Contact",
    body: "For privacy questions, contact us at:",
  },
];

export function PrivacyPolicyScreen({
  onNavigate,
}: {
  onNavigate: (s: ScreenId) => void;
}) {
  const { accent, accentConfig, theme } = useAppTheme();
  return (
    <View style={styles.flex1}>
      <ScrollView
        style={styles.flex1}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="Privacy Policy"
          onBack={() => onNavigate("Settings")}
        />

        {/* Intro Card */}
        <View
          style={[
            styles.card,
            styles.privacyIntroCard,
            {
              backgroundColor: theme.card,
              borderColor: accentConfig.softBorder,
            },
          ]}
        >
          <View
            style={[
              styles.privacyIconBox,
              {
                backgroundColor: accentConfig.softBg,
                borderColor: accentConfig.softBorder,
              },
            ]}
          >
            <Ionicons
              name="shield-checkmark-outline"
              size={24}
              color={accent}
            />
          </View>
          <Text style={[styles.privacyHeading, { color: theme.textPrimary }]}>
            Your Privacy Matters
          </Text>
          <Text style={[styles.privacySubtext, { color: theme.textSecondary }]}>
            This policy explains what is stored on your device and what network
            requests the app makes.
          </Text>
          <Text style={[styles.lastUpdatedText, { color: theme.textMuted }]}>Last updated: {POLICY_LAST_UPDATED}</Text>
        </View>

        {/* Policy Sections */}
        <View
          style={[
            styles.card,
            styles.policyCard,
            {
              backgroundColor: theme.card,
              borderColor: theme.border,
            },
          ]}
        >
          {PRIVACY_SECTIONS.map((section, idx) => (
            <View
              key={section.title}
              style={[
                styles.policySection,
                idx < PRIVACY_SECTIONS.length - 1 && {
                  borderBottomWidth: BorderWidth.hairline,
                  borderBottomColor: theme.borderSubtle,
                },
              ]}
            >
              <Text style={[styles.policyTitle, { color: theme.textPrimary }]}>
                {section.title}
              </Text>
              <Text style={[styles.policyBody, { color: theme.textSecondary }]}> 
                {section.body}
              </Text>
              {section.title === "8. Contact" && (
                <>
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel={`Email ${SUPPORT_EMAIL}`}
                    onPress={() => {
                      void Linking.openURL(`mailto:${SUPPORT_EMAIL}`).catch(() => {
                        AppToast.error("Could not open your email app.");
                      });
                    }}
                  >
                    <Text style={[styles.policyBody, { color: accent }]}>
                      {SUPPORT_EMAIL}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel="View official Privacy Policy online"
                    onPress={() => {
                      void Linking.openURL(PRIVACY_POLICY_URL).catch(() => {
                        AppToast.error("Could not open the Privacy Policy.");
                      });
                    }}
                  >
                    <Text style={[styles.policyBody, { color: accent }]}>
                      View official Privacy Policy online
                    </Text>
                  </Pressable>
                </>
              )}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  STYLES                                    */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: 14,
  },
  card: {
    width: "100%",
    borderRadius: Radius.lg,
    borderWidth: BorderWidth.hairline,
  },
  logoShell: {
    borderWidth: BorderWidth.hairline,
  },
  logoGrid: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
  },
  logoCell: {
    width: "44%",
    height: "44%",
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  logoSym: {
    fontFamily: FontFamily.bold,
    includeFontPadding: false,
  },
  flatBtn: {
    width: "100%",
    minHeight: ControlHeight.button,
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
  },
  flatBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
  },

  /* About App */
  identityCard: {
    padding: Spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  identityMeta: {
    flex: 1,
    gap: 6,
  },
  identityTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  appName: {
    fontFamily: FontFamily.bold,
    fontSize: 20,
  },
  versionBadge: {
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  versionBadgeText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
  },
  appTagline: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  sectionHeading: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    marginTop: 2,
    marginLeft: 2,
  },
  featureList: {
    gap: 10,
  },
  featureCard: {
    padding: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  featureIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  featureBody: {
    flex: 1,
    gap: 2,
  },
  featureTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
  },
  featureDesc: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
  },
  infoGroupCard: {
    paddingHorizontal: Spacing.lg,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 14,
  },
  infoLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
  },
  infoValue: {
    flex: 1,
    textAlign: "right",
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
  },

  /* Hero (Share & Rate) */
  heroBlock: {
    alignItems: "center",
    paddingVertical: Spacing.sm,
    gap: 10,
  },
  heroHeading: {
    fontFamily: FontFamily.bold,
    fontSize: 22,
    textAlign: "center",
  },
  heroSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    paddingHorizontal: Spacing.md,
  },

  /* Share App */
  shareCard: {
    padding: Spacing.xl,
    alignItems: "center",
    gap: 14,
  },
  shareIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  shareCardTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 17,
    textAlign: "center",
  },
  shareCardDesc: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  messagePreviewBox: {
    width: "100%",
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    padding: 14,
    gap: 4,
  },
  messagePreviewLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
    letterSpacing: 0.6,
  },
  messagePreviewText: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
  },

  /* Rate Us */
  rateCard: {
    padding: Spacing.lg,
    alignItems: "center",
    gap: 12,
  },
  starsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    width: "100%",
  },
  starBtn: {
    flex: 1,
    maxWidth: 52,
    height: 48,
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  ratingCaption: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
  },
  feedbackSection: {
    gap: 8,
  },
  feedbackHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  fieldLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
  },
  charCounter: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
  },
  textAreaContainer: {
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 116,
  },
  textArea: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    minHeight: 92,
  },
  actionsCol: {
    gap: 10,
    marginTop: 4,
  },

  /* Privacy Policy */
  privacyIntroCard: {
    padding: Spacing.lg,
    alignItems: "flex-start",
    gap: 10,
  },
  privacyIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: BorderWidth.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  privacyHeading: {
    fontFamily: FontFamily.bold,
    fontSize: 18,
  },
  privacySubtext: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 20,
  },
  lastUpdatedText: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
  },
  policyCard: {
    paddingHorizontal: Spacing.lg,
  },
  policySection: {
    paddingVertical: 16,
    gap: 6,
  },
  policyTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
  },
  policyBody: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 21,
  },
});
