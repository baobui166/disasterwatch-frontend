import { WifiOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  type AdminHelpRequest,
  CATEGORY_ICON,
  HELP_CATEGORIES,
  type RequestStatus,
  URGENCIES,
} from "@/entities/help-request";
import type { Team } from "@/entities/team";
import { cn } from "@/shared/lib";
import { Button, Select } from "@/shared/ui";
import {
  CLOSED_STATUSES,
  type Filters,
  type Group,
  LATE_MINUTES,
  type Tab,
  waitedMinutes,
} from "../lib/queue";
import { clock } from "../lib/time";

interface Props {
  tab: Tab;
  onTab: (tab: Tab) => void;
  counts: { pending: number; verified: number; high: number; longest: number };
  filters: Filters;
  onFilters: (filters: Filters) => void;
  closedStatus: RequestStatus | null;
  onClosedStatus: (status: RequestStatus | null) => void;
  inView: boolean;
  onInView: (on: boolean) => void;
  // Open tabs: the groups. Closed tab: one flat list, newest first.
  groups: Group[];
  teams: Team[];
  selectedId: string | undefined;
  fresh: Set<string>;
  now: number;
  onSelect: (id: string) => void;
  onHover: (id: string) => void;
  // Closed tab: more pages.
  more?: { has: boolean; loading: boolean; load: () => void };
  truncated: boolean;
  loading: boolean;
}

