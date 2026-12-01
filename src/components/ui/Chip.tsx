import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius } from "@/theme";
import { useAccent } from "@/providers/PreferencesProvider";
import { withAlpha } from "@/lib/color";
import type { IconName } from "@/constants/genres";
import { AppText } from "./AppText";

interface Props {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  prefix?: string; // e.g. a flag emoji
}

export function Chip({ label, selected, onPress, icon, prefix }: Props) {
  const accent = useAccent();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(selected) }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          borderColor: selected ? withAlpha(accent.c, 0.8) : colors.border,
          backgroundColor: selected ? withAlpha(accent.a, 0.28) : colors.glass,
          opacity: pressed ? 0.75 : 1,
        },
      ]}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        {prefix ? <AppText style={{ fontSize: 15 }}>{prefix}</AppText> : null}
        {icon ? <Ionicons name={icon} size={14} color={selected ? accent.c : colors.textDim} /> : null}
        <AppText variant="label" color={selected ? colors.text : colors.textDim}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1 },
});
