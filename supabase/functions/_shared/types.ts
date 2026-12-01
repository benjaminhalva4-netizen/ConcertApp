// Mirrors src/types/index.ts (Deno functions cannot import from the app).
export type EventSource = "ticketmaster" | "bandsintown" | "jambase";
export type ProviderState = "ok" | "error" | "not_configured" | "skipped";
export type EventStatus = "onsale" | "offsale" | "cancelled" | "postponed" | "rescheduled" | "unknown";

export interface Venue { id?: string; name: string; city: string; country: string; countryCode: string; address?: string; lat?: number; lng?: number }
export interface ArtistRef { id: string; name: string; imageUrl?: string; genre?: string }

export interface ConcertEvent {
  id: string; source: EventSource; name: string; artistName: string; artists: ArtistRef[];
  imageUrl?: string; startsAt: string; localDate: string; localTime?: string; dateTbd?: boolean;
  venue: Venue; genre?: string; ticketUrl?: string; priceMin?: number; priceMax?: number; currency?: string;
  status: EventStatus; description?: string; isFestival: boolean; onSaleAt?: string;
}

export interface ArtistLinks { homepage?: string; facebook?: string; twitter?: string; instagram?: string; youtube?: string; spotify?: string; itunes?: string; lastfm?: string; wiki?: string }
export interface Artist extends ArtistRef { source: EventSource; country?: string; links: ArtistLinks; bio?: string; bioSource?: { name: string; url?: string } }

export interface EventQuery {
  keyword?: string; countryCode?: string; countryCodes?: string[]; city?: string; genre?: string;
  startDate?: string; endDate?: string; artistId?: string; artistName?: string; venueId?: string; venueName?: string;
  festival?: boolean; sort?: "date,asc" | "relevance,desc" | "onSaleStartDate,desc"; page?: number; size?: number;
}

export interface Paged<T> { items: T[]; page: number; totalPages: number; totalItems: number }

export class ProviderError extends Error {
  constructor(public code: "not_configured" | "upstream" | "rate_limited", message: string) { super(message); }
}

export const isFestivalName = (name: string) => /\bfest(ival)?\b|festival/i.test(name);
