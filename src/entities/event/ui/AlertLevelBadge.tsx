import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib";
import type { AlertLevel } from "../model/types";

// Light tint, dark text: readable on white and on the glass panels.
const STYLE: Record<AlertLevel, string> = {
  red: "bg-[#fde4dc] text-[#a3311a]",
  orange: "bg-[#fdebd0] text-[#8a4b00]",
  green: "bg-[#e3f3da] text-[#2f6b16]",
  unknown: "bg-muted text-muted-foreground",
};

export function AlertLevelBadge({ level, className }: { level: AlertLevel; className?: string }) {
  const { t } = useTranslation("map");
  return (
    <span
      className={cn(
        "inline-flex shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold",
        STYLE[level],
        className,
      )}
    >
      {t(`level.${level}`)}
    </span>
  );
}
