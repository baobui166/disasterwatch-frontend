import type { DisasterEvent } from "../model/types";

// An event's severity as a big number and a small unit, in the reader's
// language: { value: "58.142", unit: "ha" }. Sources write "km2"; people read "km²".
// `compact` shortens big numbers ("1,5 Tr") for a small space.
export function formatSeverity(
  severity: NonNullable<DisasterEvent["severity"]>,
  language: string,
  { compact = false }: { compact?: boolean } = {},
): { value: string; unit: string } {
  return {
    value: severity.value.toLocaleString(language, {
      maximumFractionDigits: 1,
      ...(compact && severity.value >= 10_000 ? { notation: "compact" } : {}),
    }),
    unit: severity.unit.replace(/2$/, "²"),
  };
}
