import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib";

// The alert scale as one bar, low to high (docs/design/style-preview.html).
// What the level filter hides is said in the event sheet, next to the count.
export function MapLegend({ className }: { className?: string }) {
  const { t } = useTranslation("map");
  return (
    <div className={cn("glass rounded-2xl px-3 py-2.5 text-[11px]", className)}>
      <p className="font-semibold">{t("legend.title")}</p>
      <div
        aria-hidden
        className="mt-1.5 mb-1 h-1.5 w-[150px] rounded-full bg-linear-to-r from-alert-green via-[#f5bf1d] to-alert-red"
      />
      <p className="flex justify-between text-muted-foreground">
        <span>{t("legend.low")}</span>
        <span>{t("legend.high")}</span>
      </p>
    </div>
  );
}
