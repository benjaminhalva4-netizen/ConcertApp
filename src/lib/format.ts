import { parseLocal } from "./dates";

export function formatEventDate(localDate: string, locale = "en", opts?: Intl.DateTimeFormatOptions) {
  try {
    return new Intl.DateTimeFormat(locale, opts ?? { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(
      parseLocal(localDate),
    );
  } catch {
    return localDate;
  }
}

export function formatShortDate(localDate: string, locale = "en") {
  return formatEventDate(localDate, locale, { day: "numeric", month: "short" });
}

export function formatTime(localTime?: string) {
  return localTime ? localTime.slice(0, 5) : undefined;
}

/** Returns undefined when the provider did not publish a price: we never invent one. */
export function formatPrice(min?: number, max?: number, currency?: string, locale = "en"): string | undefined {
  if (min == null && max == null) return undefined;
  const cur = currency ?? "USD";
  let fmt: (n: number) => string;
  try {
    const nf = new Intl.NumberFormat(locale, { style: "currency", currency: cur, maximumFractionDigits: 0 });
    fmt = (n) => nf.format(n);
  } catch {
    fmt = (n) => `${n} ${cur}`;
  }
  if (min != null && max != null && max > min) return `${fmt(min)} – ${fmt(max)}`;
  return fmt((min ?? max) as number);
}

export const initials = (name?: string) =>
  (name ?? "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "?";

export const encodeArtistName = (name: string) => `name:${encodeURIComponent(name)}`;
