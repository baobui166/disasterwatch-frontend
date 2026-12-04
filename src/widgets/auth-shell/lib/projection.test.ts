import { expect, test } from "vitest";
import { HOANG_SA, inBounds, MAP_BOUNDS, project, TRUONG_SA } from "./projection";

test("the corners of the bounds are the corners of the image", () => {
  const { west, east, north, south } = MAP_BOUNDS;
  expect(project(north, west)).toEqual({ x: 0, y: 0 });
  const se = project(south, east);
  expect(se.x).toBeCloseTo(1);
  expect(se.y).toBeCloseTo(1);
});

test("Mercator: a degree of latitude is taller in the north than in the south", () => {
  const north = project(23, 110).y - project(24, 110).y;
  const south = project(7, 110).y - project(8, 110).y;
  expect(north).toBeGreaterThan(south);
});

test("both archipelagos are on the map", () => {
  for (const [lat, lng] of [...HOANG_SA, ...TRUONG_SA]) expect(inBounds(lat, lng)).toBe(true);
});
