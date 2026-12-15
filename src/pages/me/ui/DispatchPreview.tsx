import { Eye, Phone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { type HelpRequest, StatusBadge } from "@/entities/help-request";
import type { User } from "@/entities/user";
import { formatVnPhone } from "@/shared/lib";
import { StaticMap } from "@/widgets/disaster-map";
import { timeOfDay } from "../lib/time";
import { Panel } from "@/shared/ui";

// "How the rescue teams see you": the card a dispatcher has for each request,
// with the account's name and phone number as they are saved now. The
// person's latest request gives the rest (what, how urgent, where, when);
// without one, the card says what will go there. Nothing is shown that the
// dispatchers do not already see.
export function DispatchPreview({ user, latest }: { user: User; latest?: HelpRequest }) {
  const { t, i18n } = useTranslation();
  const { t: tr } = useTranslation("request");
  const lang = i18n.language;
  const coords = latest && `${latest.location.lat.toFixed(4)}, ${latest.location.lng.toFixed(4)}`;

  return (
    <Panel id="preview" title={t("me.preview.title")} bodyClassName="grid gap-3">
      <div className="grid overflow-hidden rounded-[12px] border border-foreground/8 bg-card shadow-[0_8px_24px_rgb(15_16_21/0.06)] md:grid-cols-[240px_1fr] xl:grid-cols-1">
        <div className="relative h-[148px] bg-muted md:h-auto md:min-h-[168px] xl:h-[168px] xl:min-h-0">
          {latest && (
            <StaticMap
              location={latest.location}
              label={tr("mine.place", { coords })}
              className="absolute inset-0"
            />
          )}
          <span className="absolute bottom-2 left-2 z-[500] flex h-6 items-center rounded-[6px] bg-card/95 px-2 text-xs font-medium">
            {latest ? (
              <span className="font-mono tabular-nums">{coords}</span>
            ) : (
              t("me.preview.place")
            )}
          </span>
        </div>
        <div className="grid content-start gap-2 px-4 pt-3 pb-4">
          <div className="flex items-center gap-2">
            <StatusBadge status={latest?.status ?? "pending"} className="rounded-[6px]" />
            {latest && (
              <span className="ml-auto font-mono text-xs text-muted-foreground tabular-nums">
                {timeOfDay(latest.createdAt)}
              </span>
            )}
          </div>
          <div className="text-[15px] font-semibold">
            {latest
              ? t("me.preview.what", {
                  category: tr(`category.${latest.category}`),
                  urgency: tr(`urgency.${latest.urgency}`).toLocaleLowerCase(lang),
                })
              : t("me.preview.sample")}
          </div>
          <div className="flex items-center gap-3 border-t border-foreground/8 pt-2">
            <div className="grid min-w-0 flex-1">
              <span className="truncate text-sm font-medium">{user.name}</span>
              <span className="font-mono text-[15px] tabular-nums">
                {formatVnPhone(user.phone)}
              </span>
            </div>
            <span
              aria-hidden
              className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"
            >
              <Phone className="size-4" strokeWidth={1.5} />
            </span>
          </div>
        </div>
      </div>
      <p className="flex gap-2 text-[13px] text-muted-foreground">
        <Eye aria-hidden strokeWidth={1.5} className="mt-0.5 size-4 shrink-0" />
        <span>{t("me.preview.caption")}</span>
      </p>
    </Panel>
  );
}
