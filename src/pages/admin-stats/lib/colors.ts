import type { HelpCategory, RequestStatus } from "@/entities/help-request";

// Chart colours for the stats page, as in docs/design/admin-stats-users.html.

// The status stack of design C, bottom to top: completed, refused or
// cancelled, open. Green next to red is hard to tell apart for red-green
// colour blindness, so every chart has a legend and a tooltip, and the counts
// are also a table for screen readers.
export const STATUS_KEYS = ["completed", "closedOther", "open"] as const;

export const STATUS_COLOR = {
  completed: "#186939",
  closedOther: "#c9301a",
  open: "#f5bf1d",
} as const;

// One bar per status on a phone (design A), in the request's order.
export const STATUS_ORDER: RequestStatus[] = [
  "pending",
  "verified",
  "completed",
  "rejected",
  "cancelled",
];

export const STATUS_BAR_COLOR: Record<RequestStatus, string> = {
  pending: "#f5bf1d",
  verified: "#6fa883",
  completed: "#186939",
  rejected: "#c9301a",
  cancelled: "#b9bcb5",
};

// The needs' slices in the pie of design C.
export const CATEGORY_COLOR: Record<HelpCategory, string> = {
  evacuation: "#186939",
  food: "#d08a1a",
  medical: "#c9301a",
};

// The median line and the needs' bars on a phone: the app's forest green.
export const FOREST = "#186939";

// Grid lines and axis text, as the design's --line and --muted.
export const GRID = "#e6e8e3";
export const AXIS_INK = "#5f645c";
