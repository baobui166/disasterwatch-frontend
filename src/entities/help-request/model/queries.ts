import { type QueryClient, useQuery } from "@tanstack/react-query";
import { useUserId } from "@/shared/session";
import { getMyRequests } from "../api/helpRequests";
import type { HelpRequest } from "./types";

export const helpRequestKeys = {
  mine: ["help-requests", "mine"] as const,
};

// The signed-in account's requests; nothing without a session.
export function useMyRequests() {
  const userId = useUserId();
  return useQuery({
    queryKey: helpRequestKeys.mine,
    queryFn: getMyRequests,
    enabled: userId !== null,
  });
}

type MyRequests = Awaited<ReturnType<typeof getMyRequests>>;

// Puts a request as it now stands into the cached list, and hands back how it
// stood before (undefined when the list did not have it).
export function putMyRequest(client: QueryClient, request: HelpRequest): HelpRequest | undefined {
  const before = client
    .getQueryData<MyRequests>(helpRequestKeys.mine)
    ?.requests.find((r) => r.id === request.id);
  client.setQueryData<MyRequests>(
    helpRequestKeys.mine,
    (data) =>
      data && {
        ...data,
        requests: data.requests.some((r) => r.id === request.id)
          ? data.requests.map((r) => (r.id === request.id ? request : r))
          : [request, ...data.requests],
      },
  );
  return before;
}
