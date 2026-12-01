import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme";
import { useAccent } from "@/providers/PreferencesProvider";
import { withAlpha } from "@/lib/color";
import type { IconName } from "@/constants/genres";
import { GlassSurface } from "./GlassCard";

interface Props {
  icon: IconName;
  onPress: () => void;
  label: string;
  active?: boolean;
  size?: number;
  style?: StyleProp<ViewStyle>;
  badge?: boolean;
}

export function IconButton({ icon, onPress, label, active, size = 44, style, badge }: Props) {
  const accent = useAccent();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: Boolean(active) }}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [
        { width: size, height: size, borderRadius: size / 2, overflow: "hidden", opacity: pressed ? 0.7 : 1, transform: [{ scale: pressed ? 0.94 : 1 }] },
        style,
      ]}
    >
      <GlassSurface intensity={40} />
      <View
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: size / 2, borderWidth: 1, borderColor: active ? withAlpha(accent.c, 0.7) : colors.border, backgroundColor: active ? withAlpha(accent.a, 0.25) : "rgba(10,10,18,0.35)" },
        ]}
      />
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <Ionicons name={icon} size={size * 0.46} color={active ? accent.c : colors.text} />
      </View>
      {badge && <View style={{ position: "absolute", top: 9, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: accent.c }} />}
    </Pressable>
  );
}
