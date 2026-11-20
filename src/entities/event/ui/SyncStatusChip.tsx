import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib";
import { syncStatusSummary } from "../lib/filter";
import { useLastSync } from "../model/queries";

// Past this, the data may no longer show what is happening now.
const STALE_MS = 30 * 60 * 1000;

const isSameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

// "Updated at 14:05" (A7), plus a warning per source whose last sync failed
// (A8), a warning when the data is old, and one when the status cannot be
// read at all: a quiet map must never be mistaken for a safe one.
export function SyncStatusChip({ className }: { className?: string }) {
  const { t, i18n } = useTranslation("map");
  const { data, isError } = useLastSync();

  if (!data) {
    if (!isError) return null;
    return (
      <div className={cn("flex", className)}>
        <Warning>{t("status.unknown")}</Warning>
      </div>
    );
  }

  const { lastSuccessAt, down } = syncStatusSummary(data.sources);
  const now = new Date();
  const stale = lastSuccessAt !== null && now.getTime() - lastSuccessAt.getTime() > STALE_MS;
  const time = lastSuccessAt?.toLocaleString(i18n.language, {
    hour: "2-digit",
    minute: "2-digit",
    ...(lastSuccessAt && !isSameDay(lastSuccessAt, now)
      ? { day: "2-digit", month: "2-digit", year: "numeric" }
      : {}),
  });
  const healthy = !stale && down.length === 0 && lastSuccessAt !== null;

  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      <span className="glass flex h-8 items-center gap-1.5 rounded-full px-3 text-xs">
        <span
          aria-hidden
          className={cn(
            "size-2 rounded-full",
            healthy ? "bg-highlight shadow-[0_0_0_3px_rgb(8_222_91/0.25)]" : "bg-alert-orange",
          )}
        />
        {time ? t("status.updatedAt", { time }) : t("status.noData")}
      </span>
      {stale && <Warning>{t("status.stale")}</Warning>}
      {down.map((source) => (
        <Warning key={source}>{t("status.sourceDown", { source: t(`source.${source}`) })}</Warning>
      ))}
    </div>
  );
}

function Warning({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex h-8 items-center gap-1 rounded-full bg-warning px-3 text-xs font-medium text-warning-foreground">
      <TriangleAlert aria-hidden className="size-3.5" />
      {children}
    </span>
  );
}
