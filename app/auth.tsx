import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from "react-native";
import { router } from "expo-router";
import { Screen, useStackPadding } from "@/components/ui/Screen";
import { AppText } from "@/components/ui/AppText";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassCard } from "@/components/ui/GlassCard";
import { IconButton } from "@/components/ui/IconButton";
import { useAuth } from "@/providers/AuthProvider";
import { usePrefs } from "@/providers/PreferencesProvider";
import { isSupabaseConfigured } from "@/lib/env";
import { colors, fonts } from "@/theme";

const field = { height: 50, borderRadius: 25, paddingHorizontal: 20, color: colors.text, fontFamily: fonts.body, fontSize: 15.5, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border } as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthScreen() {
  const insets = useStackPadding();
  const { t } = usePrefs();
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setInfo(null);
    if (!EMAIL_RE.test(email.trim())) return setError(t("auth.invalidEmail"));
    if (password.length < 8) return setError(t("auth.shortPassword"));
    setBusy(true);
    if (mode === "in") {
      const err = await signIn(email, password);
      setBusy(false);
      if (err) setError(err);
      else router.back();
    } else {
      const res = await signUp(email, password);
      setBusy(false);
      if (res.error) setError(res.error);
      else if (res.needsConfirmation) setInfo(t("auth.confirmEmail"));
      else router.back();
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 24, paddingBottom: insets.bottom + 20, gap: 18 }} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <AppText variant="display" accessibilityRole="header">{mode === "in" ? t("auth.signIn") : t("auth.createAccount")}</AppText>
            <IconButton icon="close" label={t("common.close")} onPress={() => router.back()} />
          </View>
          <AppText dim>{t("auth.subtitle")}</AppText>
          {!isSupabaseConfigured ? (
            <GlassCard><AppText>{t("err.notConfigured")}</AppText></GlassCard>
          ) : (
            <GlassCard>
              <View style={{ gap: 12 }}>
                <TextInput value={email} onChangeText={setEmail} placeholder={t("auth.email")} placeholderTextColor={colors.textFaint} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" accessibilityLabel={t("auth.email")} style={field} />
                <TextInput value={password} onChangeText={setPassword} placeholder={t("auth.password")} placeholderTextColor={colors.textFaint} secureTextEntry autoCapitalize="none" autoComplete={mode === "in" ? "current-password" : "new-password"} textContentType={mode === "in" ? "password" : "newPassword"} onSubmitEditing={submit} accessibilityLabel={t("auth.password")} style={field} />
                {error && <AppText color={colors.danger} accessibilityLiveRegion="polite">{error}</AppText>}
                {info && <AppText color={colors.success} accessibilityLiveRegion="polite">{info}</AppText>}
                <GlassButton title={mode === "in" ? t("auth.signIn") : t("auth.createAccount")} variant="primary" size="lg" loading={busy} onPress={submit} />
                <AppText variant="label" dim style={{ textAlign: "center" }} accessibilityRole="button" onPress={() => { setMode(mode === "in" ? "up" : "in"); setError(null); setInfo(null); }}>
                  {mode === "in" ? t("auth.noAccount") : t("auth.haveAccount")}
                </AppText>
              </View>
            </GlassCard>
          )}
          <GlassButton title={t("auth.continueGuest")} onPress={() => router.back()} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
