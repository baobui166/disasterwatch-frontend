import { expect, test } from "vitest";
import { DEFAULT_PARAMS, type MapParams, parseMapParams, writeMapParams } from "./params";

const parse = (query: string) => parseMapParams(new URLSearchParams(query));

test("no query gives the defaults", () => {
  expect(parse("")).toEqual(DEFAULT_PARAMS);
});

test("every parameter is read", () => {
  expect(
    parse("range=30d&type=flood,cyclone&level=red,unknown&radius=500&view=all&event=abc"),
  ).toEqual({
    range: "30d",
    types: ["flood", "cyclone"],
    levels: ["red", "unknown"],
    radius: 500,
    view: "all",
    event: "abc",
  });
});

test("garbage falls back to the default of each parameter", () => {
  expect(parse("range=1y&level=purple&radius=42&type=tsunami&view=x")).toEqual(DEFAULT_PARAMS);
});

test("unknown items are dropped, known ones kept", () => {
  expect(parse("type=flood,tsunami").types).toEqual(["flood"]);
  expect(parse("level=red,purple").levels).toEqual(["red"]);
});

test("the defaults write an empty query", () => {
  expect(writeMapParams(DEFAULT_PARAMS).toString()).toBe("");
});

test("writing then reading gives the same params", () => {
  const params: MapParams = {
    range: "24h",
    types: ["earthquake"],
    levels: ["green", "unknown"],
    radius: 100,
    view: "all",
    event: "64b7f0c2a1b2c3d4e5f60718",
  };
  expect(parseMapParams(writeMapParams(params))).toEqual(params);
});
