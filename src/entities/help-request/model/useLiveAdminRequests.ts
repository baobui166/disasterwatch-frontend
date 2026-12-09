import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getSocket } from "@/shared/api";
import { adminRequestKeys, putAdminRequest } from "./adminQueries";
import type { AdminHelpRequest } from "./types";

interface Listeners {
  // A request just sent.
  onNew?: (request: AdminHelpRequest) => void;
  // A request changed, with how it stood before (when this tab knew it).
  onChange?: (request: AdminHelpRequest, before: AdminHelpRequest | undefined) => void;
}

// Keeps the dashboard current from the admin room: new requests join the
// queue, changes made by other admins or by senders land in place. On every
// connect (the first one too, which can come after the list was fetched, and
// each one after a drop) everything is fetched again, to catch what was missed.
// Gives whether the socket is connected now.
export function useLiveAdminRequests(listeners: Listeners = {}): boolean {
  const client = useQueryClient();
  const latest = useRef(listeners);
  useEffect(() => {
    latest.current = listeners;
  });
  const [connected, setConnected] = useState(() => getSocket().connected);

  useEffect(() => {
    const socket = getSocket();
    const added = (request: AdminHelpRequest) => {
      putAdminRequest(client, request);
      latest.current.onNew?.(request);
    };
    const changed = (request: AdminHelpRequest) => {
      const before = putAdminRequest(client, request);
      latest.current.onChange?.(request, before);
    };
    const up = () => {
      setConnected(true);
      void client.invalidateQueries({ queryKey: adminRequestKeys.all });
    };
    const down = () => setConnected(false);
    socket.on("admin:request:new", added);
    socket.on("admin:request:updated", changed);
    socket.on("connect", up);
    socket.on("disconnect", down);
    return () => {
      socket.off("admin:request:new", added);
      socket.off("admin:request:updated", changed);
      socket.off("connect", up);
      socket.off("disconnect", down);
    };
  }, [client]);

  return connected;
}
