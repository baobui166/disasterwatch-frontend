import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userKeys } from "@/entities/user";
import { updateMe } from "../api/updateMe";

// Saves the name and phone number, and puts the account as it now stands
// where every screen reads it.
export function useUpdateMe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateMe,
    onSuccess: ({ user }) => queryClient.setQueryData(userKeys.me, { user }),
  });
}
