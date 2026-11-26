import type { EventType } from "../model/types";

// One colour per kind of disaster, for charts and counts. Taken from the
// chart palette (index.css), never from the alert-level colours, so a kind is
// not read as a level.
export const EVENT_TYPE_COLOR: Record<EventType, string> = {
  cyclone: "var(--chart-3)",
  flood: "var(--chart-4)",
  earthquake: "var(--chart-2)",
  wildfire: "var(--chart-1)",
  volcano: "var(--muted-foreground)",
  drought: "#b7791f",
};
