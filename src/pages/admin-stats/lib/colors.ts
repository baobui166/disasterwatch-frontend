// Chart colors for the stats page, checked with the dataviz skill's
// validate_palette.js on the card surface #ffffff (light only: the app has no
// dark mode).
//
// The status stack, bottom to top: completed, open, refused or cancelled. The
// order matters: green next to red fails the colour-blind check (ΔE 4.4), with
// amber between them every check passes. Amber gets a contrast warning
// (2.45:1), so the page always offers the numbers as a table too.
// Bottom to top, the order the colours were checked in.
export const STATUS_KEYS = ["completed", "open", "closedOther"] as const;

export const STATUS_COLOR = {
  completed: "#186939",
  open: "#d99a00",
  closedOther: "#c9301a",
} as const;

// One series per chart (needs, median time): one accent that passes every check.
export const ACCENT = "#3a7cb8";

// Recessive grid and axis ink, one step off the card surface.
export const GRID = "#e5e7eb";
export const AXIS_INK = "#6b7280";
