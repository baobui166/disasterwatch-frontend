import type { TFunction } from "i18next";

const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);

// When someone last signed in, as in the design: "07:05 hôm nay",
// "hôm qua, 22:14", "3 ngày trước".
export function lastLogin(at: string | null, now: number, t: TFunction, lang: string): string {
  if (!at) return t("users.never");
  const days = Math.round((startOfDay(now) - startOfDay(Date.parse(at))) / 86_400_000);
  const time = new Date(at).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });
  if (days <= 0) return t("users.today", { time });
  if (days === 1) return t("users.yesterday", { time });
  return t("users.daysAgo", { count: days });
}
