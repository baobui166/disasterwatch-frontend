import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { mayHaveArrived, type OutboxItem, StageTrack, useOutbox } from "@/entities/help-request";
import { CancelQueued } from "@/features/cancel-help-request";
import { type SendResult, subscribeSendResults } from "@/features/send-help-request";
import { EMERGENCY_NUMBERS, ROUTES } from "@/shared/config";
import { errorMessage } from "@/shared/i18n";
import { cn } from "@/shared/lib";
import { buttonVariants } from "@/shared/ui";

// "If a life is in danger, don't wait: call 113, 114 or 115", the numbers one tap away.
export function CallNow({ text }: { text: string }) {
  const { t } = useTranslation();
  return (
    <p className="rounded-xl bg-muted px-3 py-2.5 text-sm">
      {text}{" "}
      {EMERGENCY_NUMBERS.map(({ number, label }, i) => (
        <span key={number}>
          {i > 0 && (i === EMERGENCY_NUMBERS.length - 1 ? ` ${t("or")} ` : ", ")}
          <a
            href={`tel:${number}`}
            aria-label={`${number} (${t(label)})`}
            className="font-semibold text-sos"
          >
            {number}
          </a>
        </span>
      ))}
    </p>
  );
}

const action = "h-12 w-full rounded-xl text-base font-medium";
const primary = cn(buttonVariants(), action);
const secondary = cn(buttonVariants({ variant: "outline" }), action);

// Following the request comes first; the map is the way out.
function Actions() {
  const { t } = useTranslation("request");
  return (
    <div className="grid gap-2">
      <Link to={ROUTES.myRequests} className={primary}>
        {t("toMine")}
      </Link>
      <Link to={ROUTES.home} className={secondary}>
        {t("toMap")}
      </Link>
    </div>
  );
}

export function Sent({ phone }: { phone: string }) {
  const { t } = useTranslation("request");
  return (
    <div className="grid gap-4 px-4 pt-2 pb-5" role="status">
      <StageTrack status="pending" labelled />
      <h2 className="text-xl font-semibold tracking-tight">{t("sent.title")}</h2>
      <p className="text-[15px] leading-relaxed text-muted-foreground">
        {t("sent.body", { phone })}
      </p>
      <CallNow text={t("sent.urgent")} />
      <Actions />
    </div>
  );
}

export function LimitReached({ limit }: { limit: number }) {
  const { t } = useTranslation("request");
  return (
    <div className="grid gap-4 px-4 pt-2 pb-5">
      <h2 className="text-xl font-semibold tracking-tight">{t("limit.title", { limit })}</h2>
      <p className="text-[15px] leading-relaxed text-muted-foreground">
        {t("limit.body", { limit })}
      </p>
      <CallNow text={t("limit.urgent")} />
      <Actions />
    </div>
  );
}

// Pressed Send without a network (or the network failed on the way): the
// request waits on this device, and this screen says so plainly, with the
// emergency numbers first. It follows the item: sent by the runner, it turns
// into the sent screen; cancelled, it says so.
export function Queued({ item, userId }: { item: OutboxItem; userId: string }) {
  const { t, i18n } = useTranslation("request");
  const now = useOutbox(userId).find((i) => i.clientRequestId === item.clientRequestId) ?? null;
  const [result, setResult] = useState<SendResult | null>(null);
  // Cancelled from this screen (an item that may have arrived stays until the
  // runner has cancelled it on the server).
  const [cancelled, setCancelled] = useState(false);

  useEffect(
    () =>
      subscribeSendResults((owner, sent, outcome) => {
        if (owner === userId && sent.clientRequestId === item.clientRequestId) setResult(outcome);
      }),
    [userId, item.clientRequestId],
  );

  if (result?.kind === "sent" && !cancelled) {
    return <Sent phone={result.request.contactPhone} />;
  }
  if (result?.kind === "limit") return <LimitReached limit={result.limit} />;

  const shown = now ?? item;
  const gone = now === null;
  const time = new Date(shown.queuedAt).toLocaleTimeString(i18n.language, {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (gone && cancelled) {
    return (
      <div className="grid gap-4 px-4 pt-2 pb-5" role="status">
        <h2 className="text-xl font-semibold tracking-tight">{t("queued.cancelled")}</h2>
        <Actions />
      </div>
    );
  }
  if (gone) {
    return (
      <div className="grid gap-4 px-4 pt-2 pb-5" role="status">
        {(result?.kind === "invalid" || result?.kind === "blocked") && (
          <p
            role="alert"
            className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {errorMessage(result.error)}
          </p>
        )}
        <p className="text-[15px] leading-relaxed text-muted-foreground">{t("queued.left")}</p>
        <Actions />
      </div>
    );
  }

  return (
    <div className="grid gap-4 px-4 pt-2 pb-5" role="status">
      <h2 className="text-xl font-semibold tracking-tight">{t("queued.title")}</h2>
      <p className="text-[15px] leading-relaxed text-muted-foreground">{t("queued.body")}</p>
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Clock aria-hidden className="size-4 shrink-0" />
        <span>
          {t(`category.${shown.body.category}`)} · {t(`urgency.${shown.body.urgency}`)} ·{" "}
          {t("queued.pressedAt", { time })}
        </span>
      </p>
      <CallNow text={t("queued.urgent")} />
      {mayHaveArrived(shown) && (
        <p className="text-sm text-muted-foreground">{t("queued.mayHaveArrived")}</p>
      )}
      {shown.cancelRequested ? (
        <p className="text-sm font-medium text-destructive">{t("queued.willCancel")}</p>
      ) : (
        <div className="grid gap-2">
          {!mayHaveArrived(shown) && (
            <Link to={`${ROUTES.newRequest}?edit=${shown.clientRequestId}`} className={secondary}>
              {t("queued.edit")}
            </Link>
          )}
          <CancelQueued item={shown} userId={userId} onCancelled={() => setCancelled(true)} />
        </div>
      )}
      <Link to={ROUTES.home} className={secondary}>
        {t("toMap")}
      </Link>
    </div>
  );
}
