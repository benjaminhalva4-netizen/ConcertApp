import { getJson } from "./http.ts";
import type { ConcertEvent, EventQuery } from "./types.ts";
import { ProviderError, isFestivalName } from "./types.ts";

const apiKey = () => Deno.env.get("JAMBASE_API_KEY") ?? "";
export const jambaseConfigured = () => apiKey().length > 0;

/**
 * JamBase Data API (https://data.jambase.com). Access is granted per customer; field names follow
 * their schema.org-style response. Verify the mapping against the contract you were given.
 */
export async function searchEvents(q: EventQuery): Promise<ConcertEvent[]> {
  if (!jambaseConfigured()) throw new ProviderError("not_configured", "JAMBASE_API_KEY is not set");
  const url = new URL("https://www.jambase.com/jb-api/v1/events");
  url.searchParams.set("apikey", apiKey());
  if (q.artistName) url.searchParams.set("artistName", q.artistName);
  if (q.countryCode) url.searchParams.set("geoCountryIso2", q.countryCode);
  if (q.city) url.searchParams.set("geoCityName", q.city);
  if (q.startDate) url.searchParams.set("eventDateFrom", q.startDate.slice(0, 10));
  if (q.endDate) url.searchParams.set("eventDateTo", q.endDate.slice(0, 10));
  url.searchParams.set("perPage", String(Math.min(q.size ?? 20, 50)));
  url.searchParams.set("page", String((q.page ?? 0) + 1));
  let data: any;
  try {
    data = await getJson(url.toString());
  } catch (e) {
    throw new ProviderError("upstream", `JamBase: ${e instanceof Error ? e.message : e}`);
  }
  return ((data?.events ?? []) as any[]).map((e): ConcertEvent => {
    const performers = (e.performer ?? []) as any[];
    const [localDate, time] = String(e.startDate ?? "").split("T");
    const addr = e.location?.address ?? {};
    const offer = (e.offers ?? [])[0];
    return {
      id: `jb:${String(e.identifier ?? "").replace("jambase:", "")}`,
      source: "jambase",
      name: e.name,
      artistName: performers[0]?.name ?? e.name,
      artists: performers.map((p) => ({ id: `name:${encodeURIComponent(p.name)}`, name: p.name as string, imageUrl: p.image as string | undefined })),
      imageUrl: e.image,
      startsAt: e.startDate,
      localDate,
      localTime: time?.slice(0, 5),
      venue: {
        name: e.location?.name ?? "",
        city: addr.addressLocality ?? "",
        country: addr.addressCountry?.name ?? "",
        countryCode: addr.addressCountry?.identifier ?? "",
        lat: e.location?.geo?.latitude,
        lng: e.location?.geo?.longitude,
      },
      ticketUrl: offer?.url,
      status: e.eventStatus?.toString().toLowerCase().includes("cancel") ? "cancelled" : "unknown",
      isFestival: isFestivalName(e.name ?? ""),
    };
  });
}
