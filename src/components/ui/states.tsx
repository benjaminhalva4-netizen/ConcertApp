import { useEffect, useRef } from "react";
import { Animated, View, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/theme";
import { useAccent, useT } from "@/providers/PreferencesProvider";
import { useIsOnline } from "@/hooks/useNetwork";
import { errorMessageKey } from "@/lib/api";
import type { IconName } from "@/constants/genres";
import { AppText } from "./AppText";
import { GlassButton } from "./GlassButton";
import { GlassCard } from "./GlassCard";

export function EmptyState({ icon = "musical-notes-outline", title, message, actionLabel, onAction }: { icon?: IconName; title: string; message?: string; actionLabel?: string; onAction?: () => void }) {
  const accent = useAccent();
  return (
    <View style={{ alignItems: "center", paddingVertical: 40, paddingHorizontal: 28, gap: 10 }} accessible accessibilityLabel={`${title}. ${message ?? ""}`}>
      <Ionicons name={icon} size={44} color={accent.c} />
      <AppText variant="title" style={{ textAlign: "center" }}>{title}</AppText>
      {message ? <AppText dim style={{ textAlign: "center" }}>{message}</AppText> : null}
      {actionLabel && onAction ? <GlassButton title={actionLabel} onPress={onAction} variant="primary" style={{ marginTop: 10 }} /> : null}
    </View>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const t = useT();
  const key = errorMessageKey(error);
  return (
    <EmptyState
      icon={key === "err.network" ? "cloud-offline-outline" : key === "err.notConfigured" ? "construct-outline" : "alert-circle-outline"}
      title={t(key === "err.network" ? "err.networkTitle" : key === "err.notConfigured" ? "err.notConfiguredTitle" : "err.genericTitle")}
      message={t(key)}
      actionLabel={onRetry && key !== "err.notConfigured" ? t("common.retry") : undefined}
      onAction={onRetry}
    />
  );
}

export function Skeleton({ width, height, radius = 18, style }: { width?: number | `${number}%`; height: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  const o = useRef(new Animated.Value(0.35)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([Animated.timing(o, { toValue: 0.7, duration: 900, useNativeDriver: true }), Animated.timing(o, { toValue: 0.35, duration: 900, useNativeDriver: true })]),
    );
    loop.start();
    return () => loop.stop();
  }, [o]);
  return <Animated.View accessibilityElementsHidden importantForAccessibility="no" style={[{ width, height, borderRadius: radius, backgroundColor: colors.glassStrong, opacity: o }, style]} />;
}

export function SectionHeader({ title, actionLabel, onAction }: { title: string; actionLabel?: string; onAction?: () => void }) {
  const accent = useAccent();
  return (
    <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", paddingHorizontal: 20, marginBottom: 12 }}>
      <AppText variant="title" accessibilityRole="header">{title}</AppText>
      {actionLabel && onAction ? (
        <AppText variant="label" color={accent.c} onPress={onAction} accessibilityRole="link">{actionLabel}</AppText>
      ) : null}
    </View>
  );
}

export function OfflineBanner() {
  const online = useIsOnline();
  const t = useT();
  const insets = useSafeAreaInsets();
  if (online) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: insets.top + 6, left: 0, right: 0, alignItems: "center", zIndex: 50 }} accessibilityLiveRegion="polite">
      <GlassCard radius={999} padded={false}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 8 }}>
          <Ionicons name="cloud-offline-outline" size={16} color={colors.warning} />
          <AppText variant="caption">{t("offline.banner")}</AppText>
        </View>
      </GlassCard>
    </View>
  );
}
