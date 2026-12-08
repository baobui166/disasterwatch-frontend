import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getSocket } from "@/shared/api";
import type { HelpRequest } from "./types";
import { putMyRequest } from "./queries";

// Keeps the account's requests current: when a coordinator (or the sender, in
// another tab) changes one, the server sends `request:updated` to the sender's
// room and the list takes it in. `onStatusChange` hears of the ones whose
// status moved, to tell the person.
export function useLiveMyRequests(onStatusChange?: (request: HelpRequest) => void): void {
  const queryClient = useQueryClient();
  const listener = useRef(onStatusChange);
  useEffect(() => {
    listener.current = onStatusChange;
  });

  useEffect(() => {
    const socket = getSocket();
    const update = (request: HelpRequest) => {
      const before = putMyRequest(queryClient, request);
      if (before && before.status !== request.status) listener.current?.(request);
    };
    socket.on("request:updated", update);
    return () => {
      socket.off("request:updated", update);
    };
  }, [queryClient]);
}
