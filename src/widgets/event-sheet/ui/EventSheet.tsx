import { useState } from "react";
import { useTranslation } from "react-i18next";
import { type DisasterEvent, type LatLng, useEvent } from "@/entities/event";
import { ApiError } from "@/shared/api";
import { cn } from "@/shared/lib";
import { Button, Disclaimer } from "@/shared/ui";
import { EventDetail } from "./EventDetail";
import { EventList } from "./EventList";

interface Props {
  // What to list: the events near the person when focused on them, else the
  // whole filtered region. Already filtered and sorted.
  events: DisasterEvent[];
  // Every event in memory, to open one tapped on the map without the network
  // (it may be outside the listed ones, e.g. beyond the radius).
  lookup?: DisasterEvent[];
  nearCount: number | null;
  totalCount: number;
  radiusKm: number;
  focus: "near" | "all";
  hasPosition: boolean;
  position: LatLng | null;
  selectedId: string | null;
  isLoading: boolean;
  isError: boolean;
  // The server cut the list (it sends at most 500).
  truncated?: boolean;
  onRetry: () => void;
  onSelect: (id: string) => void;
  onClose: () => void;
  onFocusChange: (focus: "near" | "all") => void;
}

// The panel over the map: the list, or one event's details. On a phone it is
// a bottom sheet (tap the handle to expand); on a wide screen a floating card
// on the left. The disclaimer with 113/114/115 sits at its bottom in every
// state: the map page has no footer.
export function EventSheet(props: Props) {
  const { t } = useTranslation("map");
  const [expanded, setExpanded] = useState(false);

  return (
    <section
      aria-label={t("sheet.label")}
      className={cn(
        "glass absolute inset-x-0 bottom-0 z-[1000] flex flex-col rounded-t-[28px] bg-[var(--glass-solid)] transition-[height] duration-200",
        expanded ? "h-[85dvh]" : "h-[42dvh]",
        "md:inset-x-auto md:bottom-4 md:left-4 md:h-auto md:max-h-[70dvh] md:w-[400px] md:rounded-3xl",
      )}
    >
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        aria-label={expanded ? t("sheet.collapse") : t("sheet.expand")}
        aria-expanded={expanded}
        className="flex h-6 shrink-0 items-center justify-center md:hidden"
      >
        <span className="h-1.5 w-10 rounded-full bg-border" />
      </button>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3 md:pt-4">
        {props.selectedId ? (
          <Selected {...props} selectedId={props.selectedId} />
        ) : (
          <Listing {...props} />
        )}
      </div>

      <div className="shrink-0 border-t px-4 pt-2 pb-3">
        <Disclaimer compact={!expanded} />
      </div>
    </section>
  );
}

function Selected({
  events,
  lookup,
  selectedId,
  position,
  onClose,
}: Props & { selectedId: string }) {
  const { t } = useTranslation("map");
  const known = events.find((e) => e.id === selectedId) ?? lookup?.find((e) => e.id === selectedId);
  const fetched = useEvent(selectedId, !known);
  const event = known ?? fetched.data?.event;

  if (event) return <EventDetail event={event} position={position} onClose={onClose} />;
  if (fetched.isError) {
    const notFound = fetched.error instanceof ApiError && fetched.error.status === 404;
    return (
      <div className="grid grid-cols-1 gap-3 py-2">
        <p className="text-sm">{notFound ? t("sheet.notFound") : t("sheet.loadError")}</p>
        <Button variant="outline" className="h-11" onClick={onClose}>
          {t("sheet.back")}
        </Button>
      </div>
    );
  }
  return <p className="py-2 text-sm text-muted-foreground">{t("sheet.loading")}</p>;
}

function Listing({
  events,
  nearCount,
  totalCount,
  radiusKm,
  focus,
  hasPosition,
  position,
  isLoading,
  isError,
  truncated,
  onRetry,
  onSelect,
  onFocusChange,
}: Props) {
  const { t } = useTranslation("map");
  const near = focus === "near" && hasPosition;

  const title = near
    ? t("sheet.nearTitle", { radius: radiusKm, count: nearCount ?? 0 })
    : t("sheet.allTitle", { count: events.length });

  let body: React.ReactNode;
  if (events.length > 0) {
    body = <EventList events={events} position={position} onSelect={onSelect} />;
  } else if (isError) {
    body = (
      <div className="grid grid-cols-1 gap-2 py-2">
        <p className="text-sm">{t("sheet.loadError")}</p>
        <Button variant="outline" className="h-11" onClick={onRetry}>
          {t("sheet.retry")}
        </Button>
      </div>
    );
  } else if (isLoading) {
    body = <p className="py-2 text-sm text-muted-foreground">{t("sheet.loading")}</p>;
  } else if (near) {
    body = (
      <div className="grid grid-cols-1 gap-2 py-2">
        <p className="text-sm">{t("sheet.nothingNear", { radius: radiusKm })}</p>
        {totalCount > 0 && (
          <Button variant="outline" className="h-11" onClick={() => onFocusChange("all")}>
            {t("sheet.showAllCount", { count: totalCount })}
          </Button>
        )}
      </div>
    );
  } else {
    body = <p className="py-2 text-sm">{t("sheet.empty")}</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{title}</h2>
        {hasPosition && events.length > 0 && (
          <button
            type="button"
            onClick={() => onFocusChange(near ? "all" : "near")}
            className="h-9 shrink-0 rounded-full px-3 text-sm font-medium text-primary hover:bg-muted"
          >
            {near ? t("sheet.showAll") : t("sheet.showNear")}
          </button>
        )}
      </div>
      {/* Old data still shown after a failed refresh: never let it pass for fresh. */}
      {isError && events.length > 0 && (
        <div className="flex items-center gap-2 rounded-2xl bg-warning px-3 py-2 text-sm text-warning-foreground">
          <p className="flex-1">{t("sheet.staleError")}</p>
          <Button variant="outline" className="h-11 shrink-0" onClick={onRetry}>
            {t("sheet.retry")}
          </Button>
        </div>
      )}
      {truncated && (
        <p className="rounded-2xl bg-warning px-3 py-2 text-sm text-warning-foreground">
          {t("sheet.truncated")}
        </p>
      )}
      {body}
    </div>
  );
}
