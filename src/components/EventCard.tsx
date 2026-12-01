import { Pressable, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { colors } from "@/theme";
import { useAccent, usePrefs } from "@/providers/PreferencesProvider";
import { withAlpha } from "@/lib/color";
import { formatEventDate, formatTime } from "@/lib/format";
import { countryName } from "@/constants/countries";
import type { ConcertEvent } from "@/types";
import { AppText } from "./ui/AppText";
import { GlassCard } from "./ui/GlassCard";
import { FavoriteEventButton } from "./FavoriteButtons";
import type { TKey } from "@/i18n";

export const openEvent = (e: ConcertEvent) => router.push({ pathname: "/event/[id]", params: { id: e.id } });

export function EventImage({ uri, style }: { uri?: string; style: object }) {
  const accent = useAccent();
  if (!uri) {
    return (
      <LinearGradient colors={[withAlpha(accent.a, 0.55), withAlpha(accent.b, 0.4), "#0B0B14"]} style={[style, { alignItems: "center", justifyContent: "center" }]}>
        <Ionicons name="musical-notes" size={42} color="rgba(255,255,255,0.5)" />
      </LinearGradient>
    );
  }
  return <Image source={{ uri }} style={style} contentFit="cover" transition={250} accessibilityIgnoresInvertColors />;
}

/** Only ever reports what the provider told us: unknown status shows nothing. */
export function statusInfo(e: ConcertEvent): { key: TKey; color: string } | null {
  switch (e.status) {
    case "onsale":
      return e.ticketUrl ? { key: "event.statusOnSale", color: colors.success } : null;
    case "offsale":
      return { key: "event.statusOffSale", color: colors.textDim };
    case "cancelled":
      return { key: "event.statusCancelled", color: colors.danger };
    case "postponed":
      return { key: "event.statusPostponed", color: colors.warning };
    case "rescheduled":
      return { key: "event.statusRescheduled", color: colors.warning };
    default:
      return null;
  }
}

export function StatusPill({ event }: { event: ConcertEvent }) {
  const { t } = usePrefs();
  const s = statusInfo(event);
  if (!s) return null;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, backgroundColor: withAlpha(s.color, 0.16), borderWidth: 1, borderColor: withAlpha(s.color, 0.5) }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: s.color }} />
      <AppText variant="caption" color={s.color}>{t(s.key)}</AppText>
    </View>
  );
}

function useMeta(e: ConcertEvent) {
  const { lang, t } = usePrefs();
  const date = e.dateTbd ? t("event.dateTbd") : formatEventDate(e.localDate, lang, { weekday: "short", day: "numeric", month: "short" });
  const time = e.dateTbd ? undefined : formatTime(e.localTime);
  const place = [e.venue.city, countryName(e.venue.countryCode) || e.venue.country].filter(Boolean).join(", ");
  return { when: time ? `${date} · ${time}` : date, place };
}

export function EventCard({ event, variant = "tile" }: { event: ConcertEvent; variant?: "hero" | "tile" | "row" }) {
  const { width } = useWindowDimensions();
  const { when, place } = useMeta(event);
  const accent = useAccent();
  const a11y = `${event.artistName}, ${when}, ${place}, ${event.venue.name}`;

  if (variant === "row") {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={() => openEvent(event)} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
        <GlassCard padded={false} radius={22}>
          <View style={{ flexDirection: "row", alignItems: "center", padding: 10, gap: 12 }}>
            <EventImage uri={event.imageUrl} style={{ width: 84, height: 84, borderRadius: 16 }} />
            <View style={{ flex: 1, gap: 3 }}>
              <AppText variant="heading" numberOfLines={1}>{event.artistName}</AppText>
              <AppText variant="caption" color={accent.c} numberOfLines={1}>{when}</AppText>
              <AppText variant="caption" dim numberOfLines={1}>{event.venue.name}</AppText>
              <AppText variant="caption" faint numberOfLines={1}>{place}</AppText>
            </View>
            <FavoriteEventButton event={event} size={38} />
          </View>
        </GlassCard>
      </Pressable>
    );
  }

  const hero = variant === "hero";
  const w = hero ? Math.min(width * 0.8, 340) : 220;
  const h = hero ? 420 : 290;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={() => openEvent(event)} style={({ pressed }) => ({ width: w, height: h, borderRadius: hero ? 32 : 26, overflow: "hidden", borderWidth: 1, borderColor: colors.border, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
      <EventImage uri={event.imageUrl} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
      <LinearGradient colors={["transparent", "rgba(6,5,11,0.55)", "rgba(6,5,11,0.95)"]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "68%" }} />
      <View style={{ position: "absolute", top: 12, right: 12 }}>
        <FavoriteEventButton event={event} size={hero ? 44 : 38} />
      </View>
      {event.genre ? (
        <View style={{ position: "absolute", top: 14, left: 14 }}>
          <GlassCard radius={99} padded={false}>
            <AppText variant="caption" style={{ paddingHorizontal: 12, paddingVertical: 6 }}>{event.genre}</AppText>
          </GlassCard>
        </View>
      ) : null}
      <View style={{ position: "absolute", left: 16, right: 16, bottom: 16, gap: 5 }}>
        <AppText variant={hero ? "display" : "title"} numberOfLines={2} style={hero ? { fontSize: 28, lineHeight: 33 } : undefined}>{event.artistName}</AppText>
        <AppText variant="label" color={accent.c}>{when}</AppText>
        <AppText variant="caption" dim numberOfLines={1}>{event.venue.name}</AppText>
        <AppText variant="caption" dim numberOfLines={1}>{place}</AppText>
        <View style={{ marginTop: 4 }}><StatusPill event={event} /></View>
      </View>
    </Pressable>
  );
}
