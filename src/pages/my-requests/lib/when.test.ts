import { expect, test } from "vitest";
import { shortWhen, stampWhen } from "./when";

const words = { today: "hôm nay", yesterday: "hôm qua" };
const now = new Date(2026, 11, 8, 10, 0);
const at = (day: number, hour: number, minute: number) =>
  new Date(2026, 11, day, hour, minute).toISOString();

test("a card says the time today, 'yesterday', then the date", () => {
  expect(shortWhen(at(8, 7, 12), "vi", words, now)).toBe("07:12");
  expect(shortWhen(at(7, 23, 59), "vi", words, now)).toBe("hôm qua");
  expect(shortWhen(at(3, 9, 0), "vi", words, now)).toBe("3/12");
});

test("the timeline always has the time", () => {
  expect(stampWhen(at(8, 7, 12), "vi", words, now)).toBe("07:12 hôm nay");
  expect(stampWhen(at(7, 21, 40), "vi", words, now)).toBe("21:40 hôm qua");
  expect(stampWhen(at(3, 9, 5), "vi", words, now)).toBe("09:05, 3/12");
});

test("the first of a month still knows yesterday", () => {
  const first = new Date(2026, 11, 1, 8, 0);
  expect(shortWhen(new Date(2026, 10, 30, 22, 0).toISOString(), "vi", words, first)).toBe(
    "hôm qua",
  );
});
