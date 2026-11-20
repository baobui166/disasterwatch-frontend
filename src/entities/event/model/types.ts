// A disaster event as the backend's /events API sends it (EventDto).

export type EventSource = "usgs" | "gdacs";
export type EventType = "earthquake" | "cyclone" | "flood" | "wildfire" | "volcano" | "drought";
// "unknown": the source gave no level (most small earthquakes). Never made up.
export type AlertLevel = "green" | "orange" | "red" | "unknown";
export type TimeRange = "24h" | "7d" | "30d";

export interface LatLng {
  lat: number;
  lng: number;
}

export type ZoneGeometry =
  | { type: "Polygon"; coordinates: number[][][] }
  | { type: "MultiPolygon"; coordinates: number[][][][] };

// An area the source says is affected, e.g. a typhoon's 120 km/h winds.
export interface Zone {
  level: Exclude<AlertLevel, "unknown">;
  label: string;
  geometry: ZoneGeometry;
}

export interface DisasterEvent {
  id: string;
  source: EventSource;
  type: EventType;
  alertLevel: AlertLevel;
  title: string;
  description: string | null;
  country: string | null;
  severity: { value: number; unit: string; text?: string } | null;
  location: { type: "Point"; coordinates: [number, number] }; // [lng, lat]
  zones: Zone[];
  startedAt: string;
  endedAt: string | null;
  sourceUpdatedAt: string;
  sourceUrl: string | null;
}

// How the last sync of one source went (GET /events/meta/last-sync).
export interface SourceStatus {
  source: EventSource;
  lastSuccessAt: string | null;
  lastAttemptAt: string | null;
  ok: boolean;
}

export const EVENT_TYPES: readonly EventType[] = [
  "earthquake",
  "cyclone",
  "flood",
  "wildfire",
  "volcano",
  "drought",
];
export const ALERT_LEVELS: readonly AlertLevel[] = ["green", "orange", "red", "unknown"];
