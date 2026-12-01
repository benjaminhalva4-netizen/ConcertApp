import { Linking, ScrollView, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { Screen, useStackPadding } from "@/components/ui/Screen";
import { AppText } from "@/components/ui/AppText";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassCard } from "@/components/ui/GlassCard";
import { IconButton } from "@/components/ui/IconButton";
import { ErrorState, SectionHeader, Skeleton } from "@/components/ui/states";
import { EventCard } from "@/components/EventCard";
import { FavoriteArtistButton } from "@/components/FavoriteButtons";
import { NewsCard, openUrl } from "@/components/NewsCard";
import { useFavorites } from "@/providers/FavoritesProvider";
import { useAccent, usePrefs } from "@/providers/PreferencesProvider";
import { useArtist, useNews } from "@/hooks/useEvents";
import { countryName } from "@/constants/countries";
import { colors } from "@/theme";
import type { ArtistLinks } from "@/types";

const MUSIC: [keyof ArtistLinks, string, React.ComponentProps<typeof GlassButton>["icon"]][] = [
  ["spotify", "Spotify", "musical-notes"],
  ["itunes", "Apple Music", "logo-apple"],
  ["youtube", "YouTube", "logo-youtube"],
  ["lastfm", "Last.fm", "radio"],
];
const SOCIAL: [keyof ArtistLinks, string, React.ComponentProps<typeof GlassButton>["icon"]][] = [
  ["homepage", "Website", "globe-outline"],
  ["instagram", "Instagram", "logo-instagram"],
  ["twitter", "X / Twitter", "logo-twitter"],
  ["facebook", "Facebook", "logo-facebook"],
];

export default function ArtistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useStackPadding();
  const { t, prefs } = usePrefs();
  const accent = useAccent();
  const { isFollowing, toggleFollow } = useFavorites();
  const q = useArtist(String(id));
  const artist = q.data?.artist;
  const news = useNews(artist?.name);

  if (!artist) {
    return (
      <Screen>
        <View style={{ paddingTop: insets.top + 10, paddingHorizontal: 20 }}>
          <IconButton icon="chevron-back" label={t("common.back")} onPress={() => router.back()} />
        </View>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : <View style={{ padding: 20, gap: 14 }}><Skeleton height={320} radius={28} /><Skeleton height={28} width="55%" /><Skeleton height={90} /></View>}
      </Screen>
    );
  }

  const ref = { id: artist.id, name: artist.name, imageUrl: artist.imageUrl, genre: artist.genre };
  const following = isFollowing(artist.id);
  const events = q.data?.events ?? [];
  const music = MUSIC.filter(([k]) => artist.links[k]);
  const social = SOCIAL.filter(([k]) => artist.links[k]);

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}>
        <View style={{ height: 380 }}>
          {artist.imageUrl ? (
            <Image source={{ uri: artist.imageUrl }} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} contentFit="cover" transition={250} accessibilityIgnoresInvertColors />
          ) : (
            <LinearGradient colors={[accent.a, accent.b, "#0B0B14"]} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
          )}
          <LinearGradient colors={["rgba(6,5,11,0.55)", "transparent", "rgba(6,5,11,0.65)", "#06050B"]} locations={[0, 0.3, 0.75, 1]} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
          <View style={{ position: "absolute", top: insets.top + 10, left: 20, right: 20, flexDirection: "row", justifyContent: "space-between" }}>
            <IconButton icon="chevron-back" label={t("common.back")} onPress={() => router.back()} />
            <FavoriteArtistButton artist={ref} />
          </View>
          <View style={{ position: "absolute", left: 20, right: 20, bottom: 18, gap: 6 }}>
            <AppText variant="display" accessibilityRole="header">{artist.name}</AppText>
            <AppText dim>{[artist.genre, artist.country ? countryName(artist.country) : null].filter(Boolean).join(" · ")}</AppText>
          </View>
        </View>

        <View style={{ paddingHorizontal: 20, gap: 12 }}>
          <GlassButton title={following ? t("artist.following") : t("artist.follow")} icon={following ? "notifications" : "notifications-outline"} variant={following ? "glass" : "primary"} size="lg" onPress={() => toggleFollow(ref)} accessibilityLabel={following ? t("artist.unfollowA11y", { name: artist.name }) : t("artist.followA11y", { name: artist.name })} />
          {following && !prefs.notifyFollowed && <AppText variant="caption" faint style={{ textAlign: "center" }}>{t("artist.enableNotifs")}</AppText>}

          {artist.bio ? (
            <GlassCard>
              <View style={{ gap: 8 }}>
                <AppText variant="heading">{t("artist.about")}</AppText>
                <AppText dim>{artist.bio}</AppText>
                {artist.bioSource && <AppText variant="caption" faint onPress={artist.bioSource.url ? () => openUrl(artist.bioSource!.url!) : undefined} accessibilityRole={artist.bioSource.url ? "link" : undefined}>{t("artist.bioSource", { source: artist.bioSource.name })}</AppText>}
              </View>
            </GlassCard>
          ) : null}

          {music.length > 0 && (
            <GlassCard>
              <View style={{ gap: 10 }}>
                <AppText variant="heading">{t("artist.listen")}</AppText>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  {music.map(([k, label, icon]) => <GlassButton key={k} title={label} icon={icon} onPress={() => Linking.openURL(artist.links[k]!).catch(() => undefined)} />)}
                </View>
              </View>
            </GlassCard>
          )}
          {social.length > 0 && (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {social.map(([k, label, icon]) => <GlassButton key={k} title={label} icon={icon} onPress={() => Linking.openURL(artist.links[k]!).catch(() => undefined)} />)}
            </View>
          )}
        </View>

        <View style={{ marginTop: 28 }}>
          <SectionHeader title={t("artist.tourDates")} />
          <View style={{ paddingHorizontal: 20, gap: 12 }}>
            {events.length > 0 ? events.map((e) => <EventCard key={e.id} event={e} variant="row" />) : <AppText dim>{t("artist.noTourDates")}</AppText>}
          </View>
        </View>

        <View style={{ marginTop: 28 }}>
          <SectionHeader title={t("artist.news")} />
          <View style={{ paddingHorizontal: 20, gap: 12 }}>
            {news.isLoading ? <Skeleton height={90} radius={22} /> : (news.data?.items.length ?? 0) > 0 ? news.data!.items.slice(0, 4).map((n) => <NewsCard key={n.id} item={n} compact />) : <AppText dim>{t("artist.noNews")}</AppText>}
          </View>
        </View>
        <AppText variant="caption" color={colors.textFaint} style={{ textAlign: "center", marginTop: 24 }}>{t("event.source", { source: { ticketmaster: "Ticketmaster", bandsintown: "Bandsintown", jambase: "JamBase" }[artist.source] })}</AppText>
      </ScrollView>
    </Screen>
  );
}
