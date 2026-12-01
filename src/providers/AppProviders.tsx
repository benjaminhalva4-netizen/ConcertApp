import { useEffect, type ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ApiError } from "@/lib/api";
import { setupOnlineManager } from "@/hooks/useNetwork";
import { syncReminders } from "@/lib/notifications";
import { formatEventDate } from "@/lib/format";
import { AuthProvider } from "./AuthProvider";
import { FavoritesProvider, useFavorites } from "./FavoritesProvider";
import { PreferencesProvider, usePrefs } from "./PreferencesProvider";

setupOnlineManager();

const DAY = 24 * 60 * 60 * 1000;
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60_000,
      gcTime: DAY,
      refetchOnWindowFocus: false,
      retry: (count, err) => !(err instanceof ApiError && ["not_configured", "bad_request", "not_found"].includes(err.code)) && count < 2,
    },
  },
});
const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: "rq-cache:v1" });

/** Keeps local "evening before the show" reminders in line with the favourite concerts. */
function ReminderSync() {
  const { events, ready } = useFavorites();
  const { prefs, t, lang } = usePrefs();
  useEffect(() => {
    if (!ready) return;
    syncReminders(Object.values(events), prefs.notifyReminders, (e) => ({
      title: t("notif.reminderTitle", { name: e.artistName }),
      body: t("notif.reminderBody", { when: formatEventDate(e.localDate, lang, { weekday: "long", day: "numeric", month: "long" }), venue: e.venue.name }),
    })).catch((err) => console.warn("reminder sync", err));
  }, [events, ready, prefs.notifyReminders, t, lang]);
  return null;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <SafeAreaProvider>
      <PersistQueryClientProvider client={queryClient} persistOptions={{ persister, maxAge: DAY, buster: "1" }}>
        <AuthProvider>
          <PreferencesProvider>
            <FavoritesProvider>
              <ReminderSync />
              {children}
            </FavoritesProvider>
          </PreferencesProvider>
        </AuthProvider>
      </PersistQueryClientProvider>
    </SafeAreaProvider>
  );
}
