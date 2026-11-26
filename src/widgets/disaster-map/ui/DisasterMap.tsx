/// <reference types="leaflet.markercluster" />
import "leaflet/dist/leaflet.css";
import "react-leaflet-cluster/dist/assets/MarkerCluster.css";
import "./DisasterMap.css";

import { useEffect, useMemo } from "react";
import L from "leaflet";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { useTranslation } from "react-i18next";
import {
  Circle,
  CircleMarker,
  MapContainer,
  Marker,
  Pane,
  Polygon,
  TileLayer,
  useMap,
} from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import {
  type AlertLevel,
  type DisasterEvent,
  EVENT_TYPE_ICON,
  EVENT_TYPES,
  type EventType,
  formatSeverity,
  type LatLng,
  type ZoneGeometry,
} from "@/entities/event";
import { BASEMAP_LABELS_URL, BASEMAP_URL } from "@/shared/config";
import {
  clusterLevel,
  LEVEL_COLOR,
  PRIMARY_COLOR,
  radiusBounds,
  REGION_BOUNDS,
  SOVEREIGNTY_LABELS,
  USER_COLOR,
  ZONE_FILL,
} from "../lib/view";

interface Props {
  events: DisasterEvent[];
  position: LatLng | null;
  radiusKm: number;
  focus: "near" | "all";
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const ATTRIBUTION = "Esri, HERE, Garmin, &copy; OpenStreetMap";
const ZONE_PANE = "dw-zones";
const LABEL_PANE = "dw-labels";
const GRADIENT_ID = (level: string) => `dw-zone-${level}`;

// The disaster map: Esri Light Gray tiles, our sovereignty labels, the
// affected zones, clustered markers, and the circle around the person.
export function DisasterMap({ events, position, radiusKm, focus, selectedId, onSelect }: Props) {
  return (
    <MapContainer
      className="dw-map h-full w-full"
      bounds={REGION_BOUNDS}
      minZoom={4}
      zoomControl={false}
      worldCopyJump
    >
      <TileLayer url={BASEMAP_URL} attribution={ATTRIBUTION} maxZoom={16} />
      {BASEMAP_LABELS_URL && <TileLayer url={BASEMAP_LABELS_URL} maxZoom={16} />}

      <Pane name={ZONE_PANE} style={{ zIndex: 350 }}>
        <Zones events={events} />
      </Pane>
      <Pane name={LABEL_PANE} style={{ zIndex: 450, pointerEvents: "none" }}>
        <SovereigntyLabels />
      </Pane>

      {position && <UserPosition position={position} radiusKm={radiusKm} />}
      <EventMarkers events={events} selectedId={selectedId} onSelect={onSelect} />
      <SeverityBubble event={events.find((e) => e.id === selectedId)} />
      <FitView position={position} radiusKm={radiusKm} focus={focus} />
    </MapContainer>
  );
}

// --- Zones -------------------------------------------------------------------

const toLatLngs = (geometry: ZoneGeometry): L.LatLngExpression[][][] => {
  const ring = (r: number[][]) => r.map(([lng, lat]) => [lat, lng] as L.LatLngTuple);
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  return polygons.map((rings) => rings.map(ring));
};

// One SVG renderer for the zone pane, with a radial gradient per level, so
// zones are stronger at the centre and fade out (like the design mock-up).
function Zones({ events }: { events: DisasterEvent[] }) {
  const map = useMap();
  const renderer = useMemo(() => L.svg({ pane: ZONE_PANE, padding: 0.5 }), []);

  // Children's effects (the polygons) run first, so the renderer's <svg> exists.
  useEffect(() => {
    const svg = (renderer as unknown as { _container?: SVGSVGElement })._container;
    if (!svg || svg.querySelector("defs[data-dw]")) return;
    const defs = L.SVG.create("defs") as SVGDefsElement;
    defs.setAttribute("data-dw", "");
    for (const [level, fill] of Object.entries(ZONE_FILL)) {
      const gradient = L.SVG.create("radialGradient");
      gradient.setAttribute("id", GRADIENT_ID(level));
      gradient.setAttribute("r", "60%");
      for (const [offset, color, opacity] of [
        ["0", fill.center, fill.centerOpacity],
        ["1", fill.edge, fill.edgeOpacity],
      ] as const) {
        const stop = L.SVG.create("stop");
        stop.setAttribute("offset", offset);
        stop.setAttribute("stop-color", color);
        stop.setAttribute("stop-opacity", String(opacity));
        gradient.appendChild(stop);
      }
      defs.appendChild(gradient);
    }
    svg.insertBefore(defs, svg.firstChild);
  }, [renderer, events, map]);

  // Biggest (lowest level) first, so the inner zones are drawn on top.
  const zones = events.flatMap((event) =>
    [...event.zones]
      .sort(
        (a, b) =>
          ["green", "orange", "red"].indexOf(a.level) - ["green", "orange", "red"].indexOf(b.level),
      )
      .map((zone, i) => ({ key: `${event.id}-${i}`, zone })),
  );

  return zones.map(({ key, zone }) => (
    <Polygon
      key={key}
      positions={toLatLngs(zone.geometry)}
      interactive={false}
      renderer={renderer}
      pane={ZONE_PANE}
      pathOptions={{
        color: "#ffffff",
        weight: 1.5,
        opacity: 0.85,
        fillColor: `url(#${GRADIENT_ID(zone.level)})`,
        fillOpacity: 1,
      }}
    />
  ));
}

// --- Labels ------------------------------------------------------------------

function SovereigntyLabels() {
  const { t, i18n } = useTranslation("map");
  const icons = useMemo(
    () =>
      SOVEREIGNTY_LABELS.map(({ key, position }) => ({
        key,
        position,
        icon: L.divIcon({
          className: "",
          html: `<span class="dw-sovereignty${key === "bienDong" ? " is-sea" : ""}">${t(`sovereignty.${key}`)}</span>`,
          iconSize: [0, 0],
        }),
      })),
    // Rebuilt when the language changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [i18n.language],
  );
  return icons.map(({ key, position, icon }) => (
    <Marker
      key={key}
      position={position}
      icon={icon}
      interactive={false}
      keyboard={false}
      pane={LABEL_PANE}
    />
  ));
}

// --- Markers -----------------------------------------------------------------

// Leaflet markers take an HTML string. The six icons are rendered to SVG once,
// when this module loads, with the React DOM already in the app: the server
// renderer (react-dom/server) would add tens of KB for a phone to download.
const ICON_SVG = new Map<EventType, string>(
  EVENT_TYPES.map((type) => {
    const Icon = EVENT_TYPE_ICON[type];
    const host = document.createElement("div");
    const root = createRoot(host);
    flushSync(() => root.render(<Icon size={16} strokeWidth={2.5} aria-hidden />));
    const svg = host.innerHTML;
    root.unmount();
    return [type, svg];
  }),
);

const iconCache = new Map<string, L.DivIcon>();

// The opened event: a white pin, as in the reference design.
const PIN_HTML = `<span class="dw-pin"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z"/><circle cx="12" cy="9" r="2.5" fill="#fff" stroke="none"/></svg></span>`;

const markerIcon = (event: DisasterEvent, selected: boolean): L.DivIcon => {
  const cacheKey = `${event.type}-${event.alertLevel}-${selected}`;
  let icon = iconCache.get(cacheKey);
  if (!icon) {
    const size = selected ? 40 : 26;
    icon = L.divIcon({
      // The level rides on the class name, for the cluster to read.
      className: `dw-level-${event.alertLevel}`,
      html: selected
        ? PIN_HTML
        : `<span class="dw-marker" style="--c:${LEVEL_COLOR[event.alertLevel]}">${ICON_SVG.get(event.type) ?? ""}</span>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });
    iconCache.set(cacheKey, icon);
  }
  return icon;
};

const levelOfMarker = (marker: L.Marker): AlertLevel => {
  const className = (marker.options.icon?.options.className ?? "") as string;
  return (className.replace("dw-level-", "") as AlertLevel) || "unknown";
};

const clusterIcon = (cluster: L.MarkerCluster) => {
  const level = clusterLevel(cluster.getAllChildMarkers().map(levelOfMarker));
  const count = cluster.getChildCount();
  const size = count < 10 ? 34 : count < 100 ? 40 : 46;
  return L.divIcon({
    className: "",
    html: `<span class="dw-cluster" style="--c:${LEVEL_COLOR[level]}">${count}</span>`,
    iconSize: [size, size],
  });
};

function EventMarkers({
  events,
  selectedId,
  onSelect,
}: Pick<Props, "events" | "selectedId" | "onSelect">) {
  const { t } = useTranslation("map");
  return (
    <MarkerClusterGroup
      chunkedLoading
      showCoverageOnHover={false}
      maxClusterRadius={50}
      iconCreateFunction={clusterIcon}
    >
      {events.map((event) => (
        <Marker
          key={event.id}
          position={[event.location.coordinates[1], event.location.coordinates[0]]}
          icon={markerIcon(event, event.id === selectedId)}
          title={`${t(`type.${event.type}`)}: ${event.title}`}
          zIndexOffset={event.id === selectedId ? 1000 : 0}
          eventHandlers={{ click: () => onSelect(event.id) }}
        />
      ))}
    </MarkerClusterGroup>
  );
}

// The opened event's key number in a frosted circle beside it (the reference's
// "150 km/h · Wind" bubble). Nothing is shown for an event without one.
function SeverityBubble({ event }: { event: DisasterEvent | undefined }) {
  const { t, i18n } = useTranslation("map");
  const icon = useMemo(() => {
    if (!event?.severity) return null;
    const { value, unit } = formatSeverity(event.severity, i18n.language, { compact: true });
    const escape = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
    return L.divIcon({
      className: "",
      html: `<div class="dw-bubble"><span class="dw-bubble-icon">${ICON_SVG.get(event.type) ?? ""}</span><span class="dw-bubble-value">${escape(value)}<small> ${escape(unit)}</small></span><span class="dw-bubble-label">${escape(t(`stat.${event.type}`))}</span></div>`,
      iconSize: [104, 104],
      // Up and to the right of the pin, clear of it.
      iconAnchor: [-28, 132],
    });
  }, [event, i18n.language, t]);

  if (!event || !icon) return null;
  const [lng, lat] = event.location.coordinates;
  return <Marker position={[lat, lng]} icon={icon} interactive={false} keyboard={false} />;
}

// --- The person and the view -------------------------------------------------

function UserPosition({ position, radiusKm }: { position: LatLng; radiusKm: number }) {
  return (
    <>
      <Circle
        center={position}
        radius={radiusKm * 1000}
        interactive={false}
        pathOptions={{ color: PRIMARY_COLOR, weight: 2, dashArray: "6 8", fill: false }}
      />
      <CircleMarker
        center={position}
        radius={8}
        interactive={false}
        pathOptions={{ color: "#ffffff", weight: 3, fillColor: USER_COLOR, fillOpacity: 1 }}
      />
    </>
  );
}

// Moves the view only when what it should show changes (focus, position,
// radius), never on a data refresh, so the map does not jump under a finger.
function FitView({ position, radiusKm, focus }: Pick<Props, "position" | "radiusKm" | "focus">) {
  const map = useMap();
  const lat = position?.lat;
  const lng = position?.lng;
  useEffect(() => {
    const width = window.innerWidth;
    // Leave room for the top bar and filters, and for the panels: the sheet
    // at the bottom on a phone, on the left on a wider screen; the list on the
    // right and the cards along the bottom on the widest (HomePage).
    const options: L.FitBoundsOptions =
      width >= 1280
        ? { paddingTopLeft: [24, 80], paddingBottomRight: [420, 284] }
        : width >= 768
          ? { paddingTopLeft: [440, 110], paddingBottomRight: [24, 24] }
          : {
              paddingTopLeft: [16, 150],
              paddingBottomRight: [16, Math.round(window.innerHeight * 0.42)],
            };
    const bounds =
      focus === "near" && lat !== undefined && lng !== undefined
        ? radiusBounds({ lat, lng }, radiusKm)
        : REGION_BOUNDS;
    map.fitBounds(bounds, options);
  }, [map, lat, lng, radiusKm, focus]);
  return null;
}
