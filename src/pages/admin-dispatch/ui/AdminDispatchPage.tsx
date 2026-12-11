import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, Info, List, Map as MapIcon, Volume2, VolumeX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import {
  type AdminHelpRequest,
  isOpen,
  prefetchAdminRequest,
  type RequestStatus,
  useAdminRequest,
  useClosedRequests,
  useLiveAdminRequests,
  useOpenRequests,
} from "@/entities/help-request";
import { useLiveTeams, useTeams } from "@/entities/team";
import { ReviewRequest } from "@/features/review-request";
import { ApiError } from "@/shared/api";
import { ROUTES } from "@/shared/config";
import { errorMessage } from "@/shared/i18n";
import { cn, isTyping, useMediaQuery } from "@/shared/lib";
import { useUserId } from "@/shared/session";
import { AdminBar } from "@/widgets/header";
import { beep, useNow, useSoundSetting } from "../lib/alerts";
import { type Box, type Filters, groupQueue, matches, queueCounts, type Tab } from "../lib/queue";
import { clock } from "../lib/time";
import { DispatchMap } from "./DispatchMap";
import { Queue } from "./Queue";
import { RequestFacts } from "./RequestFacts";

// The tablet's request panel, over the right of the map.
const DRAWER_WIDTH = 420;

// Someone else moved the request the admin has open.
interface Moved {
  id: string;
  status: RequestStatus;
  by: string;
  at: string;
}

