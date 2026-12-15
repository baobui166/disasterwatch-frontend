import { Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { type HelpRequest, isOpen, STAGES, stagesReached } from "@/entities/help-request";
import { cn } from "@/shared/lib";
import { stampWhen } from "../lib/when";

type Item =
  | {
      kind: "done";
      status: HelpRequest["status"];
      reason: string | null;
      at: string;
      last: boolean;
    }
  | { kind: "todo"; status: HelpRequest["status"] };

// Every change of status, oldest first, a refusal with its reason; while the
// request is open, the stages still to come follow, greyed out. The
// coordinators' notes are theirs alone and never come here.
export function Timeline({ request }: { request: HelpRequest }) {
  const { t, i18n } = useTranslation("request");
  const words = { today: t("mine.today"), yesterday: t("mine.yesterday") };

  const history = request.statusHistory;
  const items: Item[] = history.map((change, i) => ({
    kind: "done",
    ...change,
    last: i === history.length - 1,
  }));
  if (isOpen(request)) {
    for (const status of STAGES.slice(stagesReached(request.status))) {
      items.push({ kind: "todo", status });
    }
  }

  return (
    <ol className="grid">
      {items.map((item, i) => {
        const stopped = item.status === "rejected" || item.status === "cancelled";
        return (
          <li
            key={`${item.status}-${i}`}
            className={cn(
              "relative grid grid-cols-[20px_1fr] gap-3",
              i < items.length - 1 &&
                "pb-4 before:absolute before:top-6 before:bottom-1 before:left-[9px] before:w-0.5 before:rounded-full before:bg-border",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "grid size-5 place-items-center rounded-full",
                item.kind === "todo" && "border-2 border-input bg-card",
                item.kind === "done" && !item.last && "bg-primary/12 text-primary",
                item.kind === "done" &&
                  item.last &&
                  !stopped &&
                  "bg-primary text-primary-foreground",
                item.kind === "done" &&
                  item.last &&
                  item.status === "rejected" &&
                  "bg-destructive/10 text-destructive",
                item.kind === "done" &&
                  item.last &&
                  item.status === "cancelled" &&
                  "bg-muted text-muted-foreground",
              )}
            >
              {item.kind === "done" &&
                (stopped ? (
                  <X className="size-3" strokeWidth={2.5} />
                ) : (
                  <Check className="size-3" strokeWidth={2.5} />
                ))}
            </span>
            <div className="min-w-0">
              <p
                className={cn(
                  "text-sm",
                  item.kind === "todo" ? "font-medium text-muted-foreground" : "font-semibold",
                )}
              >
                {t(`history.${item.status}`)}
                {item.kind === "todo" && <span className="sr-only">, {t("mine.notYet")}</span>}
              </p>
              {item.kind === "done" && (
                <>
                  <p className="text-[13px] text-muted-foreground tabular-nums">
                    {stampWhen(item.at, i18n.language, words)}
                  </p>
                  {item.reason && <p className="mt-1 text-sm">{t(`reason.${item.reason}`)}</p>}
                </>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
