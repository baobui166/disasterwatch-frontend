import type { AlertLevel, DisasterEvent, TimeRange } from "@/entities/event";
import { cn } from "@/shared/lib";
import { LevelCard } from "./LevelCard";
import { SummaryCard } from "./SummaryCard";

interface Props {
  // The events the map shows.
  events: DisasterEvent[];
  // Events per level, whatever the level filter.
  levelCounts: Record<AlertLevel, number>;
  shownLevels: AlertLevel[];
  range: TimeRange;
  near: { count: number; radiusKm: number } | null;
  locating: boolean;
  onLocate: () => void;
  className?: string;
}

// The row of cards along the bottom of the map on a wide screen, laid out as
// the reference's desktop (docs/design/style-preview.html), fed with the
// disaster events the map shows.
export function MapDashboard({
  events,
  levelCounts,
  shownLevels,
  range,
  near,
  locating,
  onLocate,
  className,
}: Props) {
  return (
    <div className={cn("flex items-stretch gap-3.5", className)}>
      <SummaryCard events={events} range={range} />
      <LevelCard
        counts={levelCounts}
        shownLevels={shownLevels}
        near={near}
        locating={locating}
        onLocate={onLocate}
      />
    </div>
  );
}
