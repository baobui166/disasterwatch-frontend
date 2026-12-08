// A help request as the backend sends it (POST /help-requests, GET /help-requests/mine).

export const HELP_CATEGORIES = ["food", "evacuation", "medical"] as const;
export const URGENCIES = ["low", "medium", "high"] as const;
// Still being handled: these count against the account's limit.
export const OPEN_STATUSES = ["pending", "verified", "in_progress"] as const;

export type HelpCategory = (typeof HELP_CATEGORIES)[number];
export type Urgency = (typeof URGENCIES)[number];
export type RequestStatus =
  | (typeof OPEN_STATUSES)[number]
  | "completed"
  | "rejected"
  | "cancelled";

export interface HelpRequest {
  id: string;
  category: HelpCategory;
  urgency: Urgency;
  description: string;
  contactName: string;
  contactPhone: string;
  location: { lat: number; lng: number };
  status: RequestStatus;
  statusHistory: { status: RequestStatus; note: string | null; at: string }[];
  createdAt: string;
  updatedAt: string;
}

// What the form sends.
export type NewHelpRequest = Pick<
  HelpRequest,
  "category" | "urgency" | "description" | "contactName" | "contactPhone" | "location"
>;

export const isOpen = (request: Pick<HelpRequest, "status">) =>
  (OPEN_STATUSES as readonly string[]).includes(request.status);

// The four stages a request goes through when all goes well.
export const STAGES = ["pending", "verified", "in_progress", "completed"] as const;

// How many of the four stages the request has reached: 1 just sent, 4 done.
// A rejected or cancelled request stopped on the way: 0.
export const stagesReached = (status: RequestStatus) =>
  (STAGES as readonly string[]).indexOf(status) + 1;
