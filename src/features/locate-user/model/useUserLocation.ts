import { useCallback, useEffect, useRef, useState } from "react";
import type { LatLng } from "@/entities/event";

export type LocationStatus = "idle" | "locating" | "located" | "denied" | "unavailable";

interface LocationState {
  status: LocationStatus;
  position: LatLng | null;
  // How far off the position may be, in metres (the browser's estimate).
  accuracyM: number | null;
}

// Coarse is enough for "disasters near me", and much faster on a phone.
const COARSE: PositionOptions = {
  enableHighAccuracy: false,
  timeout: 10_000,
  maximumAge: 600_000,
};
// To pin a house: the GPS, and a fix from the last minute at most.
const PRECISE: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 12_000,
  maximumAge: 60_000,
};
const PERMISSION_DENIED = 1;
// The geolocation timeout does not count the time a permission prompt stays
// unanswered (some browsers never call back when it is dismissed). Past this,
// give up so the button can be tapped again.
const WATCHDOG_MS = 15_000;

// Where the person is. Asked once when the page opens, unless they already
// said no (then only the button asks). Kept in memory only: never stored,
// never sent to the server. `precise` asks the GPS, for pinning a place.
export function useUserLocation({ precise = false }: { precise?: boolean } = {}): LocationState & {
  locate: () => void;
} {
  const [state, setState] = useState<LocationState>({
    status: "idle",
    position: null,
    accuracyM: null,
  });
  const watchdog = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const settle = useCallback((next: LocationState) => {
    clearTimeout(watchdog.current);
    setState(next);
  }, []);

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      settle({ status: "unavailable", position: null, accuracyM: null });
      return;
    }
    setState((s) => ({ ...s, status: "locating" }));
    clearTimeout(watchdog.current);
    watchdog.current = setTimeout(() => {
      setState((s) =>
        s.status === "locating" ? { status: "unavailable", position: null, accuracyM: null } : s,
      );
    }, WATCHDOG_MS);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        settle({
          status: "located",
          position: { lat: coords.latitude, lng: coords.longitude },
          accuracyM: coords.accuracy,
        }),
      (error) =>
        settle({
          status: error.code === PERMISSION_DENIED ? "denied" : "unavailable",
          position: null,
          accuracyM: null,
        }),
      precise ? PRECISE : COARSE,
    );
  }, [settle, precise]);

  useEffect(() => {
    let cancelled = false;
    const start = async () => {
      if (!navigator.geolocation) {
        setState({ status: "unavailable", position: null, accuracyM: null });
        return;
      }
      const permission = await navigator.permissions
        ?.query({ name: "geolocation" })
        .then((result) => result.state)
        .catch(() => null);
      if (cancelled) return;
      if (permission === "denied") setState({ status: "denied", position: null, accuracyM: null });
      else locate();
    };
    void start();
    return () => {
      cancelled = true;
      clearTimeout(watchdog.current);
    };
  }, [locate]);

  return { ...state, locate };
}
