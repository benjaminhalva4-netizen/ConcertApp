import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors } from "@/theme";
import { useAccent } from "@/providers/PreferencesProvider";
import { withAlpha } from "@/lib/color";

/** Deep charcoal base with two soft accent glows that follow the selected theme. */
export function ScreenBackground() {
  const accent = useAccent();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={[colors.bg, colors.bgRaised, colors.bg]} style={StyleSheet.absoluteFill} />
      <View style={[styles.blob, { top: -140, left: -120, backgroundColor: withAlpha(accent.a, 0.28) }]} />
      <View style={[styles.blob, { top: 260, right: -200, width: 380, height: 380, backgroundColor: withAlpha(accent.c, 0.16) }]} />
      <View style={[styles.blob, { bottom: -160, left: -80, backgroundColor: withAlpha(accent.b, 0.2) }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  blob: { position: "absolute", width: 320, height: 320, borderRadius: 999, filter: [{ blur: 90 }] },
});
