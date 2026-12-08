import { api } from "@/shared/api";
import type { HelpRequest, NewHelpRequest } from "../model/types";

export const createHelpRequest = (body: NewHelpRequest) =>
  api.post<{ request: HelpRequest }>("/help-requests", body);

// The account's own requests, newest first, and how many may be open at once.
export const getMyRequests = () =>
  api.get<{ requests: HelpRequest[]; openLimit: number }>("/help-requests/mine");

// Gives up one of the account's own requests while it is still open.
export const cancelHelpRequest = (id: string) =>
  api.patch<{ request: HelpRequest }>(`/help-requests/${id}/cancel`);
