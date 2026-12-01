import { useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { Screen, useTabPadding } from "@/components/ui/Screen";
import { AppText } from "@/components/ui/AppText";
import { SearchBar } from "@/components/ui/SearchBar";
import { EmptyState, ErrorState, SectionHeader, Skeleton } from "@/components/ui/states";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { EventCard } from "@/components/EventCard";
import { ArtistCard } from "@/components/ArtistCard";
import { LocationModal } from "@/components/pickers";
import { useAuth } from "@/providers/AuthProvider";
import { useFavorites } from "@/providers/FavoritesProvider";
import { useAccent, usePrefs } from "@/providers/PreferencesProvider";
import { useEventList } from "@/hooks/useEvents";
import { rangeForPreset } from "@/lib/dates";
import { ApiError } from "@/lib/api";
import { isSupabaseConfigured } from "@/lib/env";
import { initials } from "@/lib/format";
import { BRAND } from "@/constants/brand";
import { GENRES, genreById, genreByProvider } from "@/constants/genres";
import { countryName } from "@/constants/countries";
import { colors } from "@/theme";
import type { ArtistRef, ConcertEvent, EventSearchResult } from "@/types";
import type { UseQueryResult } from "@tanstack/react-query";

const goExplore = (params: Record<string, string>) => router.navigate({ pathname: "/explore", params });

function Rail({ title, q, variant = "tile", onSeeAll, emptyText, seeAllLabel }: { title: string; q: UseQueryResult<EventSearchResult>; variant?: "hero" | "tile"; onSeeAll?: () => void; emptyText: string; seeAllLabel?: string }) {
  const h = variant === "hero" ? 420 : 290;
  return (
    <View style={{ marginBottom: 30 }}>
      <SectionHeader title={title} actionLabel={seeAllLabel} onAction={onSeeAll} />
      {q.isLoading ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}>
          {[0, 1, 2].map((i) => <Skeleton key={i} width={variant === "hero" ? 290 : 220} height={h} radius={28} />)}
        </ScrollView>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data && q.data.items.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }} decelerationRate="fast">
          {q.data.items.map((e) => <EventCard key={e.id} event={e} variant={variant} />)}
        </ScrollView>
      ) : (
        <AppText dim style={{ paddingHorizontal: 20 }}>{emptyText}</AppText>
      )}
    </View>
  );
}

function uniqueArtists(events: ConcertEvent[], skip: Set<string> = new Set()): ArtistRef[] {
  const seen = new Set<string>();
  const out: ArtistRef[] = [];
  for (const e of events) {
    for (const a of e.artists) {
      if (!a.imageUrl || seen.has(a.id) || skip.has(a.id)) continue;
      seen.add(a.id);
      out.push(a);
    }
  }
  return out;
}

