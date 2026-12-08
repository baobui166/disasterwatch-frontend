import { useTranslation } from "react-i18next";
import { type HelpRequest, isOpen, StatusBadge } from "@/entities/help-request";
import { CancelRequest } from "@/features/cancel-help-request";
import { cn, formatVnPhone } from "@/shared/lib";
import { MiniMap } from "./MiniMap";
import { Timeline } from "./Timeline";

// One request in full: who needs help and how to reach them, what they said,
// where they are, every change of status so far, and the way to cancel it
// while it is still open.
export function RequestDetail({
  request,
  onCancelled,
}: {
  request: HelpRequest;
  onCancelled: (request: HelpRequest) => void;
}) {
  const { t } = useTranslation("request");
  const category = t(`category.${request.category}`);
  const { lat, lng } = request.location;

  return (
    <article className="grid gap-4" aria-labelledby="request-title">
      <header className="flex items-center gap-3">
        <h2 id="request-title" className="flex-1 text-xl font-semibold tracking-tight">
          {category}
        </h2>
        <StatusBadge status={request.status} />
      </header>

      <dl className="grid text-sm">
        <Fact label={t("mine.person")}>{request.contactName}</Fact>
        <Fact label={t("mine.phone")}>
          <a href={`tel:${request.contactPhone}`} className="hover:underline">
            {formatVnPhone(request.contactPhone)}
          </a>
        </Fact>
        <Fact label={t("mine.urgency")} className={request.urgency === "high" ? "text-destructive" : undefined}>
          {t(`urgency.${request.urgency}`)}
        </Fact>
      </dl>

      <p className="border-l-2 border-input py-0.5 pl-3 text-sm whitespace-pre-line">
        {request.description}
      </p>

      <MiniMap
        location={request.location}
        label={t("mine.place", { coords: `${lat.toFixed(4)}, ${lng.toFixed(4)}` })}
      />

      <h3 className="pt-1 text-[13px] text-muted-foreground">{t("mine.progress")}</h3>
      <Timeline request={request} />

      {isOpen(request) && (
        <div className="pt-2">
          <CancelRequest request={request} onCancelled={onCancelled} />
        </div>
      )}
    </article>
  );
}

function Fact({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex justify-between gap-3 border-t border-border py-2.5 last:border-b">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("text-right font-medium tabular-nums", className)}>{children}</dd>
    </div>
  );
}
