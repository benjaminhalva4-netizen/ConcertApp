import { activeFilterCount, filtersToQuery, EMPTY_FILTERS } from "../src/lib/filters";

const now = new Date(2026, 5, 10, 12, 0, 0);

describe("filtersToQuery", () => {
  it("maps UI filters to a provider query", () => {
    const q = filtersToQuery({ ...EMPTY_FILTERS, countryCode: "NL", city: " Utrecht ", genreId: "electronic", preset: "week" }, now);
    expect(q.countryCode).toBe("NL");
    expect(q.city).toBe("Utrecht");
    expect(q.genre).toBe("Dance/Electronic");
    expect(q.startDate).toBeDefined();
    expect(q.endDate).toBeDefined();
  });
  it("fans out over a continent's markets when no country is chosen", () => {
    const q = filtersToQuery({ ...EMPTY_FILTERS, continent: "North America" }, now);
    expect(q.countryCodes).toEqual(["US", "CA", "MX"]);
    expect(filtersToQuery({ ...EMPTY_FILTERS, continent: "Europe", countryCode: "DE" }, now).countryCodes).toBeUndefined();
  });
  it("honours a custom range", () => {
    const q = filtersToQuery({ ...EMPTY_FILTERS, preset: "custom", from: "2026-07-01", to: "2026-07-31" }, now);
    expect(new Date(q.startDate!).getDate()).toBe(1);
    expect(new Date(q.endDate!).getDate()).toBe(31);
  });
});

describe("activeFilterCount", () => {
  it("counts only active filters", () => {
    expect(activeFilterCount(EMPTY_FILTERS)).toBe(0);
    expect(activeFilterCount({ ...EMPTY_FILTERS, countryCode: "US", genreId: "rock", preset: "month" })).toBe(3);
  });
});
