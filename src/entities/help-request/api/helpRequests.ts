import { api } from "@/shared/api";
import type { HelpRequest, SendHelpRequestBody } from "../model/types";

// 201 for a new request; 200 with the stored one when this clientRequestId
// was already received (a resend after a lost answer).
export const createHelpRequest = (body: SendHelpRequestBody) =>
  api.post<{ request: HelpRequest }>("/help-requests", body);

// The account's own requests, newest first, and how many may be open at once.
export const getMyRequests = () =>
  api.get<{ requests: HelpRequest[]; openLimit: number }>("/help-requests/mine");

// Gives up one of the account's own requests while it is still open.
export const cancelHelpRequest = (id: string) =>
  api.patch<{ request: HelpRequest }>(`/help-requests/${id}/cancel`);
