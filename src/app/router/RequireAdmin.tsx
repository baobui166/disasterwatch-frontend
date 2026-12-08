import { Outlet } from "react-router";
import { useMe } from "@/entities/user";
import { NotFoundPage } from "@/pages/not-found";

// The admin pages, inside RequireAuth. Anyone else gets "not found", as if
// the pages were not there. Only shapes navigation: every admin route on the
// backend checks the role itself.
export function RequireAdmin() {
  const { data, isPending } = useMe();
  if (isPending) return <div className="min-h-dvh bg-background" />;
  if (data?.user.role !== "admin") {
    return (
      <main className="mx-auto w-full max-w-screen-md px-4 py-6">
        <NotFoundPage />
      </main>
    );
  }
  return <Outlet />;
}
