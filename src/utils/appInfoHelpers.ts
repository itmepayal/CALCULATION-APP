import { Share } from "react-native";

export interface ExpoConfigLike {
  version?: string | null;
  android?: {
    package?: string | null;
    versionCode?: number | null;
  } | null;
  ios?: {
    buildNumber?: string | null;
  } | null;
  extra?: Record<string, unknown> | null;
}

export function resolveAppVersion(config?: ExpoConfigLike | null): string {
  const raw = config?.version?.trim();
  return raw && raw.length > 0 ? raw : "1.0.0";
}

export function resolveBuildNumber(
  config: ExpoConfigLike | null | undefined,
  platformOs: string,
): string | null {
  if (!config) return null;
  if (platformOs === "android") {
    const code = config.android?.versionCode;
    return code != null ? String(code) : null;
  }
  if (platformOs === "ios") {
    const build = config.ios?.buildNumber?.trim();
    return build && build.length > 0 ? build : null;
  }
  return null;
}

export function isValidExternalHttpUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || /(?:YOUR[-_][A-Z_]+|example\.com)/i.test(trimmed)) return false;
  return /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(trimmed);
}

export function isValidSupportEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const trimmed = email.trim().toLowerCase();
  if (
    !trimmed ||
    trimmed.includes("example.com") ||
    trimmed.includes("your.email")
  ) {
    return false;
  }
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function resolvePlayStoreUrl(
  config?: ExpoConfigLike | null,
): string | null {
  const extraUrl = config?.extra?.playStoreUrl;
  if (typeof extraUrl === "string" && isValidExternalHttpUrl(extraUrl)) {
    return extraUrl.trim();
  }
  const androidPkg = config?.android?.package;
  if (
    typeof androidPkg === "string" &&
    /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/.test(
      androidPkg.trim(),
    )
  ) {
    return `https://play.google.com/store/apps/details?id=${androidPkg.trim()}`;
  }
  return null;
}

export function resolveFeedbackEndpoint(
  config?: ExpoConfigLike | null,
): string | null {
  const url = config?.extra?.feedbackUrl;
  return typeof url === "string" && isValidExternalHttpUrl(url)
    ? url.trim()
    : null;
}

export function buildShareMessage(
  appName: string,
  playStoreUrl: string | null,
): string {
  const cleanName = appName.trim() || "Calculation";
  if (playStoreUrl) {
    return `Try ${cleanName} – a simple and powerful calculator experience. Download it here: ${playStoreUrl}`;
  }
  return `Try ${cleanName} – a simple and powerful calculator experience.`;
}

export interface LinkingAdapter {
  canOpenURL(url: string): Promise<boolean>;
  openURL(url: string): Promise<unknown>;
}

export async function openExternalUrlSafely(
  url: string | null | undefined,
  linking: LinkingAdapter,
): Promise<{ opened: boolean; reason?: "invalid" | "unsupported" | "error" }> {
  if (!url || !url.trim()) {
    return { opened: false, reason: "invalid" };
  }
  const trimmed = url.trim();
  if (!/^(https?:|mailto:|market:)/i.test(trimmed)) {
    return { opened: false, reason: "invalid" };
  }
  try {
    const supported = await linking.canOpenURL(trimmed);
    if (!supported) {
      return { opened: false, reason: "unsupported" };
    }
    await linking.openURL(trimmed);
    return { opened: true };
  } catch {
    return { opened: false, reason: "error" };
  }
}

export async function invokeNativeShare(
  shareImpl: typeof Share.share,
  appName: string,
  message: string,
): Promise<"shared" | "dismissed" | "error"> {
  try {
    const result = await shareImpl(
      {
        title: `Share ${appName}`,
        message,
      },
      {
        dialogTitle: `Share ${appName}`,
      },
    );
    if (result.action === Share.sharedAction) return "shared";
    if (result.action === Share.dismissedAction) return "dismissed";
    return "shared";
  } catch {
    return "error";
  }
}
