import { createElement, useEffect, useMemo, useState } from "react";
import { FlatList, Modal, Platform, Pressable, TextInput, View } from "react-native";
// The native picker does not exist in browsers, so it is only loaded on phones.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const DateTimePicker: typeof import("@react-native-community/datetimepicker").default =
  Platform.OS === "web" ? ((() => null) as never) : require("@react-native-community/datetimepicker").default;
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts } from "@/theme";
import { useAccent, usePrefs, useT } from "@/providers/PreferencesProvider";
import { withAlpha } from "@/lib/color";
import { parseLocal, toLocalDateString } from "@/lib/dates";
import { COUNTRIES, flagEmoji } from "@/constants/countries";
import { AppText } from "./ui/AppText";
import { Chip } from "./ui/Chip";
import { GlassButton } from "./ui/GlassButton";
import { ScreenBackground } from "./ui/ScreenBackground";

interface CountryPickerProps {
  visible: boolean;
  onClose: () => void;
  /** single mode: called with the chosen code and closes. multiple mode: toggles a code. */
  onSelect: (code: string) => void;
  selected?: string[];
  multiple?: boolean;
  title?: string;
}

export function CountryPickerModal({ visible, onClose, onSelect, selected = [], multiple, title }: CountryPickerProps) {
  const t = useT();
  const accent = useAccent();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState("");
  const list = useMemo(() => COUNTRIES.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase())), [q]);
  useEffect(() => {
    if (!visible) setQ("");
  }, [visible]);
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <ScreenBackground />
        <View style={{ paddingTop: Platform.OS === "ios" ? 20 : insets.top + 8, paddingHorizontal: 20, gap: 14, flex: 1 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <AppText variant="title">{title ?? t("filters.country")}</AppText>
            <AppText variant="label" color={accent.c} onPress={onClose} accessibilityRole="button">{t("common.done")}</AppText>
          </View>
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={t("filters.searchCountry")}
            placeholderTextColor={colors.textFaint}
            accessibilityLabel={t("filters.searchCountry")}
            style={{ height: 46, borderRadius: 23, paddingHorizontal: 18, color: colors.text, fontFamily: fonts.body, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border }}
          />
          <FlatList
            data={list}
            keyExtractor={(c) => c.code}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
            ListEmptyComponent={<AppText dim style={{ textAlign: "center", marginTop: 30 }}>{t("common.noResults")}</AppText>}
            renderItem={({ item }) => {
              const on = selected.includes(item.code);
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => {
                    onSelect(item.code);
                    if (!multiple) onClose();
                  }}
                  style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 13, paddingHorizontal: 14, borderRadius: 16, backgroundColor: on ? withAlpha(accent.a, 0.22) : pressed ? colors.glass : "transparent" })}
                >
                  <AppText style={{ fontSize: 24 }}>{flagEmoji(item.code)}</AppText>
                  <AppText style={{ flex: 1 }}>{item.name}</AppText>
                  {on && <Ionicons name="checkmark-circle" size={20} color={accent.c} />}
                </Pressable>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

export function DateField({ label, value, onChange, min }: { label: string; value?: string; onChange: (v?: string) => void; min?: string }) {
  const { lang } = usePrefs();
  const [show, setShow] = useState(false);
  const date = value ? parseLocal(value) : new Date();
  const text = value ? new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric" }).format(date) : "—";
  const handle = (_: unknown, d?: Date) => {
    setShow(false);
    if (d) onChange(toLocalDateString(d));
  };
  if (Platform.OS === "web") {
    return (
      <View style={{ flex: 1, gap: 6 }}>
        <AppText variant="caption" dim>{label}</AppText>
        {createElement("input", {
          type: "date",
          value: value ?? "",
          min,
          "aria-label": label,
          onChange: (e: { target: { value: string } }) => onChange(e.target.value || undefined),
          style: { height: 44, borderRadius: 14, border: `1px solid ${colors.border}`, background: colors.glass, color: colors.text, padding: "0 12px", fontFamily: "inherit", colorScheme: "dark" },
        })}
      </View>
    );
  }
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <AppText variant="caption" dim>{label}</AppText>
      {Platform.OS === "ios" ? (
        <View style={{ height: 44, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.glass, justifyContent: "center", alignItems: "flex-start", paddingHorizontal: 6 }}>
          <DateTimePicker value={date} mode="date" display="compact" themeVariant="dark" minimumDate={min ? parseLocal(min) : undefined} onChange={(_, d) => d && onChange(toLocalDateString(d))} />
        </View>
      ) : (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${text}`} onPress={() => setShow(true)} style={{ height: 44, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.glass, justifyContent: "center", paddingHorizontal: 14 }}>
            <AppText>{text}</AppText>
          </Pressable>
          {show && <DateTimePicker value={date} mode="date" minimumDate={min ? parseLocal(min) : undefined} onChange={handle} />}
        </>
      )}
    </View>
  );
}

/** Lets the user choose the location used for "Near you" and the weekly picks. */
export function LocationModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { prefs, update, t } = usePrefs();
  const [country, setCountry] = useState(prefs.homeCountry);
  const [city, setCity] = useState(prefs.homeCity ?? "");
  const [picker, setPicker] = useState(false);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (visible) {
      setCountry(prefs.homeCountry);
      setCity(prefs.homeCity ?? "");
    }
  }, [visible, prefs.homeCountry, prefs.homeCity]);
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.6)" }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel={t("common.close")} />
        <View style={{ backgroundColor: colors.bgRaised, borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 22, paddingBottom: insets.bottom + 22, gap: 14, borderWidth: 1, borderColor: colors.border }}>
          <AppText variant="title">{t("location.title")}</AppText>
          <AppText dim>{t("location.help")}</AppText>
          <GlassButton title={country ? `${flagEmoji(country)}  ${COUNTRIES.find((c) => c.code === country)?.name ?? country}` : t("location.chooseCountry")} icon="earth" onPress={() => setPicker(true)} />
          <TextInput
            value={city}
            onChangeText={setCity}
            placeholder={t("location.cityPlaceholder")}
            placeholderTextColor={colors.textFaint}
            accessibilityLabel={t("filters.city")}
            style={{ height: 46, borderRadius: 23, paddingHorizontal: 18, color: colors.text, fontFamily: fonts.body, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border }}
          />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <GlassButton title={t("common.clear")} style={{ flex: 1 }} onPress={() => { update({ homeCountry: undefined, homeCity: undefined }); onClose(); }} />
            <GlassButton title={t("common.save")} variant="primary" style={{ flex: 1 }} disabled={!country} onPress={() => { update({ homeCountry: country, homeCity: city.trim() || undefined }); onClose(); }} />
          </View>
        </View>
      </View>
      <CountryPickerModal visible={picker} onClose={() => setPicker(false)} onSelect={setCountry} selected={country ? [country] : []} />
    </Modal>
  );
}

export function PresetChips<T extends string>({ options, value, onChange }: { options: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {options.map((o) => <Chip key={o.id} label={o.label} selected={o.id === value} onPress={() => onChange(o.id)} />)}
    </View>
  );
}
