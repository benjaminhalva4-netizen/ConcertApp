import { Pressable, View } from "react-native";
import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";
import { usePrefs } from "@/providers/PreferencesProvider";
import { formatEventDate } from "@/lib/format";
import type { NewsItem } from "@/types";
import { AppText } from "./ui/AppText";
import { GlassCard } from "./ui/GlassCard";

export const openUrl = (url: string) => WebBrowser.openBrowserAsync(url).catch(() => undefined);

export function NewsCard({ item, compact }: { item: NewsItem; compact?: boolean }) {
  const { lang, t } = usePrefs();
  const date = formatEventDate(item.publishedAt.slice(0, 10), lang, { day: "numeric", month: "short", year: "numeric" });
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${item.title}, ${item.source}`} onPress={() => openUrl(item.url)} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
      <GlassCard padded={false} radius={24}>
        {!compact && item.imageUrl ? <Image source={{ uri: item.imageUrl }} style={{ width: "100%", height: 170 }} contentFit="cover" transition={200} accessibilityIgnoresInvertColors /> : null}
        <View style={{ padding: 16, gap: 6 }}>
          <AppText variant="caption" dim>{`${item.source} · ${date}`}</AppText>
          <AppText variant="heading" numberOfLines={3}>{item.title}</AppText>
          {!compact && item.summary ? <AppText dim numberOfLines={3}>{item.summary}</AppText> : null}
          <AppText variant="caption" faint>{t("news.readOn", { source: item.source })}</AppText>
        </View>
      </GlassCard>
    </Pressable>
  );
}
