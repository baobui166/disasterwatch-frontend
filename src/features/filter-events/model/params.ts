import {
  ALERT_LEVELS,
  type AlertLevel,
  EVENT_TYPES,
  type EventType,
  type TimeRange,
} from "@/entities/event";

// The map's state, kept in the URL so a link shows the same map and the
// phone's back button closes an opened event.

export type Radius = 100 | 300 | 500;
export const RADII: readonly Radius[] = [100, 300, 500];
export const RANGES: readonly TimeRange[] = ["24h", "7d", "30d"];

export interface MapParams {
  range: TimeRange;
  types: EventType[] | null; // null = every type
  levels: AlertLevel[];
  radius: Radius;
  view: "near" | "all";
  event: string | null;
}

// Events without a level are hidden by default; the legend says so.
export const DEFAULT_PARAMS: MapParams = {
  range: "7d",
  types: null,
  levels: ["green", "orange", "red"],
  radius: 300,
  view: "near",
  event: null,
};

const listOf = <T extends string>(raw: string | null, allowed: readonly T[]): T[] =>
  (raw ?? "").split(",").filter((item): item is T => (allowed as readonly string[]).includes(item));

const oneOf = <T>(
  raw: string | null,
  allowed: readonly T[],
  parse: (s: string) => T,
  fallback: T,
): T => {
  if (raw === null) return fallback;
  const value = parse(raw);
  return allowed.includes(value) ? value : fallback;
};

// Each parameter on its own: a bad value only resets that one.
export function parseMapParams(search: URLSearchParams): MapParams {
  const types = listOf(search.get("type"), EVENT_TYPES);
  const levels = listOf(search.get("level"), ALERT_LEVELS);
  return {
    range: oneOf(search.get("range"), RANGES, (s) => s as TimeRange, DEFAULT_PARAMS.range),
    types: types.length ? types : null,
    levels: levels.length ? levels : DEFAULT_PARAMS.levels,
    radius: oneOf(search.get("radius"), RADII, (s) => Number(s) as Radius, DEFAULT_PARAMS.radius),
    view: search.get("view") === "all" ? "all" : "near",
    event: search.get("event") || null,
  };
}

const sameList = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((item) => b.includes(item));

// Leaves out what equals the default, so the URL stays short.
export function writeMapParams(params: MapParams): URLSearchParams {
  const search = new URLSearchParams();
  if (params.range !== DEFAULT_PARAMS.range) search.set("range", params.range);
  if (params.types) search.set("type", params.types.join(","));
  if (!sameList(params.levels, DEFAULT_PARAMS.levels)) search.set("level", params.levels.join(","));
  if (params.radius !== DEFAULT_PARAMS.radius) search.set("radius", String(params.radius));
  if (params.view !== DEFAULT_PARAMS.view) search.set("view", params.view);
  if (params.event) search.set("event", params.event);
  return search;
}

// Tapping a type adds it to, or takes it off, the shown types. None or all of
// them left means every type ("All").
export const toggleType = (types: EventType[] | null, type: EventType): EventType[] | null => {
  const next = types?.includes(type) ? types.filter((t) => t !== type) : [...(types ?? []), type];
  return next.length === 0 || next.length === EVENT_TYPES.length ? null : next;
};

// How many of the dialog's filters (level, radius) are not the default. The
// range is always shown on the button, and the types are pills of their own.
export const activeFilterCount = (params: MapParams): number =>
  [!sameList(params.levels, DEFAULT_PARAMS.levels), params.radius !== DEFAULT_PARAMS.radius].filter(
    Boolean,
  ).length;
