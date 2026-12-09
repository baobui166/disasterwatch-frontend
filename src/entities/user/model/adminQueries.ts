import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getUsers, type UserListParams } from "../api/adminUsers";

export const adminUserKeys = {
  all: ["admin-users"] as const,
  list: (params: object) => ["admin-users", "list", params] as const,
};

// One page of accounts. The page shown stays while the next one loads.
export function useAdminUsers(params: UserListParams) {
  return useQuery({
    queryKey: adminUserKeys.list(params),
    queryFn: () => getUsers(params),
    placeholderData: keepPreviousData,
  });
}
