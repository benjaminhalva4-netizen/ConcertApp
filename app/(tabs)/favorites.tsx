import { useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { Screen, useTabPadding } from "@/components/ui/Screen";
import { AppText } from "@/components/ui/AppText";
import { Chip } from "@/components/ui/Chip";
import { EmptyState, SectionHeader } from "@/components/ui/states";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { EventCard } from "@/components/EventCard";
import { openArtist } from "@/components/ArtistCard";
import { FavoriteArtistButton } from "@/components/FavoriteButtons";
import { useAuth } from "@/providers/AuthProvider";
import { useFavorites } from "@/providers/FavoritesProvider";
import { usePrefs } from "@/providers/PreferencesProvider";
import { isPastEvent } from "@/lib/dates";
import { initials } from "@/lib/format";
import { colors } from "@/theme";
import type { ArtistRef, ConcertEvent } from "@/types";

type Tab = "artists" | "concerts" | "festivals";
type Row = { kind: "header"; key: string; title: string } | { kind: "artist"; key: string; artist: ArtistRef; following: boolean } | { kind: "event"; key: string; event: ConcertEvent; past: boolean };

function ArtistRow({ artist, following }: { artist: ArtistRef; following: boolean }) {
  const { t } = usePrefs();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={artist.name} onPress={() => openArtist(artist)}>
      <GlassCard padded={false} radius={22}>
        <View style={{ flexDirection: "row", alignItems: "center", padding: 10, gap: 12 }}>
          <View style={{ width: 62, height: 62, borderRadius: 31, overflow: "hidden", backgroundColor: colors.bgRaised, alignItems: "center", justifyContent: "center" }}>
            {artist.imageUrl ? <Image source={{ uri: artist.imageUrl }} style={{ width: 62, height: 62 }} contentFit="cover" /> : <AppText variant="heading" dim>{initials(artist.name)}</AppText>}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="heading" numberOfLines={1}>{artist.name}</AppText>
            <AppText variant="caption" dim numberOfLines={1}>{[artist.genre, following ? t("fav.following") : null].filter(Boolean).join(" · ")}</AppText>
          </View>
          <FavoriteArtistButton artist={artist} size={40} />
        </View>
      </GlassCard>
    </Pressable>
  );
}

export default function FavoritesScreen() {
  const pad = useTabPadding();
  const { t } = usePrefs();
  const { user } = useAuth();
  const { artists, events, following } = useFavorites();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>("artists");
  useEffect(() => {
    if (params.tab === "artists" || params.tab === "concerts" || params.tab === "festivals") setTab(params.tab);
  }, [params.tab]);

  const rows = useMemo<Row[]>(() => {
    if (tab === "artists") {
      const out: Row[] = [];
      const followed = Object.values(following);
      const favOnly = Object.values(artists).filter((a) => !following[a.id]);
      if (followed.length) out.push({ kind: "header", key: "h-follow", title: t("fav.followingTitle") }, ...followed.map((a): Row => ({ kind: "artist", key: `f-${a.id}`, artist: a, following: true })));
      if (favOnly.length) out.push({ kind: "header", key: "h-fav", title: t("fav.savedTitle") }, ...favOnly.map((a): Row => ({ kind: "artist", key: `a-${a.id}`, artist: a, following: false })));
      return out;
    }
    const list = Object.values(events).filter((e) => (tab === "festivals" ? e.isFestival : !e.isFestival));
    const sorted = [...list].sort((a, b) => a.localDate.localeCompare(b.localDate));
    const upcoming = sorted.filter((e) => !isPastEvent(e.localDate));
    const past = sorted.filter((e) => isPastEvent(e.localDate)).reverse();
    const out: Row[] = upcoming.map((e) => ({ kind: "event", key: e.id, event: e, past: false }));
    if (past.length) out.push({ kind: "header", key: "h-past", title: t("fav.past") }, ...past.map((e): Row => ({ kind: "event", key: `p-${e.id}`, event: e, past: true })));
    return out;
  }, [tab, artists, events, following, t]);

  const empty =
    tab === "artists"
      ? { icon: "people-outline" as const, title: t("fav.emptyArtistsTitle"), message: t("fav.emptyArtists") }
      : tab === "concerts"
        ? { icon: "ticket-outline" as const, title: t("fav.emptyConcertsTitle"), message: t("fav.emptyConcerts") }
        : { icon: "bonfire-outline" as const, title: t("fav.emptyFestivalsTitle"), message: t("fav.emptyFestivals") };

  return (
    <Screen>
      <FlatList
        data={rows}
        keyExtractor={(r) => r.key}
        contentContainerStyle={pad}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={{ gap: 16, marginBottom: 16 }}>
            <AppText variant="display" style={{ paddingHorizontal: 20 }} accessibilityRole="header">{t("tab.favorites")}</AppText>
            <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 20 }}>
              <Chip label={t("fav.tabArtists")} selected={tab === "artists"} onPress={() => setTab("artists")} />
              <Chip label={t("fav.tabConcerts")} selected={tab === "concerts"} onPress={() => setTab("concerts")} />
              <Chip label={t("fav.tabFestivals")} selected={tab === "festivals"} onPress={() => setTab("festivals")} />
            </View>
            {!user && (
              <View style={{ paddingHorizontal: 20 }}>
                <GlassCard>
                  <View style={{ gap: 10 }}>
                    <AppText dim>{t("fav.guestNote")}</AppText>
                    <GlassButton title={t("auth.signIn")} icon="log-in-outline" onPress={() => router.push("/auth")} />
                  </View>
                </GlassCard>
              </View>
            )}
          </View>
        }
        renderItem={({ item }) =>
          item.kind === "header" ? (
            <View style={{ marginTop: 8 }}><SectionHeader title={item.title} /></View>
          ) : (
            <View style={{ paddingHorizontal: 20, marginBottom: 12, opacity: item.kind === "event" && item.past ? 0.55 : 1 }}>
              {item.kind === "artist" ? <ArtistRow artist={item.artist} following={item.following} /> : <EventCard event={item.event} variant="row" />}
            </View>
          )
        }
        ListEmptyComponent={<EmptyState {...empty} actionLabel={t("fav.discover")} onAction={() => router.navigate("/explore")} />}
      />
    </Screen>
  );
}
