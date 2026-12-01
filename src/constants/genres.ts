import type { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";

export type IconName = ComponentProps<typeof Ionicons>["name"];

export interface Genre {
  id: string;
  label: string;
  /** genre/classification name understood by the Ticketmaster Discovery API */
  provider: string;
  icon: IconName;
}

export const GENRES: Genre[] = [
  { id: "rock", label: "Rock", provider: "Rock", icon: "flash" },
  { id: "pop", label: "Pop", provider: "Pop", icon: "sparkles" },
  { id: "hiphop", label: "Hip-Hop / Rap", provider: "Hip-Hop/Rap", icon: "mic" },
  { id: "electronic", label: "Electronic", provider: "Dance/Electronic", icon: "pulse" },
  { id: "rnb", label: "R&B", provider: "R&B", icon: "heart" },
  { id: "country", label: "Country", provider: "Country", icon: "sunny" },
  { id: "jazz", label: "Jazz", provider: "Jazz", icon: "musical-notes" },
  { id: "metal", label: "Metal", provider: "Metal", icon: "skull" },
  { id: "alternative", label: "Alternative", provider: "Alternative", icon: "radio" },
  { id: "classical", label: "Classical", provider: "Classical", icon: "ribbon" },
  { id: "latin", label: "Latin", provider: "Latin", icon: "flame" },
  { id: "reggae", label: "Reggae", provider: "Reggae", icon: "leaf" },
  { id: "folk", label: "Folk", provider: "Folk", icon: "bonfire" },
  { id: "blues", label: "Blues", provider: "Blues", icon: "water" },
];

export const genreById = (id?: string) => GENRES.find((g) => g.id === id);
export const genreByProvider = (name?: string) =>
  GENRES.find((g) => g.provider.toLowerCase() === name?.toLowerCase());
