import { Pressable, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { colors } from "@/theme";
import { useAccent } from "@/providers/PreferencesProvider";
import { initials } from "@/lib/format";
import type { ArtistRef } from "@/types";
import { AppText } from "./ui/AppText";

export const openArtist = (a: ArtistRef) => router.push({ pathname: "/artist/[id]", params: { id: a.id } });

export function ArtistCard({ artist, size = 88 }: { artist: ArtistRef; size?: number }) {
  const accent = useAccent();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={artist.name} onPress={() => openArtist(artist)} style={({ pressed }) => ({ width: size + 12, alignItems: "center", gap: 8, opacity: pressed ? 0.75 : 1 })}>
      <LinearGradient colors={[accent.a, accent.c]} style={{ width: size + 6, height: size + 6, borderRadius: (size + 6) / 2, alignItems: "center", justifyContent: "center" }}>
        <View style={{ width: size, height: size, borderRadius: size / 2, overflow: "hidden", backgroundColor: colors.bgRaised, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.bg }}>
          {artist.imageUrl ? (
            <Image source={{ uri: artist.imageUrl }} style={{ width: size, height: size }} contentFit="cover" transition={200} accessibilityIgnoresInvertColors />
          ) : (
            <AppText variant="title" dim>{initials(artist.name)}</AppText>
          )}
        </View>
      </LinearGradient>
      <AppText variant="caption" numberOfLines={2} style={{ textAlign: "center" }}>{artist.name}</AppText>
    </Pressable>
  );
}