export default function DiscoverScreen() {
  const pad = useTabPadding();
  const { t, prefs } = usePrefs();
  const accent = useAccent();
  const { user, profile } = useAuth();
  const { artists: favArtists, following } = useFavorites();
  const qc = useQueryClient();
  const [locOpen, setLocOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const week = useMemo(() => rangeForPreset("week"), []);
  const hasHome = Boolean(prefs.homeCountry);

  const featured = useEventList({ sort: "relevance,desc", size: 6 });
  const popular = useEventList({ sort: "relevance,desc", size: 12, page: 1 });
  const near = useEventList({ countryCode: prefs.homeCountry, city: prefs.homeCity, sort: "date,asc", size: 10 }, hasHome);
  const thisWeek = useEventList({ ...week, countryCode: prefs.homeCountry, sort: hasHome ? "date,asc" : "relevance,desc", size: 10 });
  const announced = useEventList({ countryCode: prefs.homeCountry, sort: "onSaleStartDate,desc", size: 10 });

  // Recommendations are driven by genres the person picked and the genres of artists they saved.
  const recGenres = useMemo(() => {
    const ids = [...prefs.preferredGenres];
    for (const a of Object.values(favArtists)) {
      const g = genreByProvider(a.genre);
      if (g && !ids.includes(g.id)) ids.push(g.id);
    }
    return ids.slice(0, 2).map((id) => genreById(id)).filter(Boolean);
  }, [prefs.preferredGenres, favArtists]);
  const rec = useEventList({ genre: recGenres[0]?.provider, sort: "relevance,desc", size: 12 }, recGenres.length > 0);

  // "Trending" = headliners of the most in-demand upcoming shows (provider relevance ranking).
  const trending = useMemo(() => uniqueArtists([...(featured.data?.items ?? []), ...(popular.data?.items ?? [])]).slice(0, 14), [featured.data, popular.data]);
  const recommended = useMemo(() => uniqueArtists(rec.data?.items ?? [], new Set(Object.keys(following))).slice(0, 12), [rec.data, following]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? t("greeting.morning") : hour < 18 ? t("greeting.afternoon") : t("greeting.evening");
  const name = profile.displayName ?? user?.email?.split("@")[0];

  const onRefresh = async () => {
    setRefreshing(true);
    await qc.refetchQueries({ queryKey: ["events"] });
    setRefreshing(false);
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={pad}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accent.c} />}
      >
        <View style={{ paddingHorizontal: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
          <View style={{ gap: 2 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Ionicons name="pulse" size={22} color={accent.c} />
              <AppText variant="title" accessibilityRole="header">{BRAND.name}</AppText>
            </View>
            <AppText dim>{name ? `${greeting}, ${name}` : greeting}</AppText>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={t("tab.profile")} onPress={() => router.navigate("/profile")} style={{ width: 46, height: 46, borderRadius: 23, overflow: "hidden", borderWidth: 1.5, borderColor: accent.c, alignItems: "center", justifyContent: "center", backgroundColor: colors.glass }}>
            {profile.avatarUrl ? <Image source={{ uri: profile.avatarUrl }} style={{ width: 46, height: 46 }} /> : name ? <AppText variant="label">{initials(name)}</AppText> : <Ionicons name="person" size={20} color={colors.textDim} />}
          </Pressable>
        </View>

        <View style={{ paddingHorizontal: 20, marginBottom: 26 }}>
          <SearchBar placeholder={t("search.placeholder")} onPress={() => router.push("/search")} />
        </View>

        {!isSupabaseConfigured ? (
          <ErrorState error={new ApiError("not_configured", "")} />
        ) : (
          <>
            <Rail title={t("home.featured")} q={featured} variant="hero" emptyText={t("common.noResults")} />

            {trending.length > 0 && (
              <View style={{ marginBottom: 30 }}>
                <SectionHeader title={t("home.trending")} />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
                  {trending.map((a) => <ArtistCard key={a.id} artist={a} />)}
                </ScrollView>
              </View>
            )}

            <Rail title={t("home.popular")} q={popular} onSeeAll={() => goExplore({ sort: "popular" })} seeAllLabel={t("common.seeAll")} emptyText={t("common.noResults")} />

            {hasHome ? (
              <Rail
                title={t("home.near", { place: prefs.homeCity ?? countryName(prefs.homeCountry) })}
                q={near}
                onSeeAll={() => goExplore({ country: prefs.homeCountry!, ...(prefs.homeCity ? { city: prefs.homeCity } : {}) })}
                seeAllLabel={t("common.seeAll")}
                emptyText={t("home.nearEmpty")}
              />
            ) : (
              <View style={{ paddingHorizontal: 20, marginBottom: 30 }}>
                <GlassCard>
                  <View style={{ gap: 10 }}>
                    <AppText variant="heading">{t("home.nearTitle")}</AppText>
                    <AppText dim>{t("home.nearPrompt")}</AppText>
                    <GlassButton title={t("location.choose")} icon="location" variant="primary" onPress={() => setLocOpen(true)} />
                  </View>
                </GlassCard>
              </View>
            )}

            <Rail title={t("home.week")} q={thisWeek} onSeeAll={() => goExplore({ preset: "week", ...(prefs.homeCountry ? { country: prefs.homeCountry } : {}) })} seeAllLabel={t("common.seeAll")} emptyText={t("home.weekEmpty")} />

            <View style={{ marginBottom: 30 }}>
              <SectionHeader title={t("home.recommended")} />
              {recGenres.length === 0 ? (
                <View style={{ paddingHorizontal: 20 }}>
                  <GlassCard>
                    <View style={{ gap: 10 }}>
                      <AppText dim>{t("home.recommendedPrompt")}</AppText>
                      <GlassButton title={t("home.pickGenres")} icon="musical-notes" onPress={() => router.navigate("/profile")} />
                    </View>
                  </GlassCard>
                </View>
              ) : rec.isLoading ? (
                <Skeleton height={110} radius={20} style={{ marginHorizontal: 20 }} />
              ) : recommended.length > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
                  {recommended.map((a) => <ArtistCard key={a.id} artist={a} />)}
                </ScrollView>
              ) : (
                <AppText dim style={{ paddingHorizontal: 20 }}>{t("common.noResults")}</AppText>
              )}
            </View>

            <Rail title={t("home.announced")} q={announced} emptyText={t("common.noResults")} />
          </>
        )}

        <View style={{ marginBottom: 10 }}>
          <SectionHeader title={t("home.genres")} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
            {GENRES.map((g) => (
              <Pressable key={g.id} accessibilityRole="button" accessibilityLabel={g.label} onPress={() => goExplore({ genre: g.id })}>
                <GlassCard radius={22} style={{ width: 118 }}>
                  <View style={{ gap: 14 }}>
                    <Ionicons name={g.icon} size={26} color={accent.c} />
                    <AppText variant="label" numberOfLines={1}>{g.label}</AppText>
                  </View>
                </GlassCard>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {isSupabaseConfigured && featured.data?.items.length === 0 && popular.data?.items.length === 0 && (
          <EmptyState icon="musical-notes-outline" title={t("common.noResults")} message={t("home.emptyHelp")} />
        )}
      </ScrollView>
      <LocationModal visible={locOpen} onClose={() => setLocOpen(false)} />
    </Screen>
  );
}
