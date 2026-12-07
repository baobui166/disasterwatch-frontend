import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getSocket } from "@/shared/api";
import { eventKeys } from "./queries";

// A sync stores its events page by page, so changes come in bursts: wait for
// the burst to end, then fetch once.
const SETTLE_MS = 800;

// Keeps the event lists and details current: when the server says events were
// added or revised (`event:new`, `event:updated`), they are fetched again.
export function useLiveEvents(): void {
  const queryClient = useQueryClient();
  useEffect(() => {
    const socket = getSocket();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(
        () => void queryClient.invalidateQueries({ queryKey: eventKeys.all }),
        SETTLE_MS,
      );
    };
    socket.on("event:new", refresh);
    socket.on("event:updated", refresh);
    return () => {
      clearTimeout(timer);
      socket.off("event:new", refresh);
      socket.off("event:updated", refresh);
    };
  }, [queryClient]);
}
