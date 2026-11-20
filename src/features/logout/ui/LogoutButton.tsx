import { LogOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui";
import { useLogout } from "../model/useLogout";

// Where the person lands afterwards is RequireAuth's call (home, if they were
// on a page that needs a session), so this button does not navigate.
export function LogoutButton() {
  const { t } = useTranslation("auth");
  const logout = useLogout();
  return (
    <Button
      variant="ghost"
      className="h-11"
      disabled={logout.isPending}
      onClick={() => logout.mutate()}
    >
      <LogOut aria-hidden />
      {/* Icon only on a narrow phone; the text is still read out. */}
      <span className="sr-only sm:not-sr-only">{t("logout.submit")}</span>
    </Button>
  );
}
