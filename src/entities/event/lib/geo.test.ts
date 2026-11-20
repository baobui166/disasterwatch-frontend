import { expect, test } from "vitest";
import type { DisasterEvent, Zone } from "../model/types";
import { distanceKm, inZone, isNear } from "./geo";

const HANOI = { lat: 21.03, lng: 105.85 };

const event = (lng: number, lat: number, zones: Zone[] = []): DisasterEvent => ({
  id: "e1",
  source: "gdacs",
  type: "cyclone",
  alertLevel: "red",
  title: "Typhoon",
  description: null,
  country: null,
  severity: null,
  location: { type: "Point", coordinates: [lng, lat] },
  zones,
  startedAt: "2026-11-19T00:00:00Z",
  endedAt: null,
  sourceUpdatedAt: "2026-11-19T06:00:00Z",
  sourceUrl: null,
});

// A square ring around (lng, lat), `half` degrees on each side.
const square = (lng: number, lat: number, half: number) => [
  [lng - half, lat - half],
  [lng + half, lat - half],
  [lng + half, lat + half],
  [lng - half, lat + half],
  [lng - half, lat - half],
];

test("distanceKm: Hanoi to Ho Chi Minh City is about 1,140 km", () => {
  const d = distanceKm(HANOI, { lat: 10.82, lng: 106.63 });
  expect(d).toBeGreaterThan(1130);
  expect(d).toBeLessThan(1150);
});

test("an event whose centre is inside the radius is near", () => {
  // ~50 km east of Hanoi
  expect(isNear(event(106.33, 21.03), HANOI, 100)).toBe(true);
});

test("a far event without zones is not near", () => {
  // ~500 km south
  expect(isNear(event(105.85, 16.53), HANOI, 300)).toBe(false);
});

test("standing inside a far event's zone counts as near", () => {
  const zone: Zone = {
    level: "green",
    label: "60 km/h",
    geometry: { type: "Polygon", coordinates: [square(105.85, 21.03, 1)] },
  };
  expect(isNear(event(105.85, 16.53, [zone]), HANOI, 300)).toBe(true);
});

test("a zone reaching into the radius counts as near, but not with a smaller radius", () => {
  // Zone corner nearest Hanoi is ~200 km south of it; the user is outside the zone.
  const zone: Zone = {
    level: "green",
    label: "60 km/h",
    geometry: { type: "Polygon", coordinates: [square(105.85, 18.23, 1)] },
  };
  expect(isNear(event(105.85, 16.53, [zone]), HANOI, 300)).toBe(true);
  expect(isNear(event(105.85, 16.53, [zone]), HANOI, 100)).toBe(false);
});

test("standing in the hole of a MultiPolygon zone is not inside it", () => {
  const outer = square(105.85, 21.03, 5); // corners ~700 km away
  const hole = square(105.85, 21.03, 3); // corners ~450 km away
  const zone: Zone = {
    level: "red",
    label: "120 km/h",
    geometry: { type: "MultiPolygon", coordinates: [[outer, hole]] },
  };
  expect(isNear(event(105.85, 13.03, [zone]), HANOI, 300)).toBe(false);
});

test("a far cyclone without zones does not throw", () => {
  expect(() => isNear(event(130, 10, []), HANOI, 300)).not.toThrow();
});

test("inZone: standing in a zone, not merely near its centre", () => {
  const zone: Zone = {
    level: "red",
    label: "120 km/h",
    geometry: { type: "Polygon", coordinates: [square(105.85, 21.03, 1)] },
  };
  expect(inZone(event(105.85, 16.53, [zone]), HANOI)).toBe(true);
  expect(inZone(event(105.85, 21.03, []), HANOI)).toBe(false);
});
