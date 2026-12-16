import { afterEach, expect, test, vi } from "vitest";
import { STORAGE_KEYS } from "@/shared/config";
import { clearDraft, isStaleDraft, readDraft, saveDraft, type SosDraft } from "./draft";

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

const DRAFT = {
  values: { category: "medical", description: "Bà ngoại bị ngã" },
  location: { lat: 16.4637, lng: 107.5909 },
} satisfies Omit<SosDraft, "savedAt">;

test("save, read back and clear, per user", () => {
  saveDraft("u1", DRAFT, new Date("2026-12-16T03:00:00Z"));
  expect(readDraft("u1")).toEqual({ ...DRAFT, savedAt: "2026-12-16T03:00:00.000Z" });
  expect(readDraft("u2")).toBeNull();
  expect(window.localStorage.getItem(STORAGE_KEYS.draft("u1"))).not.toBeNull();

  clearDraft("u1");
  expect(readDraft("u1")).toBeNull();
});

test.each([
  [30 * 60_000 - 1000, false],
  [30 * 60_000 + 1000, true],
])("a draft saved %i ms ago is stale: %s", (ago, stale) => {
  const now = new Date("2026-12-16T03:00:00Z");
  const draft: SosDraft = { ...DRAFT, savedAt: new Date(now.getTime() - ago).toISOString() };
  expect(isStaleDraft(draft, now)).toBe(stale);
});

test("broken storage never throws", () => {
  for (const method of ["getItem", "setItem", "removeItem"] as const) {
    vi.spyOn(Storage.prototype, method).mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
  }
  expect(() => saveDraft("u1", DRAFT)).not.toThrow();
  expect(readDraft("u1")).toBeNull();
  expect(() => clearDraft("u1")).not.toThrow();
});

test("a draft that is not valid JSON reads as none", () => {
  window.localStorage.setItem(STORAGE_KEYS.draft("u1"), "{oops");
  expect(readDraft("u1")).toBeNull();
});
