import { useMemo } from "react";
import {
  keepPreviousData,
  type QueryClient,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";
import { getAdminRequest, getClosedRequests, getOpenRequests } from "../api/adminRequests";
import { getStats, type StatsRange } from "../api/adminStats";
import {
  type AdminHelpRequest,
  countOpenByTeam,
  type HelpCategory,
  isOpen,
  type RequestStatus,
} from "./types";

export const adminRequestKeys = {
  all: ["admin-requests"] as const,
  open: ["admin-requests", "open"] as const,
  closed: (filters: object) => ["admin-requests", "closed", filters] as const,
  detail: (id: string) => ["admin-requests", "detail", id] as const,
  // Under `all`, so whatever refreshes the requests refreshes the stats too.
  stats: (range: StatsRange) => ["admin-requests", "stats", range] as const,
};

type OpenRequests = Awaited<ReturnType<typeof getOpenRequests>>;
type Detail = Awaited<ReturnType<typeof getAdminRequest>>;

export function useOpenRequests() {
  return useQuery({ queryKey: adminRequestKeys.open, queryFn: getOpenRequests });
}

// How many open requests each team has now, from the live list: the teams'
// own counts are only as fresh as the last time the teams were fetched.
export function useOpenCountByTeam(): Map<string, number> {
  const { data } = useOpenRequests();
  return useMemo(() => countOpenByTeam(data?.requests ?? []), [data]);
}

export function useClosedRequests(
  filters: { status?: RequestStatus; category?: HelpCategory },
  enabled: boolean,
) {
  return useInfiniteQuery({
    queryKey: adminRequestKeys.closed(filters),
    queryFn: ({ pageParam }) => getClosedRequests({ ...filters, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    enabled,
  });
}

export function useAdminStats(range: StatsRange) {
  return useQuery({
    queryKey: adminRequestKeys.stats(range),
    queryFn: () => getStats(range),
    placeholderData: keepPreviousData,
  });
}

export function useAdminRequest(id: string | undefined) {
  return useQuery({
    queryKey: adminRequestKeys.detail(id ?? ""),
    queryFn: () => getAdminRequest(id!),
    enabled: id !== undefined,
  });
}

export function prefetchAdminRequest(client: QueryClient, id: string) {
  return client.prefetchQuery({
    queryKey: adminRequestKeys.detail(id),
    queryFn: () => getAdminRequest(id),
    staleTime: 10_000,
  });
}

// Puts a request as it now stands into the dashboard's caches: the open list
// gains or keeps it while it is open and loses it once closed; its detail
// takes the new request. Every detail is fetched again (the one on screen at
// once, the others when next opened): a change to one request moves the
// teams' load and the neighbours the others show. Hands back how it stood
// before.
export function putAdminRequest(
  client: QueryClient,
  request: AdminHelpRequest,
): AdminHelpRequest | undefined {
  const before =
    client
      .getQueryData<OpenRequests>(adminRequestKeys.open)
      ?.requests.find((r) => r.id === request.id) ??
    client.getQueryData<Detail>(adminRequestKeys.detail(request.id))?.request;

  client.setQueryData<OpenRequests>(adminRequestKeys.open, (data) => {
    if (!data) return data;
    const others = data.requests.filter((r) => r.id !== request.id);
    if (!isOpen(request)) return { ...data, requests: others };
    const at = data.requests.findIndex((r) => r.id === request.id);
    return {
      ...data,
      requests:
        at === -1
          ? [...others, request]
          : data.requests.map((r) => (r.id === request.id ? request : r)),
    };
  });
  client.setQueryData<Detail>(
    adminRequestKeys.detail(request.id),
    (data) => data && { ...data, request },
  );
  void client.invalidateQueries({ queryKey: ["admin-requests", "detail"], refetchType: "active" });
  if (!isOpen(request)) {
    void client.invalidateQueries({ queryKey: ["admin-requests", "closed"] });
  }
  return before;
}
