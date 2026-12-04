import { type CSSProperties, type RefObject, useEffect, useRef, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { EventType } from "@/entities/event";
import { cn } from "@/shared/lib";
import { activeFilterCount, type MapParams, toggleType } from "../model/params";
import { FilterDialog } from "./FilterDialog";
import { FilterSummary } from "./FilterSummary";

interface Props {
  params: MapParams;
  onChange: (patch: Partial<MapParams>) => void;
  // A phone or tablet: one summary button and a panel, instead of the row.
  compact?: boolean;
  className?: string;
}

// The kinds that hit Viet Nam most come first, as in the reference.
const PILL_TYPES: readonly EventType[] = [
  "cyclone",
  "flood",
  "earthquake",
  "wildfire",
  "volcano",
  "drought",
];

const pill = "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium";
const on = "bg-foreground text-background";
const off = "text-[#3b3f3a] hover:bg-white/70";

// Whether a row that scrolls sideways has more to show before and after what
// is in view (no scrollbar shows it, see index.css).
function useScrollEdges(ref: RefObject<HTMLElement | null>) {
  const [edges, setEdges] = useState({ before: false, after: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      const before = el.scrollLeft > 2;
      const after = el.scrollLeft < max - 2;
      setEdges((e) => (e.before === before && e.after === after ? e : { before, after }));
    };
    // After layout, and again whenever the row scrolls or changes size.
    const frame = requestAnimationFrame(update);
    el.addEventListener("scroll", update, { passive: true });
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    resize?.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", update);
      resize?.disconnect();
    };
  }, [ref]);

  return edges;
}

// Fades the side of the row that still has pills to scroll to, should they not
// fit (docs/design/scroll-hints.html).
const fade = ({ before, after }: { before: boolean; after: boolean }): CSSProperties => {
  if (!before && !after) return {};
  const mask = `linear-gradient(to right, transparent 0, #000 ${before ? 32 : 0}px, #000 calc(100% - ${after ? 48 : 0}px), transparent 100%)`;
  return { maskImage: mask, WebkitMaskImage: mask };
};

// The disaster filters. On a wide screen the pill row of the reference's
// desktop menu (docs/design/style-preview.html): the time range, which opens
// the other filters, then the disaster types, in one glass group. On a phone
// or tablet, `compact`: a summary button whose panel holds the same choices.
export function FilterBar({ compact = false, ...props }: Props) {
  const [open, setOpen] = useState(false);
  const dialog = (
    <FilterDialog
      open={open}
      onOpenChange={setOpen}
      params={props.params}
      onChange={props.onChange}
    />
  );
  return (
    <>
      {compact ? (
        <FilterSummary {...props} types={PILL_TYPES} onMore={() => setOpen(true)} />
      ) : (
        <PillRow {...props} onMore={() => setOpen(true)} />
      )}
      {dialog}
    </>
  );
}

function PillRow({
  params,
  onChange,
  onMore,
  className,
}: Omit<Props, "compact"> & { onMore: () => void }) {
  const { t } = useTranslation("map");
  const count = activeFilterCount(params);
  const range = t(`range.${params.range}`);
  const rowRef = useRef<HTMLDivElement>(null);
  const edges = useScrollEdges(rowRef);

  return (
    <div
      ref={rowRef}
      data-more-before={edges.before || undefined}
      data-more-after={edges.after || undefined}
      style={fade(edges)}
      className={cn("glass flex gap-0.5 overflow-x-auto rounded-full p-1", className)}
    >
      <button
        type="button"
        onClick={onMore}
        // The name keeps the visible text (the range) for voice control.
        aria-label={`${count ? t("filter.buttonCount", { count }) : t("filter.button")} · ${range}`}
        className={cn(pill, off)}
      >
        <SlidersHorizontal aria-hidden className="size-4" />
        {range}
        {count > 0 && (
          <span className="grid size-5 place-items-center rounded-full bg-foreground text-[11px] text-background">
            {count}
          </span>
        )}
      </button>
      <button
        type="button"
        aria-pressed={params.types === null}
        onClick={() => onChange({ types: null })}
        className={cn(pill, params.types === null ? on : off)}
      >
        {t("filter.all")}
      </button>
      {PILL_TYPES.map((type) => {
        const active = params.types?.includes(type) ?? false;
        return (
          <button
            key={type}
            type="button"
            aria-pressed={active}
            onClick={() => onChange({ types: toggleType(params.types, type) })}
            className={cn(pill, active ? on : off)}
          >
            {t(`type.${type}`)}
          </button>
        );
      })}
    </div>
  );
}
