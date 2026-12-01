import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as Haptics from "expo-haptics";
import type { ArtistRef, ConcertEvent } from "@/types";
import { KEYS, getJSON, setJSON } from "@/lib/storage";
import { supabase } from "@/lib/supabase";
import { useAuth } from "./AuthProvider";

interface Store {
  artists: Record<string, ArtistRef>;
  events: Record<string, ConcertEvent>;
  following: Record<string, ArtistRef>;
}
const EMPTY: Store = { artists: {}, events: {}, following: {} };

interface FavState extends Store {
  ready: boolean;
  isFavArtist: (id: string) => boolean;
  isFavEvent: (id: string) => boolean;
  isFollowing: (id: string) => boolean;
  toggleFavArtist: (a: ArtistRef) => void;
  toggleFavEvent: (e: ConcertEvent) => void;
  toggleFollow: (a: ArtistRef) => void;
}

const Ctx = createContext<FavState | null>(null);

const artistRow = (uid: string, a: ArtistRef) => ({ user_id: uid, artist_id: a.id, name: a.name, image_url: a.imageUrl ?? null, genre: a.genre ?? null });
const eventRow = (uid: string, e: ConcertEvent) => ({ user_id: uid, event_id: e.id, snapshot: e, starts_on: e.localDate, is_festival: e.isFestival });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const artistFrom = (r: any): ArtistRef => ({ id: r.artist_id, name: r.name, imageUrl: r.image_url ?? undefined, genre: r.genre ?? undefined });

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [store, setStore] = useState<Store>(EMPTY);
  const [ready, setReady] = useState(false);
  const storeRef = useRef(store);
  storeRef.current = store;
  const syncedFor = useRef<string | null>(null);

  const commit = useCallback((next: Store) => {
    setStore(next);
    setJSON(KEYS.favorites, next);
  }, []);

  useEffect(() => {
    getJSON<Store>(KEYS.favorites, EMPTY).then((s) => {
      setStore({ ...EMPTY, ...s });
      setReady(true);
    });
  }, []);

  // Sign-in: merge what the guest saved locally with what the account already has, then upload the difference.
  const uid = user?.id;
  useEffect(() => {
    if (!ready || !uid || syncedFor.current === uid) return;
    syncedFor.current = uid;
    (async () => {
      const [fa, fe, fo] = await Promise.all([
        supabase.from("favorite_artists").select("*").eq("user_id", uid),
        supabase.from("favorite_events").select("snapshot").eq("user_id", uid),
        supabase.from("followed_artists").select("*").eq("user_id", uid),
      ]);
      if (fa.error || fe.error || fo.error) {
        syncedFor.current = null;
        return;
      }
      const local = storeRef.current;
      const merged: Store = {
        artists: { ...local.artists, ...Object.fromEntries((fa.data ?? []).map((r) => [r.artist_id, artistFrom(r)])) },
        events: { ...local.events, ...Object.fromEntries((fe.data ?? []).map((r) => [(r.snapshot as ConcertEvent).id, r.snapshot as ConcertEvent])) },
        following: { ...local.following, ...Object.fromEntries((fo.data ?? []).map((r) => [r.artist_id, artistFrom(r)])) },
      };
      const remoteA = new Set((fa.data ?? []).map((r) => r.artist_id));
      const remoteE = new Set((fe.data ?? []).map((r) => (r.snapshot as ConcertEvent).id));
      const remoteF = new Set((fo.data ?? []).map((r) => r.artist_id));
      const upA = Object.values(merged.artists).filter((a) => !remoteA.has(a.id)).map((a) => artistRow(uid, a));
      const upE = Object.values(merged.events).filter((e) => !remoteE.has(e.id)).map((e) => eventRow(uid, e));
      const upF = Object.values(merged.following).filter((a) => !remoteF.has(a.id)).map((a) => artistRow(uid, a));
      await Promise.all([
        upA.length ? supabase.from("favorite_artists").upsert(upA) : null,
        upE.length ? supabase.from("favorite_events").upsert(upE) : null,
        upF.length ? supabase.from("followed_artists").upsert(upF) : null,
      ]);
      commit(merged);
    })();
  }, [ready, uid, commit]);

  useEffect(() => {
    if (!uid) syncedFor.current = null;
  }, [uid]);

  const toggle = useCallback(
    <K extends keyof Store>(key: K, id: string, item: Store[K][string], table: string, row: (u: string) => object, idCol: string) => {
      const prev = storeRef.current;
      const exists = Boolean(prev[key][id]);
      const nextMap = { ...prev[key] } as Record<string, unknown>;
      if (exists) delete nextMap[id];
      else nextMap[id] = item;
      commit({ ...prev, [key]: nextMap } as Store);
      Haptics.selectionAsync().catch(() => undefined);
      if (!uid) return;
      const op = exists
        ? supabase.from(table).delete().eq("user_id", uid).eq(idCol, id)
        : supabase.from(table).upsert(row(uid));
      op.then(({ error }) => {
        if (error) {
          console.warn(`favorites sync failed (${table})`, error.message);
          commit(prev); // roll back so the UI never claims something that was not saved
        }
      });
    },
    [uid, commit],
  );

  const value = useMemo<FavState>(
    () => ({
      ...store,
      ready,
      isFavArtist: (id) => Boolean(store.artists[id]),
      isFavEvent: (id) => Boolean(store.events[id]),
      isFollowing: (id) => Boolean(store.following[id]),
      toggleFavArtist: (a) => toggle("artists", a.id, a, "favorite_artists", (u) => artistRow(u, a), "artist_id"),
      toggleFavEvent: (e) => toggle("events", e.id, e, "favorite_events", (u) => eventRow(u, e), "event_id"),
      toggleFollow: (a) => toggle("following", a.id, a, "followed_artists", (u) => artistRow(u, a), "artist_id"),
    }),
    [store, ready, toggle],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useFavorites = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useFavorites must be used inside <FavoritesProvider>");
  return v;
};
