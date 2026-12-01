import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts } from "@/theme";
import { useT } from "@/providers/PreferencesProvider";
import { COUNTRIES, POPULAR_COUNTRY_CODES, flagEmoji } from "@/constants/countries";
import { GENRES } from "@/constants/genres";
import type { DatePreset } from "@/lib/dates";
import { EMPTY_FILTERS, type Filters } from "@/lib/filters";
import { AppText } from "./ui/AppText";
import { Chip } from "./ui/Chip";
import { GlassButton } from "./ui/GlassButton";
import { CountryPickerModal, DateField, PresetChips } from "./pickers";

const input = {
  height: 46,
  borderRadius: 23,
  paddingHorizontal: 18,
  color: colors.text,
  fontFamily: fonts.body,
  backgroundColor: colors.glass,
  borderWidth: 1,
  borderColor: colors.border,
} as const;

interface Props {
  visible: boolean;
  filters: Filters;
  onClose: () => void;
  onApply: (f: Filters) => void;
}

export function FiltersSheet({ visible, filters, onClose, onApply }: Props) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<Filters>(filters);
  const [picker, setPicker] = useState(false);
  useEffect(() => {
    if (visible) setDraft(filters);
  }, [visible, filters]);
  const set = (patch: Partial<Filters>) => setDraft((d) => ({ ...d, ...patch }));

  const presets: { id: DatePreset; label: string }[] = [
    { id: "any", label: t("filters.dateAny") },
    { id: "today", label: t("filters.dateToday") },
    { id: "week", label: t("filters.dateWeek") },
    { id: "weekend", label: t("filters.dateWeekend") },
    { id: "month", label: t("filters.dateMonth") },
    { id: "3months", label: t("filters.date3Months") },
    { id: "custom", label: t("filters.dateCustom") },
  ];
  const countryChips = Array.from(new Set([...(draft.countryCode ? [draft.countryCode] : []), ...POPULAR_COUNTRY_CODES]));

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.6)" }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel={t("common.close")} />
        <View style={{ maxHeight: "88%", backgroundColor: colors.bgRaised, borderTopLeftRadius: 32, borderTopRightRadius: 32, borderWidth: 1, borderColor: colors.border }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingBottom: 6 }}>
            <AppText variant="title" accessibilityRole="header">{t("filters.title")}</AppText>
            <AppText variant="label" dim onPress={() => setDraft({ ...EMPTY_FILTERS })} accessibilityRole="button">{t("filters.reset")}</AppText>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20, gap: 22 }} keyboardShouldPersistTaps="handled">
            <Section title={t("filters.country")}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                <Chip label={t("filters.any")} selected={!draft.countryCode} onPress={() => set({ countryCode: undefined })} />
                {countryChips.map((c) => (
                  <Chip key={c} label={COUNTRIES.find((x) => x.code === c)?.name ?? c} prefix={flagEmoji(c)} selected={draft.countryCode === c} onPress={() => set({ countryCode: c, continent: undefined })} />
                ))}
                <Chip label={t("filters.moreCountries")} icon="chevron-forward" onPress={() => setPicker(true)} />
              </View>
            </Section>
            <Section title={t("filters.city")}>
              <TextInput value={draft.city ?? ""} onChangeText={(v) => set({ city: v })} placeholder={t("filters.cityPlaceholder")} placeholderTextColor={colors.textFaint} accessibilityLabel={t("filters.city")} style={input} />
            </Section>
            <Section title={t("filters.date")}>
              <PresetChips options={presets} value={draft.preset} onChange={(p) => set({ preset: p })} />
              {draft.preset === "custom" && (
                <View style={{ flexDirection: "row", gap: 12, marginTop: 6 }}>
                  <DateField label={t("filters.from")} value={draft.from} onChange={(v) => set({ from: v })} />
                  <DateField label={t("filters.to")} value={draft.to} min={draft.from} onChange={(v) => set({ to: v })} />
                </View>
              )}
            </Section>
            <Section title={t("filters.genre")}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                <Chip label={t("filters.any")} selected={!draft.genreId} onPress={() => set({ genreId: undefined })} />
                {GENRES.map((g) => <Chip key={g.id} label={g.label} icon={g.icon} selected={draft.genreId === g.id} onPress={() => set({ genreId: g.id })} />)}
              </View>
            </Section>
            <Section title={t("filters.artist")}>
              <TextInput value={draft.artistName ?? ""} onChangeText={(v) => set({ artistName: v })} placeholder={t("filters.artistPlaceholder")} placeholderTextColor={colors.textFaint} accessibilityLabel={t("filters.artist")} style={input} />
            </Section>
            <Section title={t("filters.venue")}>
              <TextInput value={draft.venueId ? draft.venueLabel ?? "" : draft.venueName ?? ""} onChangeText={(v) => set({ venueName: v, venueId: undefined, venueLabel: undefined })} placeholder={t("filters.venuePlaceholder")} placeholderTextColor={colors.textFaint} accessibilityLabel={t("filters.venue")} style={input} />
            </Section>
          </ScrollView>
          <View style={{ flexDirection: "row", gap: 12, padding: 20, paddingBottom: insets.bottom + 16 }}>
            <GlassButton title={t("common.cancel")} onPress={onClose} style={{ flex: 1 }} />
            <GlassButton title={t("filters.apply")} variant="primary" onPress={() => { onApply(draft); onClose(); }} style={{ flex: 1.4 }} />
          </View>
        </View>
      </View>
      <CountryPickerModal visible={picker} onClose={() => setPicker(false)} onSelect={(c) => set({ countryCode: c, continent: undefined })} selected={draft.countryCode ? [draft.countryCode] : []} />
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <AppText variant="heading">{title}</AppText>
      {children}
    </View>
  );
}
