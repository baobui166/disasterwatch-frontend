import { ExternalLink, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  AlertLevelBadge,
  type DisasterEvent,
  distanceKm,
  EVENT_TYPE_ICON,
  formatSeverity,
  inZone,
  type LatLng,
} from "@/entities/event";
import { NCHMF_URL } from "@/shared/config";

interface Props {
  event: DisasterEvent;
  position: LatLng | null;
  onClose: () => void;
}

const isToday = (date: Date) => date.toDateString() === new Date().toDateString();

// One event, as in docs/design/style-preview.html: what and how bad, where it
// comes from, then the key numbers big, with small labels. The official
// bulletin (NCHMF) is always one tap away (A9).
export function EventDetail({ event, position, onClose }: Props) {
  const { t, i18n } = useTranslation("map");
  const Icon = EVENT_TYPE_ICON[event.type];
  const [lng, lat] = event.location.coordinates;
  // A time today, a day otherwise ("21 thg 3", "Mar 21"): short enough to
  // read as a big number, and never mistaken between day and month.
  const short = (iso: string) => {
    const date = new Date(iso);
    return isToday(date)
      ? date.toLocaleTimeString(i18n.language, { hour: "2-digit", minute: "2-digit" })
      : date.toLocaleDateString(i18n.language, { day: "numeric", month: "short" });
  };
  const updated = (iso: string) => {
    const date = new Date(iso);
    return date.toLocaleString(i18n.language, {
      hour: "2-digit",
      minute: "2-digit",
      ...(isToday(date) ? {} : { day: "2-digit", month: "2-digit" }),
    });
  };

  const here = position !== null && inZone(event, position);
  const severity = event.severity && formatSeverity(event.severity, i18n.language);
  const source = t(`source.${event.source}`);

  return (
    <article className="grid grid-cols-1 gap-2.5">
      <div className="flex items-start gap-2">
        <h2 className="min-w-0 flex-1 pt-1 text-[17px] leading-snug font-semibold tracking-tight">
          {event.title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("sheet.close")}
          className="-mr-1 grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
        <AlertLevelBadge level={event.alertLevel} />
        <span className="flex items-center gap-1">
          <Icon aria-hidden className="size-3.5" />
          {t(`type.${event.type}`)}
          {/* GDACS titles often list the countries already. */}
          {event.country && !event.title.includes(event.country) && ` · ${event.country}`}
        </span>
        <span>
          {t("sheet.source")}:{" "}
          {event.sourceUrl ? (
            <a
              href={event.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 font-semibold text-foreground underline underline-offset-2"
            >
              {source}
              <ExternalLink aria-hidden className="size-3" />
            </a>
          ) : (
            source
          )}{" "}
          · {updated(event.sourceUpdatedAt)}
        </span>
      </div>

      {here && <p className="text-sm font-semibold text-sos">{t("sheet.inZone")}</p>}

      {/* Two or three tiles, sharing the width. */}
      <dl className="flex gap-2">
        {severity && <Stat label={t(`stat.${event.type}`)} {...severity} />}
        {position && !here && (
          <Stat
            label={t("stat.distance")}
            value={Math.round(distanceKm(position, { lat, lng })).toLocaleString(i18n.language)}
            unit="km"
          />
        )}
        <Stat label={t("sheet.started")} value={short(event.startedAt)} />
      </dl>

      {/* Details the big number leaves out, e.g. an earthquake's depth. */}
      {event.severity?.text && (
        <p className="text-xs text-muted-foreground">{event.severity.text}</p>
      )}
      {event.description && event.description !== event.title && (
        <p className="text-sm text-muted-foreground">{event.description}</p>
      )}

      <a
        href={NCHMF_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-[46px] items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground"
      >
        {t("sheet.nchmf")}
        <ExternalLink aria-hidden className="size-4" />
      </a>
    </article>
  );
}

// A number with a small uppercase label, like the reference's stat tiles.
function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="min-w-0 flex-1 rounded-2xl border bg-card px-2.5 py-2">
      <dt className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="text-lg leading-tight font-bold tracking-tight">
        {value}
        {unit && <small className="text-[11px] font-semibold"> {unit}</small>}
      </dd>
    </div>
  );
}
