import { useState } from "react";
import { useTranslation } from "react-i18next";
import { cancelOutboxItem, mayHaveArrived, type OutboxItem } from "@/entities/help-request";
import { cn } from "@/shared/lib";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui";

// Cancelling a request still waiting on this device, asked once more. Never
// tried: it goes at once. May have arrived: marked, and cancelled on the
// server when there is a network (cancelOutboxItem).
export function CancelQueued({
  item,
  userId,
  onCancelled,
  className,
}: {
  item: OutboxItem;
  userId: string;
  onCancelled?: () => void;
  className?: string;
}) {
  const { t } = useTranslation("request");
  const [open, setOpen] = useState(false);

  const confirm = () => {
    cancelOutboxItem(userId, item.clientRequestId);
    setOpen(false);
    onCancelled?.();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "h-12 w-full rounded-xl bg-card text-[15px] font-medium text-destructive hover:text-destructive",
            className,
          )}
        >
          {t("queued.cancel")}
        </Button>
      </DialogTrigger>
      <DialogContent closeLabel={t("cancel.close")}>
        <DialogTitle>{t("queued.cancelTitle")}</DialogTitle>
        <DialogDescription className="text-[15px] leading-relaxed">
          {mayHaveArrived(item) ? t("queued.cancelConfirmArrived") : t("queued.cancelConfirm")}
        </DialogDescription>
        <div className="grid gap-2 pt-1">
          <Button
            variant="destructive"
            className="h-12 rounded-xl text-[15px] font-medium"
            onClick={confirm}
          >
            {t("queued.confirmCancel")}
          </Button>
          <DialogClose asChild>
            <Button variant="outline" className="h-12 rounded-xl text-[15px] font-medium">
              {t("cancel.keep")}
            </Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
