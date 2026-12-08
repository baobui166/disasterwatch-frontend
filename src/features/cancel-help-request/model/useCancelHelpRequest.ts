import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cancelHelpRequest, helpRequestKeys, putMyRequest } from "@/entities/help-request";
import { ApiError } from "@/shared/api";

// Cancels a request and puts the cancelled one into the list. When the server
// says it was no longer open (a coordinator finished it a moment before) or
// is gone, the list is fetched again to show how it really stands.
export function useCancelHelpRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cancelHelpRequest(id),
    onSuccess: ({ request }) => {
      putMyRequest(queryClient, request);
    },
    onError: (error) => {
      if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
        void queryClient.invalidateQueries({ queryKey: helpRequestKeys.mine });
      }
    },
  });
}
