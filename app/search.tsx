import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Keyboard, Pressable, ScrollView, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen, useStackPadding } from "@/components/ui/Screen";
import { AppText } from "@/components/ui/AppText";
import { Chip } from "@/components/ui/Chip";
import { SearchBar } from "@/components/ui/SearchBar";
import { IconButton } from "@/components/ui/IconButton";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { GlassCard } from "@/components/ui/GlassCard";
import { EventCard } from "@/components/EventCard";
import { openArtist } from "@/components/ArtistCard";
import { useAccent, usePrefs } from "@/providers/PreferencesProvider";
import { useDebounce } from "@/hooks/useDebounce";
import { useGlobalSearch } from "@/hooks/useEvents";
import { KEYS, getJSON, setJSON } from "@/lib/storage";
import { COUNTRIES, countryName, flagEmoji } from "@/constants/countries";
import { GENRES } from "@/constants/genres";
import { colors } from "@/theme";
import { isSupabaseConfigured } from "@/lib/env";
import { ApiError } from "@/lib/api";

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 10, marginBottom: 24 }}>
      <AppText variant="heading" style={{ paddingHorizontal: 20 }}>{title}</AppText>
      {children}
    </View>
  );
}

function Row({ icon, label, sub, onPress }: { icon: React.ComponentProps<typeof Ionicons>["name"]; label: string; sub?: string; onPress: () => void }) {
  const accent = useAccent();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={sub ? `${label}, ${sub}` : label} onPress={onPress} style={({ pressed }) => ({ marginHorizontal: 20, opacity: pressed ? 0.75 : 1 })}>
      <GlassCard radius={18} padded={false}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14 }}>
          <Ionicons name={icon} size={20} color={accent.c} />
          <View style={{ flex: 1 }}>
            <AppText numberOfLines={1}>{label}</AppText>
            {sub ? <AppText variant="caption" dim numberOfLines={1}>{sub}</AppText> : null}
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.textFaint} />
        </View>
      </GlassCard>
    </Pressable>
  );
}

export default function SearchScreen() {
  const insets = useStackPadding();
  const { t } = usePrefs();
  const [text, setText] = useState("");
  const [recents, setRecents] = useState<string[]>([]);
  const debounced = useDebounce(text, 350);
  const q = useGlobalSearch(debounced);

  useEffect(() => {
    getJSON<string[]>(KEYS.recentSearches, []).then(setRecents);
  }, []);

  const remember = useCallback(
    (term: string) => {
      const s = term.trim();
      if (s.length < 2) return;
      const next = [s, ...recents.filter((r) => r.toLowerCase() !== s.toLowerCase())].slice(0, 8);
      setRecents(next);
      setJSON(KEYS.recentSearches, next);
    },
    [recents],
  );
  const go = (fn: () => void) => () => {
    remember(text);
    Keyboard.dismiss();
    fn();
  };

  const s = text.trim().toLowerCase();
  const countries = s.length >= 2 ? COUNTRIES.filter((c) => c.name.toLowerCase().includes(s)).slice(0, 4) : [];
  const typed = text.trim().length >= 2;
  const r = q.data;
  const nothing = typed && r && !q.isFetching && countries.length === 0 && r.artists.length + r.events.length + r.festivals.length + r.venues.length + r.cities.length === 0;

  return (
    <Screen>
      <View style={{ paddingTop: insets.top + 10, paddingHorizontal: 20, flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 18 }}>
        <IconButton icon="chevron-back" label={t("common.back")} onPress={() => router.back()} size={50} />
        <View style={{ flex: 1 }}>
          <SearchBar value={text} onChangeText={setText} onSubmit={remember} placeholder={t("search.placeholder")} autoFocus />
        </View>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}>
        {!typed ? (
          <>
            {recents.length > 0 && (
              <Group title={t("search.recent")}>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 20 }}>
                  {recents.map((rcnt) => <Chip key={rcnt} label={rcnt} icon="time-outline" onPress={() => setText(rcnt)} />)}
                </View>
                <AppText variant="label" color={colors.textDim} style={{ paddingHorizontal: 20 }} onPress={() => { setRecents([]); setJSON(KEYS.recentSearches, []); }} accessibilityRole="button">{t("search.clearRecent")}</AppText>
              </Group>
            )}
            <Group title={t("search.suggestions")}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 20 }}>
                {GENRES.slice(0, 8).map((g) => <Chip key={g.id} label={g.label} icon={g.icon} onPress={() => { router.navigate({ pathname: "/explore", params: { genre: g.id } }); }} />)}
              </View>
            </Group>
            <AppText dim style={{ paddingHorizontal: 20 }}>{t("search.hint")}</AppText>
          </>
        ) : !isSupabaseConfigured ? (
          <ErrorState error={new ApiError("not_configured", "")} />
        ) : q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : (
          <>
            {countries.length > 0 && (
              <Group title={t("search.countries")}>
                {countries.map((c) => <Row key={c.code} icon="earth" label={`${flagEmoji(c.code)}  ${c.name}`} onPress={go(() => router.navigate({ pathname: "/explore", params: { country: c.code } }))} />)}
              </Group>
            )}
            {q.isLoading || (q.isFetching && !r) ? (
              <View style={{ paddingHorizontal: 20, gap: 12 }}>{[0, 1, 2].map((i) => <Skeleton key={i} height={70} radius={18} />)}</View>
            ) : r ? (
              <>
                {r.artists.length > 0 && (
                  <Group title={t("search.artists")}>
                    {r.artists.map((a) => <Row key={a.id} icon="mic" label={a.name} sub={a.genre} onPress={go(() => openArtist(a))} />)}
                  </Group>
                )}
                {r.events.length > 0 && (
                  <Group title={t("search.concerts")}>
                    <View style={{ paddingHorizontal: 20, gap: 12 }}>{r.events.map((e) => <EventCard key={e.id} event={e} variant="row" />)}</View>
                  </Group>
                )}
                {r.festivals.length > 0 && (
                  <Group title={t("search.festivals")}>
                    <View style={{ paddingHorizontal: 20, gap: 12 }}>{r.festivals.map((e) => <EventCard key={e.id} event={e} variant="row" />)}</View>
                  </Group>
                )}
                {r.venues.length > 0 && (
                  <Group title={t("search.venues")}>
                    {r.venues.map((v) => <Row key={v.id} icon="business" label={v.name} sub={`${v.city}, ${countryName(v.countryCode) || v.country}`} onPress={go(() => router.navigate({ pathname: "/explore", params: { venueId: v.id, venueLabel: v.name } }))} />)}
                  </Group>
                )}
                {r.cities.length > 0 && (
                  <Group title={t("search.cities")}>
                    {r.cities.map((c) => <Row key={`${c.city}-${c.countryCode}`} icon="location" label={c.city} sub={countryName(c.countryCode) || c.country} onPress={go(() => router.navigate({ pathname: "/explore", params: { city: c.city, country: c.countryCode } }))} />)}
                  </Group>
                )}
              </>
            ) : null}
            {nothing && <EmptyState icon="search-outline" title={t("search.noResultsTitle")} message={t("search.noResults", { q: text.trim() })} />}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
