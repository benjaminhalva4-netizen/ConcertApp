import { isPastEvent, rangeForPreset, reminderDate, toLocalDateString } from "../src/lib/dates";

const now = new Date(2026, 5, 10, 12, 0, 0); // Wed 10 Jun 2026, 12:00 local

describe("rangeForPreset", () => {
  it("returns an empty range for 'any'", () => {
    expect(rangeForPreset("any", now)).toEqual({});
  });
  it("covers the next 7 days for 'week'", () => {
    const r = rangeForPreset("week", now);
    expect(new Date(r.startDate!).getTime()).toBe(now.getTime());
    expect(toLocalDateString(new Date(r.endDate!))).toBe("2026-06-17");
  });
  it("ends on Sunday for 'weekend'", () => {
    const r = rangeForPreset("weekend", now);
    expect(new Date(r.endDate!).getDay()).toBe(0);
    expect(toLocalDateString(new Date(r.endDate!))).toBe("2026-06-14");
  });
  it("ends on the last day of the month for 'month'", () => {
    expect(toLocalDateString(new Date(rangeForPreset("month", now).endDate!))).toBe("2026-06-30");
  });
});

describe("reminderDate", () => {
  it("schedules the evening before the show", () => {
    const d = reminderDate("2026-06-20", "20:00", now)!;
    expect(toLocalDateString(d)).toBe("2026-06-19");
    expect(d.getHours()).toBe(18);
  });
  it("returns null when the reminder moment has passed", () => {
    expect(reminderDate("2026-06-10", "20:00", now)).toBeNull();
  });
});

describe("isPastEvent", () => {
  it("treats today's events as not past", () => {
    expect(isPastEvent("2026-06-10", now)).toBe(false);
    expect(isPastEvent("2026-06-09", now)).toBe(true);
  });
});
