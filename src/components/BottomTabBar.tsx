import { AnimatedPressable } from "@/components/ui/AnimatedPressable";
import { ScreenId } from "@/constants/calc-theme";
import { FontFamily } from "@/constants/typography";
import { useAppTheme } from "@/context/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

interface Props {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
}

const TABS: {
  id: ScreenId;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    id: "Home",
    label: "Home",
    icon: "home-outline",
    activeIcon: "home",
  },
  {
    id: "History",
    label: "History",
    icon: "time-outline",
    activeIcon: "time",
  },
  {
    id: "Tools",
    label: "Tools",
    icon: "grid-outline",
    activeIcon: "grid",
  },
  {
    id: "Favorites",
    label: "Favorites",
    icon: "heart-outline",
    activeIcon: "heart",
  },
  {
    id: "Settings",
    label: "Settings",
    icon: "settings-outline",
    activeIcon: "settings",
  },
];

export function BottomTabBar({ activeScreen, onNavigate }: Props) {
  const { theme } = useAppTheme();

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: theme.tabBarBackground,
          borderTopColor: theme.borderSubtle,
        },
      ]}
    >
      {TABS.map((tab) => {
        const isActive = activeScreen === tab.id;
        return (
          <AnimatedPressable
            key={tab.id}
            onPress={() => onNavigate(tab.id)}
            style={styles.tab}
          >
            <Ionicons
              name={isActive ? tab.activeIcon : tab.icon}
              size={22}
              color={isActive ? theme.tabBarActive : theme.tabBarInactive}
            />
            <Text
              style={[
                styles.label,
                { color: isActive ? theme.tabBarActive : theme.tabBarInactive },
              ]}
            >
              {tab.label}
            </Text>
          </AnimatedPressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    borderTopWidth: 1,
    paddingTop: 10,
    paddingBottom: 14,
    paddingHorizontal: 12,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  label: {
    fontSize: 11,
    fontFamily: FontFamily.semiBold,
  },
});
