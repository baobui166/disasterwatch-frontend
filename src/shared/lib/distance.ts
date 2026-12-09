// A distance as people say it: "850 m" under a kilometre, else "2,1 km"
// (one decimal, in the language's own way of writing it).
export function formatDistance(meters: number, language: string): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  const km = new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(meters / 1000);
  return `${km} km`;
}
