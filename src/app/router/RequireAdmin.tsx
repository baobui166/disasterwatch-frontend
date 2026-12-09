import { useTranslation } from "react-i18next";
import { Outlet } from "react-router";
import { useMe } from "@/entities/user";
import { NotFoundPage } from "@/pages/not-found";
import { errorMessage } from "@/shared/i18n";
import { Button } from "@/shared/ui";

// The admin pages, inside RequireAuth. Anyone else gets "not found", as if
// the pages were not there. Only shapes navigation: every admin route on the
// backend checks the role itself.
export function RequireAdmin() {
  const { t } = useTranslation();
  const { data, error, isPending, isFetching, refetch } = useMe();
  if (isPending) return <div className="min-h-dvh bg-background" />;
  // The role could not be read: say so, rather than "not found" to an admin.
  if (!data) {
    return (
      <main className="mx-auto grid w-full max-w-screen-md justify-items-start gap-4 px-4 py-6">
        <p role="alert">{errorMessage(error)}</p>
        <Button className="h-11" disabled={isFetching} onClick={() => void refetch()}>
          {t("retry")}
        </Button>
      </main>
    );
  }
  if (data.user.role !== "admin") {
    return (
      <main className="mx-auto w-full max-w-screen-md px-4 py-6">
        <NotFoundPage />
      </main>
    );
  }
  return <Outlet />;
}
