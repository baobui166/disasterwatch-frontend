import { useTranslation } from "react-i18next";
import {
  AlertLevelBadge,
  type DisasterEvent,
  distanceKm,
  EVENT_TYPE_ICON,
  inZone,
  type LatLng,
} from "@/entities/event";

interface Props {
  events: DisasterEvent[];
  position: LatLng | null;
  onSelect: (id: string) => void;
}

// The events as tappable rows: what, how bad, and how far.
export function EventList({ events, position, onSelect }: Props) {
  const { t } = useTranslation("map");
  return (
    <ul className="grid grid-cols-1 gap-1.5">
      {events.map((event) => {
        const Icon = EVENT_TYPE_ICON[event.type];
        const [lng, lat] = event.location.coordinates;
        return (
          <li key={event.id}>
            <button
              type="button"
              onClick={() => onSelect(event.id)}
              className="flex min-h-14 w-full items-center gap-3 rounded-2xl border bg-card px-3 py-2 text-left"
            >
              <Icon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{event.title}</span>
                <span className="block text-xs text-muted-foreground">
                  {t(`type.${event.type}`)}
                  {position &&
                    ` · ${
                      inZone(event, position)
                        ? t("sheet.inZone")
                        : t("sheet.distance", {
                            km: Math.round(distanceKm(position, { lat, lng })),
                          })
                    }`}
                </span>
              </span>
              <AlertLevelBadge level={event.alertLevel} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
