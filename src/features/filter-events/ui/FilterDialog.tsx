import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ALERT_LEVELS, type AlertLevel, EVENT_TYPES, type EventType } from "@/entities/event";
import { cn } from "@/shared/lib";
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle } from "@/shared/ui";
import { DEFAULT_PARAMS, type MapParams, RADII, type Radius } from "../model/params";

type DialogFilters = Pick<MapParams, "types" | "levels" | "radius">;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  params: MapParams;
  onChange: (patch: DialogFilters) => void;
}

const toggle = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

// Type, level and radius filters. Edits stay local until "Apply".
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
  // null (every type) is shown as every box ticked.
  const [types, setTypes] = useState<EventType[]>(params.types ?? [...EVENT_TYPES]);
  const [levels, setLevels] = useState<AlertLevel[]>(params.levels);
  const [radius, setRadius] = useState<Radius>(params.radius);

  const apply = () =>
    onApply({
      types: types.length === 0 || types.length === EVENT_TYPES.length ? null : types,
      levels: levels.length ? levels : DEFAULT_PARAMS.levels,
      radius,
    });

  return (
    <>
      <DialogTitle>{t("filter.title")}</DialogTitle>
      <DialogDescription className="sr-only">{t("filter.description")}</DialogDescription>

      <Fieldset legend={t("filter.types")}>
        {EVENT_TYPES.map((type) => (
          <Check
            key={type}
            label={t(`type.${type}`)}
            checked={types.includes(type)}
            onChange={() => setTypes(toggle(types, type))}
          />
        ))}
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
        <div className="col-span-2 flex gap-2">
          {RADII.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={radius === r}
              onClick={() => setRadius(r)}
              className={cn(
                "h-11 flex-1 rounded-full border text-sm font-medium",
                radius === r ? "border-foreground bg-foreground text-background" : "bg-card",
              )}
            >
              {r} km
            </button>
          ))}
        </div>
      </Fieldset>

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-11 flex-1"
          onClick={() =>
            onApply({
              types: DEFAULT_PARAMS.types,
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
