import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { api } from "@/shared/api";
import { STORAGE_KEYS } from "@/shared/config";
import { clearUserId, getUserId, setUserId } from "@/shared/session";
import { useLogout } from "./useLogout";

afterEach(() => {
  vi.restoreAllMocks();
  clearUserId();
  window.localStorage.clear();
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

test("sign-out clears that user's outbox, draft and saved queries", async () => {
  vi.spyOn(api, "post").mockRejectedValue(new Error("offline"));
  setUserId("u1");
  window.localStorage.setItem(STORAGE_KEYS.outbox("u1"), "[]");
  window.localStorage.setItem(STORAGE_KEYS.draft("u1"), "{}");
  window.localStorage.setItem(STORAGE_KEYS.queries, "{}");
  window.localStorage.setItem(STORAGE_KEYS.outbox("u2"), "[]");

  const { result } = renderHook(() => useLogout(), { wrapper });
  result.current.mutate();

  await waitFor(() => expect(getUserId()).toBeNull());
  expect(window.localStorage.getItem(STORAGE_KEYS.outbox("u1"))).toBeNull();
  expect(window.localStorage.getItem(STORAGE_KEYS.draft("u1"))).toBeNull();
  expect(window.localStorage.getItem(STORAGE_KEYS.queries)).toBeNull();
  expect(window.localStorage.getItem(STORAGE_KEYS.outbox("u2"))).toBe("[]");
});

test("a session that expires keeps the outbox", () => {
  setUserId("u1");
  window.localStorage.setItem(STORAGE_KEYS.outbox("u1"), "[]");
  clearUserId("expiry");
  expect(window.localStorage.getItem(STORAGE_KEYS.outbox("u1"))).toBe("[]");
});
