import { useEffect, useMemo, useRef } from "react";
import { Platform, StyleSheet, View } from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import Constants from "expo-constants";
import { useAccent, usePrefs } from "@/providers/PreferencesProvider";
import { formatShortDate } from "@/lib/format";
import type { ConcertEvent } from "@/types";
import { EmptyState } from "./ui/states";

const DARK_STYLE = [
  { elementType: "geometry", stylers: [{ color: "#12101c" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8a86a0" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#12101c" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#07060d" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#1e1b2e" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
];

export function ConcertMap({ events, onSelect }: { events: ConcertEvent[]; onSelect: (e: ConcertEvent) => void }) {
  const { t, lang } = usePrefs();
  const accent = useAccent();
  const ref = useRef<MapView>(null);
  const mapped = useMemo(() => events.filter((e) => e.venue.lat != null && e.venue.lng != null), [events]);
  const hasMapsKey = Boolean((Constants.expoConfig?.extra as { hasMapsKey?: boolean } | undefined)?.hasMapsKey);

  useEffect(() => {
    if (mapped.length === 0) return;
    const id = setTimeout(
      () => ref.current?.fitToCoordinates(mapped.map((e) => ({ latitude: e.venue.lat as number, longitude: e.venue.lng as number })), { edgePadding: { top: 80, right: 60, bottom: 160, left: 60 }, animated: true }),
      350,
    );
    return () => clearTimeout(id);
  }, [mapped]);

  if (Platform.OS === "android" && !hasMapsKey) {
    return <EmptyState icon="map-outline" title={t("map.needsKeyTitle")} message={t("map.needsKey")} />;
  }
  if (mapped.length === 0) return <EmptyState icon="map-outline" title={t("map.emptyTitle")} message={t("map.empty")} />;

  return (
    <View style={{ height: 460, borderRadius: 28, overflow: "hidden", marginHorizontal: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.14)" }}>
      <MapView ref={ref} style={StyleSheet.absoluteFill} provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined} userInterfaceStyle="dark" customMapStyle={DARK_STYLE}>
        {mapped.map((e) => (
          <Marker
            key={e.id}
            coordinate={{ latitude: e.venue.lat as number, longitude: e.venue.lng as number }}
            title={e.artistName}
            description={`${formatShortDate(e.localDate, lang)} · ${e.venue.name}`}
            pinColor={accent.a}
            onCalloutPress={() => onSelect(e)}
          />
        ))}
      </MapView>
    </View>
  );
}
