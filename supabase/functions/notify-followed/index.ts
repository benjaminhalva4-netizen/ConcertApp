// Scheduled job: pushes a notification when a followed artist gets a NEW concert.
// Protected by a shared secret (header x-cron-secret) because it is called by pg_cron, not by a user.
import { admin } from "../_shared/cache.ts";
import { cors, json } from "../_shared/http.ts";
import * as tm from "../_shared/ticketmaster.ts";

const MAX_ARTISTS_PER_RUN = 50;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const COPY = {
  en: (artist: string, city: string) => ({ title: `New show: ${artist}`, body: city ? `${artist} just announced a concert in ${city}.` : `${artist} just announced a new concert.` }),
  nl: (artist: string, city: string) => ({ title: `Nieuwe show: ${artist}`, body: city ? `${artist} heeft net een concert in ${city} aangekondigd.` : `${artist} heeft net een nieuw concert aangekondigd.` }),
};

async function sendPush(messages: Record<string, unknown>[]) {
  const dead: string[] = [];
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100);
    const res = await fetch("https://exp.host/--/api/v2/push/send", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(chunk) });
    if (!res.ok) { console.error("expo push failed", res.status); continue; }
    const { data } = await res.json();
    (data ?? []).forEach((t: { status: string; details?: { error?: string } }, idx: number) => {
      if (t.status === "error" && t.details?.error === "DeviceNotRegistered") dead.push(String(chunk[idx].to));
    });
  }
  return dead;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret || req.headers.get("x-cron-secret") !== secret) return json({ error: "unauthorized" }, 401);
  if (!tm.ticketmasterConfigured()) return json({ ok: false, reason: "TICKETMASTER_API_KEY not set" });

  const db = admin();
  const { data: follows } = await db.from("followed_artists").select("user_id, artist_id, name").like("artist_id", "tm:%");
  const byArtist = new Map<string, { name: string; users: Set<string> }>();
  for (const f of follows ?? []) {
    const entry = byArtist.get(f.artist_id) ?? { name: f.name, users: new Set<string>() };
    entry.users.add(f.user_id);
    byArtist.set(f.artist_id, entry);
  }

  const userIds = [...new Set((follows ?? []).map((f) => f.user_id))];
  if (userIds.length === 0) return json({ ok: true, artists: 0, sent: 0 });
  const { data: prefs } = await db.from("user_preferences").select("user_id, language").in("user_id", userIds).eq("notify_followed", true);
  const lang = new Map((prefs ?? []).map((p) => [p.user_id, p.language === "nl" ? "nl" : "en"] as const));
  const { data: subs } = await db.from("notification_subscriptions").select("user_id, expo_push_token").in("user_id", [...lang.keys()]);

  let sent = 0;
  const dead: string[] = [];
  let processed = 0;
  for (const [artistId, { name, users }] of byArtist) {
    if (processed++ >= MAX_ARTISTS_PER_RUN) break;
    await sleep(250); // stay well under the provider's rate limit
    try {
      const res = await tm.searchEvents({ artistId, sort: "date,asc", size: 50, startDate: new Date().toISOString() });
      const { data: seenRows } = await db.from("artist_event_seen").select("event_id").eq("artist_id", artistId);
      const seen = new Set((seenRows ?? []).map((r) => r.event_id));
      const fresh = res.items.filter((e) => !seen.has(e.id));
      if (fresh.length === 0) continue;
      await db.from("artist_event_seen").upsert(fresh.map((e) => ({ artist_id: artistId, event_id: e.id })));
      if (seen.size === 0) continue; // first run for this artist: remember what exists, do not notify
      const messages: Record<string, unknown>[] = [];
      for (const ev of fresh.slice(0, 3)) {
        for (const uid of users) {
          const l = lang.get(uid);
          if (!l) continue;
          const c = COPY[l](name, ev.venue.city);
          for (const s of (subs ?? []).filter((x) => x.user_id === uid)) messages.push({ to: s.expo_push_token, title: c.title, body: c.body, data: { eventId: ev.id }, sound: null });
        }
      }
      if (messages.length) { sent += messages.length; dead.push(...(await sendPush(messages))); }
    } catch (e) {
      console.error("artist failed", artistId, e instanceof Error ? e.message : e);
    }
  }
  if (dead.length) await db.from("notification_subscriptions").delete().in("expo_push_token", dead);
  return json({ ok: true, artists: processed, sent, removedTokens: dead.length });
});
