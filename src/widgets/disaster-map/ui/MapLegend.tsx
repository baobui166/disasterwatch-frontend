import { useTranslation } from "react-i18next";
import type { AlertLevel } from "@/entities/event";
import { cn } from "@/shared/lib";

interface Props {
  // What the level filter hides, so nothing is hidden without the person knowing.
  hidden: { level: AlertLevel; count: number }[];
  className?: string;
}

const SCALE = [
  { level: "green", swatch: "bg-alert-green" },
  { level: "orange", swatch: "bg-alert-orange" },
  { level: "red", swatch: "bg-alert-red" },
] as const;

export function MapLegend({ hidden, className }: Props) {
  const { t } = useTranslation("map");
  return (
    <div className={cn("glass max-w-44 rounded-2xl px-3 py-2 text-xs", className)}>
      <p className="font-semibold">{t("legend.title")}</p>
      <ul className="mt-1 grid gap-0.5">
        {SCALE.map(({ level, swatch }) => (
          <li key={level} className="flex items-center gap-1.5">
            <span aria-hidden className={cn("size-2.5 rounded-full", swatch)} />
            {t(`level.${level}`)}
          </li>
        ))}
      </ul>
      {hidden.map(({ level, count }) => (
        <p key={level} className="mt-1 font-medium text-warning-foreground">
          {t("legend.hidden", { count, level: t(`level.${level}`) })}
        </p>
      ))}
    </div>
  );
}
