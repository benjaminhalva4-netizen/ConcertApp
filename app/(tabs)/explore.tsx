import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen, useTabPadding } from "@/components/ui/Screen";
import { AppText } from "@/components/ui/AppText";
import { Chip } from "@/components/ui/Chip";
import { SearchBar } from "@/components/ui/SearchBar";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { EventCard, openEvent } from "@/components/EventCard";
import { FiltersSheet } from "@/components/FiltersSheet";
import { ConcertMap } from "@/components/ConcertMap";
import { useAccent, usePrefs } from "@/providers/PreferencesProvider";
import { flattenPages, useInfiniteEvents } from "@/hooks/useEvents";
import { activeFilterCount, EMPTY_FILTERS, filtersToQuery, type Filters } from "@/lib/filters";
import type { DatePreset } from "@/lib/dates";
import { COUNTRIES, CONTINENTS, POPULAR_COUNTRY_CODES, POPULAR_DESTINATIONS, countryName, flagEmoji } from "@/constants/countries";
import { GENRES, genreById } from "@/constants/genres";
import { isSupabaseConfigured } from "@/lib/env";
import { ApiError } from "@/lib/api";
import { colors } from "@/theme";

const first = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);

export default function ExploreScreen() {
  const pad = useTabPadding();
  const { t } = usePrefs();
  const accent = useAccent();
  const params = useLocalSearchParams<{ country?: string; city?: string; genre?: string; preset?: string; venueId?: string; venueLabel?: string; sort?: string }>();
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<"date,asc" | "relevance,desc">("date,asc");
  const [mode, setMode] = useState<"list" | "map">("list");
  const [sheet, setSheet] = useState(false);
  const [text, setText] = useState("");

  // Deep links from Discover / Search ("see all", genre tiles, cities, venues) land here as params.
  const paramKey = JSON.stringify(params);
  useEffect(() => {
    const country = first(params.country);
    const city = first(params.city);
    const genre = first(params.genre);
    const preset = first(params.preset) as DatePreset | undefined;
    const venueId = first(params.venueId);
    if (!country && !city && !genre && !preset && !venueId && first(params.sort) !== "popular") return;
    setFilters({ ...EMPTY_FILTERS, countryCode: country, city, genreId: genre && genreById(genre) ? genre : undefined, preset: preset ?? "any", venueId, venueLabel: first(params.venueLabel) });
    setSort(first(params.sort) === "popular" ? "relevance,desc" : "date,asc");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramKey]);

  const query = useMemo(() => ({ ...filtersToQuery(filters), sort }), [filters, sort]);
  const q = useInfiniteEvents(query, isSupabaseConfigured);
  const events = useMemo(() => flattenPages(q.data?.pages), [q.data]);
  const total = q.data?.pages[0]?.totalItems ?? 0;
  const count = activeFilterCount(filters);

  const submitText = (v: string) => {
    const s = v.trim();
    if (!s) return;
    const match = COUNTRIES.find((c) => c.name.toLowerCase() === s.toLowerCase() || c.code.toLowerCase() === s.toLowerCase());
    setFilters((f) => (match ? { ...f, countryCode: match.code, continent: undefined, city: undefined } : { ...f, city: s }));
    setText("");
  };
  const suggestions = useMemo(() => {
    const s = text.trim().toLowerCase();
    if (s.length < 2) return [];
    const c = COUNTRIES.filter((x) => x.name.toLowerCase().includes(s)).slice(0, 3).map((x) => ({ key: x.code, label: x.name, prefix: flagEmoji(x.code), apply: () => setFilters((f) => ({ ...f, countryCode: x.code, continent: undefined, city: undefined })) }));
    const d = POPULAR_DESTINATIONS.filter((x) => x.city.toLowerCase().includes(s)).slice(0, 3).map((x) => ({ key: x.city, label: `${x.city}, ${countryName(x.countryCode)}`, prefix: flagEmoji(x.countryCode), apply: () => setFilters((f) => ({ ...f, countryCode: x.countryCode, city: x.city, continent: undefined })) }));
    return [...c, ...d];
  }, [text]);

  const chips: { key: string; label: string; clear: () => void }[] = [];
  if (filters.countryCode) chips.push({ key: "c", label: `${flagEmoji(filters.countryCode)} ${countryName(filters.countryCode)}`, clear: () => setFilters((f) => ({ ...f, countryCode: undefined })) });
  if (filters.city) chips.push({ key: "city", label: filters.city, clear: () => setFilters((f) => ({ ...f, city: undefined })) });
  if (filters.preset !== "any") chips.push({ key: "d", label: t(`filters.date${filters.preset === "3months" ? "3Months" : filters.preset[0].toUpperCase() + filters.preset.slice(1)}` as "filters.dateWeek"), clear: () => setFilters((f) => ({ ...f, preset: "any", from: undefined, to: undefined })) });
  if (filters.genreId) chips.push({ key: "g", label: genreById(filters.genreId)?.label ?? filters.genreId, clear: () => setFilters((f) => ({ ...f, genreId: undefined })) });
  if (filters.artistName?.trim()) chips.push({ key: "a", label: filters.artistName.trim(), clear: () => setFilters((f) => ({ ...f, artistName: undefined })) });
  if (filters.venueId || filters.venueName?.trim()) chips.push({ key: "v", label: filters.venueLabel ?? filters.venueName ?? "", clear: () => setFilters((f) => ({ ...f, venueId: undefined, venueName: undefined, venueLabel: undefined })) });

  const countryChipCodes = Array.from(new Set([...(filters.countryCode ? [filters.countryCode] : []), ...POPULAR_COUNTRY_CODES]));

  const header = (
    <View style={{ gap: 16, marginBottom: 14 }}>
      <View style={{ paddingHorizontal: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <AppText variant="display" accessibilityRole="header">{t("explore.title")}</AppText>
        <View style={{ flexDirection: "row", gap: 6 }}>
          <Chip label={t("explore.list")} icon="list" selected={mode === "list"} onPress={() => setMode("list")} />
          <Chip label={t("explore.map")} icon="map" selected={mode === "map"} onPress={() => setMode("map")} />
        </View>
      </View>
      <View style={{ paddingHorizontal: 20, gap: 8 }}>
        <SearchBar value={text} onChangeText={setText} onSubmit={submitText} placeholder={t("explore.searchPlaceholder")} onFilterPress={() => setSheet(true)} filterCount={count} />
        {suggestions.length > 0 && (
          <GlassCard radius={20} padded={false}>
            {suggestions.map((s) => (
              <Pressable key={s.key} accessibilityRole="button" onPress={() => { s.apply(); setText(""); }} style={({ pressed }) => ({ flexDirection: "row", gap: 12, alignItems: "center", padding: 14, backgroundColor: pressed ? colors.glass : "transparent" })}>
                <AppText style={{ fontSize: 18 }}>{s.prefix}</AppText>
                <AppText>{s.label}</AppText>
              </Pressable>
            ))}
          </GlassCard>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
        <Chip label={t("explore.worldwide")} icon="earth" selected={!filters.continent && !filters.countryCode} onPress={() => setFilters((f) => ({ ...f, continent: undefined, countryCode: undefined }))} />
        {CONTINENTS.map((c) => (
          <Chip key={c} label={t(`continent.${c}` as "continent.Europe")} selected={filters.continent === c && !filters.countryCode} onPress={() => setFilters((f) => ({ ...f, continent: c, countryCode: undefined, city: undefined }))} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
        {countryChipCodes.map((c) => (
          <Chip key={c} label={countryName(c)} prefix={flagEmoji(c)} selected={filters.countryCode === c} onPress={() => setFilters((f) => ({ ...f, countryCode: f.countryCode === c ? undefined : c, continent: undefined }))} />
        ))}
      </ScrollView>

      {count === 0 && (
        <View style={{ gap: 10 }}>
          <AppText variant="heading" style={{ paddingHorizontal: 20 }}>{t("explore.destinations")}</AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
            {POPULAR_DESTINATIONS.map((d) => (
              <Pressable key={d.city} accessibilityRole="button" accessibilityLabel={`${d.city}, ${countryName(d.countryCode)}`} onPress={() => setFilters({ ...EMPTY_FILTERS, countryCode: d.countryCode, city: d.city })}>
                <GlassCard radius={22} style={{ width: 138 }}>
                  <View style={{ gap: 10 }}>
                    <AppText style={{ fontSize: 26 }}>{flagEmoji(d.countryCode)}</AppText>
                    <AppText variant="label" numberOfLines={1}>{d.city}</AppText>
                  </View>
                </GlassCard>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {chips.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8, alignItems: "center" }}>
          {chips.map((c) => (
            <Pressable key={c.key} accessibilityRole="button" accessibilityLabel={`${t("filters.remove")} ${c.label}`} onPress={c.clear} style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99, borderWidth: 1, borderColor: accent.c, backgroundColor: "rgba(255,255,255,0.06)" }}>
              <AppText variant="label">{c.label}</AppText>
              <Ionicons name="close" size={14} color={colors.textDim} />
            </Pressable>
          ))}
          <AppText variant="label" color={accent.c} onPress={() => setFilters(EMPTY_FILTERS)} accessibilityRole="button">{t("filters.clearAll")}</AppText>
        </ScrollView>
      )}

      {!q.isLoading && !q.isError && events.length > 0 && (
        <AppText dim style={{ paddingHorizontal: 20 }}>{t("explore.results", { n: total.toLocaleString() })}</AppText>
      )}
      {mode === "map" && !q.isLoading && !q.isError && <ConcertMap events={events} onSelect={openEvent} />}
    </View>
  );

  return (
    <Screen>
      <FlatList
        data={mode === "list" ? events : []}
        keyExtractor={(e) => e.id}
        ListHeaderComponent={header}
        contentContainerStyle={pad}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={q.isRefetching && !q.isFetchingNextPage} onRefresh={() => q.refetch()} tintColor={accent.c} />}
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: 20, marginBottom: 12 }}>
            {item.imageUrl && events.indexOf(item) % 6 === 0 ? <EventCard event={item} variant="hero" /> : <EventCard event={item} variant="row" />}
          </View>
        )}
        onEndReachedThreshold={0.6}
        onEndReached={() => mode === "list" && q.hasNextPage && !q.isFetchingNextPage && q.fetchNextPage()}
        ListEmptyComponent={
          !isSupabaseConfigured ? (
            <ErrorState error={new ApiError("not_configured", "")} />
          ) : q.isLoading ? (
            <View style={{ paddingHorizontal: 20, gap: 12 }}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} height={104} radius={22} />)}</View>
          ) : q.isError ? (
            <ErrorState error={q.error} onRetry={() => q.refetch()} />
          ) : mode === "list" ? (
            <EmptyState icon="search-outline" title={t("explore.emptyTitle")} message={t("explore.emptyMessage")} actionLabel={count > 0 ? t("filters.clearAll") : undefined} onAction={() => setFilters(EMPTY_FILTERS)} />
          ) : null
        }
        ListFooterComponent={
          q.isFetchingNextPage ? (
            <ActivityIndicator color={accent.c} style={{ marginVertical: 20 }} />
          ) : q.hasNextPage ? (
            <View style={{ paddingHorizontal: 20, marginTop: 8 }}><GlassButton title={t("common.loadMore")} icon="add" onPress={() => q.fetchNextPage()} /></View>
          ) : null
        }
      />
      <FiltersSheet visible={sheet} filters={filters} onClose={() => setSheet(false)} onApply={setFilters} />
    </Screen>
  );
}
