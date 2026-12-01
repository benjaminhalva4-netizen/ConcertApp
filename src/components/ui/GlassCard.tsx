import type { ReactNode } from "react";
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { colors, radius as r } from "@/theme";

const androidBlur: object = Platform.OS === "android" ? { experimentalBlurMethod: "dimezisBlurView" } : {};

export function GlassSurface({ intensity = 35 }: { intensity?: number }) {
  return <BlurView intensity={intensity} tint="dark" style={StyleSheet.absoluteFill} {...androidBlur} />;
}

interface Props {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  radius?: number;
  intensity?: number;
}

export function GlassCard({ children, style, padded = true, radius = r.lg, intensity }: Props) {
  return (
    <View
      style={[
        { borderRadius: radius, overflow: "hidden", borderWidth: StyleSheet.hairlineWidth * 1.5, borderColor: colors.border, backgroundColor: colors.glass },
        style,
      ]}
    >
      <GlassSurface intensity={intensity} />
      <View style={padded ? { padding: 16 } : undefined}>{children}</View>
    </View>
  );
}
