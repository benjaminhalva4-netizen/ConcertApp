import { useMemo } from "react";
import { Linking, Pressable, ScrollView, Share, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen, useStackPadding } from "@/components/ui/Screen";
import { AppText } from "@/components/ui/AppText";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassCard } from "@/components/ui/GlassCard";
import { IconButton } from "@/components/ui/IconButton";
import { ErrorState, SectionHeader, Skeleton } from "@/components/ui/states";
import { EventCard, EventImage, StatusPill } from "@/components/EventCard";
import { ArtistCard } from "@/components/ArtistCard";
import { FavoriteEventButton } from "@/components/FavoriteButtons";
import { openUrl } from "@/components/NewsCard";
import { useAccent, usePrefs } from "@/providers/PreferencesProvider";
import { useEvent, useEventList } from "@/hooks/useEvents";
import { formatEventDate, formatPrice, formatTime } from "@/lib/format";
import { countryName } from "@/constants/countries";
import type { ConcertEvent, EventSource } from "@/types";

const SOURCE: Record<EventSource, { name: string; url: string }> = {
  ticketmaster: { name: "Ticketmaster", url: "https://www.ticketmaster.com" },
  bandsintown: { name: "Bandsintown", url: "https://www.bandsintown.com" },
  jambase: { name: "JamBase", url: "https://www.jambase.com" },
};

function InfoRow({ icon, title, lines, onPress }: { icon: React.ComponentProps<typeof Ionicons>["name"]; title: string; lines: string[]; onPress?: () => void }) {
  const accent = useAccent();
  const body = (
    <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start" }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.06)" }}>
        <Ionicons name={icon} size={19} color={accent.c} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="caption" dim>{title}</AppText>
        {lines.filter(Boolean).map((l, i) => <AppText key={i} variant={i === 0 ? "heading" : "body"} dim={i > 0}>{l}</AppText>)}
      </View>
      {onPress && <Ionicons name="open-outline" size={18} color={accent.c} />}
    </View>
  );
  return onPress ? <Pressable accessibilityRole="link" accessibilityLabel={`${title}: ${lines.join(", ")}`} onPress={onPress}>{body}</Pressable> : body;
}

export default function EventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useStackPadding();
  const { t, lang } = usePrefs();
  const accent = useAccent();
  const q = useEvent(String(id));
  const e = q.data;

  const similarQuery = useMemo(() => ({ genre: e?.genre, countryCode: e?.venue.countryCode || undefined, sort: "date,asc" as const, size: 8 }), [e?.genre, e?.venue.countryCode]);
  const similar = useEventList(similarQuery, Boolean(e));
  const similarItems = (similar.data?.items ?? []).filter((x) => x.id !== e?.id && x.artistName !== e?.artistName).slice(0, 6);

  if (!e) {
    return (
      <Screen>
        <View style={{ paddingTop: insets.top + 10, paddingHorizontal: 20 }}>
          <IconButton icon="chevron-back" label={t("common.back")} onPress={() => router.back()} />
        </View>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : <View style={{ padding: 20, gap: 14 }}><Skeleton height={300} radius={28} /><Skeleton height={26} width="60%" /><Skeleton height={90} /></View>}
      </Screen>
    );
  }

  const price = formatPrice(e.priceMin, e.priceMax, e.currency, lang);
  const time = e.dateTbd ? undefined : formatTime(e.localTime);
  const dateLine = e.dateTbd ? t("event.dateTbd") : formatEventDate(e.localDate, lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.venue.lat != null && e.venue.lng != null ? `${e.venue.lat},${e.venue.lng}` : [e.venue.name, e.venue.address, e.venue.city, e.venue.country].filter(Boolean).join(", "))}`;
  const src = SOURCE[e.source];
  const share = (ev: ConcertEvent) => Share.share({ message: [`${ev.artistName} · ${ev.venue.name}, ${ev.venue.city}`, dateLine, ev.ticketUrl].filter(Boolean).join("\n") }).catch(() => undefined);

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}>
        <View style={{ height: 420 }}>
          <EventImage uri={e.imageUrl} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
          <LinearGradient colors={["rgba(6,5,11,0.55)", "transparent", "rgba(6,5,11,0.6)", "#06050B"]} locations={[0, 0.3, 0.75, 1]} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
          <View style={{ position: "absolute", top: insets.top + 10, left: 20, right: 20, flexDirection: "row", justifyContent: "space-between" }}>
            <IconButton icon="chevron-back" label={t("common.back")} onPress={() => router.back()} />
            <View style={{ flexDirection: "row", gap: 10 }}>
              <IconButton icon="share-outline" label={t("common.share")} onPress={() => share(e)} />
              <FavoriteEventButton event={e} size={44} />
            </View>
          </View>
          <View style={{ position: "absolute", left: 20, right: 20, bottom: 18, gap: 8 }}>
            {e.genre ? <AppText variant="label" color={accent.c}>{e.genre}</AppText> : null}
            <AppText variant="display" accessibilityRole="header">{e.artistName}</AppText>
            {e.name !== e.artistName ? <AppText dim numberOfLines={2}>{e.name}</AppText> : null}
            <StatusPill event={e} />
          </View>
        </View>

        <View style={{ paddingHorizontal: 20, gap: 14 }}>
          <GlassCard>
            <View style={{ gap: 18 }}>
              <InfoRow icon="calendar" title={t("event.date")} lines={[dateLine, time ?? ""]} />
              <InfoRow icon="location" title={t("event.venue")} lines={[e.venue.name, [e.venue.address, [e.venue.city, countryName(e.venue.countryCode) || e.venue.country].filter(Boolean).join(", ")].filter(Boolean).join(" · ")]} onPress={() => Linking.openURL(mapsUrl).catch(() => undefined)} />
              <InfoRow icon="pricetag" title={t("event.price")} lines={[price ? t("event.priceFrom", { price }) : t("event.priceUnknown")]} />
            </View>
          </GlassCard>

          {e.ticketUrl ? (
            <GlassButton title={t("event.getTickets")} icon="ticket" variant="primary" size="lg" onPress={() => openUrl(e.ticketUrl!)} accessibilityLabel={`${t("event.getTickets")} ${e.artistName}`} />
          ) : (
            <GlassCard><AppText dim style={{ textAlign: "center" }}>{t("event.noTickets")}</AppText></GlassCard>
          )}
          <GlassButton title={t("event.openMaps")} icon="map" onPress={() => Linking.openURL(mapsUrl).catch(() => undefined)} />

          {e.description ? (
            <GlassCard>
              <View style={{ gap: 8 }}>
                <AppText variant="heading">{t("event.about")}</AppText>
                <AppText dim>{e.description}</AppText>
              </View>
            </GlassCard>
          ) : null}

          <Pressable accessibilityRole="link" onPress={() => openUrl(src.url)}>
            <AppText variant="caption" faint style={{ textAlign: "center" }}>{t("event.source", { source: src.name })}</AppText>
          </Pressable>
        </View>

        {e.artists.length > 0 && (
          <View style={{ marginTop: 28 }}>
            <SectionHeader title={e.artists.length > 1 ? t("event.lineup") : t("event.artist")} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
              {e.artists.map((a) => <ArtistCard key={a.id} artist={a} />)}
            </ScrollView>
          </View>
        )}

        {similarItems.length > 0 && (
          <View style={{ marginTop: 28 }}>
            <SectionHeader title={t("event.similar")} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}>
              {similarItems.map((s) => <EventCard key={s.id} event={s} variant="tile" />)}
            </ScrollView>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