// The queue: how much is waiting, the three tabs, filters, then the requests
// grouped (urgency for those waiting, team or not for the verified ones),
// each with how long it has waited, red past 15 minutes.
export function Queue(props: Props) {
  const { t, i18n } = useTranslation("admin");
  const { tab, counts, filters, groups, teams, selectedId, fresh, now } = props;
  // "38'" under an hour, then "9 giờ": a long wait reads at a glance.
  const waitLabel = (minutes: number) =>
    minutes < 60
      ? t("queue.minutes", { count: minutes })
      : t("queue.hours", { count: Math.floor(minutes / 60) });
  const teamName = (id: string | null) => (id ? teams.find((x) => x.id === id)?.name : undefined);
  const empty = groups.every((g) => g.requests.length === 0);
  // Only the filters this tab shows: an empty list must not blame one hidden.
  const filtered =
    filters.category || (tab === "closed" ? props.closedStatus : filters.urgency || props.inView);

  const row = (r: AdminHelpRequest) => {
    const Icon = CATEGORY_ICON[r.category];
    const waited = waitedMinutes(r, now);
    const team = teamName(r.teamId);
    const sel = r.id === selectedId;
    return (
      <li key={r.id}>
        <button
          type="button"
          aria-current={sel ? "true" : undefined}
          onClick={() => props.onSelect(r.id)}
          onMouseEnter={() => props.onHover(r.id)}
          onFocus={() => props.onHover(r.id)}
          className={cn(
            "grid w-full grid-cols-[18px_minmax(0,1fr)_auto] items-center gap-3 rounded-[10px] px-3 py-2.5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 max-md:min-h-14",
            sel ? "bg-[#f1f7f3] shadow-[inset_0_0_0_1px_var(--primary)]" : "hover:bg-muted",
          )}
        >
          <Icon
            aria-hidden
            className={cn("size-[18px]", sel ? "text-primary" : "text-muted-foreground")}
          />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">
              {t(`request:category.${r.category}`)}
              {r.queuedAt && (
                <WifiOff
                  role="img"
                  aria-label={t("queue.queuedOffline")}
                  className="ml-1.5 inline size-3.5 align-[-2px] text-muted-foreground"
                >
                  <title>{t("queue.queuedOffline")}</title>
                </WifiOff>
              )}
              {r.urgency === "high" && tab !== "pending" && (
                <span className="font-normal text-destructive"> · {t("queue.high")}</span>
              )}
            </span>
            <span className="block truncate text-[13px] text-muted-foreground tabular-nums">
              {r.contactName} ·{" "}
              {tab === "verified"
                ? (team ?? t("team.noTeam"))
                : tab === "closed"
                  ? t(`request:status.${r.status}`)
                  : clock(r.createdAt, i18n.language, now)}
            </span>
          </span>
          {tab === "closed" ? (
            <span className="text-[13px] text-muted-foreground tabular-nums">
              {clock(r.updatedAt, i18n.language, now)}
            </span>
          ) : (
            <span
              className={cn(
                "inline-flex items-center gap-1.5 text-[13px] text-muted-foreground tabular-nums",
                tab === "pending" && waited > LATE_MINUTES && "font-medium text-destructive",
              )}
            >
              {fresh.has(r.id) && (
                <>
                  <span aria-hidden className="size-1.5 rounded-full bg-primary" />
                  <span className="sr-only">{t("queue.new")}, </span>
                </>
              )}
              <span aria-hidden>{waitLabel(waited)}</span>
              <span className="sr-only">{t("queue.waitFor", { count: waited })}</span>
            </span>
          )}
        </button>
      </li>
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="grid gap-3 border-b border-border px-4 pt-4 pb-3">
        <p className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] whitespace-nowrap text-muted-foreground">
          <span>
            <b className="mr-0.5 text-[15px] font-semibold text-foreground tabular-nums">
              {counts.pending}
            </b>
            {t("queue.pending")}
          </span>
          <span>
            <b
              className={cn(
                "mr-0.5 text-[15px] font-semibold tabular-nums",
                counts.high ? "text-destructive" : "text-foreground",
              )}
            >
              {counts.high}
            </b>
            {t("queue.high")}
          </span>
          {counts.pending > 0 && (
            <span>
              {t("queue.longest")}{" "}
              <b
                className={cn(
                  "text-[15px] font-semibold tabular-nums",
                  counts.longest > LATE_MINUTES ? "text-destructive" : "text-foreground",
                )}
              >
                {waitLabel(counts.longest)}
              </b>
            </span>
          )}
        </p>

        <div
          role="tablist"
          aria-label={t("queue.label")}
          className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1"
        >
          {(["pending", "verified", "closed"] as const).map((key) => (
            <button
              key={key}
              role="tab"
              type="button"
              aria-selected={tab === key}
              onClick={() => props.onTab(key)}
              className={cn(
                "flex h-8 items-center justify-center gap-1 rounded-lg px-1 text-[13px] whitespace-nowrap outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                tab === key
                  ? "bg-card font-medium text-foreground shadow-sm"
                  : "text-muted-foreground",
              )}
            >
              {t(`queue.tabs.${key}`)}
              {/* A dot, not the count, says the tab has requests: the
                  count would not fit three tabs on a phone, and the line
                  above already gives the pending one. Red for those
                  waiting on an admin; screen readers still hear the count. */}
              {key !== "closed" && (
                <>
                  {" "}
                  <span className="sr-only">{counts[key]}</span>
                  {counts[key] > 0 && (
                    <span
                      aria-hidden
                      className={cn(
                        "relative -top-1.5 size-1.5 shrink-0 rounded-full",
                        key === "pending" ? "bg-destructive" : "bg-primary",
                      )}
                    />
                  )}
                </>
              )}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            label={t("queue.filter.category")}
            value={filters.category}
            options={HELP_CATEGORIES.map((c) => [c, t(`request:category.${c}`)])}
            onChange={(category) => props.onFilters({ ...filters, category })}
            all={t("queue.filter.all")}
          />
          {tab === "closed" ? (
            <Select
              label={t("queue.filter.status")}
              value={props.closedStatus}
              options={CLOSED_STATUSES.map((s) => [s, t(`request:status.${s}`)])}
              onChange={props.onClosedStatus}
              all={t("queue.filter.all")}
            />
          ) : (
            <Select
              label={t("queue.filter.urgency")}
              value={filters.urgency}
              options={[...URGENCIES].reverse().map((u) => [u, t(`request:urgency.${u}`)])}
              onChange={(urgency) => props.onFilters({ ...filters, urgency })}
              all={t("queue.filter.all")}
            />
          )}
          {tab !== "closed" && (
            <label className="ml-auto inline-flex cursor-pointer items-center gap-2 text-[13px] text-muted-foreground max-md:hidden">
              <input
                type="checkbox"
                checked={props.inView}
                onChange={(event) => props.onInView(event.target.checked)}
                className="size-4 accent-primary"
              />
              {t("queue.filter.inView")}
            </label>
          )}
        </div>
      </div>

      <div className="relative min-h-0 flex-1 overflow-y-auto px-2 pt-1 pb-2 max-md:pb-20">
        {props.truncated && tab !== "closed" && (
          <p className="mx-2 mt-2 rounded-lg bg-muted px-3 py-2 text-[13px] text-muted-foreground">
            {t("queue.truncated")}
          </p>
        )}
        {!props.loading && empty && (
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">
            {filtered ? t("queue.empty.filtered") : t(`queue.empty.${tab}`)}
          </p>
        )}
        {groups.map((group) =>
          group.requests.length === 0 ? null : (
            <section
              key={group.key}
              aria-label={group.key === "all" ? undefined : t(`queue.group.${group.key}`)}
            >
              {group.key !== "all" && (
                <h3 className="mx-3 mt-4 mb-1 flex justify-between text-xs font-medium text-muted-foreground first:mt-2">
                  <span>{t(`queue.group.${group.key}`)}</span>
                  <span className="tabular-nums">{group.requests.length}</span>
                </h3>
              )}
              <ul className="grid gap-0.5">{group.requests.map(row)}</ul>
            </section>
          ),
        )}
        {props.more?.has && (
          <div className="px-2 py-3">
            <Button
              variant="outline"
              className="h-10 w-full rounded-xl"
              disabled={props.more.loading}
              onClick={props.more.load}
            >
              {t("queue.more")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
