import { type ReactNode, useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  CATEGORY_ICON,
  HELP_CATEGORIES,
  type StatsRange,
  useAdminStats,
} from "@/entities/help-request";
import { cn, useMediaQuery } from "@/shared/lib";
import { Button } from "@/shared/ui";
import { AdminBar } from "@/widgets/header";
import { FOREST, STATUS_BAR_COLOR, STATUS_KEYS, STATUS_ORDER } from "../lib/colors";
import { bucketLabel } from "../lib/format";
import { BarList } from "./BarList";
import { CategoryDonut } from "./CategoryDonut";
import { MedianLine } from "./MedianLine";
import { StatTiles } from "./StatTiles";
import { StatusColumns } from "./StatusColumns";

const RANGES: StatsRange[] = ["24h", "7d", "30d"];

// A chart card: its title, and a short muted note beside it, as in the design.
function Card({
  title,
  note,
  wide = false,
  children,
}: {
  title: string;
  note?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "grid min-w-0 content-start gap-3.5 rounded-2xl border border-border bg-card p-3.5 md:px-[18px] md:py-4",
        wide && "md:col-span-2",
      )}
    >
      <h2 className="flex flex-wrap items-baseline gap-x-2 text-[15px] font-semibold">
        <span id={id}>{title}</span>
        {note && <small className="text-xs font-normal text-muted-foreground">{note}</small>}
      </h2>
      {children}
    </section>
  );
}

// How things have gone (admin-dashboard-flow 5.10), as in
// docs/design/admin-stats-users.html: on a computer design C (four numbers,
// columns per hour or day, a ring of the needs, the median line); on a phone
// design A (four numbers, bars by status and by need). What was sent in the
// last 24 hours, 7 days or 30 days, fetched when the page opens and when the
// range changes, not live.
export function AdminStatsPage() {
  const { t, i18n } = useTranslation("admin");
  const wide = useMediaQuery("(min-width: 768px)");
  const [range, setRange] = useState<StatsRange>("7d");
  const { data: stats, isPlaceholderData, isError, refetch } = useAdminStats(range);

  useEffect(() => {
    document.title = t("stats.title");
    return () => {
      document.title = t("common:appName");
    };
  }, [t]);

  const segment = (on: boolean) =>
    cn(
      "flex cursor-pointer items-center justify-center rounded-lg px-1 py-2 text-sm has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50 md:px-3.5 md:py-[7px] md:text-[13px]",
      on
        ? "bg-card font-semibold text-foreground shadow-[0_1px_2px_rgba(15,16,21,0.08)]"
        : "text-muted-foreground hover:text-foreground",
    );

  return (
    <div className="flex h-dvh flex-col bg-card">
      <AdminBar />
      <div className="relative min-h-0 flex-1 overflow-y-auto">
        <div className="grid content-start gap-3.5 p-4 md:gap-4 md:px-8 md:py-6">
          <div className="flex items-center gap-4">
            {/* On a phone the bar names the page. */}
            <h1 className="text-xl font-semibold max-md:sr-only">{t("stats.title")}</h1>
            <p className="flex-1 text-[13px] text-muted-foreground max-md:hidden">
              {t("stats.subtitle")}
            </p>
            <fieldset className="grid w-full grid-cols-3 gap-1 rounded-xl bg-muted p-1 md:w-auto md:grid-cols-[repeat(3,auto)]">
              <legend className="sr-only">{t("stats.range")}</legend>
              {RANGES.map((value) => (
                <label key={value} className={segment(range === value)}>
                  <input
                    type="radio"
                    name="stats-range"
                    value={value}
                    checked={range === value}
                    onChange={() => setRange(value)}
                    className="sr-only"
                  />
                  {t(`stats.ranges.${value}`)}
                </label>
              ))}
            </fieldset>
          </div>

          {isError && (
            <p
              role="alert"
              className="flex items-center gap-3 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              {t("stats.error")}
              <Button
                variant="outline"
                size="sm"
                className="ml-auto"
                onClick={() => void refetch()}
              >
                {t("common:retry")}
              </Button>
            </p>
          )}

          {stats && (
            <div
              className={cn(
                "grid gap-3.5 transition-opacity md:gap-4",
                isPlaceholderData && "opacity-60",
              )}
            >
              <StatTiles stats={stats} wide={wide} />
              {stats.total === 0 ? (
                <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                  {t("stats.empty")}
                </p>
              ) : wide ? (
                <div className="grid grid-cols-2 gap-3">
                  <Card
                    wide
                    title={t(`stats.overTime.${stats.bucket}`)}
                    note={t("stats.overTimeNote")}
                  >
                    <StatusColumns series={stats.series} bucket={stats.bucket} />
                    {/* The columns' numbers, for screen readers. */}
                    <table className="sr-only">
                      <caption>{t("stats.asTable")}</caption>
                      <thead>
                        <tr>
                          <th scope="col">{t(`stats.bucket.${stats.bucket}`)}</th>
                          {STATUS_KEYS.map((key) => (
                            <th key={key} scope="col">
                              {t(`stats.status.${key}`)}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {stats.series.map((s) => (
                          <tr key={s.start}>
                            <th scope="row">{bucketLabel(s.start, stats.bucket, i18n.language)}</th>
                            {STATUS_KEYS.map((key) => (
                              <td key={key}>{s[key]}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </Card>
                  <Card title={t("stats.byCategory")}>
                    <CategoryDonut byCategory={stats.byCategory} total={stats.total} />
                  </Card>
                  <Card
                    title={t(`stats.medianOverTime.${stats.bucket}`)}
                    note={t("stats.medianNote")}
                  >
                    <MedianLine series={stats.series} bucket={stats.bucket} />
                  </Card>
                </div>
              ) : (
                <>
                  <Card title={t("stats.byStatus")}>
                    <BarList
                      rows={STATUS_ORDER.map((status) => ({
                        key: status,
                        label: t(`stats.statuses.${status}`),
                        count: stats.byStatus[status],
                        color: STATUS_BAR_COLOR[status],
                      }))}
                    />
                  </Card>
                  <Card title={t("stats.byCategory")}>
                    <BarList
                      rows={[...HELP_CATEGORIES]
                        .sort((a, b) => stats.byCategory[b] - stats.byCategory[a])
                        .map((category) => ({
                          key: category,
                          label: t(`request:category.${category}`),
                          icon: CATEGORY_ICON[category],
                          count: stats.byCategory[category],
                          color: FOREST,
                        }))}
                    />
                  </Card>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
