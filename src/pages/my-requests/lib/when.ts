// When something happened, said the way the list and the timeline say it.

export interface DayWords {
  today: string;
  yesterday: string;
}

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

function dayOf(date: Date, now: Date): "today" | "yesterday" | "earlier" {
  if (dayKey(date) === dayKey(now)) return "today";
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  return dayKey(date) === dayKey(yesterday) ? "yesterday" : "earlier";
}

const timeOf = (date: Date, language: string) =>
  date.toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" });
const dateOf = (date: Date, language: string) =>
  date.toLocaleDateString(language, { day: "numeric", month: "numeric" });

// In a card, as short as it can be: "07:12" today, "yesterday", else "3/12".
export function shortWhen(iso: string, language: string, words: DayWords, now = new Date()) {
  const date = new Date(iso);
  const day = dayOf(date, now);
  if (day === "today") return timeOf(date, language);
  if (day === "yesterday") return words.yesterday;
  return dateOf(date, language);
}

// In the timeline, always with the time: "07:12 today", "21:40 yesterday",
// else "07:12, 3/12".
export function stampWhen(iso: string, language: string, words: DayWords, now = new Date()) {
  const date = new Date(iso);
  const day = dayOf(date, now);
  const time = timeOf(date, language);
  if (day === "earlier") return `${time}, ${dateOf(date, language)}`;
  return `${time} ${words[day]}`;
}
