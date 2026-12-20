import { FeedbackHost } from "@/components/ui/FeedbackHost";
import { AnimationProvider } from "@/components/ui/animation";
import { CalcThemeProvider, useAppTheme } from "@/context/ThemeContext";
import {
  Saira_300Light,
  Saira_400Regular,
  Saira_500Medium,
  Saira_600SemiBold,
  Saira_700Bold,
  useFonts,
} from "@expo-google-fonts/saira";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootLayoutContent() {
  const { isDark, theme, isThemeReady, animationsEnabled } = useAppTheme();
  const [fontsLoaded, fontError] = useFonts({
    Saira_300Light,
    Saira_400Regular,
    Saira_500Medium,
    Saira_600SemiBold,
    Saira_700Bold,
  });

  const ready = (fontsLoaded || fontError != null) && isThemeReady;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: animationsEnabled ? "default" : "none",
          contentStyle: { backgroundColor: theme.background },
        }}
      >
        <Stack.Screen name="index" />
      </Stack>
      <FeedbackHost />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AnimationProvider>
      <CalcThemeProvider>
        <RootLayoutContent />
      </CalcThemeProvider>
    </AnimationProvider>
  );
}
