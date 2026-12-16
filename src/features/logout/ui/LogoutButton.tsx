import { LogOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib";
import { useStartLogout } from "../model/confirm";

// "Sign out" as a plain button, for a page's own navigation (the account
// page). Like the menu item, it leaves where to go next to RequireAuth.
export function LogoutButton({ className }: { className?: string }) {
  const { t } = useTranslation("auth");
  const logout = useStartLogout();
  return (
    <button
      type="button"
      disabled={logout.isPending}
      onClick={() => logout.start()}
      className={cn("flex items-center gap-2.5 disabled:opacity-60", className)}
    >
      <LogOut aria-hidden className="size-4 text-muted-foreground" />
      {t("logout.submit")}
    </button>
  );
}
