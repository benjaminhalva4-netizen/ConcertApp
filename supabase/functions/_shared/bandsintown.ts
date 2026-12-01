import { getJson } from "./http.ts";
import type { ConcertEvent } from "./types.ts";
import { ProviderError, isFestivalName } from "./types.ts";

const appId = () => Deno.env.get("BANDSINTOWN_APP_ID") ?? "";
export const bandsintownConfigured = () => appId().length > 0;

/** Upcoming tour dates for one artist (Bandsintown's public API is artist-centric). */
export async function artistEvents(artistName: string): Promise<ConcertEvent[]> {
  if (!bandsintownConfigured()) throw new ProviderError("not_configured", "BANDSINTOWN_APP_ID is not set");
  const url = `https://rest.bandsintown.com/artists/${encodeURIComponent(artistName)}/events?app_id=${encodeURIComponent(appId())}&date=upcoming`;
  let data: any;
  try {
    data = await getJson(url);
  } catch (e) {
    throw new ProviderError("upstream", `Bandsintown: ${e instanceof Error ? e.message : e}`);
  }
  if (!Array.isArray(data)) return [];
  return data.map((e: any): ConcertEvent => {
    const [localDate, time] = String(e.datetime ?? "").split("T");
    const tickets = (e.offers ?? []).find((o: any) => String(o.type).toLowerCase() === "tickets");
    return {
      id: `bit:${e.id}`,
      source: "bandsintown",
      name: e.title || artistName,
      artistName,
      artists: [{ id: `name:${encodeURIComponent(artistName)}`, name: artistName }],
      imageUrl: undefined,
      startsAt: e.datetime,
      localDate,
      localTime: time?.slice(0, 5),
      venue: {
        name: e.venue?.name ?? "",
        city: e.venue?.city ?? "",
        country: e.venue?.country ?? "",
        countryCode: "",
        lat: e.venue?.latitude ? Number(e.venue.latitude) : undefined,
        lng: e.venue?.longitude ? Number(e.venue.longitude) : undefined,
      },
      ticketUrl: tickets?.url ?? e.url,
      status: tickets?.status === "available" ? "onsale" : "unknown",
      description: e.description || undefined,
      isFestival: isFestivalName(e.title ?? ""),
    };
  });
}
