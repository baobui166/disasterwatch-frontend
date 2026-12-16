import { expect, test } from "vitest";
import type { AdminHelpRequest } from "@/entities/help-request";
import { groupQueue, matches, queueCounts, waitedMinutes } from "./queue";

const NOW = Date.parse("2026-12-08T01:00:00Z");
const minutesAgo = (m: number) => new Date(NOW - m * 60_000).toISOString();

const request = (over: Partial<AdminHelpRequest>): AdminHelpRequest => ({
  id: "r",
  category: "food",
  urgency: "medium",
  description: "",
  contactName: "Bình",
  contactPhone: "0912345678",
  location: { lat: 16.46, lng: 107.59 },
  status: "pending",
  rejectReason: null,
  senderId: "u1",
  teamId: null,
  assignedAt: null,
  duplicateOf: null,
  queuedAt: null,
  statusHistory: [],
  createdAt: minutesAgo(10),
  updatedAt: minutesAgo(10),
  ...over,
});

test("a waiting request counts from when it was sent, a verified one from when it was verified", () => {
  expect(waitedMinutes(request({ createdAt: minutesAgo(20) }), NOW)).toBe(20);
  const verified = request({
    status: "verified",
    createdAt: minutesAgo(90),
    statusHistory: [
      { status: "pending", reason: null, note: null, by: "u1", at: minutesAgo(90) },
      { status: "verified", reason: null, note: null, by: "a1", at: minutesAgo(5) },
    ],
  });
  expect(waitedMinutes(verified, NOW)).toBe(5);
});

test("waiting requests group by urgency, the longest wait first in each", () => {
  const groups = groupQueue(
    [
      request({ id: "low", urgency: "low" }),
      request({ id: "high-new", urgency: "high", createdAt: minutesAgo(2) }),
      request({ id: "high-old", urgency: "high", createdAt: minutesAgo(30) }),
      request({ id: "checked", status: "verified" }),
    ],
    "pending",
  );
  expect(groups.map((g) => [g.key, g.requests.map((r) => r.id)])).toEqual([
    ["high", ["high-old", "high-new"]],
    ["low", ["low"]],
  ]);
});

test("verified requests without a team come first", () => {
  const groups = groupQueue(
    [
      request({ id: "with", status: "verified", teamId: "t1", urgency: "high" }),
      request({ id: "without", status: "verified" }),
    ],
    "verified",
  );
  expect(groups.map((g) => g.key)).toEqual(["noTeam", "withTeam"]);
  expect(groups[0].requests[0].id).toBe("without");
});

test("counts what waits, how much is urgent and the longest wait", () => {
  expect(
    queueCounts(
      [
        request({ urgency: "high", createdAt: minutesAgo(40) }),
        request({ createdAt: minutesAgo(3) }),
        request({ status: "verified", createdAt: minutesAgo(200) }),
      ],
      NOW,
    ),
  ).toEqual({ pending: 2, verified: 1, high: 1, longest: 40 });
});

test("filters by need, urgency and the part of the map in view", () => {
  const r = request({ category: "medical", urgency: "high" });
  const none = { category: null, urgency: null };
  expect(matches(r, none, null)).toBe(true);
  expect(matches(r, { ...none, category: "food" }, null)).toBe(false);
  expect(matches(r, { ...none, urgency: "high" }, null)).toBe(true);
  expect(
    matches(r, none, [
      [16, 107],
      [17, 108],
    ]),
  ).toBe(true);
  expect(
    matches(r, none, [
      [10, 105],
      [11, 106],
    ]),
  ).toBe(false);
});
