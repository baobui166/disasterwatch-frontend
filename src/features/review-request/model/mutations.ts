import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  adminRequestKeys,
  assignRequestTeam,
  changeRequestStatus,
  putAdminRequest,
  type StatusChangeBody,
} from "@/entities/help-request";
import { teamKeys } from "@/entities/team";
import { ApiError } from "@/shared/api";

// After a refusal that means "things moved on" (someone else changed the
// request, or the team filled up), fetch the truth again: the panel then
// shows the request as it now is.
function useRefreshOnConflict() {
  const client = useQueryClient();
  return (error: unknown, id: string) => {
    if (!(error instanceof ApiError) || ![404, 409].includes(error.status)) return;
    void client.invalidateQueries({ queryKey: adminRequestKeys.detail(id) });
    void client.invalidateQueries({ queryKey: adminRequestKeys.open });
    if (error.code === "TEAM_UNAVAILABLE")
      void client.invalidateQueries({ queryKey: teamKeys.all });
  };
}

// Verify (with a team), refuse with a reason, or mark done.
export function useChangeStatus() {
  const client = useQueryClient();
  const refresh = useRefreshOnConflict();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: StatusChangeBody }) =>
      changeRequestStatus(id, body),
    onSuccess: ({ request }) => {
      putAdminRequest(client, request);
    },
    onError: (error, { id }) => refresh(error, id),
  });
}

// Send another team to an open request, or none.
export function useAssignTeam() {
  const client = useQueryClient();
  const refresh = useRefreshOnConflict();
  return useMutation({
    mutationFn: ({ id, teamId }: { id: string; teamId: string | null }) =>
      assignRequestTeam(id, teamId),
    onSuccess: ({ request }) => {
      putAdminRequest(client, request);
    },
    onError: (error, { id }) => refresh(error, id),
  });
}
