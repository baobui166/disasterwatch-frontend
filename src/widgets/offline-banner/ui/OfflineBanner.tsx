import { useQueryClient } from "@tanstack/react-query";
import { WifiOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { eventKeys, formatSyncTime, useSyncState } from "@/entities/event";
import { useOutbox } from "@/entities/help-request";
import { ROUTES } from "@/shared/config";
import { cn, useOnline } from "@/shared/lib";
import { useUserId } from "@/shared/session";

// Offline: says so, how old the data on screen is, and how many requests are
// waiting on this device to be sent.
export function OfflineBanner({ className }: { className?: string }) {
  return useOnline() ? null : <Banner className={className} />;
}

function Banner({ className }: { className?: string }) {
  const { t, i18n } = useTranslation();
  const sync = useSyncState();
  const queryClient = useQueryClient();
  const waiting = useOutbox(useUserId()).length;

  // The sources' last sync, or else when the events on this device came.
  let time: Date | null = sync.status === "ready" ? sync.lastSuccessAt : null;
  if (!time) {
    const fetched = queryClient
      .getQueryCache()
      .findAll({ queryKey: [...eventKeys.all, "list"] })
      .map((query) => query.state.dataUpdatedAt);
    const newest = Math.max(0, ...fetched);
    time = newest > 0 ? new Date(newest) : null;
  }

  return (
    <p
      role="status"
      className={cn(
        "glass flex w-max max-w-full flex-wrap items-center gap-x-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium",
        className,
      )}
    >
      <WifiOff aria-hidden className="size-4 shrink-0 text-warning-foreground" />
      <span>
        {time
          ? t("offline.banner", { time: formatSyncTime(time, i18n.language) })
          : t("offline.bannerNoData")}
      </span>
      {waiting > 0 && (
        <>
          <span aria-hidden>·</span>
          <Link to={ROUTES.myRequests} className="text-primary underline-offset-2 hover:underline">
            {t("offline.pending", { count: waiting })}
          </Link>
        </>
      )}
    </p>
  );
}
