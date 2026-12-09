import type { TFunction } from "i18next";
import { REJECT_REASONS, type RejectReason } from "@/entities/help-request";

const MINUTE = 60_000;

// Hours and minutes, rounded to the minute; anything under a minute is a
// minute. A part that is 0 is left out (2 h, not 2 h 0 min).
export function splitDuration(ms: number): { h: number; m: number } {
  const minutes = Math.max(1, Math.round(ms / MINUTE));
  return { h: Math.floor(minutes / 60), m: minutes % 60 };
}

// "12 phút", "3 giờ 40 phút", "2 giờ".
export function formatDuration(ms: number | null, t: TFunction): string {
  if (ms === null) return "—";
  const { h, m } = splitDuration(ms);
  if (h === 0) return t("stats.duration.minutes", { m });
  if (m === 0) return t("stats.duration.hours", { h });
  return t("stats.duration.hoursMinutes", { h, m });
}

const VI_DAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

// One bucket on the time axis, in Vietnam's time whatever the browser's:
// "T5 3/12" / "Thu 12/3" for a day, "14:00" for an hour.
export function bucketLabel(start: string, bucket: "hour" | "day", lang: string): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Ho_Chi_Minh",
      weekday: "short",
      day: "numeric",
      month: "numeric",
      hour: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(start))
      .map((part) => [part.type, part.value]),
  );
  if (bucket === "hour") return `${parts.hour}:00`;
  if (lang.startsWith("vi")) {
    const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday);
    return `${VI_DAYS[weekday]} ${parts.day}/${parts.month}`;
  }
  return `${parts.weekday} ${parts.month}/${parts.day}`;
}

// The `n` most given reasons for refusing, and how many refusals the rest add up to.
export function topReasons(byReason: Record<RejectReason, number>, n = 2) {
  const given = REJECT_REASONS.map((code) => ({ code, count: byReason[code] ?? 0 }))
    .filter((reason) => reason.count > 0)
    .sort((a, b) => b.count - a.count); // stable: ties keep REJECT_REASONS' order
  const top = given.slice(0, n);
  const other = given.slice(n).reduce((sum, reason) => sum + reason.count, 0);
  return { top, other };
}
