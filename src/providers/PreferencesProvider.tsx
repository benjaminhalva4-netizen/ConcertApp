import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ACCENTS, type Accent } from "@/theme";
import type { Preferences } from "@/types";
import { KEYS, getJSON, setJSON } from "@/lib/storage";
import { supabase } from "@/lib/supabase";
import { resolveLanguage, translate, type Lang, type TKey } from "@/i18n";
import { useAuth } from "./AuthProvider";

export const DEFAULT_PREFS: Preferences = {
  preferredCountries: [],
  preferredGenres: [],
  language: "system",
  theme: "aurora",
  notifyReminders: false,
  notifyFollowed: false,
  notifyTours: false,
};

interface PrefsState {
  prefs: Preferences;
  ready: boolean;
  update: (patch: Partial<Preferences>) => void;
  accent: Accent;
  lang: Lang;
  t: (key: TKey, vars?: Record<string, string | number>) => string;
}

const Ctx = createContext<PrefsState | null>(null);

const toRow = (uid: string, p: Preferences) => ({
  user_id: uid,
  home_country: p.homeCountry ?? null,
  home_city: p.homeCity ?? null,
  preferred_countries: p.preferredCountries,
  preferred_genres: p.preferredGenres,
  language: p.language,
  theme: p.theme,
  notify_reminders: p.notifyReminders,
  notify_followed: p.notifyFollowed,
  notify_tours: p.notifyTours,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const fromRow = (r: any): Preferences => ({
  homeCountry: r.home_country ?? undefined,
  homeCity: r.home_city ?? undefined,
  preferredCountries: r.preferred_countries ?? [],
  preferredGenres: r.preferred_genres ?? [],
  language: r.language ?? "system",
  theme: r.theme ?? "aurora",
  notifyReminders: Boolean(r.notify_reminders),
  notifyFollowed: Boolean(r.notify_followed),
  notifyTours: Boolean(r.notify_tours),
});

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<Preferences>(DEFAULT_PREFS);
  const [ready, setReady] = useState(false);
  const syncedFor = useRef<string | null>(null);

  useEffect(() => {
    getJSON<Preferences>(KEYS.prefs, DEFAULT_PREFS).then((p) => {
      setPrefs({ ...DEFAULT_PREFS, ...p });
      setReady(true);
    });
  }, []);

  // On sign-in: remote preferences (if the user already saved some) win, otherwise push the local ones.
  const uid = user?.id;
  useEffect(() => {
    if (!ready || !uid || syncedFor.current === uid) return;
    syncedFor.current = uid;
    (async () => {
      const { data } = await supabase.from("user_preferences").select("*").eq("user_id", uid).maybeSingle();
      const remoteHasData =
        data && (data.home_country || data.preferred_genres?.length || data.preferred_countries?.length || data.theme !== "aurora");
      if (remoteHasData) {
        const merged = { ...DEFAULT_PREFS, ...fromRow(data) };
        setPrefs(merged);
        setJSON(KEYS.prefs, merged);
      } else {
        await supabase.from("user_preferences").upsert(toRow(uid, prefs));
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, uid]);

  useEffect(() => {
    if (!uid) syncedFor.current = null;
  }, [uid]);

  const update = useCallback(
    (patch: Partial<Preferences>) => {
      setPrefs((prev) => {
        const next = { ...prev, ...patch };
        setJSON(KEYS.prefs, next);
        if (uid) supabase.from("user_preferences").upsert(toRow(uid, next)).then(({ error }) => error && console.warn("prefs sync", error.message));
        return next;
      });
    },
    [uid],
  );

  const lang = resolveLanguage(prefs.language);
  const t = useCallback((key: TKey, vars?: Record<string, string | number>) => translate(lang, key, vars), [lang]);
  const value = useMemo<PrefsState>(
    () => ({ prefs, ready, update, accent: ACCENTS[prefs.theme] ?? ACCENTS.aurora, lang, t }),
    [prefs, ready, update, lang, t],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const usePrefs = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePrefs must be used inside <PreferencesProvider>");
  return v;
};
export const useT = () => usePrefs().t;
export const useAccent = () => usePrefs().accent;
