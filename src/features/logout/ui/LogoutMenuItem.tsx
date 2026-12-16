import { LogOut } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib";
import { useStartLogout } from "../model/confirm";

// "Sign out", as an item of the account menu (widgets/header). Where the
// person lands afterwards is RequireAuth's call (home, if they were on a page
// that needs a session), so this does not navigate.
export function LogoutMenuItem({ className }: { className?: string }) {
  const { t } = useTranslation("auth");
  const logout = useStartLogout();
  return (
    <DropdownMenu.Item
      disabled={logout.isPending}
      onSelect={() => logout.start()}
      className={cn(
        "flex h-11 cursor-pointer items-center gap-2.5 rounded-xl px-2.5 text-sm outline-none select-none data-[disabled]:opacity-60 data-[highlighted]:bg-muted",
        className,
      )}
    >
      <LogOut aria-hidden className="size-4 text-muted-foreground" />
      {t("logout.submit")}
    </DropdownMenu.Item>
  );
}
