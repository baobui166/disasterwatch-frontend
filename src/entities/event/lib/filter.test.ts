import { expect, test } from "vitest";
import type { AlertLevel, DisasterEvent, EventType, SourceStatus } from "../model/types";
import {
  countByLevel,
  countHiddenByLevel,
  filterEvents,
  sortByUrgency,
  syncStatusSummary,
} from "./filter";

const event = (id: string, over: Partial<DisasterEvent> = {}): DisasterEvent => ({
  id,
  source: "gdacs",
  type: "flood",
  alertLevel: "green",
  title: id,
  description: null,
  country: null,
  severity: null,
  location: { type: "Point", coordinates: [105.85, 21.03] },
  zones: [],
  startedAt: "2026-11-19T00:00:00Z",
  endedAt: null,
  sourceUpdatedAt: "2026-11-19T00:00:00Z",
  sourceUrl: null,
  ...over,
});
const level = (id: string, alertLevel: AlertLevel) => event(id, { alertLevel });
const ids = (events: DisasterEvent[]) => events.map((e) => e.id);

test("the default levels leave out events without a level", () => {
  const events = [level("r", "red"), level("u", "unknown"), level("g", "green")];
  expect(ids(filterEvents(events, { types: null, levels: ["green", "orange", "red"] }))).toEqual([
    "r",
    "g",
  ]);
});

test("a type filter keeps only that type", () => {
  const events = [event("f", { type: "flood" }), event("c", { type: "cyclone" as EventType })];
  expect(ids(filterEvents(events, { types: ["flood"], levels: ["green"] }))).toEqual(["f"]);
});

test("most urgent first: red, orange, green, unknown", () => {
  const events = [
    level("u", "unknown"),
    level("g", "green"),
    level("r", "red"),
    level("o", "orange"),
  ];
  expect(ids(sortByUrgency(events, null))).toEqual(["r", "o", "g", "u"]);
});

test("same level: the nearer one first when the position is known", () => {
  const far = event("far", {
    alertLevel: "red",
    location: { type: "Point", coordinates: [106.63, 10.82] },
  });
  const near = event("near", {
    alertLevel: "red",
    location: { type: "Point", coordinates: [105.9, 21.0] },
  });
  expect(ids(sortByUrgency([far, near], { lat: 21.03, lng: 105.85 }))).toEqual(["near", "far"]);
});

test("same level without a position: the newer one first", () => {
  const old = event("old", { startedAt: "2026-11-01T00:00:00Z" });
  const recent = event("recent", { startedAt: "2026-11-19T00:00:00Z" });
  expect(ids(sortByUrgency([old, recent], null))).toEqual(["recent", "old"]);
});

const status = (over: Partial<SourceStatus>): SourceStatus => ({
  source: "usgs",
  lastSuccessAt: null,
  lastAttemptAt: null,
  ok: false,
  ...over,
});

test("the latest success of any source, and no source down", () => {
  const summary = syncStatusSummary([
    status({
      source: "usgs",
      ok: true,
      lastSuccessAt: "2026-11-20T10:00:00Z",
      lastAttemptAt: "2026-11-20T10:00:00Z",
    }),
    status({
      source: "gdacs",
      ok: true,
      lastSuccessAt: "2026-11-20T10:05:00Z",
      lastAttemptAt: "2026-11-20T10:05:00Z",
    }),
  ]);
  expect(summary.lastSuccessAt?.toISOString()).toBe("2026-11-20T10:05:00.000Z");
  expect(summary.down).toEqual([]);
});

test("a source whose last attempt failed is down; one never tried is not", () => {
  const summary = syncStatusSummary([
    status({ source: "usgs", ok: false, lastAttemptAt: null }),
    status({
      source: "gdacs",
      ok: false,
      lastAttemptAt: "2026-11-20T10:05:00Z",
      lastSuccessAt: "2026-11-20T09:00:00Z",
    }),
  ]);
  expect(summary.down).toEqual(["gdacs"]);
});

test("no success at all: no time to show", () => {
  expect(syncStatusSummary([status({}), status({ source: "gdacs" })]).lastSuccessAt).toBeNull();
});

test("same level: someone standing in an event's zone gets it first, even if its centre is far", () => {
  const ring = [
    [104.85, 20.03],
    [106.85, 20.03],
    [106.85, 22.03],
    [104.85, 22.03],
    [104.85, 20.03],
  ];
  const farButOverMe = event("over", {
    alertLevel: "red",
    location: { type: "Point", coordinates: [112, 14] },
    zones: [
      { level: "red", label: "120 km/h", geometry: { type: "Polygon", coordinates: [ring] } },
    ],
  });
  const closeBy = event("close", {
    alertLevel: "red",
    location: { type: "Point", coordinates: [105.9, 21.0] },
  });
  expect(ids(sortByUrgency([closeBy, farButOverMe], { lat: 21.03, lng: 105.85 }))).toEqual([
    "over",
    "close",
  ]);
});

test("countHiddenByLevel: what the level filter hides, per level, among the shown types", () => {
  const events = [
    level("r1", "red"),
    level("r2", "red"),
    level("u", "unknown"),
    level("g", "green"),
    event("c", { type: "cyclone", alertLevel: "red" }),
  ];
  expect(countHiddenByLevel(events, { types: ["flood"], levels: ["green"] })).toEqual([
    { level: "red", count: 2 },
    { level: "unknown", count: 1 },
  ]);
  expect(
    countHiddenByLevel(events, { types: null, levels: ["green", "orange", "red", "unknown"] }),
  ).toEqual([]);
});

test("counts events per level among the shown types, hidden levels included", () => {
  const events = [
    event("a", { alertLevel: "red", type: "cyclone" }),
    event("b", { alertLevel: "unknown", type: "earthquake" }),
    event("c", { alertLevel: "green", type: "flood" }),
  ];
  expect(countByLevel(events, null)).toEqual({ red: 1, orange: 0, green: 1, unknown: 1 });
  expect(countByLevel(events, ["cyclone"])).toEqual({ red: 1, orange: 0, green: 0, unknown: 0 });
});
