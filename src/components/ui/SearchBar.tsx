import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, fonts, radius } from "@/theme";
import { useT } from "@/providers/PreferencesProvider";
import { AppText } from "./AppText";
import { GlassSurface } from "./GlassCard";
import { IconButton } from "./IconButton";

interface Props {
  value?: string;
  onChangeText?: (v: string) => void;
  onSubmit?: (v: string) => void;
  placeholder: string;
  autoFocus?: boolean;
  /** When set, the bar is a tappable shortcut (e.g. opens the search screen) instead of an input. */
  onPress?: () => void;
  onFilterPress?: () => void;
  filterCount?: number;
}

export function SearchBar({ value = "", onChangeText, onSubmit, placeholder, autoFocus, onPress, onFilterPress, filterCount }: Props) {
  const t = useT();
  const bar = (
    <View style={styles.bar}>
      <GlassSurface intensity={40} />
      <View style={[StyleSheet.absoluteFill, styles.border]} />
      <Ionicons name="search" size={19} color={colors.textDim} style={{ marginLeft: 16 }} />
      {onPress ? (
        <AppText dim style={{ flex: 1, marginLeft: 10 }} numberOfLines={1}>{placeholder}</AppText>
      ) : (
        <>
          <TextInput
            value={value}
            onChangeText={onChangeText}
            onSubmitEditing={() => onSubmit?.(value)}
            placeholder={placeholder}
            placeholderTextColor={colors.textFaint}
            autoFocus={autoFocus}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel={placeholder}
            style={{ flex: 1, marginLeft: 10, color: colors.text, fontFamily: fonts.body, fontSize: 15.5, height: "100%" }}
          />
          {value.length > 0 && (
            <Pressable accessibilityRole="button" accessibilityLabel={t("common.clear")} onPress={() => onChangeText?.("")} hitSlop={10} style={{ paddingRight: 16 }}>
              <Ionicons name="close-circle" size={19} color={colors.textDim} />
            </Pressable>
          )}
        </>
      )}
    </View>
  );
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <View style={{ flex: 1 }}>
        {onPress ? (
          <Pressable accessibilityRole="search" accessibilityLabel={placeholder} onPress={onPress}>
            {bar}
          </Pressable>
        ) : (
          bar
        )}
      </View>
      {onFilterPress && <IconButton icon="options" label={t("filters.title")} onPress={onFilterPress} active={Boolean(filterCount)} badge={Boolean(filterCount)} size={50} />}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: 50, borderRadius: radius.pill, overflow: "hidden", flexDirection: "row", alignItems: "center" },
  border: { borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: "rgba(10,10,18,0.35)" },
});
