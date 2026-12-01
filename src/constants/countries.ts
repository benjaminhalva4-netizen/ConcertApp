export type Continent = "Europe" | "North America" | "South America" | "Asia" | "Africa" | "Oceania";

export interface Country {
  code: string;
  name: string;
  continent: Continent;
}

export const flagEmoji = (code: string) =>
  code.length === 2
    ? String.fromCodePoint(...code.toUpperCase().split("").map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
    : "🌍";

export const COUNTRIES: Country[] = [
  { code: "US", name: "United States", continent: "North America" },
  { code: "CA", name: "Canada", continent: "North America" },
  { code: "MX", name: "Mexico", continent: "North America" },
  { code: "GB", name: "United Kingdom", continent: "Europe" },
  { code: "IE", name: "Ireland", continent: "Europe" },
  { code: "DE", name: "Germany", continent: "Europe" },
  { code: "NL", name: "Netherlands", continent: "Europe" },
  { code: "BE", name: "Belgium", continent: "Europe" },
  { code: "FR", name: "France", continent: "Europe" },
  { code: "ES", name: "Spain", continent: "Europe" },
  { code: "PT", name: "Portugal", continent: "Europe" },
  { code: "IT", name: "Italy", continent: "Europe" },
  { code: "AT", name: "Austria", continent: "Europe" },
  { code: "CH", name: "Switzerland", continent: "Europe" },
  { code: "DK", name: "Denmark", continent: "Europe" },
  { code: "SE", name: "Sweden", continent: "Europe" },
  { code: "NO", name: "Norway", continent: "Europe" },
  { code: "FI", name: "Finland", continent: "Europe" },
  { code: "PL", name: "Poland", continent: "Europe" },
  { code: "CZ", name: "Czechia", continent: "Europe" },
  { code: "TR", name: "Türkiye", continent: "Asia" },
  { code: "AE", name: "United Arab Emirates", continent: "Asia" },
  { code: "JP", name: "Japan", continent: "Asia" },
  { code: "KR", name: "South Korea", continent: "Asia" },
  { code: "IN", name: "India", continent: "Asia" },
  { code: "SG", name: "Singapore", continent: "Asia" },
  { code: "AU", name: "Australia", continent: "Oceania" },
  { code: "NZ", name: "New Zealand", continent: "Oceania" },
  { code: "BR", name: "Brazil", continent: "South America" },
  { code: "AR", name: "Argentina", continent: "South America" },
  { code: "CL", name: "Chile", continent: "South America" },
  { code: "CO", name: "Colombia", continent: "South America" },
  { code: "ZA", name: "South Africa", continent: "Africa" },
  { code: "NG", name: "Nigeria", continent: "Africa" },
  { code: "EG", name: "Egypt", continent: "Africa" },
];

export const CONTINENTS: Continent[] = ["Europe", "North America", "South America", "Asia", "Oceania", "Africa"];

/** Main markets queried when a whole continent is selected (max 6: one request per country). */
export const CONTINENT_MARKETS: Record<Continent, string[]> = {
  Europe: ["GB", "DE", "NL", "ES", "IE", "SE"],
  "North America": ["US", "CA", "MX"],
  "South America": ["BR", "AR", "CL", "CO"],
  Asia: ["TR", "AE", "JP", "KR", "IN", "SG"],
  Oceania: ["AU", "NZ"],
  Africa: ["ZA", "NG", "EG"],
};

/** Quick-pick countries on the Explore screen. Coverage depends on the data provider. */
export const POPULAR_COUNTRY_CODES = ["US", "GB", "DE", "NL", "ES", "CA", "AU", "IE", "SE", "MX", "FR", "BR"];

/** Curated shortcut destinations (reference data, not concert data). */
export const POPULAR_DESTINATIONS = [
  { city: "London", countryCode: "GB" },
  { city: "New York", countryCode: "US" },
  { city: "Los Angeles", countryCode: "US" },
  { city: "Berlin", countryCode: "DE" },
  { city: "Amsterdam", countryCode: "NL" },
  { city: "Madrid", countryCode: "ES" },
  { city: "Toronto", countryCode: "CA" },
  { city: "Sydney", countryCode: "AU" },
  { city: "Mexico City", countryCode: "MX" },
  { city: "Dublin", countryCode: "IE" },
];

export const countryByCode = (code?: string) =>
  code ? COUNTRIES.find((c) => c.code === code.toUpperCase()) : undefined;

export const countryName = (code?: string) => countryByCode(code)?.name ?? code ?? "";
