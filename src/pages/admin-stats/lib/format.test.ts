import { beforeAll, expect, test } from "vitest";
import { i18n } from "@/shared/i18n";
import { bucketLabel, formatDuration, topReasons } from "./format";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

const vi = () => i18n.getFixedT("vi", "admin");
const en = () => i18n.getFixedT("en", "admin");

test("durations read as people say them", () => {
  const t = vi();
  expect(formatDuration(null, t)).toBe("—");
  expect(formatDuration(12 * 60_000, t)).toBe("12 phút");
  expect(formatDuration(20_000, t)).toBe("1 phút");
  expect(formatDuration((3 * 60 + 40) * 60_000, t)).toBe("3 giờ 40 phút");
  expect(formatDuration(2 * 3_600_000, t)).toBe("2 giờ");
  expect(formatDuration((3 * 60 + 40) * 60_000, en())).toBe("3 h 40 min");
});

test("bucket labels are Vietnamese days and hours", () => {
  // 17:00 UTC on 2/12 is midnight on Thursday 3/12 in Vietnam.
  expect(bucketLabel("2026-12-02T17:00:00.000Z", "day", "vi")).toBe("T5 3/12");
  expect(bucketLabel("2026-12-05T17:00:00.000Z", "day", "vi")).toBe("CN 6/12");
  expect(bucketLabel("2026-12-02T17:00:00.000Z", "day", "en")).toBe("Thu 12/3");
  expect(bucketLabel("2026-12-09T07:00:00.000Z", "hour", "vi")).toBe("14:00");
  expect(bucketLabel("2026-12-08T17:00:00.000Z", "hour", "en")).toBe("00:00");
});

test("the top reasons come first, ties in the usual order, the rest as one", () => {
  expect(
    topReasons({ duplicate: 5, unreachable: 0, incorrect: 3, out_of_area: 1, helped_elsewhere: 1 }),
  ).toEqual({
    top: [
      { code: "duplicate", count: 5 },
      { code: "incorrect", count: 3 },
    ],
    other: 2,
  });
  expect(
    topReasons({ duplicate: 0, unreachable: 1, incorrect: 0, out_of_area: 1, helped_elsewhere: 0 }),
  ).toEqual({
    top: [
      { code: "unreachable", count: 1 },
      { code: "out_of_area", count: 1 },
    ],
    other: 0,
  });
  expect(
    topReasons({ duplicate: 0, unreachable: 0, incorrect: 0, out_of_area: 0, helped_elsewhere: 0 }),
  ).toEqual({ top: [], other: 0 });
});
