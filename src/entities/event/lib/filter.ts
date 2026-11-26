import type {
  AlertLevel,
  DisasterEvent,
  EventSource,
  EventType,
  LatLng,
  SourceStatus,
  TimeRange,
} from "../model/types";
import { distanceKm, inZone } from "./geo";

const HOUR_MS = 60 * 60 * 1000;
export const RANGE_MS: Record<TimeRange, number> = {
  "24h": 24 * HOUR_MS,
  "7d": 7 * 24 * HOUR_MS,
  "30d": 30 * 24 * HOUR_MS,
};

// Most urgent first.
export const LEVEL_ORDER: AlertLevel[] = ["red", "orange", "green", "unknown"];

interface EventFilter {
  types: EventType[] | null; // null = every type
  levels: AlertLevel[];
}

export function filterEvents(
  events: DisasterEvent[],
  { types, levels }: EventFilter,
): DisasterEvent[] {
  return events.filter(
    (e) => (types === null || types.includes(e.type)) && levels.includes(e.alertLevel),
  );
}

// What the level filter hides, per level (among the types shown), so the
// legend can say it: hiding a red typhoon must never go unnoticed.
export function countHiddenByLevel(
  events: DisasterEvent[],
  { types, levels }: EventFilter,
): { level: AlertLevel; count: number }[] {
  return LEVEL_ORDER.filter((level) => !levels.includes(level))
    .map((level) => ({
      level,
      count: events.filter(
        (e) => e.alertLevel === level && (types === null || types.includes(e.type)),
      ).length,
    }))
    .filter(({ count }) => count > 0);
}

// Events per level among the types shown, whatever the level filter.
export function countByLevel(
  events: DisasterEvent[],
  types: EventType[] | null,
): Record<AlertLevel, number> {
  const counts: Record<AlertLevel, number> = { red: 0, orange: 0, green: 0, unknown: 0 };
  for (const e of events) if (types === null || types.includes(e.type)) counts[e.alertLevel]++;
  return counts;
}

const centre = (e: DisasterEvent): LatLng => ({
  lat: e.location.coordinates[1],
  lng: e.location.coordinates[0],
});

// Highest level first. Within a level, with a position: the events whose zone
// the person stands in, then the nearest. Without one: the newest.
export function sortByUrgency(events: DisasterEvent[], position: LatLng | null): DisasterEvent[] {
  return [...events].sort((a, b) => {
    const byLevel = LEVEL_ORDER.indexOf(a.alertLevel) - LEVEL_ORDER.indexOf(b.alertLevel);
    if (byLevel !== 0) return byLevel;
    if (position) {
      const byZone = Number(inZone(b, position)) - Number(inZone(a, position));
      if (byZone !== 0) return byZone;
      return distanceKm(position, centre(a)) - distanceKm(position, centre(b));
    }
    return Date.parse(b.startedAt) - Date.parse(a.startedAt);
  });
}

// For the "updated at" chip: the latest success of any source, and the sources
// whose last attempt failed (a source never tried yet is not "down").
export function syncStatusSummary(sources: SourceStatus[]): {
  lastSuccessAt: Date | null;
  down: EventSource[];
} {
  const times = sources.flatMap((s) => (s.lastSuccessAt ? [Date.parse(s.lastSuccessAt)] : []));
  return {
    lastSuccessAt: times.length ? new Date(Math.max(...times)) : null,
    down: sources.filter((s) => !s.ok && s.lastAttemptAt !== null).map((s) => s.source),
  };
}
