import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import * as ImagePicker from "expo-image-picker";
import { supabase } from "@/lib/supabase";
import { isSupabaseConfigured } from "@/lib/env";

interface Profile {
  displayName?: string;
  avatarUrl?: string;
}

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string) => Promise<{ error?: string; needsConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  updateDisplayName: (name: string) => Promise<string | null>;
  pickAndUploadAvatar: () => Promise<string | null>;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile>({});
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const uid = session?.user.id;
  useEffect(() => {
    if (!uid) {
      setProfile({});
      return;
    }
    supabase
      .from("profiles")
      .select("display_name, avatar_url")
      .eq("id", uid)
      .maybeSingle()
      .then(({ data }) => setProfile({ displayName: data?.display_name ?? undefined, avatarUrl: data?.avatar_url ?? undefined }));
  }, [uid]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return error?.message ?? null;
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
    if (error) return { error: error.message };
    return { needsConfirmation: !data.session };
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const updateDisplayName = useCallback(
    async (name: string) => {
      if (!uid) return "Not signed in";
      const { error } = await supabase.from("profiles").update({ display_name: name.trim() || null }).eq("id", uid);
      if (!error) setProfile((p) => ({ ...p, displayName: name.trim() || undefined }));
      return error?.message ?? null;
    },
    [uid],
  );

  const pickAndUploadAvatar = useCallback(async () => {
    if (!uid) return "Not signed in";
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (res.canceled || !res.assets[0]) return null;
    try {
      const body = await (await fetch(res.assets[0].uri)).arrayBuffer();
      const path = `${uid}/avatar.jpg`;
      const up = await supabase.storage.from("avatars").upload(path, body, { contentType: "image/jpeg", upsert: true });
      if (up.error) return up.error.message;
      const url = `${supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
      const { error } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", uid);
      if (error) return error.message;
      setProfile((p) => ({ ...p, avatarUrl: url }));
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : "Upload failed";
    }
  }, [uid]);

  const value = useMemo<AuthState>(
    () => ({ session, user: session?.user ?? null, profile, loading, signIn, signUp, signOut, updateDisplayName, pickAndUploadAvatar }),
    [session, profile, loading, signIn, signUp, signOut, updateDisplayName, pickAndUploadAvatar],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside <AuthProvider>");
  return v;
};
