import { useTranslation } from "react-i18next";
import type { AdminStats } from "@/entities/help-request";
import { formatDuration, topReasons } from "../lib/format";

function Tile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="grid content-start gap-1 rounded-2xl border border-border bg-card px-3 py-3 md:px-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-xl font-semibold tracking-tight tabular-nums md:text-2xl">{value}</p>
      <p className="text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

// The four numbers the page leads with: how many were sent, how many refused
// and why, and the two median waits.
export function StatTiles({ stats }: { stats: AdminStats }) {
  const { t, i18n } = useTranslation("admin");
  const number = (n: number) => n.toLocaleString(i18n.language);
  const rejected = stats.byStatus.rejected;
  const percent = stats.total === 0 ? 0 : Math.round((rejected / stats.total) * 100);
  const { top, other } = topReasons(stats.rejectedByReason);
  const reasons = [
    ...top.map(({ code, count }) =>
      t("stats.tiles.reason", { reason: t(`reject.reasons.${code}`), count }),
    ),
    ...(other > 0 ? [t("stats.tiles.otherReasons", { count: other })] : []),
  ].join(", ");
  const share = t("stats.tiles.share", { percent });

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <Tile
        label={t("stats.tiles.sent")}
        value={number(stats.total)}
        note={t("stats.tiles.previous", { count: stats.previousTotal })}
      />
      <Tile
        label={t("stats.tiles.rejected")}
        value={number(rejected)}
        note={reasons ? `${share} · ${reasons}` : share}
      />
      <Tile
        label={t("stats.tiles.toVerified")}
        value={formatDuration(stats.medians.toVerifiedMs, t)}
        note={t("stats.median")}
      />
      <Tile
        label={t("stats.tiles.toCompleted")}
        value={formatDuration(stats.medians.toCompletedMs, t)}
        note={t("stats.median")}
      />
    </div>
  );
}
