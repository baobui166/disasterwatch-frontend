import { type ComponentProps, useMemo } from "react";
import {
  countByLevel,
  countHiddenByLevel,
  filterEvents,
  isNear,
  sortByUrgency,
  SyncStatusChip,
  useEvents,
  useLiveEvents,
} from "@/entities/event";
import { SosButton } from "@/features/emergency-call";
import { FilterBar, useMapParams } from "@/features/filter-events";
import { LocateButton, useUserLocation } from "@/features/locate-user";
import { useMediaQuery } from "@/shared/lib";
import { Disclaimer } from "@/shared/ui";
import { DisasterMap, MapLegend } from "@/widgets/disaster-map";
import { EventSheet } from "@/widgets/event-sheet";
import { Header } from "@/widgets/header";
import { MapDashboard } from "@/widgets/map-dashboard";
import { OfflineBanner } from "@/widgets/offline-banner";

// From this width the page takes the reference's desktop layout: the filters
// in the top bar, a row of cards along the bottom, the list behind a pill on the right.
const WIDE = "(min-width: 80rem)";

// The public front page: the disaster map, full screen, with glass panels
// floating over it (docs/design/style-preview.html). With the person's
// location it focuses on what is near them, but never hides anything else.
export function HomePage() {
  const wide = useMediaQuery(WIDE);
  const [params, setParams] = useMapParams();
  const location = useUserLocation();
  const events = useEvents(params.range);
  // New and revised events show as the server stores them.
  useLiveEvents();

  const position = location.position;
  const all = useMemo(() => events.data?.events ?? [], [events.data]);
  const filtered = useMemo(() => filterEvents(all, params), [all, params]);
  const hidden = useMemo(() => countHiddenByLevel(all, params), [all, params]);
  const levelCounts = useMemo(() => countByLevel(all, params.types), [all, params.types]);
  const near = useMemo(
    () => (position ? filtered.filter((e) => isNear(e, position, params.radius)) : null),
    [filtered, position, params.radius],
  );
  const focus = position && params.view === "near" ? "near" : "all";
  const listed = useMemo(
    () => sortByUrgency(focus === "near" && near ? near : filtered, position),
    [focus, near, filtered, position],
  );

  // The list and an opened event: a bottom sheet or left card, or on a wide
  // screen a pill with a popover.
  const sheet = {
    events: listed,
    lookup: filtered,
    truncated: events.data?.truncated ?? false,
    hidden,
    nearCount: near?.length ?? null,
    totalCount: filtered.length,
    radiusKm: params.radius,
    focus,
    hasPosition: position !== null,
    position,
    selectedId: params.event,
    isLoading: events.isLoading,
    isError: events.isError,
    onRetry: () => void events.refetch(),
    onSelect: (id: string) => setParams({ event: id }, { push: true }),
    onClose: () => setParams({ event: null }),
    onFocusChange: (view: "near" | "all") => setParams({ view }),
  } satisfies ComponentProps<typeof EventSheet>;

  return (
    <main className="relative h-dvh overflow-hidden bg-background">
      <div className="absolute inset-0">
        <DisasterMap
          events={filtered}
          position={position}
          radiusKm={params.radius}
          focus={focus}
          selectedId={params.event}
          onSelect={(id) => setParams({ event: id }, { push: true })}
        />
      </div>

      <Header floating />

      {/* A summary button under the top bar on a phone or tablet; the bar's
          middle group on a wide screen. */}
      <FilterBar
        compact={!wide}
        params={params}
        onChange={setParams}
        className={
          wide
            ? "absolute top-4 left-1/2 z-[1000] w-max max-w-[calc(100vw-480px)] -translate-x-1/2"
            : "absolute top-[76px] left-3 z-[1000]"
        }
      />

      {wide && <OfflineBanner className="absolute top-[88px] left-5 z-[1000]" />}

      {wide ? (
        <>
          {/* Bottom left: the alert scale stacked on the cards (the reference's
              desktop). A column, so they never overlap whatever the text size. */}
          <div className="absolute bottom-5 left-5 z-[1000] grid justify-items-start gap-3">
            <MapLegend />
            <MapDashboard
              events={filtered}
              levelCounts={levelCounts}
              shownLevels={params.levels}
              range={params.range}
              near={position && near ? { count: near.length, radiusKm: params.radius } : null}
              locating={location.status === "locating"}
              onLocate={location.locate}
            />
          </div>

          {/* Right: the list pill and its panel, SOS, then the required
              disclaimer (which the popover leaves out). One column: the panel
              shrinks to the room left, so it never covers SOS. Only the panels
              take taps; the map gets the rest. */}
          <div className="pointer-events-none absolute top-[88px] right-5 bottom-5 z-[1000] flex w-[360px] flex-col gap-3">
            <EventSheet popover className="min-h-0 flex-1" {...sheet} />
            {/* my-4: room for its pulsing rings, so they never touch the panels. */}
            <SosButton className="pointer-events-auto my-4 mr-1 self-end" />
            <Disclaimer compact className="glass pointer-events-auto rounded-3xl px-4 py-3" />
          </div>
        </>
      ) : (
        <>
          {/* Data status and the alert scale, under the filters. Only the
              panels take taps; the map gets the rest. */}
          <div className="pointer-events-none absolute inset-x-0 top-[124px] z-[1000] grid gap-2 [&>*]:pointer-events-auto">
            <OfflineBanner className="ml-3 justify-self-start" />
            <div className="flex flex-wrap items-center gap-2 justify-self-start px-3">
              <SyncStatusChip />
              <LocateButton status={location.status} onLocate={location.locate} />
            </div>
            <MapLegend className="ml-3 justify-self-start" />
          </div>

          <SosButton className="absolute right-4 bottom-[calc(42dvh+28px)] z-[1001] md:right-6 md:bottom-6" />

          <EventSheet {...sheet} />
        </>
      )}
    </main>
  );
}
