import { type AlertLevel, LEVEL_ORDER, type LatLng } from "@/entities/event";

type Bounds = [[number, number], [number, number]]; // [[south, west], [north, east]]

// Viet Nam and the East Sea, both archipelagos included.
export const REGION_BOUNDS: Bounds = [
  [7, 100],
  [24, 118],
];

// The box around a circle of `radiusKm` (1° of latitude ≈ 111 km).
export function radiusBounds(center: LatLng, radiusKm: number): Bounds {
  const dLat = radiusKm / 111;
  const dLng = radiusKm / (111 * Math.cos((center.lat * Math.PI) / 180));
  return [
    [center.lat - dLat, center.lng - dLng],
    [center.lat + dLat, center.lng + dLng],
  ];
}

// A cluster takes the colour of the most urgent event in it.
export const clusterLevel = (levels: AlertLevel[]): AlertLevel =>
  LEVEL_ORDER.find((level) => levels.includes(level)) ?? "unknown";

// Leaflet sets SVG attributes, which cannot read CSS variables, so the theme
// colours (index.css: --alert-*, --primary) are repeated here.
export const LEVEL_COLOR: Record<AlertLevel, string> = {
  green: "#78c95a",
  orange: "#f59e1f",
  red: "#f2542d",
  unknown: "#5f645c",
};
export const PRIMARY_COLOR = "#186939";
export const USER_COLOR = "#3a7cb8";

// Zone fill: stronger at the centre, lighter at the edge (as in
// docs/design/style-preview.html).
export const ZONE_FILL: Record<
  Exclude<AlertLevel, "unknown">,
  { center: string; centerOpacity: number; edge: string; edgeOpacity: number }
> = {
  green: { center: "#a6d88a", centerOpacity: 0.42, edge: "#78c95a", edgeOpacity: 0.22 },
  orange: { center: "#f8a65a", centerOpacity: 0.6, edge: "#f59e1f", edgeOpacity: 0.36 },
  red: { center: "#f2542d", centerOpacity: 0.72, edge: "#f7794a", edgeOpacity: 0.42 },
};

// Our own names over the basemap, which shows none there (see
// docs/design/basemap-compare.html): Viet Nam's sovereignty, in the reader's language.
export const SOVEREIGNTY_LABELS: {
  key: "hoangsa" | "truongsa" | "bienDong";
  position: [number, number];
}[] = [
  { key: "hoangsa", position: [16.5, 112.0] },
  { key: "truongsa", position: [9.8, 114.3] },
  { key: "bienDong", position: [14.5, 113.0] },
];
