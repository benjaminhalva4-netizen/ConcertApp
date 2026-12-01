import { getJson } from "./http.ts";
import type { Artist, ArtistLinks, ArtistRef, ConcertEvent, EventQuery, EventStatus, Paged } from "./types.ts";
import { ProviderError, isFestivalName } from "./types.ts";

const BASE = "https://app.ticketmaster.com/discovery/v2";
const apiKey = () => Deno.env.get("TICKETMASTER_API_KEY") ?? "";
export const ticketmasterConfigured = () => apiKey().length > 0;

async function tm(path: string, params: Record<string, string | number | undefined>) {
  if (!ticketmasterConfigured()) throw new ProviderError("not_configured", "TICKETMASTER_API_KEY is not set");
  const url = new URL(`${BASE}/${path}`);
  url.searchParams.set("apikey", apiKey());
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  try {
    return await getJson(url.toString());
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new ProviderError(msg === "rate_limited" ? "rate_limited" : "upstream", `Ticketmaster: ${msg}`);
  }
}

// Ticketmaster wants "YYYY-MM-DDTHH:mm:ssZ" (no milliseconds)
const tmDate = (iso?: string) => (iso ? new Date(iso).toISOString().replace(/\.\d{3}Z$/, "Z") : undefined);

// deno-lint-ignore no-explicit-any
const bestImage = (images: any[] | undefined, ratio = "16_9") => {
  if (!images?.length) return undefined;
  const pick = images.filter((i) => i.ratio === ratio).sort((a, b) => (b.width ?? 0) - (a.width ?? 0))[0] ?? images[0];
  return pick?.url as string | undefined;
};

const STATUS: Record<string, EventStatus> = { onsale: "onsale", offsale: "offsale", canceled: "cancelled", cancelled: "cancelled", postponed: "postponed", rescheduled: "rescheduled" };

// deno-lint-ignore no-explicit-any
const genreOf = (c: any[] | undefined) => {
  const g = c?.[0]?.genre?.name as string | undefined;
  return g && g !== "Undefined" ? g : undefined;
};

// deno-lint-ignore no-explicit-any
export function mapArtistRef(a: any): ArtistRef {
  return { id: `tm:${a.id}`, name: a.name, imageUrl: bestImage(a.images, "1_1") ?? bestImage(a.images, "3_2"), genre: genreOf(a.classifications) };
}

// deno-lint-ignore no-explicit-any
export function mapEvent(e: any): ConcertEvent {
  const v = e._embedded?.venues?.[0];
  const attractions = (e._embedded?.attractions ?? []) as any[];
  const start = e.dates?.start ?? {};
  const localDate: string = start.localDate ?? "";
  const price = e.priceRanges?.[0];
  return {
    id: `tm:${e.id}`,
    source: "ticketmaster",
    name: e.name,
    artistName: attractions[0]?.name ?? e.name,
    artists: attractions.map(mapArtistRef),
    imageUrl: bestImage(e.images),
    startsAt: start.dateTime ?? `${localDate}T${start.localTime ?? "00:00:00"}`,
    localDate,
    localTime: start.localTime,
    dateTbd: Boolean(start.dateTBD || start.dateTBA || !localDate),
    venue: {
      id: v?.id,
      name: v?.name ?? "",
      city: v?.city?.name ?? "",
      country: v?.country?.name ?? "",
      countryCode: v?.country?.countryCode ?? "",
      address: v?.address?.line1,
      lat: v?.location?.latitude ? Number(v.location.latitude) : undefined,
      lng: v?.location?.longitude ? Number(v.location.longitude) : undefined,
    },
    genre: genreOf(e.classifications),
    ticketUrl: e.url,
    priceMin: price?.min,
    priceMax: price?.max,
    currency: price?.currency,
    status: STATUS[String(e.dates?.status?.code ?? "").toLowerCase()] ?? "unknown",
    description: e.info ?? e.pleaseNote,
    isFestival: isFestivalName(e.name),
    onSaleAt: e.sales?.public?.startDateTime,
  };
}

async function resolveAttractionId(name: string): Promise<string | undefined> {
  const res = await tm("attractions.json", { keyword: name, size: 5, classificationName: "music" });
  const list = (res._embedded?.attractions ?? []) as any[];
  const exact = list.find((a) => a.name.toLowerCase() === name.toLowerCase()) ?? list[0];
  return exact?.id;
}

async function resolveVenueId(name: string, countryCode?: string): Promise<string | undefined> {
  const res = await tm("venues.json", { keyword: name, countryCode, size: 5 });
  const list = (res._embedded?.venues ?? []) as any[];
  const exact = list.find((v) => v.name.toLowerCase() === name.toLowerCase()) ?? list[0];
  return exact?.id;
}

