import { Clock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { CATEGORY_ICON, mayHaveArrived, type OutboxItem } from "@/entities/help-request";
import { CancelQueued } from "@/features/cancel-help-request";
import { ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib";
import { buttonVariants } from "@/shared/ui";

// A request still on this device, waiting for a network. Its label looks
// nothing like the server's statuses (dashed, a clock, no status colour), so
// it is never taken for one the coordinators have.
export function QueuedCard({ item, userId }: { item: OutboxItem; userId: string }) {
  const { t, i18n } = useTranslation("request");
  const Icon = CATEGORY_ICON[item.body.category];
  const time = new Date(item.queuedAt).toLocaleTimeString(i18n.language, {
    hour: "2-digit",
    minute: "2-digit",
  });
  const arrived = mayHaveArrived(item);

  return (
    <article className="grid gap-3 rounded-2xl border border-dashed border-input bg-card px-4 py-3.5">
      <div className="grid grid-cols-[20px_1fr_auto] items-start gap-3">
        <Icon aria-hidden className="mt-0.5 size-5 text-muted-foreground" strokeWidth={1.75} />
        <div className="min-w-0">
          <p className="text-[15px] font-medium">
            {t(`category.${item.body.category}`)} · {t(`urgency.${item.body.urgency}`)}
          </p>
          <p className="text-[13px] text-muted-foreground tabular-nums">
            {t("queued.pressedAt", { time })}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-muted-foreground/60 px-2 py-0.5 text-xs text-muted-foreground">
          <Clock aria-hidden className="size-3.5" />
          {t("mine.queued")}
        </span>
      </div>
      {arrived && <p className="text-[13px] text-muted-foreground">{t("queued.mayHaveArrived")}</p>}
      {item.cancelRequested ? (
        <p className="text-[13px] font-medium text-destructive">{t("queued.willCancel")}</p>
      ) : (
        <div className={cn("grid gap-2", !arrived && "grid-cols-2")}>
          {!arrived && (
            <Link
              to={`${ROUTES.newRequest}?edit=${item.clientRequestId}`}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-10 rounded-xl text-sm font-medium",
              )}
            >
              {t("queued.edit")}
            </Link>
          )}
          <CancelQueued item={item} userId={userId} className="h-10 text-sm" />
        </div>
      )}
    </article>
  );
}
