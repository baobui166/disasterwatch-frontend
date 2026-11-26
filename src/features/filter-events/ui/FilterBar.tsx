import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EVENT_TYPES, type EventType } from "@/entities/event";
import { cn } from "@/shared/lib";
import { activeFilterCount, type MapParams } from "../model/params";
import { FilterDialog } from "./FilterDialog";

interface Props {
  params: MapParams;
  onChange: (patch: Partial<MapParams>) => void;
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
// Each pill is glass on its own on a phone; on a wide screen they sit in one
// glass group, like the reference's desktop menu.
const off = "max-xl:glass xl:text-[#3b3f3a] xl:hover:bg-white/70";

// Tapping a type pill adds it to, or takes it off, the shown types. None or all
// of them left means every type ("All").
const toggleType = (types: EventType[] | null, type: EventType): EventType[] | null => {
  const next = types?.includes(type) ? types.filter((t) => t !== type) : [...(types ?? []), type];
  return next.length === 0 || next.length === EVENT_TYPES.length ? null : next;
};

// The pill row (docs/design/style-preview.html): the time range, which opens
// the other filters, then the disaster types. Under the top bar on a phone,
// where it scrolls sideways; one glass group on a wide screen.
export function FilterBar({ params, onChange, className }: Props) {
  const { t } = useTranslation("map");
  const [open, setOpen] = useState(false);
  const count = activeFilterCount(params);
  const range = t(`range.${params.range}`);

  return (
    <div
      className={cn(
        "flex gap-1.5 overflow-x-auto px-3 [scrollbar-width:none] xl:glass xl:gap-0.5 xl:rounded-full xl:p-1 xl:px-1",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => setOpen(true)}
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
      <FilterDialog open={open} onOpenChange={setOpen} params={params} onChange={onChange} />
    </div>
  );
}
