import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { Minus, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  Tooltip,
  useMap,
  useMapEvents,
} from "react-leaflet";
import type { AdminHelpRequest } from "@/entities/help-request";
import type { Team } from "@/entities/team";
import { cn, formatDistance } from "@/shared/lib";
import { BaseLayers, REGION_BOUNDS } from "@/widgets/disaster-map";
import type { Box } from "../lib/queue";

// Leaflet's SVG cannot read CSS variables: the theme colours (index.css).
const PENDING = "#f59e1f";
const VERIFIED = "#186939";
const HIGH = "#c9301a";
const INK = "#1f2320";
// Close enough to see the streets around the request.
const FOCUS_ZOOM = 14;
// Room around a request and its team, for the pin, the label and the legend.
const FIT_PADDING = 56;

const metersBetween = (a: L.LatLngExpression, b: L.LatLngExpression) => L.latLng(a).distanceTo(b);

const pinIcon = L.divIcon({
  className: "",
  html: `<svg viewBox="0 0 32 42" width="28" height="37" style="display:block;filter:drop-shadow(0 2px 3px rgb(0 0 0/.3))"><path d="M16 1C7.7 1 1 7.6 1 15.8 1 26.9 16 41 16 41s15-14.1 15-25.2C31 7.6 24.3 1 16 1z" fill="${INK}" stroke="#fff" stroke-width="2"/><circle cx="16" cy="15.5" r="5.5" fill="#fff"/></svg>`,
  iconSize: [28, 37],
  iconAnchor: [14, 37],
});

