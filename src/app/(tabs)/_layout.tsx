import { bodyFonts, headingFont } from '@/theme/typography';
//src/app/(tabs)/_layout.tsx
import { ThemeToggle } from "@/components/ThemeToggle/ThemeToggle";
import { useTheme } from "@/theme/ThemeContext";
import { TabIcon } from "@/components/TabIcon/TabIcon";
import { Tabs } from "expo-router";

export default function TabsLayout() {
  const colors = useTheme();
  // RN 0.88: color из tabBarIcon типизирован как ColorValue (может быть number), Ionicons ждёт строку
  const iconColor = (focused: boolean) =>
    focused ? colors.accent : colors.textSecondary;

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { fontFamily: headingFont, fontWeight: "normal", fontSize: 17 },
        headerTintColor: colors.textPrimary,
        headerShadowVisible: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        tabBarLabelStyle: { fontFamily: bodyFonts.medium, fontSize: 10 },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textSecondary,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Тренировка",
          tabBarAccessibilityLabel: "Тренировка",
          headerRight: () => <ThemeToggle />,
          tabBarIcon: ({ focused }) => (
            <TabIcon name="barbell-outline" focused={focused} color={iconColor(focused)} accent={colors.accent} />
          ),
        }}
      />
      <Tabs.Screen
        name="exercises"
        options={{
          title: "Упражнения",
          tabBarAccessibilityLabel: "Упражнения",
          headerRight: () => <ThemeToggle />,
          tabBarIcon: ({ focused }) => (
            <TabIcon name="list-outline" focused={focused} color={iconColor(focused)} accent={colors.accent} />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: "История",
          tabBarAccessibilityLabel: "История",
          headerRight: () => <ThemeToggle />,
          tabBarIcon: ({ focused }) => (
            <TabIcon name="time-outline" focused={focused} color={iconColor(focused)} accent={colors.accent} />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: "Статистика",
          tabBarAccessibilityLabel: "Статистика",
          headerRight: () => <ThemeToggle />,
          tabBarIcon: ({ focused }) => (
            <TabIcon name="stats-chart-outline" focused={focused} color={iconColor(focused)} accent={colors.accent} />
          ),
        }}
      />
      <Tabs.Screen name="presets" options={{ title: "Пресеты", tabBarAccessibilityLabel: "Пресеты", headerRight: () => <ThemeToggle />,
        tabBarIcon: ({ focused }) => <TabIcon name="albums-outline" focused={focused} color={iconColor(focused)} accent={colors.accent} /> }} />

    </Tabs>
  );
}
