import { useInfiniteQuery, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ConcertEvent, EventQuery } from "@/types";

const seedEvents = (qc: QueryClient, items: ConcertEvent[]) => {
  for (const e of items) if (!qc.getQueryData(["event", e.id])) qc.setQueryData(["event", e.id], e);
};

export function useEventList(query: EventQuery, enabled = true) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: ["events", query],
    enabled,
    queryFn: async () => {
      const res = await api.searchEvents(query);
      seedEvents(qc, res.items);
      return res;
    },
  });
}

export function useInfiniteEvents(query: Omit<EventQuery, "page">, enabled = true) {
  const qc = useQueryClient();
  return useInfiniteQuery({
    queryKey: ["events-infinite", query],
    enabled,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const res = await api.searchEvents({ ...query, page: pageParam });
      seedEvents(qc, res.items);
      return res;
    },
    getNextPageParam: (last) => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
  });
}

export function useEvent(id: string, fallback?: ConcertEvent) {
  return useQuery({
    queryKey: ["event", id],
    queryFn: () => api.getEvent(id),
    initialData: fallback,
    staleTime: 10 * 60_000,
  });
}

export function useArtist(id: string) {
  return useQuery({ queryKey: ["artist", id], queryFn: () => api.getArtist(id), staleTime: 10 * 60_000 });
}

export function useGlobalSearch(keyword: string) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: ["search", keyword.toLowerCase()],
    enabled: keyword.trim().length >= 2,
    queryFn: async () => {
      const res = await api.search(keyword.trim());
      seedEvents(qc, [...res.events, ...res.festivals]);
      return res;
    },
  });
}

export function useNews(query?: string) {
  return useQuery({
    queryKey: ["news", query ?? ""],
    queryFn: () => api.news({ query, limit: query ? 6 : 40 }),
    staleTime: 15 * 60_000,
  });
}

export const flattenPages = (pages?: { items: ConcertEvent[] }[]) => {
  const seen = new Set<string>();
  const out: ConcertEvent[] = [];
  for (const p of pages ?? []) for (const e of p.items) if (!seen.has(e.id)) (seen.add(e.id), out.push(e));
  return out;
};
