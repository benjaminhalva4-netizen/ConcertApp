export type EventSource = "ticketmaster" | "bandsintown" | "jambase";
export type ProviderState = "ok" | "error" | "not_configured" | "skipped";
export type EventStatus = "onsale" | "offsale" | "cancelled" | "postponed" | "rescheduled" | "unknown";

export interface Venue {
  id?: string;
  name: string;
  city: string;
  country: string;
  countryCode: string;
  address?: string;
  lat?: number;
  lng?: number;
}

export interface ArtistRef {
  id: string; // "tm:<id>" | "name:<encoded name>"
  name: string;
  imageUrl?: string;
  genre?: string;
}

export interface ConcertEvent {
  id: string; // "tm:<id>" | "bit:<id>" | "jb:<id>"
  source: EventSource;
  name: string;
  artistName: string;
  artists: ArtistRef[];
  imageUrl?: string;
  startsAt: string; // ISO date-time (or local date-time when the provider gives no zone)
  localDate: string; // YYYY-MM-DD at the venue
  localTime?: string; // HH:mm at the venue
  dateTbd?: boolean;
  venue: Venue;
  genre?: string;
  ticketUrl?: string;
  priceMin?: number;
  priceMax?: number;
  currency?: string;
  status: EventStatus;
  description?: string;
  isFestival: boolean;
  onSaleAt?: string;
}

export interface ArtistLinks {
  homepage?: string;
  facebook?: string;
  twitter?: string;
  instagram?: string;
  youtube?: string;
  spotify?: string;
  itunes?: string;
  lastfm?: string;
  wiki?: string;
}

export interface Artist extends ArtistRef {
  source: EventSource;
  country?: string;
  links: ArtistLinks;
  bio?: string;
  bioSource?: { name: string; url?: string };
}

export interface NewsItem {
  id: string;
  title: string;
  summary?: string;
  imageUrl?: string;
  url: string;
  source: string;
  publishedAt: string;
  tags: ("tour" | "concert" | "festival")[];
}

export interface Venueref {
  id: string;
  name: string;
  city: string;
  country: string;
  countryCode: string;
}

export interface Paged<T> {
  items: T[];
  page: number;
  totalPages: number;
  totalItems: number;
}

export interface EventSearchResult extends Paged<ConcertEvent> {
  providers: Partial<Record<EventSource, ProviderState>>;
}

export interface EventQuery {
  keyword?: string;
  countryCode?: string;
  countryCodes?: string[]; // fan-out (e.g. continents)
  city?: string;
  genre?: string; // provider genre name
  startDate?: string; // ISO
  endDate?: string; // ISO
  artistId?: string;
  artistName?: string; // resolved to an artist id server-side
  venueId?: string;
  venueName?: string; // resolved to a venue id server-side
  festival?: boolean;
  sort?: "date,asc" | "relevance,desc" | "onSaleStartDate,desc";
  page?: number;
  size?: number;
}

export interface SearchResults {
  artists: ArtistRef[];
  events: ConcertEvent[];
  festivals: ConcertEvent[];
  venues: Venueref[];
  cities: { city: string; country: string; countryCode: string }[];
}

export type ThemeId = "aurora" | "ocean" | "sunset";
export type LanguagePref = "system" | "en" | "nl";

export interface Preferences {
  homeCountry?: string;
  homeCity?: string;
  preferredCountries: string[];
  preferredGenres: string[]; // genre ids
  language: LanguagePref;
  theme: ThemeId;
  notifyReminders: boolean;
  notifyFollowed: boolean;
  notifyTours: boolean;
}
