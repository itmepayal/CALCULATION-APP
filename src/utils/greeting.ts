import type { Ionicons } from "@expo/vector-icons";

export type GreetingPeriod = "morning" | "afternoon" | "evening" | "night";
export type GreetingLocale = "en" | "hi";

export interface GreetingVisualConfig {
  icon: keyof typeof Ionicons.glyphMap;
  accentDark: string;
  accentLight: string;
  softBgDark: string;
  softBgLight: string;
}

export interface GreetingInfo {
  period: GreetingPeriod;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  visual: GreetingVisualConfig;
  accessibilityLabel: string;
}

const GREETING_LABELS: Record<
  GreetingLocale,
  Record<GreetingPeriod, string>
> = {
  en: {
    morning: "Good Morning",
    afternoon: "Good Afternoon",
    evening: "Good Evening",
    night: "Good Night",
  },
  hi: {
    morning: "सुप्रभात",
    afternoon: "नमस्कार",
    evening: "शुभ संध्या",
    night: "शुभ रात्रि",
  },
};

const GREETING_SUBTITLES: Record<GreetingLocale, string> = {
  en: "Calculate • Convert • Plan",
  hi: "गणना • रूपांतरण • योजना",
};

const PERIOD_VISUALS: Record<GreetingPeriod, GreetingVisualConfig> = {
  morning: {
    icon: "sunny",
    accentDark: "#FBBF24",
    accentLight: "#D97706",
    softBgDark: "rgba(251, 191, 36, 0.14)",
    softBgLight: "rgba(217, 119, 6, 0.12)",
  },
  afternoon: {
    icon: "partly-sunny",
    accentDark: "#38BDF8",
    accentLight: "#0284C7",
    softBgDark: "rgba(56, 189, 248, 0.14)",
    softBgLight: "rgba(2, 132, 199, 0.12)",
  },
  evening: {
    icon: "sunny-outline",
    accentDark: "#FB923C",
    accentLight: "#EA580C",
    softBgDark: "rgba(251, 146, 60, 0.14)",
    softBgLight: "rgba(234, 88, 12, 0.12)",
  },
  night: {
    icon: "moon",
    accentDark: "#818CF8",
    accentLight: "#4F46E5",
    softBgDark: "rgba(129, 140, 248, 0.14)",
    softBgLight: "rgba(79, 70, 229, 0.12)",
  },
};

/**
 * Determines the greeting period from local device time:
 * - 05:00 – 11:59 -> morning
 * - 12:00 – 16:59 -> afternoon
 * - 17:00 – 20:59 -> evening
 * - 21:00 – 04:59 -> night
 */
export function getGreetingPeriod(date: Date = new Date()): GreetingPeriod {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

/**
 * Formats an optional display name into a clean first name.
 */
function formatFirstName(displayName?: string | null): string | null {
  if (!displayName) return null;
  const trimmed = displayName.trim();
  if (!trimmed) return null;
  return trimmed.split(/\s+/)[0] ?? null;
}

/**
 * Builds the complete greeting payload for the current local time.
 */
export function getGreetingInfo(
  date: Date = new Date(),
  options?: {
    displayName?: string | null;
    subtitle?: string;
    locale?: GreetingLocale;
  },
): GreetingInfo {
  const period = getGreetingPeriod(date);
  const locale = options?.locale ?? "en";
  const baseText = GREETING_LABELS[locale][period];
  const firstName = formatFirstName(options?.displayName);
  const title = firstName ? `${baseText}, ${firstName}` : baseText;
  const subtitle = options?.subtitle ?? GREETING_SUBTITLES[locale];
  const visual = PERIOD_VISUALS[period];

  return {
    period,
    title,
    subtitle,
    icon: visual.icon,
    visual,
    accessibilityLabel: `${title}. ${subtitle}`,
  };
}

/**
 * Returns milliseconds until the next greeting boundary (05:00, 12:00, 17:00, or 21:00)
 * in the device's local timezone so we can schedule a single lightweight timer.
 */
export function getMsUntilNextGreetingBoundary(date: Date = new Date()): number {
  const boundaries = [5, 12, 17, 21];
  const hour = date.getHours();
  const nextHour = boundaries.find((b) => b > hour);

  const target = new Date(date.getTime());
  if (nextHour !== undefined) {
    target.setHours(nextHour, 0, 0, 250);
  } else {
    // Next boundary is 05:00 AM tomorrow
    target.setDate(target.getDate() + 1);
    target.setHours(5, 0, 0, 250);
  }

  return Math.max(1000, target.getTime() - date.getTime());
}
