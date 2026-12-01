import { encodeArtistName, formatPrice, initials } from "../src/lib/format";
import { flagEmoji } from "../src/constants/countries";

describe("formatPrice", () => {
  it("never invents a price", () => {
    expect(formatPrice(undefined, undefined, "EUR")).toBeUndefined();
  });
  it("formats a single price and a range", () => {
    expect(formatPrice(45, 45, "EUR", "en")).toContain("45");
    const range = formatPrice(45, 120, "EUR", "en")!;
    expect(range).toContain("45");
    expect(range).toContain("120");
  });
});

describe("helpers", () => {
  it("builds initials", () => expect(initials("Arctic Monkeys")).toBe("AM"));
  it("encodes artist names for routes", () => expect(encodeArtistName("AC/DC")).toBe("name:AC%2FDC"));
  it("maps country codes to flags", () => expect(flagEmoji("NL")).toBe("🇳🇱"));
});
