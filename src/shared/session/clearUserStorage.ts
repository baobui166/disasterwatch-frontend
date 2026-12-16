import { STORAGE_KEYS } from "@/shared/config";

// Forgets what this device keeps for an account that signs out: its unsent
// requests, its SOS draft and the saved query data.
export function clearUserStorage(userId: string): void {
  for (const key of [
    STORAGE_KEYS.outbox(userId),
    STORAGE_KEYS.draft(userId),
    STORAGE_KEYS.queries,
  ]) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // No usable storage: nothing was kept there.
    }
  }
}
