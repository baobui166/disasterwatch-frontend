import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useUserLocation } from "./useUserLocation";

type Success = (pos: { coords: { latitude: number; longitude: number } }) => void;
type Failure = (err: { code: number }) => void;

const stubPermission = (state: PermissionState | null) =>
  vi.stubGlobal("navigator", {
    ...navigator,
    permissions: state ? { query: vi.fn().mockResolvedValue({ state }) } : undefined,
    geolocation: navigator.geolocation,
  });

type GetPosition = (ok: Success, fail: Failure, options?: PositionOptions) => void;

const stubGeolocation = (
  impl: GetPosition | null,
  permission: PermissionState | null = "prompt",
) => {
  const getCurrentPosition = vi.fn(impl ?? (() => {}));
  vi.stubGlobal("navigator", {
    ...navigator,
    permissions: permission
      ? { query: vi.fn().mockResolvedValue({ state: permission }) }
      : undefined,
    geolocation: impl ? { getCurrentPosition } : undefined,
  });
  return getCurrentPosition;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

test("granted: locates the person once", async () => {
  const get = stubGeolocation(
    (ok) => ok({ coords: { latitude: 21.03, longitude: 105.85 } }),
    "granted",
  );
  const { result } = renderHook(() => useUserLocation());
  await waitFor(() => expect(result.current.status).toBe("located"));
  expect(result.current.position).toEqual({ lat: 21.03, lng: 105.85 });
  expect(get).toHaveBeenCalledTimes(1);
  expect(get.mock.calls[0]?.[2]).toEqual({
    enableHighAccuracy: false,
    timeout: 10_000,
    maximumAge: 600_000,
  });
});

test("already denied: does not ask again", async () => {
  const get = stubGeolocation(() => {}, "denied");
  const { result } = renderHook(() => useUserLocation());
  await waitFor(() => expect(result.current.status).toBe("denied"));
  expect(get).not.toHaveBeenCalled();
});

test("the person refuses at the prompt: denied", async () => {
  stubGeolocation((_, fail) => fail({ code: 1 }));
  const { result } = renderHook(() => useUserLocation());
  await waitFor(() => expect(result.current.status).toBe("denied"));
});

test("no geolocation in this browser: unavailable", async () => {
  stubGeolocation(null);
  const { result } = renderHook(() => useUserLocation());
  await waitFor(() => expect(result.current.status).toBe("unavailable"));
});

test("a timeout ends as unavailable, not stuck locating", async () => {
  stubGeolocation((_, fail) => fail({ code: 3 }));
  const { result } = renderHook(() => useUserLocation());
  await waitFor(() => expect(result.current.status).toBe("unavailable"));
  expect(result.current.position).toBeNull();
});

test("no Permissions API: still asks", async () => {
  stubPermission(null);
  const get = stubGeolocation((ok) => ok({ coords: { latitude: 10, longitude: 106 } }), null);
  const { result } = renderHook(() => useUserLocation());
  await waitFor(() => expect(result.current.status).toBe("located"));
  expect(get).toHaveBeenCalledTimes(1);
});

test("a prompt left unanswered does not leave the page locating forever", async () => {
  vi.useFakeTimers();
  try {
    stubGeolocation(() => {}); // never calls back
    const { result } = renderHook(() => useUserLocation());
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(result.current.status).toBe("locating");
    await act(() => vi.advanceTimersByTimeAsync(15_000));
    expect(result.current.status).toBe("unavailable");
  } finally {
    vi.useRealTimers();
  }
});
