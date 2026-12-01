import { useState, type ReactNode } from "react";
import { Linking, Pressable, ScrollView, Switch, TextInput, View } from "react-native";
import { Image } from "expo-image";
import Constants from "expo-constants";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen, useTabPadding } from "@/components/ui/Screen";
import { AppText } from "@/components/ui/AppText";
import { Chip } from "@/components/ui/Chip";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassCard } from "@/components/ui/GlassCard";
import { CountryPickerModal, LocationModal } from "@/components/pickers";
import { useAuth } from "@/providers/AuthProvider";
import { useFavorites } from "@/providers/FavoritesProvider";
import { usePrefs } from "@/providers/PreferencesProvider";
import { ACCENTS, colors, fonts } from "@/theme";
import { withAlpha } from "@/lib/color";
import { api } from "@/lib/api";
import { showAlert } from "@/lib/dialog";
import { initials } from "@/lib/format";
import { registerForPush, requestPermission, unregisterPush } from "@/lib/notifications";
import { BRAND } from "@/constants/brand";
import { GENRES } from "@/constants/genres";
import { COUNTRIES, countryName, flagEmoji } from "@/constants/countries";
import { isSupabaseConfigured } from "@/lib/env";
import type { LanguagePref, Preferences, ThemeId } from "@/types";

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ paddingHorizontal: 20, marginBottom: 18 }}>
      <AppText variant="heading" style={{ marginBottom: 10, marginLeft: 4 }}>{title}</AppText>
      <GlassCard><View style={{ gap: 14 }}>{children}</View></GlassCard>
    </View>
  );
}

function ToggleRow({ label, hint, value, onValueChange }: { label: string; hint?: string; value: boolean; onValueChange: (v: boolean) => void }) {
  const { accent } = usePrefs();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <View style={{ flex: 1 }}>
        <AppText>{label}</AppText>
        {hint ? <AppText variant="caption" faint>{hint}</AppText> : null}
      </View>
      <Switch accessibilityLabel={label} value={value} onValueChange={onValueChange} trackColor={{ false: "rgba(255,255,255,0.15)", true: withAlpha(accent.a, 0.7) }} thumbColor={value ? accent.c : "#d4d2de"} />
    </View>
  );
}

