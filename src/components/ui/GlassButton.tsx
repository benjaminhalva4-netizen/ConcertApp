import { useRef } from "react";
import { ActivityIndicator, Animated, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { colors, radius } from "@/theme";
import { useAccent } from "@/providers/PreferencesProvider";
import { withAlpha } from "@/lib/color";
import type { IconName } from "@/constants/genres";
import { AppText } from "./AppText";
import { GlassSurface } from "./GlassCard";

interface Props {
  title: string;
  onPress?: () => void;
  icon?: IconName;
  variant?: "glass" | "primary" | "ghost" | "danger";
  size?: "md" | "lg";
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function GlassButton({ title, onPress, icon, variant = "glass", size = "md", loading, disabled, style, accessibilityLabel }: Props) {
  const accent = useAccent();
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v: number) => Animated.spring(scale, { toValue: v, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  const primary = variant === "primary";
  const height = size === "lg" ? 58 : 46;
  const tint = variant === "danger" ? colors.danger : colors.text;

  return (
    <Animated.View
      style={[
        { transform: [{ scale }], opacity: disabled ? 0.45 : 1 },
        primary && { shadowColor: accent.a, shadowOpacity: 0.55, shadowRadius: 20, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
        style,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityState={{ disabled: Boolean(disabled || loading), busy: Boolean(loading) }}
        disabled={disabled || loading}
        onPressIn={() => to(0.97)}
        onPressOut={() => to(1)}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
          onPress?.();
        }}
        style={{ height, borderRadius: radius.pill, overflow: "hidden" }}
      >
        {variant !== "ghost" && <GlassSurface intensity={40} />}
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius: radius.pill,
              borderWidth: 1,
              borderColor: primary ? withAlpha(accent.c, 0.75) : variant === "danger" ? withAlpha(colors.danger, 0.5) : colors.border,
              backgroundColor: primary ? withAlpha(accent.a, 0.28) : variant === "ghost" ? "transparent" : "rgba(10,10,18,0.35)",
            },
          ]}
        />
        {primary && (
          <LinearGradient
            colors={[withAlpha(accent.a, 0.35), withAlpha(accent.c, 0.18)]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: radius.pill }]}
          />
        )}
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 20 }}>
          {loading ? (
            <ActivityIndicator color={tint} />
          ) : (
            <>
              {icon && <Ionicons name={icon} size={size === "lg" ? 20 : 18} color={tint} />}
              <AppText variant={size === "lg" ? "heading" : "label"} color={tint} numberOfLines={1}>
                {title}
              </AppText>
            </>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}
