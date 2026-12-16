import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useOnline } from "./useOnline";

afterEach(() => {
  vi.restoreAllMocks();
});

test("follows the online and offline events", () => {
  let onLine = true;
  vi.spyOn(navigator, "onLine", "get").mockImplementation(() => onLine);
  const { result } = renderHook(() => useOnline());
  expect(result.current).toBe(true);

  act(() => {
    onLine = false;
    window.dispatchEvent(new Event("offline"));
  });
  expect(result.current).toBe(false);

  act(() => {
    onLine = true;
    window.dispatchEvent(new Event("online"));
  });
  expect(result.current).toBe(true);
});
