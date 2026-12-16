import { useMutation, useQueryClient } from "@tanstack/react-query";
import { clearUserId, clearUserStorage, getUserId } from "@/shared/session";
import { logout } from "../api/logout";

// Ends the session on the backend, then forgets it here whatever the answer:
// someone who taps "sign out" must be signed out even when offline. Done in
// useMutation's own callback, which runs even after the button that started
// it has disappeared (the header drops it once the session is gone).
export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSettled: () => {
      const userId = getUserId();
      clearUserId("sign-out");
      if (userId) clearUserStorage(userId);
      queryClient.clear();
    },
  });
}
