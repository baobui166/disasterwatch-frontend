import { useIsRestoring } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { STORAGE_KEYS } from "@/shared/config";
import { clearUserId, setUserId } from "@/shared/session";
import { AppProviders } from "./AppProviders";
import { shouldPersistQuery } from "./persistQueries";
import { queryClient } from "./queryClient";

afterEach(() => {
  queryClient.clear();
  clearUserId();
  window.localStorage.clear();
});

test.each([
  [["user", "me"], true],
  [["help-requests", "mine"], true],
  [["events", "list", { from: "2026-12-01", to: "2026-12-16" }], true],
  [["events", "last-sync"], true],
  [["events", "detail", "x"], false],
  [["admin", "requests", "open"], false],
  [["admin", "stats"], false],
  [["user"], false],
])("shouldPersistQuery(%j) is %s", (key, expected) => {
  expect(shouldPersistQuery(key)).toBe(expected);
});

function Restored() {
  return useIsRestoring() ? null : <p>restored</p>;
}

const ME = { id: "A", name: "Mai" };

// A page load: the memory cache starts empty, then AppProviders restores.
async function loadAs(userId: string) {
  queryClient.clear();
  setUserId(userId);
  const view = render(
    <AppProviders>
      <Restored />
    </AppProviders>,
  );
  await screen.findByText("restored");
  return view;
}

async function saveMeAs(userId: string) {
  const view = await loadAs(userId);
  queryClient.setQueryData(["user", "me"], ME);
  await expect
    .poll(() => window.localStorage.getItem(STORAGE_KEYS.queries) ?? "", { timeout: 3000 })
    .toContain("Mai");
  view.unmount();
}

test("the same user gets their saved data back on the next load", async () => {
  await saveMeAs("A");
  await loadAs("A");
  expect(queryClient.getQueryData(["user", "me"])).toEqual(ME);
});

test("persisted data of user A is not restored for user B", async () => {
  await saveMeAs("A");
  await loadAs("B");
  expect(queryClient.getQueryData(["user", "me"])).toBeUndefined();
});

test("after switching account in the same tab, the next load is not given the first account's data", async () => {
  const view = await loadAs("A");
  queryClient.setQueryData(["user", "me"], ME);
  // A's session expires and B signs in, without a reload.
  clearUserId("expiry");
  setUserId("B");
  await expect.poll(() => queryClient.getQueryData(["user", "me"])).toBeUndefined();
  await new Promise((resolve) => setTimeout(resolve, 1500)); // past the persister's throttle
  view.unmount();

  await loadAs("B");
  expect(queryClient.getQueryData(["user", "me"])).toBeUndefined();
});

test("a refetch that fails offline keeps the last data on the device for the next load", async () => {
  await saveMeAs("A");
  const view = await loadAs("A");
  // Offline, the restored query tries again and fails; its data stays.
  await queryClient
    .fetchQuery({
      queryKey: ["user", "me"],
      queryFn: () => Promise.reject(new Error("offline")),
      staleTime: 0,
      retry: false,
    })
    .catch(() => {});
  expect(queryClient.getQueryState(["user", "me"])?.status).toBe("error");
  await new Promise((resolve) => setTimeout(resolve, 1500)); // past the persister's throttle
  view.unmount();

  await loadAs("A");
  expect(queryClient.getQueryData(["user", "me"])).toEqual(ME);
});