export default function ProfileScreen() {
  const pad = useTabPadding();
  const { t, prefs, update, accent } = usePrefs();
  const { user, profile, signOut, updateDisplayName, pickAndUploadAvatar } = useAuth();
  const { artists, events, following } = useFavorites();
  const [locOpen, setLocOpen] = useState(false);
  const [countriesOpen, setCountriesOpen] = useState(false);
  const [name, setName] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const shownName = profile.displayName ?? user?.email?.split("@")[0];

  const toggleNotify = async (key: "notifyReminders" | "notifyFollowed" | "notifyTours", value: boolean) => {
    if (value) {
      // Permission is requested here, from an explicit action, never on app start.
      const perm = await requestPermission();
      if (perm !== "granted") {
        showAlert(t("notif.deniedTitle"), t("notif.deniedBody"), [{ text: t("common.cancel"), style: "cancel" }, { text: t("notif.openSettings"), onPress: () => Linking.openSettings() }]);
        return;
      }
      if (key !== "notifyReminders") {
        if (!user) {
          showAlert(t("notif.signInTitle"), t("notif.signInBody"), [{ text: t("common.cancel"), style: "cancel" }, { text: t("auth.signIn"), onPress: () => router.push("/auth") }]);
          return;
        }
        const r = await registerForPush(user.id);
        if (!r.ok) {
          showAlert(t("notif.pushUnavailableTitle"), t(r.reason === "not_device" ? "notif.pushNotDevice" : r.reason === "no_project_id" ? "notif.pushNoProject" : "notif.pushError"));
          return;
        }
      }
    }
    update({ [key]: value } as Partial<Preferences>);
    if (!value && user) {
      const other = key === "notifyFollowed" ? prefs.notifyTours : prefs.notifyFollowed;
      if (key !== "notifyReminders" && !other) unregisterPush(user.id).catch(() => undefined);
    }
  };

  const changeAvatar = async () => {
    setBusy(true);
    const err = await pickAndUploadAvatar();
    setBusy(false);
    if (err) showAlert(t("common.error"), err);
  };

  const saveName = async () => {
    if (name === undefined) return;
    const err = await updateDisplayName(name);
    if (err) showAlert(t("common.error"), err);
    else setName(undefined);
  };

  const confirmDelete = () =>
    showAlert(t("profile.deleteTitle"), t("profile.deleteBody"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("profile.deleteConfirm"),
        style: "destructive",
        onPress: async () => {
          try {
            await api.deleteAccount();
            await signOut();
          } catch (e) {
            showAlert(t("common.error"), e instanceof Error ? e.message : t("err.generic"));
          }
        },
      },
    ]);

  const goFav = (tab: string) => router.navigate({ pathname: "/favorites", params: { tab } });
  const togglePref = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const langs: [LanguagePref, string][] = [["system", t("profile.langSystem")], ["en", "English"], ["nl", "Nederlands"]];

  return (
    <Screen>
      <ScrollView contentContainerStyle={pad} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <AppText variant="display" style={{ paddingHorizontal: 20, marginBottom: 20 }} accessibilityRole="header">{t("tab.profile")}</AppText>

        <Card title={t("profile.account")}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={t("profile.changePhoto")} disabled={!user || busy} onPress={changeAvatar} style={{ width: 72, height: 72, borderRadius: 36, overflow: "hidden", borderWidth: 2, borderColor: accent.c, alignItems: "center", justifyContent: "center", backgroundColor: colors.bgRaised }}>
              {profile.avatarUrl ? <Image source={{ uri: profile.avatarUrl }} style={{ width: 72, height: 72 }} /> : shownName ? <AppText variant="title">{initials(shownName)}</AppText> : <Ionicons name="person" size={30} color={colors.textDim} />}
            </Pressable>
            <View style={{ flex: 1 }}>
              <AppText variant="heading">{shownName ?? t("profile.guest")}</AppText>
              <AppText variant="caption" dim>{user?.email ?? t("profile.guestHint")}</AppText>
              {user && <AppText variant="caption" color={accent.c} onPress={changeAvatar} accessibilityRole="button">{busy ? t("common.loading") : t("profile.changePhoto")}</AppText>}
            </View>
          </View>
          {user ? (
            <>
              <TextInput
                value={name ?? profile.displayName ?? ""}
                onChangeText={setName}
                onEndEditing={saveName}
                placeholder={t("profile.displayName")}
                placeholderTextColor={colors.textFaint}
                accessibilityLabel={t("profile.displayName")}
                style={{ height: 46, borderRadius: 23, paddingHorizontal: 18, color: colors.text, fontFamily: fonts.body, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border }}
              />
              {name !== undefined && <GlassButton title={t("common.save")} variant="primary" onPress={saveName} />}
              <GlassButton title={t("auth.signOut")} icon="log-out-outline" onPress={signOut} />
            </>
          ) : (
            isSupabaseConfigured && <GlassButton title={t("auth.signInOrCreate")} icon="log-in-outline" variant="primary" onPress={() => router.push("/auth")} />
          )}
        </Card>

        <View style={{ flexDirection: "row", gap: 10, paddingHorizontal: 20, marginBottom: 18 }}>
          {([["artists", Object.keys(artists).length, t("fav.tabArtists")], ["concerts", Object.values(events).filter((e) => !e.isFestival).length, t("fav.tabConcerts")], ["artists", Object.keys(following).length, t("fav.following")]] as [string, number, string][]).map(([tab, n, label], i) => (
            <Pressable key={i} accessibilityRole="button" accessibilityLabel={`${label}: ${n}`} style={{ flex: 1 }} onPress={() => goFav(tab)}>
              <GlassCard radius={22}><View style={{ alignItems: "center", gap: 2 }}><AppText variant="title">{n}</AppText><AppText variant="caption" dim numberOfLines={1}>{label}</AppText></View></GlassCard>
            </Pressable>
          ))}
        </View>

        <Card title={t("profile.notifications")}>
          <ToggleRow label={t("profile.notifyReminders")} hint={t("profile.notifyRemindersHint")} value={prefs.notifyReminders} onValueChange={(v) => toggleNotify("notifyReminders", v)} />
          <ToggleRow label={t("profile.notifyFollowed")} hint={t("profile.notifyFollowedHint")} value={prefs.notifyFollowed} onValueChange={(v) => toggleNotify("notifyFollowed", v)} />
          <ToggleRow label={t("profile.notifyTours")} hint={t("profile.notifyToursHint")} value={prefs.notifyTours} onValueChange={(v) => toggleNotify("notifyTours", v)} />
        </Card>

        <Card title={t("profile.location")}>
          <GlassButton title={prefs.homeCountry ? `${flagEmoji(prefs.homeCountry)}  ${[prefs.homeCity, countryName(prefs.homeCountry)].filter(Boolean).join(", ")}` : t("location.choose")} icon="location" onPress={() => setLocOpen(true)} />
        </Card>

        <Card title={t("profile.countries")}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {prefs.preferredCountries.map((c) => <Chip key={c} label={COUNTRIES.find((x) => x.code === c)?.name ?? c} prefix={flagEmoji(c)} selected onPress={() => update({ preferredCountries: togglePref(prefs.preferredCountries, c) })} />)}
            <Chip label={t("profile.addCountry")} icon="add" onPress={() => setCountriesOpen(true)} />
          </View>
        </Card>

        <Card title={t("profile.genres")}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {GENRES.map((g) => <Chip key={g.id} label={g.label} icon={g.icon} selected={prefs.preferredGenres.includes(g.id)} onPress={() => update({ preferredGenres: togglePref(prefs.preferredGenres, g.id) })} />)}
          </View>
        </Card>

        <Card title={t("profile.theme")}>
          <View style={{ flexDirection: "row", gap: 10 }}>
            {(Object.keys(ACCENTS) as ThemeId[]).map((id) => (
              <Pressable key={id} accessibilityRole="button" accessibilityState={{ selected: prefs.theme === id }} accessibilityLabel={ACCENTS[id].name} onPress={() => update({ theme: id })} style={{ flex: 1, alignItems: "center", gap: 8, padding: 12, borderRadius: 20, borderWidth: 1.5, borderColor: prefs.theme === id ? ACCENTS[id].c : colors.border, backgroundColor: colors.glass }}>
                <View style={{ flexDirection: "row" }}>
                  {[ACCENTS[id].a, ACCENTS[id].b, ACCENTS[id].c].map((c, i) => <View key={i} style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: c, marginLeft: i ? -6 : 0 }} />)}
                </View>
                <AppText variant="caption">{ACCENTS[id].name}</AppText>
              </Pressable>
            ))}
          </View>
        </Card>

        <Card title={t("profile.language")}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {langs.map(([id, label]) => <Chip key={id} label={label} selected={prefs.language === id} onPress={() => update({ language: id })} />)}
          </View>
        </Card>

        <Card title={t("profile.about")}>
          <AppText variant="body">{`${BRAND.name} ${Constants.expoConfig?.version ?? ""}`}</AppText>
          <AppText variant="caption" dim>{t("profile.attribution")}</AppText>
          {user && <GlassButton title={t("profile.deleteTitle")} icon="trash-outline" variant="danger" onPress={confirmDelete} />}
        </Card>
      </ScrollView>
      <LocationModal visible={locOpen} onClose={() => setLocOpen(false)} />
      <CountryPickerModal visible={countriesOpen} multiple onClose={() => setCountriesOpen(false)} onSelect={(c) => update({ preferredCountries: togglePref(prefs.preferredCountries, c) })} selected={prefs.preferredCountries} title={t("profile.countries")} />
    </Screen>
  );
}
