import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import {
  CATEGORY_ICON,
  type HelpRequest,
  isOpen,
  StageTrack,
  StatusBadge,
} from "@/entities/help-request";
import { ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib";
import { shortWhen } from "../lib/when";

// One request in the list: what is needed, for whom, when, where it stands,
// and (while open) how far along the three stages it is. A finished one is
// quieter; a refused one says why instead of for whom.
export function RequestCard({
  request,
  selected,
  flash,
  replace = false,
}: {
  request: HelpRequest;
  selected: boolean;
  /** Picking a request replaces the address instead of adding one. */
  replace?: boolean;
  flash: boolean;
}) {
  const { t, i18n } = useTranslation("request");
  const open = isOpen(request);
  const Icon = CATEGORY_ICON[request.category];
  const when = shortWhen(request.createdAt, i18n.language, {
    today: t("mine.today"),
    yesterday: t("mine.yesterday"),
  });
  const reason = request.rejectReason ? t(`reason.${request.rejectReason}`) : null;

  return (
    <Link
      to={`${ROUTES.myRequests}/${request.id}`}
      replace={replace}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "grid gap-3 rounded-2xl border border-border bg-card px-4 transition-colors outline-none hover:border-input focus-visible:ring-[3px] focus-visible:ring-ring/50",
        open ? "py-3.5" : "py-3",
        selected && "border-primary shadow-[inset_0_0_0_1px_var(--primary)] hover:border-primary",
        flash && "bg-[#f1f7f3]",
      )}
    >
      <span className="grid grid-cols-[20px_1fr_auto] items-start gap-3">
        <Icon aria-hidden className="mt-0.5 size-5 text-muted-foreground" strokeWidth={1.75} />
        <span className="min-w-0">
          <span
            className={cn(
              "block text-[15px]",
              open ? "font-semibold" : "font-medium text-muted-foreground",
            )}
          >
            {t(`category.${request.category}`)}
          </span>
          <span className="line-clamp-2 block text-[13px] text-muted-foreground tabular-nums">
            {reason ??
              t(open ? "mine.forOpen" : "mine.forClosed", { name: request.contactName, when })}
          </span>
        </span>
        <StatusBadge status={request.status} />
      </span>
      {open && <StageTrack status={request.status} className="ml-8" />}
    </Link>
  );
}
