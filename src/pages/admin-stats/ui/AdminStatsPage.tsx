import { type ReactNode, useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { type StatsRange, useAdminStats } from "@/entities/help-request";
import { cn } from "@/shared/lib";
import { Button } from "@/shared/ui";
import { AdminBar } from "@/widgets/header";
import { STATUS_KEYS } from "../lib/colors";
import { bucketLabel } from "../lib/format";
import { CategoryBars } from "./CategoryBars";
import { MedianLine } from "./MedianLine";
import { StatTiles } from "./StatTiles";
import { StatusColumns } from "./StatusColumns";

const RANGES: StatsRange[] = ["24h", "7d", "30d"];

// A chart card: its title, and a short muted note beside it, as in the design.
function Card({
  title,
  note,
  wide = false,
  fill = false,
  children,
}: {
  title: string;
  note?: string;
  wide?: boolean;
  // Its content takes the card's whole height (on a computer, where cards share a row).
  fill?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "grid min-w-0 content-start gap-3.5 rounded-2xl border border-border bg-card px-3.5 py-3.5 md:px-[18px] md:py-4",
        wide && "md:col-span-2",
        fill && "md:grid-rows-[auto_1fr] md:content-stretch",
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

// How things have gone (admin-dashboard-flow 5.10, design C): what was sent in
// the last 24 hours, 7 days or 30 days, where it stands now and how long it
// waited. Fetched when the page opens and when the range changes, not live.
export function AdminStatsPage() {
  const { t, i18n } = useTranslation("admin");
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
      "flex h-9 cursor-pointer items-center justify-center rounded-lg px-3.5 text-[13px] font-medium has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
      on ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
    );

  return (
    <div className="flex h-dvh flex-col bg-background">
      <AdminBar />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="grid gap-3.5 px-4 py-4 md:gap-4 md:px-8 md:py-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <h1 className="text-xl font-semibold">{t("stats.title")}</h1>
            <p className="hidden flex-1 text-[13px] text-muted-foreground md:block">
              {t("stats.subtitle")}
            </p>
            <fieldset className="grid w-full grid-cols-3 gap-1 rounded-xl bg-muted p-0.5 md:ml-auto md:w-auto">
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
              <StatTiles stats={stats} />
              {stats.total === 0 ? (
                <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                  {t("stats.empty")}
                </p>
              ) : (
                <div className="grid gap-3.5 md:grid-cols-2 md:gap-3">
                  <Card
                    wide
                    title={t(`stats.overTime.${stats.bucket}`)}
                    note={t("stats.overTimeNote")}
                  >
                    <StatusColumns series={stats.series} bucket={stats.bucket} />
                    <details className="text-sm">
                      <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                        {t("stats.asTable")}
                      </summary>
                      <div className="mt-2 max-h-80 overflow-auto">
                        <table className="w-full text-sm tabular-nums">
                          <thead className="text-left text-xs text-muted-foreground">
                            <tr>
                              <th scope="col" className="py-1 font-medium">
                                {t(`stats.bucket.${stats.bucket}`)}
                              </th>
                              {STATUS_KEYS.map((key) => (
                                <th key={key} scope="col" className="py-1 text-right font-medium">
                                  {t(`stats.status.${key}`)}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {stats.series.map((s) => (
                              <tr key={s.start} className="border-t border-border">
                                <th scope="row" className="py-1 text-left font-normal">
                                  {bucketLabel(s.start, stats.bucket, i18n.language)}
                                </th>
                                {STATUS_KEYS.map((key) => (
                                  <td key={key} className="py-1 text-right">
                                    {s[key]}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </details>
                  </Card>
                  <Card fill title={t("stats.byCategory")}>
                    <CategoryBars byCategory={stats.byCategory} total={stats.total} />
                  </Card>
                  <Card
                    title={t(`stats.medianOverTime.${stats.bucket}`)}
                    note={t("stats.medianNote")}
                  >
                    <MedianLine series={stats.series} bucket={stats.bucket} />
                  </Card>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
