import type { DisasterEvent, LatLng } from "../model/types";

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

// Great-circle distance (haversine).
export function distanceKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

// Ray casting on a ring of [lng, lat] positions.
function inRing(point: LatLng, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i] as [number, number];
    const [xj, yj] = ring[j] as [number, number];
    const crosses = yi > point.lat !== yj > point.lat;
    if (crosses && point.lng < ((xj - xi) * (point.lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// Inside the outer ring and in none of its holes.
const inPolygon = (point: LatLng, rings: number[][][]) =>
  rings.length > 0 &&
  inRing(point, rings[0] as number[][]) &&
  !rings.slice(1).some((hole) => inRing(point, hole));

const polygonsOf = (event: DisasterEvent): number[][][][] =>
  event.zones.flatMap((zone) =>
    zone.geometry.type === "Polygon" ? [zone.geometry.coordinates] : zone.geometry.coordinates,
  );

// The person stands inside one of the event's affected zones. Then a distance
// to the event's centre would read as reassuring and must not be shown.
export const inZone = (event: DisasterEvent, position: LatLng): boolean =>
  polygonsOf(event).some((rings) => inPolygon(position, rings));

// "Near" the person: the event's centre is within the radius, or they stand in
// one of its zones, or a zone reaches into the radius. So a typhoon whose eye
// is far away still counts once its winds get close.
export function isNear(event: DisasterEvent, position: LatLng, radiusKm: number): boolean {
  const [lng, lat] = event.location.coordinates;
  if (distanceKm(position, { lat, lng }) <= radiusKm) return true;
  if (inZone(event, position)) return true;

  return polygonsOf(event).some((rings) =>
    rings.some((ring) =>
      ring.some(
        ([x, y]) => distanceKm(position, { lat: y as number, lng: x as number }) <= radiusKm,
      ),
    ),
  );
}
