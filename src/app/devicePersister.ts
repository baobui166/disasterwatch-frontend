import type { PersistedClient, Persister } from "@tanstack/react-query-persist-client";

const SAVE_EVERY_MS = 1000;

// Keeps the query cache in `storage` (localStorage). Each save writes the
// whole cache, so changes are saved at most once a second, the latest one
// winning. When the page is hidden or left, what waits is saved at once: the
// browser may end the page (a tab closed, a phone freeing memory) before the
// second is up, and the next offline load would miss the last data.
export function createDevicePersister(storage: Storage | undefined, key: string): Persister {
  let latest: PersistedClient | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const save = () => {
    clearTimeout(timer);
    timer = undefined;
    if (!latest || !storage) return;
    try {
      storage.setItem(key, JSON.stringify(latest));
    } catch {
      // Full or refused: the last save stays.
    }
    latest = null;
  };

  if (typeof window !== "undefined") {
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") save();
    });
  }

  return {
    persistClient: (client) => {
      latest = client;
      timer ??= setTimeout(save, SAVE_EVERY_MS);
    },
    restoreClient: () => {
      const raw = storage?.getItem(key);
      return raw ? (JSON.parse(raw) as PersistedClient) : undefined;
    },
    removeClient: () => {
      latest = null;
      clearTimeout(timer);
      timer = undefined;
      storage?.removeItem(key);
    },
  };
}
