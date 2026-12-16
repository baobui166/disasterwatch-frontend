import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { STORAGE_KEYS } from "@/shared/config";
import type { NewHelpRequest } from "./types";
import {
  addToOutbox,
  cancelOutboxItem,
  mayHaveArrived,
  readOutbox,
  removeFromOutbox,
  updateOutboxItem,
  useOutbox,
} from "./outbox";

const BODY: NewHelpRequest = {
  category: "medical",
  urgency: "high",
  description: "Bà ngoại bị ngã",
  contactName: "Trần Thị Mai",
  contactPhone: "0912345678",
  location: { lat: 16.4637, lng: 107.5909 },
};

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
  for (const user of ["u1", "u2"])
    for (const item of readOutbox(user)) removeFromOutbox(user, item.clientRequestId);
});

test("add, update and remove keep the outbox per user", () => {
  const item = addToOutbox("u1", BODY);
  expect(readOutbox("u1")).toEqual([item]);
  expect(readOutbox("u2")).toEqual([]);

  updateOutboxItem("u1", item.clientRequestId, { attempts: 2, lastError: "offline" });
  expect(readOutbox("u1")[0]).toMatchObject({ attempts: 2, lastError: "offline" });

  removeFromOutbox("u1", item.clientRequestId);
  expect(readOutbox("u1")).toEqual([]);
});

test("a new item has a uuid, attempts 0 and queuedAt now", () => {
  const now = new Date("2026-12-16T03:00:00Z");
  const item = addToOutbox("u1", BODY, now);
  expect(item).toEqual({
    clientRequestId: expect.stringMatching(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    ),
    body: BODY,
    queuedAt: "2026-12-16T03:00:00.000Z",
    attempts: 0,
    lastError: null,
    cancelRequested: false,
  });
});

test("items survive a reload", async () => {
  const item = addToOutbox("u1", BODY);
  vi.resetModules();
  const fresh = await import("./outbox");
  expect(fresh.readOutbox("u1")).toEqual([item]);
  expect(window.localStorage.getItem(STORAGE_KEYS.outbox("u1"))).toContain(item.clientRequestId);
});

test("without storage the outbox works in memory", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  const item = addToOutbox("u1", BODY);
  expect(readOutbox("u1")).toEqual([item]);
});

test("useOutbox re-renders when another tab changes the outbox", () => {
  const { result } = renderHook(() => useOutbox("u1"));
  expect(result.current).toEqual([]);
  const first = result.current;
  expect(result.current).toBe(first); // the same array while nothing changed

  const fromOtherTab = [
    {
      clientRequestId: "x",
      body: BODY,
      queuedAt: "2026-12-16T03:00:00.000Z",
      attempts: 0,
      lastError: null,
      cancelRequested: false,
    },
  ];
  act(() => {
    window.localStorage.setItem(STORAGE_KEYS.outbox("u1"), JSON.stringify(fromOtherTab));
    window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEYS.outbox("u1") }));
  });
  expect(result.current).toEqual(fromOtherTab);
});

test("useOutbox is empty without a user", () => {
  addToOutbox("u1", BODY);
  const { result } = renderHook(() => useOutbox(null));
  expect(result.current).toEqual([]);
});

test("mayHaveArrived is true once a send was tried", () => {
  const item = addToOutbox("u1", BODY);
  expect(mayHaveArrived(item)).toBe(false);
  expect(mayHaveArrived({ ...item, attempts: 1 })).toBe(true);
});

test("cancelling an item never tried drops it at once", () => {
  const item = addToOutbox("u1", BODY);
  cancelOutboxItem("u1", item.clientRequestId);
  expect(readOutbox("u1")).toEqual([]);
});

test("cancelling an item that may have arrived only marks it, for the runner", () => {
  const item = addToOutbox("u1", BODY);
  updateOutboxItem("u1", item.clientRequestId, { attempts: 1 });
  cancelOutboxItem("u1", item.clientRequestId);
  expect(readOutbox("u1")).toEqual([{ ...item, attempts: 1, cancelRequested: true }]);
});
