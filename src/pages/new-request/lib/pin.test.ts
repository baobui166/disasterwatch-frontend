import { expect, test } from "vitest";
import { centerFor, formatCoords, NO_INSET, pinAt } from "./pin";

const HUE = { lat: 16.4637, lng: 107.5909 };

test("with nothing covering the map, the pin is the centre", () => {
  expect(pinAt(HUE, 16, NO_INSET).lat).toBeCloseTo(HUE.lat, 9);
  expect(pinAt(HUE, 16, NO_INSET).lng).toBeCloseTo(HUE.lng, 9);
});

test("a sheet over the bottom puts the pin above the centre, further north", () => {
  const pin = pinAt(HUE, 16, { top: 72, right: 0, bottom: 400, left: 0 });
  expect(pin.lat).toBeGreaterThan(HUE.lat);
  expect(pin.lng).toBeCloseTo(HUE.lng, 9);
});

test("a card on the left puts the pin right of the centre, further east", () => {
  const pin = pinAt(HUE, 16, { top: 0, right: 0, bottom: 0, left: 420 });
  expect(pin.lng).toBeGreaterThan(HUE.lng);
});

test("centerFor is the way back: that centre puts the place under the pin", () => {
  const inset = { top: 72, right: 0, bottom: 430, left: 0 };
  const center = centerFor(HUE, 17, inset);
  const pin = pinAt(center, 17, inset);
  expect(pin.lat).toBeCloseTo(HUE.lat, 9);
  expect(pin.lng).toBeCloseTo(HUE.lng, 9);
});

test("coordinates are shown with four decimals", () => {
  expect(formatCoords({ lat: 16.46371234, lng: 107.5909 })).toBe("16.4637, 107.5909");
});
