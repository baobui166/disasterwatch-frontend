// Chart colours for the stats page, as in design C (docs/design/admin-stats-users.html).
//
// The status stack, bottom to top: completed, refused or cancelled, open.
// Checked with the dataviz skill's validate_palette.js on #ffffff: green next to
// red is hard to tell apart for red-green colour blindness (ΔE 4.4) and the
// yellow is faint on white (1.7:1). So segments are kept apart by a 2px gap,
// every chart has a legend and a tooltip, and the numbers are also a table.
export const STATUS_KEYS = ["completed", "closedOther", "open"] as const;

export const STATUS_COLOR = {
  completed: "#186939",
  closedOther: "#c9301a",
  open: "#f5bf1d",
} as const;

// Needs and the median line: the app's forest green, as in the design.
export const FOREST = "#186939";

// Recessive grid and axis ink, one step off the card surface.
export const GRID = "#e5e7eb";
export const AXIS_INK = "#6b7280";
