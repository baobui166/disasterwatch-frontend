import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { AdminStats } from "@/entities/help-request";
import { splitDuration, topReasons } from "../lib/format";

// A unit after a number, smaller and muted: "12 phút", "19 9%". The space is
// inside, at the unit's size, so the gap is as narrow as the design's.
function Unit({ children }: { children: ReactNode }) {
  return (
    <span className="text-base font-medium tracking-normal text-muted-foreground">
      {" "}
      {children}
    </span>
  );
}

function Tile({ label, value, note }: { label: string; value: ReactNode; note?: string }) {
  return (
    <li className="grid content-start gap-0.5 rounded-2xl border border-border bg-card px-3.5 py-3 md:px-[18px] md:py-4">
      <p className="text-[13px] text-muted-foreground">{label}</p>
      <p className="text-[22px] leading-[1.25] font-semibold tracking-[-0.02em] whitespace-nowrap tabular-nums md:text-[28px]">
        {value}
      </p>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </li>
  );
}

// The four numbers the page leads with. On a computer (design C): how many
// were sent, the two median waits, and how many were refused and why, each
// with a note. On a phone (design A): numbers only, short labels and units,
// what was sent and refused first.
export function StatTiles({ stats, wide }: { stats: AdminStats; wide: boolean }) {
  const { t, i18n } = useTranslation("admin");
  const number = (n: number) => n.toLocaleString(i18n.language);
  const unit = (key: "hour" | "minute") => t(`stats.unit.${wide ? key : `${key}Short`}`);
  const duration = (ms: number | null) => {
    if (ms === null) return "—";
    const { h, m } = splitDuration(ms);
    return (
      <>
        {h > 0 && (
          <>
            {h}
            <Unit>{unit("hour")}</Unit>
          </>
        )}
        {h > 0 && m > 0 && " "}
        {(h === 0 || m > 0) && (
          <>
            {m}
            <Unit>{unit("minute")}</Unit>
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

  const sent = (
    <Tile
      key="sent"
      label={t(wide ? "stats.tiles.sent" : "stats.tiles.sentShort")}
      value={number(stats.total)}
      note={
        wide
          ? t("stats.tiles.previous", {
              range: t(`stats.ranges.${stats.range}`),
              count: stats.previousTotal,
            })
          : undefined
      }
    />
  );
  const toVerified = (
    <Tile
      key="toVerified"
      label={t("stats.tiles.toVerified")}
      value={duration(stats.medians.toVerifiedMs)}
      note={wide ? t("stats.tiles.medianHalf") : undefined}
    />
  );
  const toCompleted = (
    <Tile
      key="toCompleted"
      label={t("stats.tiles.toCompleted")}
      value={duration(stats.medians.toCompletedMs)}
      note={wide ? t("stats.tiles.median") : undefined}
    />
  );
  const refused = (
    <Tile
      key="rejected"
      label={t("stats.tiles.rejected")}
      value={
        <>
          {number(rejected)}
          <Unit>{percent}%</Unit>
        </>
      }
      note={
        wide && reasons
          ? reasons.charAt(0).toLocaleUpperCase(i18n.language) + reasons.slice(1)
          : undefined
      }
    />
  );

  return (
    <ul aria-label={t("stats.tiles.label")} className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
      {wide ? [sent, toVerified, toCompleted, refused] : [sent, refused, toVerified, toCompleted]}
    </ul>
  );
}
