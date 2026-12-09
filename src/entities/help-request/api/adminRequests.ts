import type { Role } from "@/entities/user/@x/help-request";
import { api } from "@/shared/api";
import type {
  AdminHelpRequest,
  HelpCategory,
  RejectReason,
  RequestStatus,
  Urgency,
} from "../model/types";

// The admins' side of help requests (/admin/help-requests, admins only).

// Every open request at once: the dashboard sorts and filters them itself.
export const getOpenRequests = () =>
  api.get<{ requests: AdminHelpRequest[]; truncated: boolean }>("/admin/help-requests");

// Finished requests, newest first, a page at a time.
export const getClosedRequests = (params: {
  status?: RequestStatus;
  category?: HelpCategory;
  cursor?: string;
}) =>
  api.get<{ requests: AdminHelpRequest[]; nextCursor: string | null }>("/admin/help-requests", {
    params: { scope: "closed", ...params },
  });

// A team the chooser offers, as GET /admin/teams sends it.
export interface TeamOption {
  team: {
    id: string;
    name: string;
    leaderPhone: string;
    base: { lat: number; lng: number };
    radiusKm: number;
    capacity: number;
    active: boolean;
    openCount: number;
  };
  distanceM: number;
}

export interface AdminRequestDetail {
  request: AdminHelpRequest;
  sender: {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: Role;
    isBanned: boolean;
    counts: { total: number; open: number; rejected: number };
  } | null;
  // Display names of the people in the history, by id.
  actors: Record<string, string>;
  nearby: {
    id: string;
    category: HelpCategory;
    urgency: Urgency;
    status: RequestStatus;
    contactName: string;
    createdAt: string;
    distanceM: number;
  }[];
  // Open requests only: the teams that could go, best first.
  teams: {
    suggestedId: string | null;
    options: TeamOption[];
    none: "none_in_range" | "all_full" | null;
  } | null;
}

export const getAdminRequest = (id: string) =>
  api.get<AdminRequestDetail>(`/admin/help-requests/${id}`);

export interface StatusChangeBody {
  from: RequestStatus;
  to: "verified" | "completed" | "rejected";
  teamId?: string | null;
  reason?: RejectReason;
  duplicateOf?: string;
  note?: string;
}

export const changeRequestStatus = (id: string, body: StatusChangeBody) =>
  api.patch<{ request: AdminHelpRequest }>(`/admin/help-requests/${id}/status`, body);

export const assignRequestTeam = (id: string, teamId: string | null) =>
  api.patch<{ request: AdminHelpRequest }>(`/admin/help-requests/${id}/assign`, { teamId });
