import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userKeys } from "@/entities/user";
import { setUserId } from "@/shared/session";
import { login } from "../api/login";

// Signs in, then starts the session on this device: the id the backend
// wants in `x-client-id`, and the user cached so pages show it at once.
export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: login,
    onSuccess: ({ user }) => {
      setUserId(user._id);
      queryClient.setQueryData(userKeys.me, { user });
    },
  });
}
