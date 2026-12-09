import type { AdminHelpRequest, HelpCategory, Urgency } from "@/entities/help-request";

// Past this a request is waiting too long and its time turns red
// (admin-dashboard-flow 5.2).
export const LATE_MINUTES = 15;

export type Tab = "pending" | "verified" | "closed";

export const CLOSED_STATUSES = ["completed", "rejected", "cancelled"] as const;

export interface Filters {
  category: HelpCategory | null;
  urgency: Urgency | null;
}

// [[south, west], [north, east]], as the map reports what it shows.
export type Box = [[number, number], [number, number]];

const URGENCY_RANK: Record<Urgency, number> = { high: 0, medium: 1, low: 2 };

// When the request entered the stage it is in: sent, or verified.
export function stageStart(request: AdminHelpRequest): string {
  if (request.status !== "verified") return request.createdAt;
  const verified = request.statusHistory.filter((change) => change.status === "verified");
  return verified.at(-1)?.at ?? request.updatedAt;
}

export const waitedMinutes = (request: AdminHelpRequest, now: number) =>
  Math.max(0, Math.floor((now - Date.parse(stageStart(request))) / 60_000));

export const inBox = ({ lat, lng }: { lat: number; lng: number }, [[s, w], [n, e]]: Box) =>
  lat >= s && lat <= n && lng >= w && lng <= e;

export function matches(request: AdminHelpRequest, filters: Filters, box: Box | null) {
  return (
    (!filters.category || request.category === filters.category) &&
    (!filters.urgency || request.urgency === filters.urgency) &&
    (!box || inBox(request.location, box))
  );
}

export interface Group {
  key: string;
  requests: AdminHelpRequest[];
}

const oldestFirst = (a: AdminHelpRequest, b: AdminHelpRequest) =>
  Date.parse(stageStart(a)) - Date.parse(stageStart(b));

// The queue as the admin reads it. Waiting: most urgent first, the longest
// wait first inside each level. Verified: the ones still without a team
// first, as someone has to find one.
export function groupQueue(requests: AdminHelpRequest[], tab: "pending" | "verified"): Group[] {
  const mine = requests.filter((r) => r.status === tab);
  if (tab === "pending") {
    return (["high", "medium", "low"] as const)
      .map((level) => ({
        key: level,
        requests: mine.filter((r) => r.urgency === level).sort(oldestFirst),
      }))
      .filter((group) => group.requests.length > 0);
  }
  const byUrgency = (a: AdminHelpRequest, b: AdminHelpRequest) =>
    URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency] || oldestFirst(a, b);
  return [
    { key: "noTeam", requests: mine.filter((r) => !r.teamId).sort(byUrgency) },
    { key: "withTeam", requests: mine.filter((r) => r.teamId).sort(byUrgency) },
  ].filter((group) => group.requests.length > 0);
}

// The numbers at the top of the queue.
export function queueCounts(requests: AdminHelpRequest[], now: number) {
  const pending = requests.filter((r) => r.status === "pending");
  return {
    pending: pending.length,
    verified: requests.length - pending.length,
    high: pending.filter((r) => r.urgency === "high").length,
    longest: pending.reduce((most, r) => Math.max(most, waitedMinutes(r, now)), 0),
  };
}
