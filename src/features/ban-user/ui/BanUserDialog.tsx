import { useState } from "react";
import { Lock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { type RejectReason, RejectReasonPicker } from "@/entities/help-request";
import type { BanBody } from "@/entities/user";
import { LIMITS } from "@/shared/config";
import { errorMessage } from "@/shared/i18n";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/ui";
import { useSetBan } from "../model/useSetBan";

// The usual reason when an account is blocked for sending made-up requests.
const DEFAULT_REASON: RejectReason = "incorrect";

export interface BanTarget {
  id: string;
  name: string;
  isBanned: boolean;
  counts: { open: number };
}

// Block an account (admin-dashboard-flow 5.9), asked once more because it
// takes effect at once. When the account has requests open, the admin may
// refuse them in the same step (ticked by default), with one of the usual
// reasons and an internal note. Unblocking is a single confirmation.
export function BanUserDialog({
  user,
  open,
  onOpenChange,
}: {
  user: BanTarget;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation("admin");
  const setBan = useSetBan();
  const [rejectOpen, setRejectOpen] = useState(true);
  const [reason, setReason] = useState<RejectReason>(DEFAULT_REASON);
  const [note, setNote] = useState("");

  const banning = !user.isBanned;
  const count = user.counts.open;
  const refusing = banning && count > 0 && rejectOpen;

  const change = (next: boolean) => {
    if (setBan.isPending) return;
    if (!next) {
      setRejectOpen(true);
      setReason(DEFAULT_REASON);
      setNote("");
    }
    onOpenChange(next);
  };

  const confirm = () => {
    const trimmed = note.trim();
    const body: BanBody = refusing
      ? { banned: true, rejectOpen: { reason, ...(trimmed && { note: trimmed }) } }
      : { banned: banning };
    setBan.mutate(
      { id: user.id, body },
      {
        onSuccess: ({ rejected }) => {
          toast.success(
            !banning
              ? t("ban.undone", { name: user.name })
              : rejected > 0
                ? t("ban.doneRejected", { name: user.name, count: rejected })
                : t("ban.done", { name: user.name }),
          );
          change(false);
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent closeLabel={t("ban.close")} className="relative max-h-[90dvh] overflow-y-auto">
        <DialogTitle>
          {t(banning ? "ban.title" : "ban.unbanTitle", { name: user.name })}
        </DialogTitle>
        <DialogDescription className="text-[15px] leading-relaxed">
          {t(banning ? "ban.body" : "ban.unbanBody")}
        </DialogDescription>

        {banning && count > 0 && (
          <div className="grid gap-3">
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border px-3 py-2.5 text-sm font-medium has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50">
              <input
                type="checkbox"
                checked={rejectOpen}
                onChange={(event) => setRejectOpen(event.target.checked)}
                className="size-[18px] accent-destructive"
              />
              {t("ban.rejectOpen", { count })}
            </label>

            {rejectOpen && (
              <>
                <RejectReasonPicker value={reason} onChange={setReason} name="ban-reject-reason" />
                <div className="grid gap-2">
                  <label
                    htmlFor="ban-note"
                    className="flex items-center gap-1.5 text-sm font-medium"
                  >
                    {t("note.label")}
                    <span className="ml-auto inline-flex items-center gap-1 text-xs font-normal text-muted-foreground">
                      <Lock aria-hidden className="size-3.5" />
                      {t("note.private")}
                    </span>
                  </label>
                  <textarea
                    id="ban-note"
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    maxLength={LIMITS.NOTE}
                    rows={3}
                    placeholder={t("note.placeholder")}
                    className="min-h-[72px] rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  />
                </div>
              </>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 pt-1">
          <DialogClose asChild>
            <Button variant="outline" className="h-11 rounded-xl" disabled={setBan.isPending}>
              {t("ban.cancel")}
            </Button>
          </DialogClose>
          <Button
            variant={banning ? "destructive" : "default"}
            className="h-11 rounded-xl"
            disabled={setBan.isPending}
            onClick={confirm}
          >
            {!banning
              ? t("ban.unban")
              : refusing
                ? t("ban.confirmReject", { count })
                : t("ban.confirm")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
