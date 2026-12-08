import "leaflet/dist/leaflet.css";
import "./DisasterMap.css";

import { useMemo } from "react";
import L from "leaflet";
import { useTranslation } from "react-i18next";
import { Marker, Pane, TileLayer } from "react-leaflet";
import { BASEMAP_LABELS_URL, BASEMAP_URL } from "@/shared/config";
import { SOVEREIGNTY_LABELS } from "../lib/view";

const ATTRIBUTION = "Esri, HERE, Garmin, &copy; OpenStreetMap";
const LABEL_PANE = "dw-labels";
// Esri Light Gray has tiles down to street level (16); closer in, Leaflet
// enlarges them, enough to put a pin on the right house.
const NATIVE_MAX_ZOOM = 16;

// What every map in the app sits on: Esri Light Gray tiles and our own
// sovereignty labels for Hoang Sa, Truong Sa and Bien Dong (see
// docs/design/basemap-compare.html). Goes inside a MapContainer.
export function BaseLayers({ maxZoom = NATIVE_MAX_ZOOM }: { maxZoom?: number }) {
  return (
    <>
      <TileLayer
        url={BASEMAP_URL}
        attribution={ATTRIBUTION}
        maxNativeZoom={NATIVE_MAX_ZOOM}
        maxZoom={maxZoom}
      />
      {BASEMAP_LABELS_URL && (
        <TileLayer url={BASEMAP_LABELS_URL} maxNativeZoom={NATIVE_MAX_ZOOM} maxZoom={maxZoom} />
      )}
      <Pane name={LABEL_PANE} style={{ zIndex: 450, pointerEvents: "none" }}>
        <SovereigntyLabels />
      </Pane>
    </>
  );
}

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
