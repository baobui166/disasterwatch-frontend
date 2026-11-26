import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ALERT_LEVELS, type AlertLevel, type TimeRange } from "@/entities/event";
import { cn } from "@/shared/lib";
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle } from "@/shared/ui";
import { DEFAULT_PARAMS, type MapParams, RADII, type Radius, RANGES } from "../model/params";

type DialogFilters = Pick<MapParams, "range" | "levels" | "radius">;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  params: MapParams;
  onChange: (patch: DialogFilters) => void;
}

const toggle = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

// Time range, level and radius filters (the types are pills on the bar).
// Edits stay local until "Apply".
export function FilterDialog({ open, onOpenChange, params, onChange }: Props) {
  const { t } = useTranslation("map");
  if (!open) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t("filter.close")}>
        <FilterForm
          params={params}
          onApply={(filters) => {
            onChange(filters);
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

function FilterForm({
  params,
  onApply,
}: {
  params: MapParams;
  onApply: (filters: DialogFilters) => void;
}) {
  const { t } = useTranslation("map");
  const [range, setRange] = useState<TimeRange>(params.range);
  const [levels, setLevels] = useState<AlertLevel[]>(params.levels);
  const [radius, setRadius] = useState<Radius>(params.radius);

  const apply = () =>
    onApply({
      range,
      levels: levels.length ? levels : DEFAULT_PARAMS.levels,
      radius,
    });

  return (
    <>
      <DialogTitle>{t("filter.title")}</DialogTitle>
      <DialogDescription className="sr-only">{t("filter.description")}</DialogDescription>

      <Fieldset legend={t("filter.range")}>
        <Segments
          options={RANGES}
          value={range}
          label={(r) => t(`range.${r}`)}
          onChange={setRange}
        />
      </Fieldset>

      <Fieldset legend={t("filter.levels")}>
        {ALERT_LEVELS.map((level) => (
          <Check
            key={level}
            label={t(`level.${level}`)}
            checked={levels.includes(level)}
            onChange={() => setLevels(toggle(levels, level))}
          />
        ))}
      </Fieldset>

      <Fieldset legend={t("filter.radius")}>
        <Segments options={RADII} value={radius} label={(r) => `${r} km`} onChange={setRadius} />
      </Fieldset>

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-11 flex-1"
          onClick={() =>
            onApply({
              range: DEFAULT_PARAMS.range,
              levels: DEFAULT_PARAMS.levels,
              radius: DEFAULT_PARAMS.radius,
            })
          }
        >
          {t("filter.reset")}
        </Button>
        <Button type="button" className="h-11 flex-1" onClick={apply}>
          {t("filter.apply")}
        </Button>
      </div>
    </>
  );
}

// One choice out of a few, as a row of pills.
function Segments<T extends string | number>({
  options,
  value,
  label,
  onChange,
}: {
  options: readonly T[];
  value: T;
  label: (option: T) => string;
  onChange: (option: T) => void;
}) {
  return (
    <div className="col-span-2 flex gap-2">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={cn(
            "h-11 flex-1 rounded-full border text-sm font-medium",
            value === option ? "border-foreground bg-foreground text-background" : "bg-card",
          )}
        >
          {label(option)}
        </button>
      ))}
    </div>
  );
}

function Fieldset({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid grid-cols-2 gap-1">
      <legend className="mb-1 text-sm font-semibold">{legend}</legend>
      {children}
    </fieldset>
  );
}

function Check({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex min-h-11 items-center gap-2 text-sm">
      <input
        type="checkbox"
        className="size-5 accent-primary"
        checked={checked}
        onChange={onChange}
      />
      {label}
    </label>
  );
}
