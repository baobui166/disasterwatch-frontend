import type { EventSource } from "./types";
import { syncStatusSummary } from "../lib/filter";
import { useLastSync } from "./queries";

// Past this, the data may no longer show what is happening now.
const STALE_MS = 30 * 60 * 1000;

export type SyncState =
  | { status: "loading" }
  // The status itself could not be read: never let a quiet map pass for a safe one.
  | { status: "error" }
  | {
      status: "ready";
      lastSuccessAt: Date | null;
      down: EventSource[];
      stale: boolean;
      healthy: boolean;
      // The sources whose last sync worked.
      working: EventSource[];
    };

// How fresh the data is (A7) and which source is failing (A8).
export function useSyncState(): SyncState {
  const { data, isError } = useLastSync();
  if (!data) return { status: isError ? "error" : "loading" };

  const { lastSuccessAt, down } = syncStatusSummary(data.sources);
  const stale = lastSuccessAt !== null && new Date().getTime() - lastSuccessAt.getTime() > STALE_MS;
  return {
    status: "ready",
    lastSuccessAt,
    down,
    stale,
    healthy: !stale && down.length === 0 && lastSuccessAt !== null,
    working: data.sources.filter((s) => s.ok).map((s) => s.source),
  };
}

// "14:05" today, with the date otherwise, so an old time is not read as today's.
export function formatSyncTime(date: Date, language: string): string {
  const today = date.toDateString() === new Date().toDateString();
  return date.toLocaleString(language, {
    hour: "2-digit",
    minute: "2-digit",
    ...(today ? {} : { day: "2-digit", month: "2-digit", year: "numeric" }),
  });
}
