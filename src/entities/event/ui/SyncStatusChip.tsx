import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib";
import { formatSyncTime, useSyncState } from "../model/useSyncState";

// "Updated at 14:05 · GDACS, USGS" (A7), plus a warning per source whose last
// sync failed (A8), a warning when the data is old, and one when the status
// cannot be read at all: a quiet map must never be mistaken for a safe one.
export function SyncStatusChip({ className }: { className?: string }) {
  const { t, i18n } = useTranslation("map");
  const sync = useSyncState();

  if (sync.status === "loading") return null;
  if (sync.status === "error") {
    return (
      <div className={cn("flex", className)}>
        <Warning>{t("status.unknown")}</Warning>
      </div>
    );
  }

  const time = sync.lastSuccessAt && formatSyncTime(sync.lastSuccessAt, i18n.language);
  const working = sync.working.map((source) => t(`source.${source}`)).join(", ");

  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      <span className="glass flex h-7 items-center gap-1.5 rounded-full px-3 text-[11px]">
        <span
          aria-hidden
          className={cn(
            "size-2 rounded-full",
            sync.healthy ? "bg-highlight shadow-[0_0_0_3px_rgb(8_222_91/0.25)]" : "bg-alert-orange",
          )}
        />
        {time ? t("status.updatedAt", { time }) : t("status.noData")}
        {time && working && ` · ${working}`}
      </span>
      {sync.stale && <Warning>{t("status.stale")}</Warning>}
      {sync.down.map((source) => (
        <Warning key={source}>{t("status.sourceDown", { source: t(`source.${source}`) })}</Warning>
      ))}
    </div>
  );
}

function Warning({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex h-7 items-center gap-1 rounded-full bg-warning px-3 text-[11px] font-medium text-warning-foreground">
      <TriangleAlert aria-hidden className="size-3.5" />
      {children}
    </span>
  );
}