/** One country (or none). Name filters are resolved to ids first so the filters are exact. */
async function searchOne(q: EventQuery): Promise<Paged<ConcertEvent>> {
  let attractionId = q.artistId?.startsWith("tm:") ? q.artistId.slice(3) : undefined;
  if (!attractionId && q.artistName) {
    attractionId = await resolveAttractionId(q.artistName);
    if (!attractionId) return { items: [], page: q.page ?? 0, totalPages: 0, totalItems: 0 };
  }
  let venueId = q.venueId?.startsWith("tm:") ? q.venueId.slice(3) : q.venueId;
  if (!venueId && q.venueName) {
    venueId = await resolveVenueId(q.venueName, q.countryCode);
    if (!venueId) return { items: [], page: q.page ?? 0, totalPages: 0, totalItems: 0 };
  }
  const size = Math.min(q.size ?? 20, 50);
  const page = q.page ?? 0;
  const res = await tm("events.json", {
    classificationName: q.genre ?? "music",
    keyword: q.festival ? [q.keyword, "festival"].filter(Boolean).join(" ") : q.keyword,
    countryCode: q.countryCode,
    city: q.city,
    startDateTime: tmDate(q.startDate),
    endDateTime: tmDate(q.endDate),
    attractionId,
    venueId,
    sort: q.sort ?? "date,asc",
    size,
    page,
    locale: "*",
  });
  const items = ((res._embedded?.events ?? []) as any[]).map(mapEvent);
  const info = res.page ?? {};
  // Ticketmaster refuses deep paging (size * page must stay below 1000)
  const maxPages = Math.floor(1000 / size);
  return { items, page, totalPages: Math.min(info.totalPages ?? 0, maxPages), totalItems: info.totalElements ?? items.length };
}

/** Several countries (e.g. a continent) are queried in parallel and merged by date/relevance. */
export async function searchEvents(q: EventQuery): Promise<Paged<ConcertEvent>> {
  const codes = !q.countryCode && q.countryCodes?.length ? q.countryCodes.slice(0, 6) : undefined;
  if (!codes) return searchOne(q);
  const per = Math.max(4, Math.ceil((q.size ?? 20) / codes.length));
  const results = await Promise.allSettled(codes.map((c) => searchOne({ ...q, countryCode: c, countryCodes: undefined, size: per })));
  const ok = results.filter((r): r is PromiseFulfilledResult<Paged<ConcertEvent>> => r.status === "fulfilled").map((r) => r.value);
  if (ok.length === 0) throw (results[0] as PromiseRejectedResult).reason;
  const items = ok.flatMap((r) => r.items);
  if ((q.sort ?? "date,asc") === "date,asc") items.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  return { items, page: q.page ?? 0, totalPages: Math.max(...ok.map((r) => r.totalPages)), totalItems: ok.reduce((n, r) => n + r.totalItems, 0) };
}

export async function getEvent(rawId: string): Promise<ConcertEvent> {
  const e = await tm(`events/${encodeURIComponent(rawId)}.json`, { locale: "*" });
  return mapEvent(e);
}

// deno-lint-ignore no-explicit-any
const firstUrl = (l?: any[]) => (l?.[0]?.url as string | undefined);

// deno-lint-ignore no-explicit-any
export function mapArtist(a: any): Artist {
  const x = a.externalLinks ?? {};
  const links: ArtistLinks = {
    homepage: firstUrl(x.homepage), facebook: firstUrl(x.facebook), twitter: firstUrl(x.twitter), instagram: firstUrl(x.instagram),
    youtube: firstUrl(x.youtube), spotify: firstUrl(x.spotify), itunes: firstUrl(x.itunes), lastfm: firstUrl(x.lastfm), wiki: firstUrl(x.wiki),
  };
  return { ...mapArtistRef(a), source: "ticketmaster", links };
}

export async function getArtist(rawId: string): Promise<Artist> {
  return mapArtist(await tm(`attractions/${encodeURIComponent(rawId)}.json`, { locale: "*" }));
}

export async function findArtistByName(name: string): Promise<Artist | undefined> {
  const res = await tm("attractions.json", { keyword: name, size: 5, classificationName: "music", locale: "*" });
  const list = (res._embedded?.attractions ?? []) as any[];
  const hit = list.find((a) => a.name.toLowerCase() === name.toLowerCase());
  return hit ? mapArtist(hit) : undefined;
}

export async function searchArtists(keyword: string): Promise<ArtistRef[]> {
  const res = await tm("attractions.json", { keyword, size: 6, classificationName: "music", locale: "*" });
  return ((res._embedded?.attractions ?? []) as any[]).map(mapArtistRef);
}

export async function searchVenues(keyword: string) {
  const res = await tm("venues.json", { keyword, size: 6, locale: "*" });
  return ((res._embedded?.venues ?? []) as any[]).map((v) => ({
    id: `tm:${v.id}`, name: v.name as string, city: (v.city?.name ?? "") as string, country: (v.country?.name ?? "") as string, countryCode: (v.country?.countryCode ?? "") as string,
  }));
}