const teamIcon = (chosen: boolean) =>
  L.divIcon({
    className: "",
    html: `<span style="display:block;width:14px;height:14px;border-radius:4px;background:${chosen ? VERIFIED : "#fff"};border:2px solid ${VERIFIED};box-shadow:0 1px 3px rgb(0 0 0/.25)"></span>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
const TEAM_ICON = teamIcon(false);
const CHOSEN_TEAM_ICON = teamIcon(true);

const labelIcon = (text: string) =>
  L.divIcon({
    className: "",
    html: `<span style="display:inline-block;transform:translate(-50%,-50%);white-space:nowrap;padding:2px 8px;border-radius:999px;background:#fff;font-size:12px;font-weight:500;line-height:18px;color:${INK};box-shadow:0 1px 3px rgb(0 0 0/.2)">${text}</span>`,
    iconSize: [0, 0],
  });

interface Props {
  requests: AdminHelpRequest[];
  teams: Team[];
  selected: AdminHelpRequest | undefined;
  // The team the selected request goes to (or would): a line is drawn to it.
  teamId: string | null;
  onSelect: (id: string) => void;
  // What the map shows, each time it stops moving.
  onBounds: (box: Box) => void;
  // Pixels on the right covered by a panel (the tablet's drawer).
  rightInset?: number;
  className?: string;
}

// The open requests and the teams on one map: amber waits, green is
// verified, a red ring is high urgency. The request being handled is the
// dark pin, with a dashed line to its team and the distance.
export function DispatchMap({
  requests,
  teams,
  selected,
  teamId,
  onSelect,
  onBounds,
  rightInset = 0,
  className,
}: Props) {
  const { t, i18n } = useTranslation("admin");
  const [map, setMap] = useState<L.Map | null>(null);
  const team = teamId ? teams.find((x) => x.id === teamId) : undefined;
  const line = useMemo(
    () =>
      selected && team
        ? ([
            [selected.location.lat, selected.location.lng],
            [team.base.lat, team.base.lng],
          ] as [number, number][])
        : null,
    [selected, team],
  );
  const label = useMemo(
    () => line && labelIcon(formatDistance(metersBetween(line[0], line[1]), i18n.language)),
    [line, i18n.language],
  );

  return (
    <div role="region" aria-label={t("map.label")} className={cn("relative", className)}>
      <MapContainer
        className="dw-map h-full w-full"
        bounds={REGION_BOUNDS}
        minZoom={4}
        maxZoom={18}
        zoomControl={false}
        preferCanvas
        ref={setMap}
      >
        <BaseLayers maxZoom={18} />
        <MapWatch
          selected={selected}
          team={team?.base}
          requests={requests}
          onBounds={onBounds}
          rightInset={rightInset}
        />

        {teams
          .filter((x) => x.active)
          .map((x) => (
            <Marker
              key={x.id}
              position={[x.base.lat, x.base.lng]}
              icon={x.id === teamId ? CHOSEN_TEAM_ICON : TEAM_ICON}
              keyboard={false}
            >
              <Tooltip direction="top" offset={[0, -8]}>
                {x.name}
              </Tooltip>
            </Marker>
          ))}

        {requests
          .filter((r) => r.id !== selected?.id)
          .map((r) => (
            <CircleMarker
              key={r.id}
              center={[r.location.lat, r.location.lng]}
              radius={r.urgency === "high" ? 8 : 6}
              pathOptions={{
                color: r.urgency === "high" ? HIGH : "#fff",
                weight: r.urgency === "high" ? 3 : 1.5,
                fillColor: r.status === "pending" ? PENDING : VERIFIED,
                fillOpacity: 1,
              }}
              eventHandlers={{ click: () => onSelect(r.id) }}
            />
          ))}

        {line && label && (
          <>
            <Polyline
              positions={line}
              pathOptions={{ color: INK, weight: 2, dashArray: "6 6", opacity: 0.8 }}
            />
            <Marker
              position={[(line[0][0] + line[1][0]) / 2, (line[0][1] + line[1][1]) / 2]}
              icon={label}
              interactive={false}
              keyboard={false}
            />
          </>
        )}

        {selected && (
          <Marker
            position={[selected.location.lat, selected.location.lng]}
            icon={pinIcon}
            interactive={false}
            keyboard={false}
            zIndexOffset={1000}
          />
        )}
      </MapContainer>
      {map && <ZoomButtons map={map} right={rightInset + 12} />}

      <ul className="glass pointer-events-none absolute bottom-6 left-3 z-[500] grid gap-1.5 rounded-xl px-3 py-2.5 text-xs text-foreground">
        <Legend color={PENDING}>{t("map.legend.pending")}</Legend>
        <Legend color={VERIFIED}>{t("map.legend.verified")}</Legend>
        <Legend color="#fff" ring={HIGH}>
          {t("map.legend.high")}
        </Legend>
        <li className="flex items-center gap-2">
          <span className="size-3 rounded-[3px] border-2 border-primary bg-white" />
          {t("map.legend.team")}
        </li>
      </ul>
    </div>
  );
}

function Legend({
  color,
  ring,
  children,
}: {
  color: string;
  ring?: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-2">
      <span
        className="size-3 rounded-full"
        style={{
          background: color,
          boxShadow: `inset 0 0 0 ${ring ? 2.5 : 1}px ${ring ?? "#fff"}`,
        }}
      />
      {children}
    </li>
  );
}

// Flies to the request picked in the queue (and its team, when it has one),
// and reports what is in view.
function MapWatch({
  selected,
  team,
  requests,
  onBounds,
  rightInset = 0,
}: Pick<Props, "selected" | "requests" | "onBounds" | "rightInset"> & {
  team: Team["base"] | undefined;
}) {
  const map = useMap();

  // Once the queue arrives, frame what is waiting (unless a request is
  // already open, which the map flies to instead).
  const framed = useRef(false);
  useEffect(() => {
    if (framed.current || requests.length === 0) return;
    framed.current = true;
    if (selected) return;
    const box = L.latLngBounds(requests.map((r) => [r.location.lat, r.location.lng]));
    map.fitBounds(box.pad(0.2), { maxZoom: FOCUS_ZOOM, animate: false });
  }, [map, requests, selected]);
  const report = useRef(onBounds);
  useEffect(() => {
    report.current = onBounds;
  });
  const send = () => {
    const b = map.getBounds();
    report.current([
      [b.getSouth(), b.getWest()],
      [b.getNorth(), b.getEast()],
    ]);
  };
  useMapEvents({ moveend: send });
  useEffect(send, [map]);

  const id = selected?.id;
  const base = team ? `${team.lat},${team.lng}` : "";
  useEffect(() => {
    if (!selected) return;
    const at = L.latLng(selected.location.lat, selected.location.lng);
    const points = team ? [at, L.latLng(team.lat, team.lng)] : [at];
    // The part of the map not under a panel.
    const size = map.getSize();
    const seen = L.latLngBounds(
      map.containerPointToLatLng([0, size.y]),
      map.containerPointToLatLng([size.x - rightInset, 0]),
    ).pad(-0.15);
    // Already in view at street level: leave the map where the admin put it.
    if (map.getZoom() >= FOCUS_ZOOM - 1 && points.every((point) => seen.contains(point))) return;
    // The request and its team both in the part left uncovered.
    if (team) {
      map.flyToBounds(L.latLngBounds(points), {
        paddingTopLeft: [FIT_PADDING, FIT_PADDING],
        paddingBottomRight: [FIT_PADDING + rightInset, FIT_PADDING],
        maxZoom: FOCUS_ZOOM,
        duration: 0.6,
      });
      return;
    }
    // Centre it in the part left uncovered.
    const zoom = Math.max(map.getZoom(), FOCUS_ZOOM);
    const center = map.unproject(map.project(at, zoom).add([rightInset / 2, 0]), zoom);
    map.flyTo(center, zoom, { duration: 0.6 });
    // Only when another request or team is picked, not when this one changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, id, base]);
  return null;
}

function ZoomButtons({ map, right }: { map: L.Map; right: number }) {
  const { t } = useTranslation("admin");
  const button =
    "glass grid size-10 place-items-center rounded-xl text-foreground outline-none hover:bg-[var(--glass-solid)] focus-visible:ring-[3px] focus-visible:ring-ring/50";
  return (
    <div className="absolute top-3 z-[500] grid gap-1.5" style={{ right }}>
      <button
        type="button"
        className={button}
        aria-label={t("map.zoomIn")}
        onClick={() => map.zoomIn()}
      >
        <Plus aria-hidden className="size-4" />
      </button>
      <button
        type="button"
        className={button}
        aria-label={t("map.zoomOut")}
        onClick={() => map.zoomOut()}
      >
        <Minus aria-hidden className="size-4" />
      </button>
    </div>
  );
}
