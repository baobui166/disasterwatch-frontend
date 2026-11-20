import { ExternalLink, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  AlertLevelBadge,
  type DisasterEvent,
  distanceKm,
  EVENT_TYPE_ICON,
  inZone,
  type LatLng,
} from "@/entities/event";
import { NCHMF_URL } from "@/shared/config";

interface Props {
  event: DisasterEvent;
  position: LatLng | null;
  onClose: () => void;
}

// One event: what, how bad, where, when, and where to read more. The official
// bulletin (NCHMF) is always one tap away (A9).
export function EventDetail({ event, position, onClose }: Props) {
  const { t, i18n } = useTranslation("map");
  const Icon = EVENT_TYPE_ICON[event.type];
  const [lng, lat] = event.location.coordinates;
  const when = (iso: string) =>
    new Date(iso).toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" });
  const severity =
    event.severity && (event.severity.text || `${event.severity.value} ${event.severity.unit}`);

  return (
    <article className="grid grid-cols-1 gap-3">
      <div className="flex items-start gap-2">
        <h2 className="min-w-0 flex-1 text-lg font-semibold leading-snug">{event.title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("sheet.close")}
          className="-mt-1 -mr-1 grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <AlertLevelBadge level={event.alertLevel} />
        <span className="flex items-center gap-1 text-muted-foreground">
          <Icon aria-hidden className="size-4" />
          {t(`type.${event.type}`)}
        </span>
        {position &&
          (inZone(event, position) ? (
            <span className="font-semibold text-sos">· {t("sheet.inZone")}</span>
          ) : (
            <span className="text-muted-foreground">
              · {t("sheet.distance", { km: Math.round(distanceKm(position, { lat, lng })) })}
            </span>
          ))}
      </div>

      <dl className="grid grid-cols-2 gap-2 text-sm">
        {severity && <Fact label={t("sheet.severity")} value={severity} wide />}
        {event.country && <Fact label={t("sheet.country")} value={event.country} wide />}
        <Fact label={t("sheet.started")} value={when(event.startedAt)} />
        <Fact label={t("sheet.updated")} value={when(event.sourceUpdatedAt)} />
      </dl>

      {event.description && event.description !== event.title && (
        <p className="text-sm text-muted-foreground">{event.description}</p>
      )}

      <div className="grid gap-2">
        {event.sourceUrl && (
          <a
            href={event.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-11 items-center justify-center gap-2 rounded-full border bg-card text-sm font-medium"
          >
            {t("sheet.viewOn", { source: t(`source.${event.source}`) })}
            <ExternalLink aria-hidden className="size-4" />
          </a>
        )}
        <a
          href={NCHMF_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-11 items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground"
        >
          {t("sheet.nchmf")}
          <ExternalLink aria-hidden className="size-4" />
        </a>
      </div>
    </article>
  );
}

function Fact({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return (
    <div
      className={
        wide
          ? "col-span-2 rounded-2xl border bg-card px-3 py-2"
          : "rounded-2xl border bg-card px-3 py-2"
      }
    >
      <dt className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}
