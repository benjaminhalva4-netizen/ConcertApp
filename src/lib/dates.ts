export type DatePreset = "any" | "today" | "week" | "weekend" | "month" | "3months" | "custom";

export interface DateRange {
  startDate?: string;
  endDate?: string;
}

const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59);
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);

export function rangeForPreset(preset: DatePreset, now: Date = new Date()): DateRange {
  switch (preset) {
    case "today":
      return { startDate: now.toISOString(), endDate: endOfDay(now).toISOString() };
    case "week":
      return { startDate: now.toISOString(), endDate: endOfDay(addDays(now, 7)).toISOString() };
    case "weekend": {
      const day = now.getDay(); // 0 Sun … 6 Sat
      const isWeekend = day === 0 || day === 6 || day === 5;
      const friday = isWeekend ? now : addDays(now, (5 - day + 7) % 7);
      const sunday = addDays(new Date(now.getFullYear(), now.getMonth(), now.getDate()), (7 - day) % 7);
      const start = day === 0 || day === 6 ? now : new Date(friday.getFullYear(), friday.getMonth(), friday.getDate(), 12);
      return { startDate: start.toISOString(), endDate: endOfDay(sunday).toISOString() };
    }
    case "month":
      return {
        startDate: now.toISOString(),
        endDate: endOfDay(new Date(now.getFullYear(), now.getMonth() + 1, 0)).toISOString(),
      };
    case "3months":
      return { startDate: now.toISOString(), endDate: endOfDay(addDays(now, 90)).toISOString() };
    default:
      return {};
  }
}

/** "2026-12-24" (+ optional "20:30") -> local Date. */
export function parseLocal(localDate: string, localTime?: string): Date {
  const [y, m, d] = localDate.split("-").map(Number);
  const [hh, mm] = (localTime ?? "00:00").split(":").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1, hh ?? 0, mm ?? 0);
}

export const toLocalDateString = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function isPastEvent(localDate: string, now: Date = new Date()): boolean {
  return endOfDay(parseLocal(localDate)).getTime() < now.getTime();
}

/** Day before the show at 18:00 local time, or null if that moment has passed. */
export function reminderDate(localDate: string, localTime?: string, now: Date = new Date()): Date | null {
  const show = parseLocal(localDate, localTime);
  const remind = new Date(show.getFullYear(), show.getMonth(), show.getDate() - 1, 18, 0, 0);
  return remind.getTime() > now.getTime() ? remind : null;
}
