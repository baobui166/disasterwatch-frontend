const two = (n: number) => String(n).padStart(2, "0");

// "14/12 13:05": day, month and time, in the device's time zone. The table
// of recent requests lines these up in one column.
export const dayTime = (iso: string) => {
  const d = new Date(iso);
  return `${two(d.getDate())}/${two(d.getMonth() + 1)} ${two(d.getHours())}:${two(d.getMinutes())}`;
};

// "13:05".
export const timeOfDay = (iso: string) => {
  const d = new Date(iso);
  return `${two(d.getHours())}:${two(d.getMinutes())}`;
};
