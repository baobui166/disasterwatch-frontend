import { useId, useRef, useState } from "react";
import { ChevronDown, List } from "lucide-react";
import { useTranslation } from "react-i18next";
import { type AlertLevel, type DisasterEvent, type LatLng, useEvent } from "@/entities/event";
import { ApiError } from "@/shared/api";
import { cn } from "@/shared/lib";
import { Button, Disclaimer } from "@/shared/ui";
import { EventDetail } from "./EventDetail";
import { EventList } from "./EventList";
import { MoreBelow } from "./MoreBelow";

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
  // What the level filter hides, so nothing is hidden without the person knowing.
  hidden?: { level: AlertLevel; count: number }[];
  onRetry: () => void;
  onSelect: (id: string) => void;
  onClose: () => void;
  onFocusChange: (focus: "near" | "all") => void;
}

// The title of the list: what it holds and how many.
function useListTitle({
  focus,
  hasPosition,
  radiusKm,
  nearCount,
  events,
}: Pick<Props, "focus" | "hasPosition" | "radiusKm" | "nearCount" | "events">): string {
  const { t } = useTranslation("map");
  return focus === "near" && hasPosition
    ? t("sheet.nearTitle", { radius: radiusKm, count: nearCount ?? 0 })
    : t("sheet.allTitle", { count: events.length });
}

// The panel over the map: the list, or one event's details. On a phone it is
// a bottom sheet (tap the handle to expand), on a wider screen a floating card
// on the left, both with the disclaimer (113/114/115) at their bottom: the map
// page has no footer. `popover` (the widest screen): only a small pill until
// tapped, or until an event is opened; the page then shows the disclaimer.
export function EventSheet(props: Props & { popover?: boolean; className?: string }) {
  const { popover = false, className, ...rest } = props;
  const { t } = useTranslation("map");
  const title = useListTitle(rest);
  const [expanded, setExpanded] = useState(false);
  const [open, setOpen] = useState(false);
  const panelId = useId();

  const scrollRef = useRef<HTMLDivElement>(null);
  const content = (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {/* Keyed by what it shows, so an opened event starts at its title, not
          at where the list was scrolled to. */}
      <div
        key={rest.selectedId ?? "list"}
        ref={scrollRef}
        className="relative min-h-0 flex-1 overflow-y-auto px-4 pb-2 md:pt-4"
      >
        {rest.selectedId ? (
          <Selected {...rest} selectedId={rest.selectedId} />
        ) : (
          <Listing {...rest} />
        )}
      </div>
      {!rest.selectedId && <MoreBelow scrollRef={scrollRef} watch={rest.events} />}
    </div>
  );

  if (popover) {
    const shown = open || rest.selectedId !== null;
    // Closing puts everything away, an opened event included.
    const hide = () => {
      if (rest.selectedId) rest.onClose();
      setOpen(false);
    };
    return (
      // The pill and its panel share one width, like a select and its list.
      // Placed by the page; it passes taps through except on the pill and panel.
      <div className={cn("pointer-events-none flex flex-col gap-3", className)}>
        <button
          type="button"
          onClick={() => (shown ? hide() : setOpen(true))}
          aria-expanded={shown}
          aria-controls={panelId}
          className="glass pointer-events-auto flex h-11 shrink-0 items-center gap-2 rounded-full pr-3 pl-4 text-[13px] font-semibold"
        >
          <List aria-hidden className="size-4 shrink-0" />
          <span className="min-w-0 flex-1 truncate text-left">{title}</span>
          <ChevronDown
            aria-hidden
            className={cn("size-4 shrink-0 transition-transform", shown && "rotate-180")}
          />
        </button>
        {shown && (
          <section
            id={panelId}
            aria-label={t("sheet.label")}
            onKeyDown={(e) => e.key === "Escape" && hide()}
            className="glass pointer-events-auto flex min-h-0 flex-col rounded-3xl bg-[var(--glass-solid)] pb-2"
          >
            {content}
          </section>
        )}
      </div>
    );
  }

  return (
    <section
      aria-label={t("sheet.label")}
      className={cn(
        "glass absolute inset-x-0 bottom-0 z-[1000] flex flex-col rounded-t-[28px] bg-[var(--glass-solid)] transition-[height] duration-200",
        expanded ? "h-[85dvh]" : "h-[42dvh]",
        "md:inset-x-auto md:bottom-4 md:left-4 md:h-auto md:max-h-[calc(100dvh-272px)] md:w-[400px] md:rounded-3xl",
      )}
    >
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        aria-label={expanded ? t("sheet.collapse") : t("sheet.expand")}
        aria-expanded={expanded}
        className="flex h-6 shrink-0 items-center justify-center md:hidden"
      >
        <span className="h-[5px] w-10 rounded-full bg-[#d3d6d0]" />
      </button>

      {content}

      <div className="shrink-0 px-4 pt-1 pb-3">
        <Disclaimer compact />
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
  hidden = [],
  onRetry,
  onSelect,
  onFocusChange,
}: Props) {
  const { t } = useTranslation("map");
  const near = focus === "near" && hasPosition;
  const title = useListTitle({ focus, hasPosition, radiusKm, nearCount, events });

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
    <div className="grid grid-cols-1 gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold tracking-tight">{title}</h2>
          {hidden.map(({ level, count }) => (
            <p key={level} className="text-xs text-muted-foreground">
              {t("legend.hidden", { count, level: t(`level.${level}`) })}
            </p>
          ))}
        </div>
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
