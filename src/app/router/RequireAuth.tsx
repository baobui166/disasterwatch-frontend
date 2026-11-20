import { useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { ROUTES } from "@/shared/config";
import { getSessionEnd, useUserId } from "@/shared/session";

// Wraps the pages that need a session, and is the one place that decides
// where to go when there is none:
//  - a guest opening the page: sign in, then come back (?returnTo=);
//  - the session expired while the page was open: the same;
//  - the person signed out here (or in another tab): the home page.
// This only shapes navigation: the backend enforces every rule itself.
export function RequireAuth() {
  const userId = useUserId();
  const location = useLocation();
  // Whether these pages were shown with a session. A guest arriving after an
  // earlier sign-out must still be asked to sign in, not sent home.
  const [hadSession] = useState(userId !== null);

  if (!userId) {
    if (hadSession && getSessionEnd() === "sign-out") {
      return <Navigate to={ROUTES.home} replace />;
    }
    const returnTo = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`${ROUTES.login}?returnTo=${returnTo}`} replace />;
  }
  return <Outlet />;
}
