import { expect, test } from "vitest";
import { formatSeverity } from "./format";

test("formats the number for the reader's language and writes squares as ²", () => {
  expect(formatSeverity({ value: 535762, unit: "km2" }, "vi")).toEqual({
    value: "535.762",
    unit: "km²",
  });
  expect(formatSeverity({ value: 5.55, unit: "M" }, "en")).toEqual({ value: "5.6", unit: "M" });
});

test("compact shortens only big numbers", () => {
  expect(formatSeverity({ value: 1477565, unit: "km2" }, "en", { compact: true }).value).toBe(
    "1.5M",
  );
  expect(formatSeverity({ value: 150, unit: "km/h" }, "en", { compact: true }).value).toBe("150");
});
