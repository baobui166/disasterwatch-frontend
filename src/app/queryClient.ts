import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/api";

// A 4xx will not change by asking again (and a 401 was already refreshed by
// the API client), so only network and server failures are retried, once.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failures, error) =>
        failures < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
    mutations: { retry: false },
  },
});
