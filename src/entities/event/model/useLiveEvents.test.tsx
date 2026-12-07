import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { useLiveEvents } from "./useLiveEvents";

// A stand-in socket: lets the test fire the server's messages.
const handlers = new Map<string, () => void>();
vi.mock("@/shared/api", () => ({
  getSocket: () => ({
    on: (name: string, fn: () => void) => handlers.set(name, fn),
    off: (name: string) => handlers.delete(name),
  }),
}));

let client: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

beforeEach(() => {
  vi.useFakeTimers();
  client = new QueryClient();
});
afterEach(() => vi.useRealTimers());

test("a burst of new and revised events refetches the events once", () => {
  const invalidate = vi.spyOn(client, "invalidateQueries");
  renderHook(() => useLiveEvents(), { wrapper });

  act(() => {
    handlers.get("event:new")?.();
    handlers.get("event:updated")?.();
    handlers.get("event:new")?.();
  });
  expect(invalidate).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(1000));
  expect(invalidate).toHaveBeenCalledTimes(1);
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["events"] });
});

test("stops listening when the page goes away", () => {
  const { unmount } = renderHook(() => useLiveEvents(), { wrapper });
  expect(handlers.size).toBe(2);
  unmount();
  expect(handlers.size).toBe(0);
});
