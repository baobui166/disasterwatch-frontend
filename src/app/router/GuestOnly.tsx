import { Navigate, Outlet, useSearchParams } from "react-router";
import { safeReturnTo } from "@/shared/lib";
import { useUserId } from "@/shared/session";

// Wraps the sign-in and sign-up pages: someone already signed in goes on to
// where they were heading instead.
export function GuestOnly() {
  const userId = useUserId();
  const [params] = useSearchParams();

  if (userId) return <Navigate to={safeReturnTo(params.get("returnTo"))} replace />;
  return <Outlet />;
}
