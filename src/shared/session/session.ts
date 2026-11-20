import { useSyncExternalStore } from "react";

// The session on the client is only the signed-in user's id: the backend
// wants it in `x-client-id`, while the tokens stay in httpOnly cookies that
// no script can read. Kept in localStorage so it survives a reload; the rest
// of the app goes through these functions only, so where it lives can change.
const KEY = "dw.userId";

// Some mobile browsers refuse storage (private mode, quota): the session then
// lives here, in memory, until the page is reloaded.
let memory: string | null = null;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

export function getUserId(): string | null {
  try {
    return window.localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

function write(value: string | null) {
  memory = value;
  try {
    if (value === null) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, value);
  } catch {
    // Memory only; see above.
  }
  emit();
}

// Why the last session ended, so the one place that reacts to it
// (RequireAuth) can tell "they signed out" (go home) from "it expired"
// (sign in again and come back).
export type SessionEnd = "sign-out" | "expiry";
let lastEnd: SessionEnd = "expiry";

export const getSessionEnd = (): SessionEnd => lastEnd;

export const setUserId = (id: string) => write(id);
export const clearUserId = (reason: SessionEnd = "expiry") => {
  lastEnd = reason;
  write(null);
};

// Another tab signed in or out: follow it. (A null key means storage was cleared.)
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== KEY && event.key !== null) return;
    if (event.newValue === null) lastEnd = "sign-out";
    memory = event.newValue;
    emit();
  });
}

export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Re-renders the component whenever the session starts or ends.
export function useUserId(): string | null {
  return useSyncExternalStore(subscribeSession, getUserId, () => null);
}
