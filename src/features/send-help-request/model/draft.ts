import { STORAGE_KEYS } from "@/shared/config";
import type { HelpRequestInput } from "./schema";

// The SOS form as it was last typed, kept on the device per account. Never
// sent by itself: the form only offers it back (see HelpRequestForm).
export interface SosDraft {
  values: Partial<HelpRequestInput>;
  location: { lat: number; lng: number } | null;
  savedAt: string; // ISO
}

// After this long the situation may have changed: the form asks the person
// to check the draft again before sending it.
export const DRAFT_STALE_MS = 30 * 60 * 1000;

export const isStaleDraft = (draft: SosDraft, now: Date) =>
  now.getTime() - Date.parse(draft.savedAt) > DRAFT_STALE_MS;

export function readDraft(userId: string): SosDraft | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.draft(userId));
    if (!raw) return null;
    const draft = JSON.parse(raw) as SosDraft;
    return draft && typeof draft.savedAt === "string" ? draft : null;
  } catch {
    return null; // no usable storage, or not ours to read
  }
}

export function saveDraft(
  userId: string,
  draft: Omit<SosDraft, "savedAt">,
  now = new Date(),
): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEYS.draft(userId),
      JSON.stringify({ ...draft, savedAt: now.toISOString() } satisfies SosDraft),
    );
  } catch {
    // No usable storage: the draft lives only in the form.
  }
}

export function clearDraft(userId: string): void {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.draft(userId));
  } catch {
    // Nothing was kept.
  }
}
