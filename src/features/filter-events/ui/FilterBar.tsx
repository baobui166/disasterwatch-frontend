import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib";
import { activeFilterCount, type MapParams, RANGES } from "../model/params";
import { FilterDialog } from "./FilterDialog";

interface Props {
  params: MapParams;
  onChange: (patch: Partial<MapParams>) => void;
}

const pill = "flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium";

// The pill row under the top bar: the time range, then the filter dialog.
// Scrolls sideways on a narrow phone.
export function FilterBar({ params, onChange }: Props) {
  const { t } = useTranslation("map");
  const [open, setOpen] = useState(false);
  const count = activeFilterCount(params);

  return (
    <div className="flex gap-2 overflow-x-auto px-3 [scrollbar-width:none]">
      {RANGES.map((range) => (
        <button
          key={range}
          type="button"
          aria-pressed={params.range === range}
          onClick={() => onChange({ range })}
          className={cn(pill, params.range === range ? "bg-foreground text-background" : "glass")}
        >
          {t(`range.${range}`)}
        </button>
      ))}
      <button type="button" onClick={() => setOpen(true)} className={cn(pill, "glass")}>
        <SlidersHorizontal aria-hidden className="size-4" />
        {count ? t("filter.buttonCount", { count }) : t("filter.button")}
      </button>
      <FilterDialog open={open} onOpenChange={setOpen} params={params} onChange={onChange} />
    </div>
  );
}
