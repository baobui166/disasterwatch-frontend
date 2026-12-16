import { useSyncExternalStore } from "react";
import { useOutbox } from "@/entities/help-request";
import { useUserId } from "@/shared/session";
import { useLogout } from "./useLogout";

// Whether the "requests not sent yet" question is open. It lives outside the
// buttons: the account menu closes, and drops its item, the moment one is
// chosen, so the one question (LogoutConfirm) sits at the app's root.
let open = false;
const listeners = new Set<() => void>();

export function setLogoutConfirmOpen(next: boolean) {
  if (open === next) return;
  open = next;
  listeners.forEach((listener) => listener());
}

export function useLogoutConfirmOpen(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    () => open,
    () => false,
  );
}

// What a sign-out button does: with requests still waiting on this device,
// which sign-out deletes, ask first; otherwise sign out.
export function useStartLogout() {
  const userId = useUserId();
  const waiting = useOutbox(userId).length;
  const logout = useLogout();
  return {
    start: () => (waiting > 0 ? setLogoutConfirmOpen(true) : logout.mutate()),
    isPending: logout.isPending,
  };
}
