import { expect, test } from "vitest";
import { safeReturnTo } from "./returnTo";

test("keeps a path inside the app, with its query", () => {
  expect(safeReturnTo("/me?x=1")).toBe("/me?x=1");
});

test.each([
  null,
  undefined,
  "",
  "//evil.com",
  String.raw`/\evil.com`,
  "https://evil.com",
  "javascript:alert(1)",
  "me",
])("sends %s back to the home page", (raw) => {
  expect(safeReturnTo(raw)).toBe("/");
});
