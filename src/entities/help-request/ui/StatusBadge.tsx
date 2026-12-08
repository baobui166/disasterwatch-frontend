import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib";
import type { RequestStatus } from "../model/types";

// Waiting is amber, moving is green (solid while help is on the way),
// finished is grey, and a refusal is red.
const TONE: Record<RequestStatus, string> = {
  pending: "bg-warning text-warning-foreground",
  verified: "bg-primary/12 text-primary",
  in_progress: "bg-primary text-primary-foreground",
  completed: "bg-muted text-muted-foreground",
  rejected: "bg-destructive/10 text-destructive",
  cancelled: "bg-muted text-muted-foreground",
};

export function StatusBadge({ status, className }: { status: RequestStatus; className?: string }) {
  const { t } = useTranslation("request");
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center rounded-md px-2 text-xs font-medium whitespace-nowrap",
        TONE[status],
        className,
      )}
    >
      {t(`status.${status}`)}
    </span>
  );
}
