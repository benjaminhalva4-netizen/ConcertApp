import { usePrefs } from "@/providers/PreferencesProvider";
import type { ConcertEvent } from "@/types";
import { EmptyState } from "./ui/states";

// The interactive map uses native map views, which are available in the Android and iOS apps.
export function ConcertMap(_props: { events: ConcertEvent[]; onSelect: (e: ConcertEvent) => void }) {
  const { t } = usePrefs();
  return <EmptyState icon="map-outline" title={t("map.webTitle")} message={t("map.web")} />;
}
