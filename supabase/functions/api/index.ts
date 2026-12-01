// Single entry point for every client request. Provider keys live ONLY here (Supabase secrets).
import { admin, cached } from "../_shared/cache.ts";
import { cors, fail, ok } from "../_shared/http.ts";
import { getNews } from "../_shared/news.ts";
import * as tm from "../_shared/ticketmaster.ts";
import * as bit from "../_shared/bandsintown.ts";
import * as jb from "../_shared/jambase.ts";
import type { Artist, ConcertEvent, EventQuery, EventSource, Paged, ProviderState } from "../_shared/types.ts";
import { ProviderError } from "../_shared/types.ts";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const dedupeKey = (e: ConcertEvent) => `${norm(e.artistName)}|${e.localDate}|${norm(e.venue.city)}`;

function mergeEvents(primary: ConcertEvent[], extra: ConcertEvent[]): ConcertEvent[] {
  const seen = new Set(primary.map(dedupeKey));
  const out = [...primary];
  for (const e of extra) if (!seen.has(dedupeKey(e))) (seen.add(dedupeKey(e)), out.push(e));
  return out;
}

/** Cache key: identical queries share a cache entry; timestamps are rounded to the hour. */
function stableKey(prefix: string, q: unknown): string {
  const sorted = JSON.stringify(q, (_k, v) =>
    v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => a.localeCompare(b))) : v,
  );
  return `${prefix}:${sorted.replace(/(\d{4}-\d{2}-\d{2}T\d{2}):\d{2}:\d{2}(\.\d+)?Z/g, "$1")}`;
}

function sanitize(q: EventQuery): EventQuery {
  const size = Math.min(Math.max(Number(q.size ?? 20), 1), 50);
  const page = Math.max(Number(q.page ?? 0), 0);
  const s = (v?: string) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 120) : undefined);
  return {
    keyword: s(q.keyword), countryCode: s(q.countryCode)?.toUpperCase(), countryCodes: Array.isArray(q.countryCodes) ? q.countryCodes.slice(0, 6).map((c) => String(c).toUpperCase()) : undefined,
    city: s(q.city), genre: s(q.genre), startDate: s(q.startDate), endDate: s(q.endDate), artistId: s(q.artistId), artistName: s(q.artistName),
    venueId: s(q.venueId), venueName: s(q.venueName), festival: Boolean(q.festival) || undefined,
    sort: (["date,asc", "relevance,desc", "onSaleStartDate,desc"] as const).find((x) => x === q.sort) ?? "date,asc", page, size,
  };
}

async function searchEvents(raw: EventQuery) {
  const q = sanitize(raw);
  return cached(stableKey("events", q), 900, async () => {
    const providers: Partial<Record<EventSource, ProviderState>> = {};
    let primary: Paged<ConcertEvent> | undefined;
    let firstError: unknown;

    if (tm.ticketmasterConfigured()) {
      try { primary = await tm.searchEvents(q); providers.ticketmaster = "ok"; } catch (e) { providers.ticketmaster = "error"; firstError ??= e; }
    } else providers.ticketmaster = "not_configured";

    const extras: ConcertEvent[] = [];
    if (jb.jambaseConfigured()) {
      try {
        const jbEvents = await jb.searchEvents(q);
        providers.jambase = "ok";
        if (!primary) primary = { items: jbEvents, page: q.page ?? 0, totalPages: jbEvents.length >= (q.size ?? 20) ? (q.page ?? 0) + 2 : (q.page ?? 0) + 1, totalItems: jbEvents.length };
        else if ((q.page ?? 0) === 0) extras.push(...jbEvents);
      } catch (e) { providers.jambase = "error"; firstError ??= e; }
    } else providers.jambase = "not_configured";

    if (q.artistName && bit.bandsintownConfigured() && (q.page ?? 0) === 0) {
      try { extras.push(...(await bit.artistEvents(q.artistName))); providers.bandsintown = "ok"; } catch (e) { providers.bandsintown = "error"; firstError ??= e; }
    } else providers.bandsintown = bit.bandsintownConfigured() ? "skipped" : "not_configured";

    if (!primary) {
      if (Object.values(providers).every((s) => s === "not_configured" || s === "skipped")) throw new ProviderError("not_configured", "No concert provider is configured. Set TICKETMASTER_API_KEY (see README).");
      throw firstError ?? new ProviderError("upstream", "No provider returned data");
    }
    const items = mergeEvents(primary.items, extras);
    if (q.sort === "date,asc") items.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    return { ...primary, items, providers };
  });
}

