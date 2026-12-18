/**
 * Centralized Saira typography tokens for CalcPro.
 * Note: In React Native, custom font families encode their own weight,
 * so do not combine `fontFamily` with synthetic `fontWeight`.
 */
export const FontFamily = {
  light: "Saira_300Light",
  regular: "Saira_400Regular",
  medium: "Saira_500Medium",
  semiBold: "Saira_600SemiBold",
  bold: "Saira_700Bold",
} as const;

export const Typography = {
  displayLarge: {
    fontFamily: FontFamily.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  displayMedium: {
    fontFamily: FontFamily.bold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.4,
  },
  headingLarge: {
    fontFamily: FontFamily.semiBold,
    fontSize: 22,
    lineHeight: 28,
  },
  headingMedium: {
    fontFamily: FontFamily.semiBold,
    fontSize: 18,
    lineHeight: 24,
  },
  headingSmall: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
    lineHeight: 21,
  },
  bodyLarge: {
    fontFamily: FontFamily.regular,
    fontSize: 16,
    lineHeight: 23,
  },
  bodyMedium: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  bodySmall: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  labelLarge: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 19,
  },
  labelMedium: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    lineHeight: 16,
  },
  labelSmall: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.4,
  },
  calcResult: {
    fontFamily: FontFamily.light,
    fontSize: 48,
    fontVariant: ["tabular-nums" as const],
    letterSpacing: -0.5,
  },
  calcExpression: {
    fontFamily: FontFamily.regular,
    fontSize: 18,
  },
  financialAmount: {
    fontFamily: FontFamily.bold,
    fontSize: 30,
    fontVariant: ["tabular-nums" as const],
    letterSpacing: -0.4,
  },
  buttonText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
  },
  numberKey: {
    fontFamily: FontFamily.medium,
  },
  operatorKey: {
    fontFamily: FontFamily.medium,
  },
  heading: {
    fontFamily: FontFamily.semiBold,
  },
  title: {
    fontFamily: FontFamily.bold,
  },
  settingLabel: {
    fontFamily: FontFamily.medium,
  },
  body: {
    fontFamily: FontFamily.regular,
  },
  action: {
    fontFamily: FontFamily.semiBold,
  },
} as const;
