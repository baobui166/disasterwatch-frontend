import { useTranslation } from "react-i18next";
import { useOutbox } from "@/entities/help-request";
import { useUserId } from "@/shared/session";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/ui";
import { setLogoutConfirmOpen, useLogoutConfirmOpen } from "../model/confirm";
import { useLogout } from "../model/useLogout";

// Signing out deletes the requests still waiting on this device: said once,
// before it happens. Mounted once, at the app's root.
export function LogoutConfirm() {
  const { t } = useTranslation("auth");
  const open = useLogoutConfirmOpen();
  const count = useOutbox(useUserId()).length;
  const logout = useLogout();

  const confirm = () => {
    setLogoutConfirmOpen(false);
    logout.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={setLogoutConfirmOpen}>
      <DialogContent closeLabel={t("logout.close")}>
        <DialogTitle>{t("logout.pendingTitle")}</DialogTitle>
        <DialogDescription className="text-[15px] leading-relaxed">
          {t("logout.pendingConfirm", { count })}
        </DialogDescription>
        <div className="grid gap-2 pt-1">
          <Button
            variant="destructive"
            className="h-12 rounded-xl text-[15px] font-medium"
            onClick={confirm}
          >
            {t("logout.confirm")}
          </Button>
          <DialogClose asChild>
            <Button variant="outline" className="h-12 rounded-xl text-[15px] font-medium">
              {t("logout.cancel")}
            </Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
