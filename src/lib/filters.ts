import { CONTINENT_MARKETS, type Continent } from "@/constants/countries";
import { genreById } from "@/constants/genres";
import type { EventQuery } from "@/types";
import { rangeForPreset, parseLocal, type DatePreset } from "./dates";

export interface Filters {
  countryCode?: string;
  continent?: Continent;
  city?: string;
  preset: DatePreset;
  from?: string; // YYYY-MM-DD (custom range)
  to?: string;
  genreId?: string;
  artistName?: string;
  venueName?: string;
  venueId?: string;
  venueLabel?: string;
}

export const EMPTY_FILTERS: Filters = { preset: "any" };

export function filtersToQuery(f: Filters, now: Date = new Date()): Omit<EventQuery, "page"> {
  let startDate: string | undefined;
  let endDate: string | undefined;
  if (f.preset === "custom") {
    if (f.from) startDate = parseLocal(f.from).toISOString();
    if (f.to) {
      const d = parseLocal(f.to);
      endDate = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59).toISOString();
    }
  } else {
    ({ startDate, endDate } = rangeForPreset(f.preset, now));
  }
  return {
    countryCode: f.countryCode,
    countryCodes: !f.countryCode && f.continent ? CONTINENT_MARKETS[f.continent] : undefined,
    city: f.city?.trim() || undefined,
    genre: genreById(f.genreId)?.provider,
    startDate,
    endDate,
    artistName: f.artistName?.trim() || undefined,
    venueId: f.venueId,
    venueName: f.venueId ? undefined : f.venueName?.trim() || undefined,
    sort: "date,asc",
    size: 20,
  };
}

export function activeFilterCount(f: Filters): number {
  return [f.countryCode, f.continent && !f.countryCode ? f.continent : undefined, f.city?.trim(), f.preset !== "any" ? f.preset : undefined, f.genreId, f.artistName?.trim(), f.venueId ?? f.venueName?.trim()].filter(Boolean).length;
}
