import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createHelpRequest, helpRequestKeys, type NewHelpRequest } from "@/entities/help-request";
import { userKeys } from "@/entities/user";
import { ApiError } from "@/shared/api";

// Sends a request, then refreshes what it changed: the account's requests,
// and the account itself, which keeps the phone number if it had none.
export function useSendHelpRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: NewHelpRequest) =>
      createHelpRequest({
        ...body,
        clientRequestId: crypto.randomUUID(),
        queuedAt: new Date().toISOString(),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: helpRequestKeys.mine });
      void queryClient.invalidateQueries({ queryKey: userKeys.me });
    },
  });
}

// The account already has as many open requests as it may.
export const isOpenLimitError = (error: unknown) =>
  error instanceof ApiError && error.code === "OPEN_REQUESTS_LIMIT";
