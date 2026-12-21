import type { PersistedClient } from "@tanstack/react-query-persist-client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createDevicePersister } from "./devicePersister";

const KEY = "test-cache";
const client = (buster: string): PersistedClient => ({
  buster,
  timestamp: 1,
  clientState: { queries: [], mutations: [] },
});
const saved = () => JSON.parse(localStorage.getItem(KEY) ?? "null") as PersistedClient | null;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
});

test("saves the latest state once a second, not on every change", () => {
  const persister = createDevicePersister(localStorage, KEY);

  void persister.persistClient(client("a"));
  void persister.persistClient(client("b"));
  expect(saved()).toBeNull();

  vi.advanceTimersByTime(1000);
  expect(saved()?.buster).toBe("b");
});

test("saves at once when the page is left, before the second is up", () => {
  const persister = createDevicePersister(localStorage, KEY);

  void persister.persistClient(client("a"));
  window.dispatchEvent(new Event("pagehide"));

  expect(saved()?.buster).toBe("a");
});

test("restores what was saved, and removing it drops a save still waiting", async () => {
  const persister = createDevicePersister(localStorage, KEY);
  void persister.persistClient(client("a"));
  vi.advanceTimersByTime(1000);
  expect((await persister.restoreClient())?.buster).toBe("a");

  void persister.persistClient(client("b"));
  void persister.removeClient();
  vi.advanceTimersByTime(1000);

  expect(saved()).toBeNull();
});

test("without storage it keeps nothing and does not throw", async () => {
  const persister = createDevicePersister(undefined, KEY);

  void persister.persistClient(client("a"));
  vi.advanceTimersByTime(1000);

  expect(await persister.restoreClient()).toBeUndefined();
});
