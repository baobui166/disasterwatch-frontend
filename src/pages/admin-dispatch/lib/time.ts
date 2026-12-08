// "07:42" today, "07:42, 05/12" another day: the admins work in shifts and
// read times, not dates.
export function clock(iso: string, language: string, now: number): string {
  const at = new Date(iso);
  const time = at.toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" });
  if (at.toDateString() === new Date(now).toDateString()) return time;
  return `${time}, ${at.toLocaleDateString(language, { day: "2-digit", month: "2-digit" })}`;
}
