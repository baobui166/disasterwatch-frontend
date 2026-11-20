import { api } from "@/shared/api";
import type { DisasterEvent, SourceStatus } from "../model/types";

// Events that happen during [from, to]. Filtering by type and level is done in
// the browser: at most 500 events, so a filter change needs no network.
export const getEvents = ({ from, to }: { from: Date; to: Date }) =>
  api.get<{ events: DisasterEvent[]; truncated: boolean }>("/events", {
    params: { from: from.toISOString(), to: to.toISOString() },
  });

export const getEvent = (id: string) =>
  api.get<{ event: DisasterEvent }>(`/events/${encodeURIComponent(id)}`);

export const getLastSync = () => api.get<{ sources: SourceStatus[] }>("/events/meta/last-sync");
