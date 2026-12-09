import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { AdminStats } from "@/entities/help-request";
import { splitDuration, topReasons } from "../lib/format";

// A unit after a number, smaller and muted: "12 phút", "19 9%".
function Unit({ children }: { children: ReactNode }) {
  return <span className="text-base font-medium text-muted-foreground">{children}</span>;
}

function Tile({ label, value, note }: { label: string; value: ReactNode; note: string }) {
  return (
    <li className="grid content-start gap-0.5 rounded-2xl border border-border bg-card px-3.5 py-3 md:px-[18px] md:py-4">
      <p className="text-[13px] text-muted-foreground">{label}</p>
      <p className="text-[22px] leading-tight font-semibold tracking-tight tabular-nums md:text-[28px]">
        {value}
      </p>
      {/* On a phone the tiles are numbers only, as in the design. */}
      <p className="hidden text-xs text-muted-foreground md:block">{note}</p>
    </li>
  );
}

// The four numbers the page leads with (design C): how many were sent, the two
// median waits, and how many were refused and why.
export function StatTiles({ stats }: { stats: AdminStats }) {
  const { t, i18n } = useTranslation("admin");
  const number = (n: number) => n.toLocaleString(i18n.language);
  const duration = (ms: number | null) => {
    if (ms === null) return "—";
    const { h, m } = splitDuration(ms);
    return (
      <>
        {h > 0 && (
          <>
            {h} <Unit>{t("stats.unit.hour")}</Unit>
          </>
        )}
        {h > 0 && m > 0 && " "}
        {(h === 0 || m > 0) && (
          <>
            {m} <Unit>{t("stats.unit.minute")}</Unit>
          </>
        )}
      </>
    );
  };

  const rejected = stats.byStatus.rejected;
  const percent = stats.total === 0 ? 0 : Math.round((rejected / stats.total) * 100);
  const { top, other } = topReasons(stats.rejectedByReason);
  const reasons = [
    ...top.map(({ code, count }) => `${t(`stats.reasons.${code}`)} ${count}`),
    ...(other > 0 ? [t("stats.tiles.otherReasons", { count: other })] : []),
  ].join(" · ");

  return (
    <ul
      aria-label={t("stats.tiles.label")}
      className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3"
    >
      <Tile
        label={t("stats.tiles.sent")}
        value={number(stats.total)}
        note={t("stats.tiles.previous", {
          range: t(`stats.ranges.${stats.range}`),
          count: stats.previousTotal,
        })}
      />
      <Tile
        label={t("stats.tiles.toVerified")}
        value={duration(stats.medians.toVerifiedMs)}
        note={t("stats.tiles.medianHalf")}
      />
      <Tile
        label={t("stats.tiles.toCompleted")}
        value={duration(stats.medians.toCompletedMs)}
        note={t("stats.tiles.median")}
      />
      <Tile
        label={t("stats.tiles.rejected")}
        value={
          <>
            {number(rejected)} <Unit>{percent}%</Unit>
          </>
        }
        note={reasons.charAt(0).toLocaleUpperCase(i18n.language) + reasons.slice(1)}
      />
    </ul>
  );
}
