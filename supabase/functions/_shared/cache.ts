import { createClient } from "npm:@supabase/supabase-js@2";

export const admin = () =>
  createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

/**
 * Read-through cache in public.cached_concert_metadata.
 * Respects provider rate limits and keeps the app usable when a provider is briefly down:
 * if a refresh fails and an expired copy exists, the expired copy is served instead.
 */
export async function cached<T>(key: string, ttlSeconds: number, fn: () => Promise<T>): Promise<T> {
  const db = admin();
  const { data: row } = await db.from("cached_concert_metadata").select("payload, expires_at").eq("cache_key", key).maybeSingle();
  if (row && new Date(row.expires_at).getTime() > Date.now()) return row.payload as T;
  try {
    const fresh = await fn();
    await db.from("cached_concert_metadata").upsert({
      cache_key: key,
      payload: fresh as unknown,
      fetched_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + ttlSeconds * 1000).toISOString(),
    });
    return fresh;
  } catch (e) {
    if (row) return row.payload as T;
    throw e;
  }
}
