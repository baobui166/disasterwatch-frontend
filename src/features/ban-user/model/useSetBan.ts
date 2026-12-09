import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adminRequestKeys } from "@/entities/help-request";
import { adminUserKeys, type BanBody, setUserBan } from "@/entities/user";

// Block or unblock an account. A block may refuse the account's open
// requests too, so both the users and the requests are fetched again.
export function useSetBan() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: BanBody }) => setUserBan(id, body),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: adminUserKeys.all });
      void client.invalidateQueries({ queryKey: adminRequestKeys.all });
    },
  });
}
