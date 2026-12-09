import type { TFunction } from "i18next";

const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);

// When someone last signed in, as a coordinator scans for it: the time if
// it was today, "yesterday", or how many days ago.
export function lastLogin(at: string | null, now: number, t: TFunction, lang: string): string {
  if (!at) return t("users.never");
  const days = Math.round((startOfDay(now) - startOfDay(Date.parse(at))) / 86_400_000);
  if (days <= 0) {
    return new Date(at).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });
  }
  return days === 1 ? t("users.yesterday") : t("users.daysAgo", { count: days });
}