async function wikipediaBio(wikiUrl: string): Promise<Pick<Artist, "bio" | "bioSource"> | undefined> {
  try {
    const u = new URL(wikiUrl);
    if (!u.hostname.endsWith("wikipedia.org")) return undefined;
    const title = decodeURIComponent(u.pathname.split("/").filter(Boolean).pop() ?? "");
    if (!title) return undefined;
    return await cached(`wiki:${u.hostname}:${title}`, 7 * 86400, async () => {
      const res = await fetch(`https://${u.hostname}/api/rest_v1/page/summary/${encodeURIComponent(title)}`, {
        signal: AbortSignal.timeout(7000),
        headers: { Accept: "application/json", "User-Agent": "ConcertApp/1.0 (music discovery app)" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      if (j.type === "disambiguation" || !j.extract) throw new Error("no extract");
      return { bio: String(j.extract), bioSource: { name: "Wikipedia (CC BY-SA)", url: j.content_urls?.desktop?.page } };
    });
  } catch {
    return undefined;
  }
}

async function getArtist(id: string) {
  const providers: Record<string, string> = {};
  let artist: Artist | undefined;
  if (id.startsWith("tm:")) {
    artist = await cached(`artist:${id}`, 3600, () => tm.getArtist(id.slice(3)));
  } else if (id.startsWith("name:")) {
    const name = decodeURIComponent(id.slice(5));
    const found = tm.ticketmasterConfigured() ? await cached(stableKey("artist-name", { n: norm(name) }), 3600, async () => (await tm.findArtistByName(name)) ?? null).catch(() => null) : null;
    artist = found ?? { id, name, source: bit.bandsintownConfigured() ? "bandsintown" : jb.jambaseConfigured() ? "jambase" : "ticketmaster", links: {} };
  } else {
    throw new ProviderError("upstream", "Unknown artist id");
  }

  if (artist.links.wiki) Object.assign(artist, await wikipediaBio(artist.links.wiki));

  const tmId = artist.id.startsWith("tm:") ? artist.id : undefined;
  let events: ConcertEvent[] = [];
  if (tmId && tm.ticketmasterConfigured()) {
    try {
      const res = await searchEvents({ artistId: tmId, sort: "date,asc", size: 30, startDate: new Date().toISOString() });
      events = res.items;
      providers.ticketmaster = "ok";
    } catch { providers.ticketmaster = "error"; }
  }
  const extras: ConcertEvent[] = [];
  if (bit.bandsintownConfigured()) {
    try { extras.push(...(await cached(stableKey("bit", { n: norm(artist.name) }), 1800, () => bit.artistEvents(artist!.name)))); providers.bandsintown = "ok"; } catch { providers.bandsintown = "error"; }
  }
  if (jb.jambaseConfigured()) {
    try { extras.push(...(await cached(stableKey("jb-artist", { n: norm(artist.name) }), 1800, () => jb.searchEvents({ artistName: artist!.name, size: 30 })))); providers.jambase = "ok"; } catch { providers.jambase = "error"; }
  }
  events = mergeEvents(events, extras).filter((e) => !e.localDate || e.localDate >= new Date().toISOString().slice(0, 10));
  events.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  return { artist, events, providers };
}

async function search(keyword: string) {
  const k = keyword.trim().slice(0, 80);
  return cached(stableKey("search", { k: k.toLowerCase() }), 600, async () => {
    if (!tm.ticketmasterConfigured()) throw new ProviderError("not_configured", "TICKETMASTER_API_KEY is not set");
    const [artists, events, festivals, venues] = await Promise.allSettled([
      tm.searchArtists(k),
      tm.searchEvents({ keyword: k, size: 6, sort: "relevance,desc" }),
      tm.searchEvents({ keyword: k, festival: true, size: 6, sort: "date,asc" }),
      tm.searchVenues(k),
    ]);
    if ([artists, events, festivals, venues].every((r) => r.status === "rejected")) throw (artists as PromiseRejectedResult).reason;
    const val = <T,>(r: PromiseSettledResult<T>, d: T) => (r.status === "fulfilled" ? r.value : d);
    const ev = val(events, { items: [] as ConcertEvent[] }).items.filter((e) => !e.isFestival);
    const fe = val(festivals, { items: [] as ConcertEvent[] }).items.filter((e) => e.isFestival);
    const ve = val(venues, []);
    const lower = k.toLowerCase();
    const cities = new Map<string, { city: string; country: string; countryCode: string }>();
    for (const v of [...ve, ...ev.map((e) => e.venue)]) if (v.city && v.city.toLowerCase().includes(lower)) cities.set(`${v.city}|${v.countryCode}`, { city: v.city, country: v.country, countryCode: v.countryCode });
    return { artists: val(artists, []), events: ev, festivals: fe, venues: ve, cities: [...cities.values()].slice(0, 5) };
  });
}

async function deleteAccount(req: Request) {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const db = admin();
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return fail("bad_request", "You must be signed in to delete your account.", 401);
  const uid = data.user.id;
  const files = await db.storage.from("avatars").list(uid);
  if (files.data?.length) await db.storage.from("avatars").remove(files.data.map((f) => `${uid}/${f.name}`));
  const del = await db.auth.admin.deleteUser(uid); // cascades to every user-owned table
  if (del.error) return fail("upstream", del.error.message);
  return ok({ deleted: true });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const body = await req.json().catch(() => ({}));
    switch (body.action) {
      case "status":
        return ok({ providers: { ticketmaster: tm.ticketmasterConfigured() ? "configured" : "not_configured", bandsintown: bit.bandsintownConfigured() ? "configured" : "not_configured", jambase: jb.jambaseConfigured() ? "configured" : "not_configured" } });
      case "events.search":
        return ok(await searchEvents(body.query ?? {}));
      case "events.get": {
        const id = String(body.id ?? "");
        if (!id.startsWith("tm:")) return fail("not_found", "This event can only be opened from a list.");
        return ok(await cached(`event:${id}`, 1800, () => tm.getEvent(id.slice(3))));
      }
      case "artists.get":
        return ok(await getArtist(String(body.id ?? "")));
      case "search":
        if (String(body.keyword ?? "").trim().length < 2) return fail("bad_request", "Type at least 2 characters.");
        return ok(await search(String(body.keyword)));
      case "news":
        return ok(await getNews(body.query ? String(body.query).slice(0, 80) : undefined, Math.min(Number(body.limit ?? 40), 80)));
      case "account.delete":
        return await deleteAccount(req);
      default:
        return fail("bad_request", "Unknown action", 400);
    }
  } catch (e) {
    if (e instanceof ProviderError) return fail(e.code === "not_configured" ? "not_configured" : "upstream", e.message);
    console.error(e);
    return fail("upstream", e instanceof Error ? e.message : "Unexpected error");
  }
});