// The coordinators' dashboard (admin-dashboard-flow, layout A): the queue,
// the map, and the request being handled side by side on a wide screen; on
// a tablet the request slides over the map; on a phone the queue and the
// request take turns, with the map a tap away. Everything stays live.
export function AdminDispatchPage() {
  const { t, i18n } = useTranslation("admin");
  const { requestId } = useParams();
  const navigate = useNavigate();
  const client = useQueryClient();
  const me = useUserId();
  const now = useNow();
  const wide = useMediaQuery("(min-width: 1280px)");
  const tablet = useMediaQuery("(min-width: 768px)");

  const [tab, setTab] = useState<Tab>("pending");
  const [filters, setFilters] = useState<Filters>({ category: null, urgency: null });
  const [closedStatus, setClosedStatus] = useState<RequestStatus | null>(null);
  const [inView, setInView] = useState(false);
  const [box, setBox] = useState<Box | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(() => new Set());
  const [moved, setMoved] = useState<Moved | null>(null);
  // The team the open request goes to, for the map's line; kept with its
  // request so a newly picked one never borrows the last one's team.
  const [teamLine, setTeamLine] = useState<{ id: string; teamId: string | null } | null>(null);
  const [phoneMap, setPhoneMap] = useState(false);
  const [sound, setSound] = useSoundSetting();

  const openQuery = useOpenRequests();
  const openRequests = useMemo(() => openQuery.data?.requests ?? [], [openQuery.data]);
  const closedQuery = useClosedRequests(
    {
      ...(closedStatus && { status: closedStatus }),
      ...(filters.category && { category: filters.category }),
    },
    tab === "closed",
  );
  const { data: teams = [] } = useTeams();
  useLiveTeams(client);
  const detailQuery = useAdminRequest(requestId);
  const detail = detailQuery.data;

  const go = (id?: string) => {
    setMoved(null);
    navigate(id ? `${ROUTES.adminRequests}/${id}` : ROUTES.adminRequests);
  };
  const select = (id: string) => {
    setFresh((ids) => {
      if (!ids.has(id)) return ids;
      const next = new Set(ids);
      next.delete(id);
      return next;
    });
    setPhoneMap(false);
    go(id);
  };

  const connected = useLiveAdminRequests({
    onNew: (request) => {
      setFresh((ids) => new Set(ids).add(request.id));
      toast(
        t("toast.new", {
          category: t(`request:category.${request.category}`),
          urgency: t(`request:urgency.${request.urgency}`).toLowerCase(),
        }),
        { action: { label: t("toast.view"), onClick: () => select(request.id) } },
      );
      if (request.urgency === "high" && sound) beep();
    },
    onChange: (request, before) => {
      if (request.id !== requestId || !before || before.status === request.status) return;
      const last = request.statusHistory.at(-1);
      // This admin's own change can arrive before its answer: not news.
      if (last && last.by !== me)
        setMoved({ id: request.id, status: request.status, by: last.by, at: last.at });
    },
  });

  // "In the map view" needs the map beside the queue: not on a phone.
  const inViewOn = inView && tablet;
  // The queue as it is shown: filtered, then grouped, and in that order
  // for the arrow keys and for moving on after a decision.
  const shown = useMemo(
    () => openRequests.filter((r) => matches(r, filters, inViewOn ? box : null)),
    [openRequests, filters, inViewOn, box],
  );
  const groups = useMemo(() => {
    if (tab !== "closed") return groupQueue(shown, tab);
    const closed = closedQuery.data?.pages.flatMap((page) => page.requests) ?? [];
    return [{ key: "all", requests: closed }];
  }, [shown, tab, closedQuery.data]);
  const order = useMemo(() => groups.flatMap((g) => g.requests.map((r) => r.id)), [groups]);
  const counts = useMemo(() => queueCounts(openRequests, now), [openRequests, now]);

  const selected: AdminHelpRequest | undefined =
    detail?.request ?? openRequests.find((r) => r.id === requestId);

  // A request opened from the map or a link: show the tab it belongs to.
  const synced = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!selected || synced.current === selected.id) return;
    synced.current = selected.id;
    setTab(isOpen(selected) ? (selected.status as Tab) : "closed");
  }, [selected]);

  useEffect(() => {
    const base = t("title");
    document.title = counts.pending ? `(${counts.pending}) ${base}` : base;
    return () => {
      document.title = t("common:appName");
    };
  }, [counts.pending, t]);

  // ↑ ↓ walk the queue, Esc closes the request. Not while the map has the
  // keys (its arrows pan it).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || isTyping(event.target)) return;
      // The map's own keys, and a menu or dialog closing on Esc.
      if (
        event.target instanceof Element &&
        event.target.closest('.leaflet-container, [role="menu"], [role="dialog"]')
      )
        return;
      if (event.key === "Escape" && requestId) {
        event.preventDefault();
        go();
        return;
      }
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      // Arrows on a radio move between its choices.
      if (event.target instanceof HTMLInputElement || order.length === 0) return;
      event.preventDefault();
      const at = requestId ? order.indexOf(requestId) : -1;
      const next =
        event.key === "ArrowDown" ? Math.min(at + 1, order.length - 1) : Math.max(at - 1, 0);
      select(order[next]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // After a decision, straight on to the next one in the queue.
  const decided = (request: AdminHelpRequest) => {
    const at = order.indexOf(request.id);
    const next = order[at + 1] ?? order[at - 1];
    // On a phone the queue is a tap away: back to it.
    if (tablet && next && next !== request.id) select(next);
    else go();
  };

  const close = () => go();
  const mapRequests = tab === "closed" ? [] : shown;

  const map = (
    <DispatchMap
      requests={mapRequests}
      teams={teams}
      selected={selected}
      teamId={teamLine && teamLine.id === requestId ? teamLine.teamId : null}
      onSelect={select}
      onBounds={setBox}
      rightInset={!wide && tablet && requestId ? DRAWER_WIDTH : 0}
      className="h-full w-full"
    />
  );

  const banner = moved && moved.id === requestId && (
    <p className="-mx-4 -mt-4 flex gap-2.5 border-b border-border bg-muted px-4 py-3 text-[13px] md:-mx-6 md:-mt-5 md:px-6">
      <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <span>
        {t(`detail.changedBy.${moved.status}`, {
          name: detail?.actors[moved.by] ?? t("detail.someone"),
          time: clock(moved.at, i18n.language, now),
        })}
      </span>
    </p>
  );

  const panel = requestId ? (
    detail ? (
      <ReviewRequest
        key={detail.request.id}
        detail={detail}
        onDecided={decided}
        onTeamChange={(teamId) => setTeamLine({ id: detail.request.id, teamId })}
      >
        {banner}
        <RequestFacts detail={detail} teams={teams} now={now} onClose={close} onOpen={select} />
      </ReviewRequest>
    ) : (
      <p className="m-auto px-6 text-center text-sm text-muted-foreground">
        {/* 400: the id in the address is not one the server gives out. */}
        {detailQuery.error instanceof ApiError && [400, 404].includes(detailQuery.error.status)
          ? t("detail.notFound")
          : detailQuery.isError
            ? errorMessage(detailQuery.error)
            : t("common:loading")}
      </p>
    )
  ) : (
    <p className="m-auto px-6 text-center text-sm text-muted-foreground">{t("detail.empty")}</p>
  );

  const queue = (
    <Queue
      tab={tab}
      onTab={(next) => {
        setTab(next);
        if (selected && (next === "closed" ? isOpen(selected) : selected.status !== next)) go();
      }}
      counts={counts}
      filters={filters}
      onFilters={setFilters}
      closedStatus={closedStatus}
      onClosedStatus={setClosedStatus}
      inView={inViewOn}
      onInView={setInView}
      groups={groups}
      teams={teams}
      selectedId={requestId}
      fresh={fresh}
      now={now}
      onSelect={select}
      onHover={(id) => void prefetchAdminRequest(client, id)}
      more={
        tab === "closed"
          ? {
              has: Boolean(closedQuery.hasNextPage),
              loading: closedQuery.isFetchingNextPage,
              load: () => void closedQuery.fetchNextPage(),
            }
          : undefined
      }
      truncated={Boolean(openQuery.data?.truncated)}
      loading={tab === "closed" ? closedQuery.isPending : openQuery.isPending}
    />
  );

  const live = (
    <>
      {/* Below a wide screen the bar has no room for the words: the dot stays,
          with the words for screen readers and on hover. */}
      <span
        className="inline-flex items-center gap-1.5 whitespace-nowrap"
        role="status"
        title={connected ? t("live.on") : t("live.off")}
      >
        <span
          className={cn("size-2 rounded-full max-md:hidden", connected ? "bg-primary" : "bg-input")}
        />
        <span className="max-xl:sr-only">{connected ? t("live.on") : t("live.off")}</span>
      </span>
      <button
        type="button"
        aria-pressed={sound}
        aria-label={t("sound.label")}
        title={t("sound.hint")}
        onClick={() => setSound(!sound)}
        className="inline-flex h-11 items-center gap-1.5 rounded-lg px-2 whitespace-nowrap outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {sound ? (
          <Volume2 aria-hidden className="size-4" />
        ) : (
          <VolumeX aria-hidden className="size-4" />
        )}
        <span className="max-xl:hidden">{t("sound.label")}</span>
      </button>
    </>
  );

  const section = "flex min-h-0 flex-col bg-card";
  // On a tablet and up the queue, the map and the request are panels under the
  // floating bar, set in from the page's edges as the bar is.
  const panelBox = "overflow-hidden rounded-2xl border border-border";

  return (
    <div className="flex h-dvh flex-col bg-card md:bg-background">
      <AdminBar>{live}</AdminBar>

      {wide ? (
        <div className="grid min-h-0 flex-1 grid-cols-[380px_minmax(0,1fr)_420px] gap-3 px-4 pt-3 pb-4">
          <section aria-label={t("queue.label")} className={cn(section, panelBox)}>
            {queue}
          </section>
          <div className={cn("relative min-h-0", panelBox)}>{map}</div>
          <section aria-label={t("detail.label")} className={cn(section, panelBox)}>
            {panel}
          </section>
        </div>
      ) : tablet ? (
        <div className="relative grid min-h-0 flex-1 grid-cols-[360px_minmax(0,1fr)] gap-3 px-4 pt-3 pb-4">
          <section aria-label={t("queue.label")} className={cn(section, panelBox)}>
            {queue}
          </section>
          <div className={cn("relative min-h-0", panelBox)}>{map}</div>
          {requestId && (
            <section
              aria-label={t("detail.label")}
              className={cn(
                section,
                panelBox,
                "absolute top-3 right-4 bottom-4 z-[800] w-[420px] shadow-[-12px_0_32px_rgb(20_30_22/0.12)]",
              )}
            >
              {panel}
            </section>
          )}
        </div>
      ) : (
        <div className="relative flex min-h-0 flex-1 flex-col">
          {requestId ? (
            <section aria-label={t("detail.label")} className={cn(section, "flex-1")}>
              <button
                type="button"
                onClick={close}
                className="flex h-11 shrink-0 items-center gap-1 border-b border-border px-2 text-sm font-medium"
              >
                <ChevronLeft aria-hidden className="size-5" />
                {t("detail.back")}
              </button>
              {panel}
            </section>
          ) : phoneMap ? (
            <div className="relative min-h-0 flex-1">{map}</div>
          ) : (
            <section aria-label={t("queue.label")} className={cn(section, "flex-1")}>
              {queue}
            </section>
          )}
          {!requestId && (
            <button
              type="button"
              onClick={() => setPhoneMap((on) => !on)}
              className="glass absolute bottom-5 left-1/2 z-[900] flex h-11 -translate-x-1/2 items-center gap-2 rounded-full px-4 text-sm font-medium"
            >
              {phoneMap ? (
                <List aria-hidden className="size-4" />
              ) : (
                <MapIcon aria-hidden className="size-4" />
              )}
              {phoneMap ? t("map.hide") : t("map.show")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
