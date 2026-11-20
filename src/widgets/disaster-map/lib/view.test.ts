import { expect, test } from "vitest";
import { clusterLevel, radiusBounds, REGION_BOUNDS, SOVEREIGNTY_LABELS } from "./view";

test("radiusBounds: 111 km is about one degree of latitude each way, wider in longitude", () => {
  const [[south, west], [north, east]] = radiusBounds({ lat: 21, lng: 105.8 }, 111);
  expect(south).toBeCloseTo(20, 2);
  expect(north).toBeCloseTo(22, 2);
  expect(east - west).toBeGreaterThan(2);
});

test("clusterLevel: the highest level in the group", () => {
  expect(clusterLevel(["green", "red", "unknown"])).toBe("red");
  expect(clusterLevel(["green", "orange"])).toBe("orange");
  expect(clusterLevel(["unknown"])).toBe("unknown");
});

test("the region view covers both archipelagos", () => {
  const [[south, west], [north, east]] = REGION_BOUNDS;
  const inside = ([lat, lng]: [number, number]) =>
    lat >= south && lat <= north && lng >= west && lng <= east;
  expect(inside([16.5, 112.0])).toBe(true); // Hoàng Sa
  expect(inside([9.8, 114.3])).toBe(true); // Trường Sa
});

test("the three sovereignty labels are placed", () => {
  expect(SOVEREIGNTY_LABELS.map((l) => l.key).sort()).toEqual(["bienDong", "hoangsa", "truongsa"]);
});
