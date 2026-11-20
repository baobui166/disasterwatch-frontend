import { useQuery } from "@tanstack/react-query";
import { useUserId } from "@/shared/session";
import { getMe } from "../api/getMe";

export const userKeys = {
  me: ["user", "me"] as const,
};

// The signed-in user. Login and register put the user here straight away;
// this re-checks with the backend, and only when there is a session at all.
export function useMe() {
  const userId = useUserId();
  return useQuery({
    queryKey: userKeys.me,
    queryFn: getMe,
    enabled: userId !== null,
    // Never retry a 401: the client already tried a refresh.
    retry: false,
  });
}
