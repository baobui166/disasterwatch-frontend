import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { HelpRequest } from "@/entities/help-request";
import { errorMessage } from "@/shared/i18n";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui";
import { useCancelHelpRequest } from "../model/useCancelHelpRequest";

// "Cancel request", asked once more before it happens: a cancelled request
// cannot be opened again.
export function CancelRequest({
  request,
  onCancelled,
}: {
  request: HelpRequest;
  onCancelled?: (request: HelpRequest) => void;
}) {
  const { t } = useTranslation("request");
  const [open, setOpen] = useState(false);
  const cancel = useCancelHelpRequest();

  const confirm = () =>
    cancel.mutate(request.id, {
      onSuccess: ({ request: cancelled }) => {
        setOpen(false);
        onCancelled?.(cancelled);
      },
    });

  return (
    <div className="grid gap-2">
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) cancel.reset();
        }}
      >
        <DialogTrigger asChild>
          <Button
            variant="outline"
            className="h-12 w-full rounded-xl bg-card text-[15px] font-medium text-destructive hover:text-destructive"
          >
            {t("cancel.action")}
          </Button>
        </DialogTrigger>
        <DialogContent closeLabel={t("cancel.close")}>
          <DialogTitle>
            {t("cancel.title", { category: t(`category.${request.category}`) })}
          </DialogTitle>
          <DialogDescription className="text-[15px] leading-relaxed">
            {t("cancel.body")}
          </DialogDescription>
          {cancel.error && (
            <p
              role="alert"
              className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {errorMessage(cancel.error)}
            </p>
          )}
          <div className="grid gap-2 pt-1">
            <Button
              variant="destructive"
              className="h-12 rounded-xl text-[15px] font-medium"
              disabled={cancel.isPending}
              onClick={confirm}
            >
              {cancel.isPending ? t("cancel.cancelling") : t("cancel.confirm")}
            </Button>
            <DialogClose asChild>
              <Button variant="outline" className="h-12 rounded-xl text-[15px] font-medium">
                {t("cancel.keep")}
              </Button>
            </DialogClose>
          </div>
        </DialogContent>
      </Dialog>
      <p className="text-center text-xs text-muted-foreground">{t("cancel.note")}</p>
    </div>
  );
}
