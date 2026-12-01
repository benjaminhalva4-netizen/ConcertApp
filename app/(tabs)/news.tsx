import { useMemo, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { Screen, useTabPadding } from "@/components/ui/Screen";
import { AppText } from "@/components/ui/AppText";
import { Chip } from "@/components/ui/Chip";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { NewsCard } from "@/components/NewsCard";
import { useAccent, usePrefs } from "@/providers/PreferencesProvider";
import { useNews } from "@/hooks/useEvents";
import { isSupabaseConfigured } from "@/lib/env";
import { ApiError } from "@/lib/api";

type Filter = "all" | "tour" | "concert" | "festival";

export default function NewsScreen() {
  const pad = useTabPadding();
  const { t } = usePrefs();
  const accent = useAccent();
  const [filter, setFilter] = useState<Filter>("all");
  const q = useNews();
  const items = useMemo(() => (q.data?.items ?? []).filter((n) => filter === "all" || n.tags.includes(filter)), [q.data, filter]);

  return (
    <Screen>
      <FlatList
        data={items}
        keyExtractor={(n) => n.id}
        contentContainerStyle={pad}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => q.refetch()} tintColor={accent.c} />}
        ListHeaderComponent={
          <View style={{ gap: 14, marginBottom: 16 }}>
            <AppText variant="display" style={{ paddingHorizontal: 20 }} accessibilityRole="header">{t("tab.news")}</AppText>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={[["all", t("news.all")], ["tour", t("news.tours")], ["concert", t("news.concerts")], ["festival", t("news.festivals")]] as [Filter, string][]}
              keyExtractor={(x) => x[0]}
              contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
              renderItem={({ item }) => <Chip label={item[1]} selected={filter === item[0]} onPress={() => setFilter(item[0])} />}
            />
            {q.data && q.data.failedFeeds > 0 && items.length > 0 && <AppText variant="caption" faint style={{ paddingHorizontal: 20 }}>{t("news.someFailed", { n: q.data.failedFeeds })}</AppText>}
          </View>
        }
        renderItem={({ item }) => <View style={{ paddingHorizontal: 20, marginBottom: 14 }}><NewsCard item={item} /></View>}
        ListEmptyComponent={
          !isSupabaseConfigured ? (
            <ErrorState error={new ApiError("not_configured", "")} />
          ) : q.isLoading ? (
            <View style={{ paddingHorizontal: 20, gap: 14 }}>{[0, 1, 2].map((i) => <Skeleton key={i} height={260} radius={24} />)}</View>
          ) : q.isError ? (
            <ErrorState error={q.error} onRetry={() => q.refetch()} />
          ) : (
            <EmptyState icon="newspaper-outline" title={t("news.emptyTitle")} message={t("news.emptyMessage")} />
          )
        }
      />
    </Screen>
  );
}
