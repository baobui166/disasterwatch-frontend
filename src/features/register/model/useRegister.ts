import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userKeys } from "@/entities/user";
import { setUserId } from "@/shared/session";
import { register } from "../api/register";

// Signing up also signs in (the backend sets the cookies), so the session
// starts here the same way it does after login.
export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: register,
    onSuccess: ({ user }) => {
      setUserId(user._id);
      queryClient.setQueryData(userKeys.me, { user });
    },
  });
}
