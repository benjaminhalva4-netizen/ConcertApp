import { FunctionsFetchError, FunctionsHttpError } from "@supabase/supabase-js";
import type {
  Artist,
  ConcertEvent,
  EventQuery,
  EventSearchResult,
  NewsItem,
  SearchResults,
} from "@/types";
import { isSupabaseConfigured } from "./env";
import { supabase } from "./supabase";

export type ApiErrorCode = "not_configured" | "network" | "upstream" | "bad_request" | "not_found" | "unknown";

export class ApiError extends Error {
  constructor(public code: ApiErrorCode, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

async function call<T>(action: string, params: Record<string, unknown> = {}): Promise<T> {
  if (!isSupabaseConfigured) {
    throw new ApiError("not_configured", "Supabase is not configured. See README → Supabase setup.");
  }
  const { data, error } = await supabase.functions.invoke("api", { body: { action, ...params } });
  if (error) {
    if (error instanceof FunctionsFetchError) throw new ApiError("network", "No connection to the server.");
    if (error instanceof FunctionsHttpError) {
      const body = await error.context.json().catch(() => null);
      throw new ApiError("upstream", body?.error?.message ?? error.message);
    }
    throw new ApiError("upstream", error.message);
  }
  if (!data?.ok) {
    throw new ApiError((data?.error?.code as ApiErrorCode) ?? "unknown", data?.error?.message ?? "Request failed.");
  }
  return data.data as T;
}

export const api = {
  searchEvents: (query: EventQuery) => call<EventSearchResult>("events.search", { query }),
  getEvent: (id: string) => call<ConcertEvent>("events.get", { id }),
  getArtist: (id: string) => call<{ artist: Artist; events: ConcertEvent[]; providers: Record<string, string> }>("artists.get", { id }),
  search: (keyword: string) => call<SearchResults>("search", { keyword }),
  news: (params: { query?: string; limit?: number } = {}) => call<{ items: NewsItem[]; failedFeeds: number }>("news", params),
  status: () => call<{ providers: Record<string, "configured" | "not_configured"> }>("status"),
  deleteAccount: () => call<{ deleted: true }>("account.delete"),
};

export const errorMessageKey = (e: unknown): "err.network" | "err.notConfigured" | "err.generic" =>
  e instanceof ApiError ? (e.code === "network" ? "err.network" : e.code === "not_configured" ? "err.notConfigured" : "err.generic") : "err.generic";
