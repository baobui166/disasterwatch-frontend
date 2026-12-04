import { useState } from "react";
import { ChevronDown, ChevronRight, LayoutGrid, SlidersHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EVENT_TYPE_ICON, type EventType } from "@/entities/event";
import { cn } from "@/shared/lib";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui";
import { activeFilterCount, type MapParams, RANGES, toggleType } from "../model/params";
import { Segments } from "./Segments";

interface Props {
  params: MapParams;
  onChange: (patch: Partial<MapParams>) => void;
  // Opens the full filter dialog (levels, radius).
  onMore: () => void;
  types: readonly EventType[];
  className?: string;
}

const chip =
  "flex h-11 items-center justify-center gap-1.5 rounded-[14px] border text-[13px] font-medium";
const chipOn = "border-foreground bg-foreground text-background";

// The filters on a phone or tablet (docs/design/filter-bar-mobile.html, D):
// one glass button that says what is shown ("7 ngày · Tất cả loại"), and a
// panel under it with the time range and the disaster types. Choices there
// apply at once, so the map behind updates while the panel is open.
export function FilterSummary({ params, onChange, onMore, types, className }: Props) {
  const { t } = useTranslation("map");
  const [open, setOpen] = useState(false);
  const count = activeFilterCount(params);
  const range = t(`range.${params.range}`);
  const shown =
    params.types === null
      ? t("filter.allTypes")
      : params.types.length === 1
        ? t(`type.${params.types[0]}`)
        : t("filter.typeCount", { count: params.types.length });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        // The name keeps the visible text for voice control.
        aria-label={`${count ? t("filter.buttonCount", { count }) : t("filter.button")} · ${range} · ${shown}`}
        className={cn(
          "glass group flex h-10 max-w-[calc(100vw-24px)] items-center gap-2 rounded-full pr-1.5 pl-3.5 text-[13px] font-semibold",
          className,
        )}
      >
        <SlidersHorizontal aria-hidden className="size-4 shrink-0" />
        {range}
        <span aria-hidden className="font-normal text-muted-foreground/60">
          ·
        </span>
        <span className="truncate font-medium text-muted-foreground">{shown}</span>
        {count > 0 && (
          <span className="grid size-5 shrink-0 place-items-center rounded-full bg-foreground text-[11px] text-background">
            {count}
          </span>
        )}
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted">
          <ChevronDown
            aria-hidden
            className="size-4 transition-transform group-data-[state=open]:rotate-180"
          />
        </span>
      </PopoverTrigger>

      <PopoverContent
        aria-label={t("filter.title")}
        className="glass grid w-[min(380px,calc(100vw-24px))] gap-3 rounded-3xl p-4"
      >
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-xs font-semibold text-muted-foreground">
            {t("filter.range")}
          </legend>
          <Segments
            options={RANGES}
            value={params.range}
            label={(r) => t(`range.${r}`)}
            onChange={(r) => onChange({ range: r })}
          />
        </fieldset>

        <fieldset className="grid grid-cols-3 gap-1.5">
          <legend className="mb-2 text-xs font-semibold text-muted-foreground">
            {t("filter.types")}
          </legend>
          <button
            type="button"
            aria-pressed={params.types === null}
            onClick={() => onChange({ types: null })}
            className={cn(chip, "col-span-3", params.types === null ? chipOn : "bg-card")}
          >
            <LayoutGrid aria-hidden className="size-4" />
            {t("filter.allTypes")}
          </button>
          {types.map((type) => {
            const Icon = EVENT_TYPE_ICON[type];
            const active = params.types?.includes(type) ?? false;
            return (
              <button
                key={type}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ types: toggleType(params.types, type) })}
                className={cn(chip, active ? chipOn : "bg-card")}
              >
                <Icon aria-hidden className="size-4 shrink-0" />
                <span className="truncate">{t(`type.${type}`)}</span>
              </button>
            );
          })}
        </fieldset>

        <button
          type="button"
          onClick={() => {
            setOpen(false);
            onMore();
          }}
          className="-mx-2 flex min-h-11 items-center gap-2 rounded-xl px-2 text-left text-sm font-semibold text-primary hover:bg-muted"
        >
          <span className="flex-1">{t("filter.more")}</span>
          {count > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-foreground text-[11px] text-background">
              {count}
            </span>
          )}
          <ChevronRight aria-hidden className="size-4" />
        </button>
      </PopoverContent>
    </Popover>
  );
}
