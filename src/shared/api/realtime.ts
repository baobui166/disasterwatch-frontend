import { io, type Socket } from "socket.io-client";
import { API_URL } from "@/shared/config";
import { clearUserId, getUserId, subscribeSession } from "@/shared/session";
import { refreshSession } from "./client";

// The realtime socket (project-spec section 9), on the API's own host. One
// per tab, opened by the first page that listens and kept for the next ones.
// Socket.IO reconnects by itself after a dropped connection.
//
// The server picks the socket's rooms from the session at connect: a guest
// gets the public room, a signed-in person also their own (and admins the
// admin room). It refuses a session that does not check out, and drops the
// socket when its access token runs out; both are answered here by renewing
// the session and connecting again.
let socket: Socket | null = null;

// The server's word for a refused session (backend realtime/socket.ts).
const UNAUTHORIZED = "unauthorized";

// Set when the server refused the session again right after a renewal: the
// socket then goes on as a guest until the session changes, instead of
// renewing in a loop.
let asGuest = false;
let renewed = false;

async function renew(target: Socket) {
  if (renewed) {
    asGuest = true;
  } else {
    renewed = true;
    try {
      await refreshSession();
    } catch {
      // The session is over, as an HTTP call would find. Ending it reconnects
      // the socket as a guest (see the session listener below).
      clearUserId("expiry");
      return;
    }
  }
  target.connect();
}

export function getSocket(): Socket {
  if (socket) return socket;
  // API_URL may be a path ("/api/v1" behind the Docker nginx), so it is read
  // against the page's own address.
  const created = io(new URL(API_URL, window.location.href).origin, {
    withCredentials: true,
    // Read on every (re)connect, so it always carries the current session.
    auth: (send) => {
      const userId = asGuest ? null : getUserId();
      send(userId ? { userId } : {});
    },
  });
  created.on("connect", () => {
    renewed = false;
  });
  created.on("connect_error", (error) => {
    if (error.message === UNAUTHORIZED) void renew(created);
  });
  created.on("disconnect", (reason) => {
    if (reason === "io server disconnect") void renew(created);
  });
  // Signed in or out (here or in another tab): connect again as that person.
  subscribeSession(() => {
    asGuest = false;
    renewed = false;
    created.disconnect().connect();
  });
  socket = created;
  return created;
}
