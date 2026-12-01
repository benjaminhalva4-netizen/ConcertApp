import { Pressable, View } from "react-native";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { AppText } from "@/components/ui/AppText";
import { useAccent, useT } from "@/providers/PreferencesProvider";
import { colors, TAB_BAR_HEIGHT } from "@/theme";
import { withAlpha } from "@/lib/color";
import type { IconName } from "@/constants/genres";

interface TabBarProps {
  state: { index: number; routes: { key: string; name: string }[] };
  descriptors: Record<string, { options: { title?: string } }>;
  navigation: {
    emit: (e: { type: "tabPress"; target: string; canPreventDefault: true }) => { defaultPrevented: boolean };
    navigate: (name: string) => void;
  };
}

const ICONS: Record<string, [IconName, IconName]> = {
  index: ["compass-outline", "compass"],
  explore: ["earth-outline", "earth"],
  favorites: ["heart-outline", "heart"],
  news: ["newspaper-outline", "newspaper"],
  profile: ["person-outline", "person"],
};

function GlassTabBar({ state, descriptors, navigation }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const accent = useAccent();
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 14, right: 14, bottom: insets.bottom + 10, alignItems: "center" }}>
      <GlassCard padded={false} radius={34} intensity={55} style={{ width: "100%", maxWidth: 560, shadowColor: accent.a, shadowOpacity: 0.35, shadowRadius: 24, shadowOffset: { width: 0, height: 8 }, elevation: 10 }}>
        <View style={{ height: TAB_BAR_HEIGHT - 8, flexDirection: "row", alignItems: "center", paddingHorizontal: 6 }} accessibilityRole="tablist">
          {state.routes.map((route, i) => {
            const focused = state.index === i;
            const label = descriptors[route.key]?.options.title ?? route.name;
            const [off, on] = ICONS[route.name] ?? ["ellipse-outline", "ellipse"];
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected: focused }}
                onPress={() => {
                  const e = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                  if (!focused && !e.defaultPrevented) {
                    Haptics.selectionAsync().catch(() => undefined);
                    navigation.navigate(route.name);
                  }
                }}
                style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 3, height: "100%" }}
              >
                <View style={{ paddingHorizontal: 16, paddingVertical: 6, borderRadius: 18, backgroundColor: focused ? withAlpha(accent.a, 0.28) : "transparent", borderWidth: focused ? 1 : 0, borderColor: withAlpha(accent.c, 0.5) }}>
                  <Ionicons name={focused ? on : off} size={22} color={focused ? accent.c : colors.textDim} />
                </View>
                <AppText variant="caption" color={focused ? colors.text : colors.textFaint} style={{ fontSize: 10.5 }} numberOfLines={1}>{label}</AppText>
              </Pressable>
            );
          })}
        </View>
      </GlassCard>
    </View>
  );
}

export default function TabsLayout() {
  const t = useT();
  return (
    <Tabs tabBar={(p) => <GlassTabBar {...(p as unknown as TabBarProps)} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: t("tab.discover") }} />
      <Tabs.Screen name="explore" options={{ title: t("tab.explore") }} />
      <Tabs.Screen name="favorites" options={{ title: t("tab.favorites") }} />
      <Tabs.Screen name="news" options={{ title: t("tab.news") }} />
      <Tabs.Screen name="profile" options={{ title: t("tab.profile") }} />
    </Tabs>
  );
}
