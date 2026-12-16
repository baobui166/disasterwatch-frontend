import { useState } from "react";
import { Lock, MapPin, Phone, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  type AdminRequestDetail,
  CATEGORY_ICON,
  isOpen,
  StatusBadge,
} from "@/entities/help-request";
import type { Team } from "@/entities/team";
import { BanUserDialog } from "@/features/ban-user";
import { cn, formatVnPhone } from "@/shared/lib";
import { Button } from "@/shared/ui";
import { LATE_MINUTES, stageStart, waitedMinutes } from "../lib/queue";
import { clock } from "../lib/time";

// What the admin reads before deciding: when it came and how long it has
// waited, what is needed and how urgent, who to call, where, who sent it and
// how their earlier requests went, open requests close by (maybe the same
// one twice), and the internal history with every admin's note.
export function RequestFacts({
  detail,
  teams,
  now,
  onClose,
  onOpen,
}: {
  detail: AdminRequestDetail;
  // For the name of the team that handled a closed request.
  teams: Team[];
  now: number;
  onClose: () => void;
  // Opens another request (from "nearby").
  onOpen: (id: string) => void;
}) {
  const { t, i18n } = useTranslation("admin");
  const { request, sender, nearby, actors } = detail;
  const [banning, setBanning] = useState(false);
  const open = isOpen(request);
  const waited = waitedMinutes(request, now);
  const Icon = CATEGORY_ICON[request.category];
  const lang = i18n.language;
  const closedTeam = request.teamId ? teams.find((x) => x.id === request.teamId) : undefined;
  const waitText =
    waited < 1
      ? t("detail.underMinute")
      : waited < 60
        ? t("detail.minutes", { count: waited })
        : t("detail.hours", { hours: Math.floor(waited / 60), minutes: waited % 60 });

  return (
    <>
      <div className="flex items-center gap-2 text-[13px] text-muted-foreground tabular-nums">
        {open ? (
          <span>
            {request.status === "pending"
              ? t("detail.sentWaiting", { time: clock(request.createdAt, lang, now) })
              : t("detail.verifiedAt", {
                  time: clock(stageStart(request), lang, now),
                  since: waitText,
                })}
            {request.status === "pending" && (
              <span className={cn(waited > LATE_MINUTES && "font-medium text-destructive")}>
                {" "}
                {waitText}
              </span>
            )}
          </span>
        ) : (
          <>
            <StatusBadge status={request.status} />
            <span>{t("detail.sent", { time: clock(request.createdAt, lang, now) })}</span>
          </>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label={t("detail.close")}
          className="ml-auto grid size-8 place-items-center rounded-full max-md:hidden outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
      {/* Pressed with no network: the person asked for help this much earlier. */}
      {request.queuedAt && (
        <p className="-mt-1 text-[13px] text-muted-foreground tabular-nums">
          {t("detail.queuedOffline", { time: clock(request.queuedAt, lang, now) })}
        </p>
      )}

      <div className="flex items-baseline gap-3">
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <Icon aria-hidden className="size-5 text-muted-foreground" />
          {t(`request:category.${request.category}`)}
        </h2>
        <span
          className={cn(
            "text-[13px] font-medium",
            request.urgency === "high" && "text-destructive",
            request.urgency === "medium" && "text-warning-foreground",
            request.urgency === "low" && "text-muted-foreground",
          )}
        >
          {t(`detail.urgencyLevel.${request.urgency}`)}
        </span>
      </div>

      <blockquote className="border-l-2 border-input py-0.5 pl-3 text-sm whitespace-pre-line">
        {request.description}
      </blockquote>

      <dl className="grid text-sm [&>div]:flex [&>div]:min-h-10 [&>div]:items-center [&>div]:justify-between [&>div]:gap-3 [&>div]:border-t [&>div]:border-border [&>div:last-child]:border-b [&_dt]:text-muted-foreground [&_dd]:min-w-0 [&_dd]:text-right [&_dd]:font-medium">
        <div>
          <dt>{t("detail.person")}</dt>
          <dd className="truncate">{request.contactName}</dd>
        </div>
        <div>
          <dt>{t("detail.phone")}</dt>
          <dd>
            <a
              href={`tel:${request.contactPhone}`}
              className="inline-flex items-center gap-2 text-primary tabular-nums hover:underline"
            >
              <Phone aria-hidden className="size-4" />
              {formatVnPhone(request.contactPhone)}
            </a>
          </dd>
        </div>
        <div>
          <dt>{t("detail.place")}</dt>
          <dd className="inline-flex items-center gap-1.5 tabular-nums">
            <MapPin aria-hidden className="size-4 text-muted-foreground" />
            {request.location.lat.toFixed(4)}, {request.location.lng.toFixed(4)}
          </dd>
        </div>
        <div>
          <dt>{t("detail.sender")}</dt>
          <dd className="flex items-center gap-3 py-2">
            {sender ? (
              <>
                <span className="grid min-w-0 flex-1">
                  <span className="truncate">
                    {sender.name}
                    {sender.name !== request.contactName && (
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        · {t("detail.forOther")}
                      </span>
                    )}
                  </span>
                  <span
                    className={cn(
                      "text-[13px] font-normal tabular-nums",
                      sender.isBanned || sender.counts.rejected > 0
                        ? "text-destructive"
                        : "text-muted-foreground",
                    )}
                  >
                    {sender.isBanned
                      ? t("detail.banned")
                      : t("detail.senderCounts", {
                          count: sender.counts.total,
                          rejected: sender.counts.rejected,
                        })}
                  </span>
                </span>
                {/* Admins are never blocked, so their requests show no button. */}
                {sender.role !== "admin" && (
                  <Button
                    variant="outline"
                    size="sm"
                    className={cn(
                      "shrink-0 rounded-lg",
                      !sender.isBanned && "text-destructive hover:text-destructive",
                    )}
                    onClick={() => setBanning(true)}
                  >
                    {t(sender.isBanned ? "users.unban" : "users.ban")}
                  </Button>
                )}
                {banning && (
                  <BanUserDialog key={sender.id} user={sender} open onOpenChange={setBanning} />
                )}
              </>
            ) : (
              <span className="font-normal text-muted-foreground">{t("detail.noSender")}</span>
            )}
          </dd>
        </div>
        {/* An open request shows its team in the decision below. */}
        {!open && closedTeam && (
          <div>
            <dt>{t("detail.team")}</dt>
            <dd className="truncate">{closedTeam.name}</dd>
          </div>
        )}
        {request.status === "rejected" && request.duplicateOf && (
          <div>
            <dt>{t("detail.duplicateOf")}</dt>
            <dd>
              <button
                type="button"
                onClick={() => onOpen(request.duplicateOf!)}
                className="rounded-md px-1 text-[13px] font-medium text-primary outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {t("detail.open")}
              </button>
            </dd>
          </div>
        )}
      </dl>

      {open && nearby.length > 0 && (
        <section className="grid gap-2">
          <h3 className="text-[13px] text-muted-foreground">{t("detail.nearby")}</h3>
          {nearby.map((other) => {
            const OtherIcon = CATEGORY_ICON[other.category];
            return (
              <div
                key={other.id}
                className="grid grid-cols-[18px_1fr_auto] items-center gap-3 rounded-xl bg-warning/60 px-3 py-2.5 text-sm"
              >
                <OtherIcon aria-hidden className="size-[18px] text-warning-foreground" />
                <span className="min-w-0">
                  <span className="block font-medium">
                    {t("detail.nearbyItem", {
                      category: t(`request:category.${other.category}`),
                      distance: Math.round(other.distanceM),
                    })}
                  </span>
                  <span className="block truncate text-[13px] text-muted-foreground tabular-nums">
                    {t("detail.nearbyMeta", {
                      name: other.contactName,
                      time: clock(other.createdAt, lang, now),
                    })}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onOpen(other.id)}
                  className="rounded-md px-1 text-[13px] font-medium text-primary outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {t("detail.open")}
                </button>
              </div>
            );
          })}
        </section>
      )}

      <section className="grid gap-2">
        <h3 className="text-[13px] text-muted-foreground">{t("detail.history")}</h3>
        <ol className="grid">
          {request.statusHistory.map((change, i) => (
            <li
              key={`${change.status}-${change.at}`}
              className={cn(
                "relative grid grid-cols-[20px_1fr] gap-3 text-sm",
                i < request.statusHistory.length - 1 &&
                  "pb-3.5 before:absolute before:top-6 before:bottom-1 before:left-[9px] before:w-0.5 before:rounded-full before:bg-border",
              )}
            >
              <span aria-hidden className="mt-0.5 grid size-5 place-items-center">
                <span
                  className={cn(
                    "size-2.5 rounded-full",
                    change.status === "rejected"
                      ? "bg-destructive"
                      : change.status === "pending"
                        ? "bg-input"
                        : "bg-primary",
                  )}
                />
              </span>
              <div className="grid min-w-0 gap-1">
                <p>
                  <span className="font-medium">{t(`request:status.${change.status}`)}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {" · "}
                    {actors[change.by] ?? t("detail.someone")} · {clock(change.at, lang, now)}
                  </span>
                </p>
                {change.reason && (
                  <p className="text-[13px] text-muted-foreground">
                    {t(`request:reason.${change.reason}`)}
                  </p>
                )}
                {change.note && (
                  <p className="flex gap-1.5 rounded-lg bg-muted px-2.5 py-1.5 text-[13px]">
                    <Lock aria-hidden className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                    <span className="whitespace-pre-line">{change.note}</span>
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
