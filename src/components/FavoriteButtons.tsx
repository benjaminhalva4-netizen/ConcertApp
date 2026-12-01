import type { StyleProp, ViewStyle } from "react-native";
import { useFavorites } from "@/providers/FavoritesProvider";
import { useT } from "@/providers/PreferencesProvider";
import type { ArtistRef, ConcertEvent } from "@/types";
import { IconButton } from "./ui/IconButton";

export function FavoriteEventButton({ event, size = 40, style }: { event: ConcertEvent; size?: number; style?: StyleProp<ViewStyle> }) {
  const { isFavEvent, toggleFavEvent } = useFavorites();
  const t = useT();
  const on = isFavEvent(event.id);
  return <IconButton icon={on ? "heart" : "heart-outline"} active={on} size={size} style={style} label={on ? t("fav.removeEvent") : t("fav.addEvent")} onPress={() => toggleFavEvent(event)} />;
}

export function FavoriteArtistButton({ artist, size = 44, style }: { artist: ArtistRef; size?: number; style?: StyleProp<ViewStyle> }) {
  const { isFavArtist, toggleFavArtist } = useFavorites();
  const t = useT();
  const on = isFavArtist(artist.id);
  return <IconButton icon={on ? "heart" : "heart-outline"} active={on} size={size} style={style} label={on ? t("fav.removeArtist") : t("fav.addArtist")} onPress={() => toggleFavArtist(artist)} />;
}
