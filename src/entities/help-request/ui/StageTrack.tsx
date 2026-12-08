import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib";
import { STAGES, stagesReached, type RequestStatus } from "../model/types";

// The three stages of a request as a bar of three, filled as far as it has
// gone. `labelled` names each stage under its part of the bar.
export function StageTrack({
  status,
  labelled = false,
  className,
}: {
  status: RequestStatus;
  labelled?: boolean;
  className?: string;
}) {
  const { t } = useTranslation("request");
  const reached = stagesReached(status);
  return (
    <ol
      className={cn("grid grid-cols-3 gap-1", className)}
      aria-label={t("stage.label", { reached, total: STAGES.length })}
    >
      {STAGES.map((stage, i) => {
        const done = i < reached;
        return (
          <li key={stage} className="grid gap-2">
            <span className={cn("h-1 rounded-full", done ? "bg-primary" : "bg-muted")} />
            {labelled ? (
              <span
                className={cn(
                  "flex items-center gap-1 text-xs",
                  done ? "font-medium text-primary" : "text-muted-foreground",
                )}
              >
                {done && <Check aria-hidden className="size-3.5" strokeWidth={2.5} />}
                {t(`stage.${stage}`)}
              </span>
            ) : (
              <span className="sr-only">{t(`stage.${stage}`)}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
