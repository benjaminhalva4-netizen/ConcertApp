import { useEffect } from "react";
import { Platform, View } from "react-native";
import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import * as Notifications from "expo-notifications";
import { useFonts } from "expo-font";
import { Sora_600SemiBold, Sora_700Bold } from "@expo-google-fonts/sora";
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from "@expo-google-fonts/inter";
import { AppProviders } from "@/providers/AppProviders";
import { usePrefs } from "@/providers/PreferencesProvider";
import { OfflineBanner } from "@/components/ui/states";
import { colors } from "@/theme";

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function Shell() {
  const { ready } = usePrefs();
  const [fontsLoadedRaw, fontError] = useFonts({ Sora_600SemiBold, Sora_700Bold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold });
  // If a font fails to load, still show the app (with system fonts) instead of a blank screen.
  const fontsLoaded = fontsLoadedRaw || Boolean(fontError);

  useEffect(() => {
    if (ready && fontsLoaded) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready, fontsLoaded]);

  // Tapping a notification opens the concert it is about.
  useEffect(() => {
    if (Platform.OS === "web") return;
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const id = (r.notification.request.content.data as { eventId?: string } | undefined)?.eventId;
      if (id) router.push({ pathname: "/event/[id]", params: { id } });
    });
    return () => sub.remove();
  }, []);

  if (!ready || !fontsLoaded) return null;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: "fade" }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="search" options={{ animation: "slide_from_bottom" }} />
        <Stack.Screen name="auth" options={{ presentation: "modal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="event/[id]" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="artist/[id]" options={{ animation: "slide_from_right" }} />
      </Stack>
      <OfflineBanner />
    </View>
  );
}

export default function RootLayout() {
  return (
    <AppProviders>
      <Shell />
    </AppProviders>
  );
}
