import { useMemo } from "react";
import {
  countHiddenByLevel,
  filterEvents,
  isNear,
  sortByUrgency,
  SyncStatusChip,
  useEvents,
} from "@/entities/event";
import { SosButton } from "@/features/emergency-call";
import { FilterBar, useMapParams } from "@/features/filter-events";
import { LocateButton, useUserLocation } from "@/features/locate-user";
import { DisasterMap, MapLegend } from "@/widgets/disaster-map";
import { EventSheet } from "@/widgets/event-sheet";
import { Header } from "@/widgets/header";

// The public front page: the disaster map, full screen, with glass panels
// floating over it (docs/design/style-preview.html). With the person's
// location it focuses on what is near them, but never hides anything else.
export function HomePage() {
  const [params, setParams] = useMapParams();
  const location = useUserLocation();
  const events = useEvents(params.range);

  const position = location.position;
  const all = useMemo(() => events.data?.events ?? [], [events.data]);
  const filtered = useMemo(() => filterEvents(all, params), [all, params]);
  const hidden = useMemo(() => countHiddenByLevel(all, params), [all, params]);
  const near = useMemo(
    () => (position ? filtered.filter((e) => isNear(e, position, params.radius)) : null),
    [filtered, position, params.radius],
  );
  const focus = position && params.view === "near" ? "near" : "all";
  const listed = useMemo(
    () => sortByUrgency(focus === "near" && near ? near : filtered, position),
    [focus, near, filtered, position],
  );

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

      <div className="pointer-events-none absolute inset-x-0 top-[76px] z-[1000] grid gap-2 [&>*]:pointer-events-auto">
        <FilterBar params={params} onChange={setParams} />
        <div className="flex flex-wrap items-start gap-2 px-3">
          <SyncStatusChip />
          <LocateButton status={location.status} onLocate={location.locate} />
        </div>
      </div>

      <MapLegend
        hidden={hidden}
        className="absolute bottom-[calc(42dvh+12px)] left-3 z-[999] md:right-24 md:bottom-4 md:left-auto"
      />
      <SosButton className="absolute right-4 bottom-[calc(42dvh+12px)] z-[1001] md:bottom-6 md:right-6" />

      <EventSheet
        events={listed}
        lookup={filtered}
        truncated={events.data?.truncated ?? false}
        nearCount={near?.length ?? null}
        totalCount={filtered.length}
        radiusKm={params.radius}
        focus={focus}
        hasPosition={position !== null}
        position={position}
        selectedId={params.event}
        isLoading={events.isLoading}
        isError={events.isError}
        onRetry={() => void events.refetch()}
        onSelect={(id) => setParams({ event: id }, { push: true })}
        onClose={() => setParams({ event: null })}
        onFocusChange={(view) => setParams({ view })}
      />
    </main>
  );
}
