import { useQuery } from "@tanstack/react-query";
import { getEvent, getEvents, getLastSync } from "../api/events";
import { RANGE_MS } from "../lib/filter";
import type { TimeRange } from "./types";

// Until realtime arrives (part 3), the map refreshes itself this often.
const REFRESH_MS = 2 * 60 * 1000;

export const eventKeys = {
  // Keyed by the range, not the exact times, so the key does not change every second.
  list: (range: TimeRange) => ["events", "list", range] as const,
  detail: (id: string) => ["events", "detail", id] as const,
  lastSync: ["events", "last-sync"] as const,
};

export function useEvents(range: TimeRange) {
  return useQuery({
    queryKey: eventKeys.list(range),
    queryFn: () => {
      const to = new Date();
      return getEvents({ from: new Date(to.getTime() - RANGE_MS[range]), to });
    },
    refetchInterval: REFRESH_MS,
  });
}

// One event, for an event opened by link that is not in the current list.
export function useEvent(id: string | null, enabled: boolean) {
  return useQuery({
    queryKey: eventKeys.detail(id ?? ""),
    queryFn: () => getEvent(id as string),
    enabled: enabled && id !== null,
    retry: false,
  });
}

export function useLastSync() {
  return useQuery({
    queryKey: eventKeys.lastSync,
    queryFn: getLastSync,
    refetchInterval: REFRESH_MS,
  });
}
