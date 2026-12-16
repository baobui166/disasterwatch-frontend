// A help request as the backend sends it: the sender's view (POST
// /help-requests, GET /help-requests/mine) and the admins' (/admin/...).

export const HELP_CATEGORIES = ["food", "evacuation", "medical"] as const;
export const URGENCIES = ["low", "medium", "high"] as const;
// Still being handled: these count against the account's limit.
export const OPEN_STATUSES = ["pending", "verified"] as const;
// Why an admin refused a request. The sender sees the reason as a sentence
// (request:reason.*); the admins' own notes stay with the admins.
export const REJECT_REASONS = [
  "duplicate",
  "unreachable",
  "incorrect",
  "out_of_area",
  "helped_elsewhere",
] as const;

export type HelpCategory = (typeof HELP_CATEGORIES)[number];
export type Urgency = (typeof URGENCIES)[number];
export type RequestStatus = (typeof OPEN_STATUSES)[number] | "completed" | "rejected" | "cancelled";
export type RejectReason = (typeof REJECT_REASONS)[number];

interface RequestBase {
  id: string;
  category: HelpCategory;
  urgency: Urgency;
  description: string;
  contactName: string;
  contactPhone: string;
  location: { lat: number; lng: number };
  status: RequestStatus;
  rejectReason: RejectReason | null;
  createdAt: string;
  updatedAt: string;
}

// The sender's view: no notes and no admins' ids; the team that will call
// while the request is verified and has one.
export interface HelpRequest extends RequestBase {
  // The id the app gave the request when Send was pressed (null for requests
  // sent before the app had an outbox).
  clientRequestId: string | null;
  team: { name: string; leaderPhone: string } | null;
  statusHistory: { status: RequestStatus; reason: RejectReason | null; at: string }[];
}

// The admins' view: who sent it, the team sent, and every change with who
// made it and the internal note.
export interface AdminHelpRequest extends RequestBase {
  senderId: string;
  teamId: string | null;
  assignedAt: string | null;
  duplicateOf: string | null;
  // When Send was pressed, if the request waited on the phone for a network
  // (2 minutes to 7 days before it arrived); null otherwise.
  queuedAt: string | null;
  statusHistory: {
    status: RequestStatus;
    reason: RejectReason | null;
    note: string | null;
    by: string;
    at: string;
  }[];
}

// What the form sends.
export type NewHelpRequest = Pick<
  HelpRequest,
  "category" | "urgency" | "description" | "contactName" | "contactPhone" | "location"
>;

// What the outbox sends: the form's values, the id that makes resending
// safe, and when Send was pressed.
export type SendHelpRequestBody = NewHelpRequest & { clientRequestId: string; queuedAt: string };

export const isOpen = (request: Pick<RequestBase, "status">) =>
  (OPEN_STATUSES as readonly string[]).includes(request.status);

// The three stages a request goes through when all goes well.
export const STAGES = ["pending", "verified", "completed"] as const;

// How many of the three stages the request has reached: 1 just sent, 3 done.
// A rejected or cancelled request stopped on the way: 0.
export const stagesReached = (status: RequestStatus) =>
  (STAGES as readonly string[]).indexOf(status) + 1;

// How many open requests each team has, from the dashboard's live list: it
// moves the moment a request is verified or closed.
export function countOpenByTeam(requests: Pick<AdminHelpRequest, "teamId">[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const { teamId } of requests) {
    if (teamId) counts.set(teamId, (counts.get(teamId) ?? 0) + 1);
  }
  return counts;
}
