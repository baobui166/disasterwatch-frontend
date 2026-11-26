import { Check, TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  type DisasterEvent,
  EVENT_TYPE_COLOR,
  EVENT_TYPES,
  formatSyncTime,
  type TimeRange,
  useSyncState,
} from "@/entities/event";
import { Card, StatRow } from "./Card";

// How many events the map shows, the kinds that make them up, and whether the
// data behind them is fresh (the reference's "request status" card).
export function SummaryCard({ events, range }: { events: DisasterEvent[]; range: TimeRange }) {
  const { t } = useTranslation("map");
  const byType = EVENT_TYPES.map((type) => ({
    type,
    count: events.filter((e) => e.type === type).length,
  }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  return (
    <Card>
      <h3 className="text-sm font-semibold">{t("dash.tracked")}</h3>
      <div className="flex items-start gap-[18px]">
        <div>
          <p className="text-[52px] leading-none font-bold tracking-[-0.04em] tabular-nums">
            {events.length}
          </p>
          <p className="text-[13px] text-muted-foreground">
            {t("dash.inRange", { range: t(`range.${range}`) })}
          </p>
        </div>
        <ul className="grid flex-1 gap-[7px] text-[13px]">
          {byType.map(({ type, count }) => (
            <StatRow
              key={type}
              color={EVENT_TYPE_COLOR[type]}
              label={t(`type.${type}`)}
              count={count}
            />
          ))}
        </ul>
      </div>
      <SourceHealth />
    </Card>
  );
}

// "Data sources are healthy · GDACS, USGS synced at 14:05", or what is wrong.
function SourceHealth() {
  const { t, i18n } = useTranslation("map");
  const sync = useSyncState();
  if (sync.status === "loading") return null;

  let ok = false;
  let title: string;
  let detail: string | null = null;
  if (sync.status === "error") {
    title = t("status.unknown");
  } else {
    ok = sync.healthy;
    const time = sync.lastSuccessAt && formatSyncTime(sync.lastSuccessAt, i18n.language);
    const sources = sync.working.map((s) => t(`source.${s}`)).join(", ");
    if (ok) title = t("dash.sourcesOk");
    else if (sync.down.length)
      title = sync.down
        .map((s) => t("status.sourceDown", { source: t(`source.${s}`) }))
        .join(" · ");
    else if (sync.stale) title = t("status.stale");
    else title = t("status.noData");
    if (time && sources) detail = t("dash.synced", { sources, time });
  }

  const Icon = ok ? Check : TriangleAlert;
  return (
    <div
      className={
        ok
          ? "mt-auto flex items-center gap-2 rounded-2xl bg-linear-to-r from-[#e6f6ea] to-[#f4fbf5] px-3 py-2 text-xs"
          : "mt-auto flex items-center gap-2 rounded-2xl bg-warning px-3 py-2 text-xs text-warning-foreground"
      }
    >
      <Icon aria-hidden className={ok ? "size-[18px] shrink-0 text-primary" : "size-4 shrink-0"} />
      <div>
        <p className="font-bold">{title}</p>
        {detail && <p className="text-[11px] opacity-80">{detail}</p>}
      </div>
    </div>
  );
}
