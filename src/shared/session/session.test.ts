import { afterEach, expect, test, vi } from "vitest";
import { clearUserId, getUserId, setUserId, subscribeSession } from "./session";

afterEach(() => {
  clearUserId();
  vi.restoreAllMocks();
});

test("set, get and clear round-trip, and subscribers hear each change", () => {
  const heard = vi.fn();
  const unsubscribe = subscribeSession(heard);

  setUserId("u1");
  expect(getUserId()).toBe("u1");
  expect(localStorage.getItem("dw.userId")).toBe("u1");

  clearUserId();
  expect(getUserId()).toBeNull();
  expect(heard).toHaveBeenCalledTimes(2);
  unsubscribe();
});

test("another tab signing out reaches this tab's subscribers", () => {
  setUserId("u1");
  const heard = vi.fn();
  const unsubscribe = subscribeSession(heard);

  localStorage.removeItem("dw.userId");
  window.dispatchEvent(new StorageEvent("storage", { key: "dw.userId", newValue: null }));

  expect(heard).toHaveBeenCalledTimes(1);
  expect(getUserId()).toBeNull();
  unsubscribe();
});

test("without usable localStorage the session still works in memory", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("QuotaExceededError");
  });

  expect(() => setUserId("u2")).not.toThrow();
  expect(getUserId()).toBe("u2");
});
