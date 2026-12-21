import { useEffect, useRef, useState } from "react";
import { Circle, MapContainer, useMap, useMapEvents } from "react-leaflet";
import { BaseLayers, PlacePin, radiusBounds } from "@/widgets/disaster-map";

type LatLng = { lat: number; lng: number };
const GREEN = "#186939";
// Room around the circle, so its edge is not cut by the frame.
const PADDING: [number, number] = [16, 16];

// Where a team is based and how far it goes: the pin stays in the middle,
// the admin drags the map under it, and the circle shows the area the team
// covers. The circle follows the map while it moves; the base is reported
// once the map stops.
export function BaseMap({
  base,
  radiusKm,
  onBase,
  label,
}: {
  base: LatLng;
  radiusKm: number;
  onBase: (base: LatLng) => void;
  label: string;
}) {
  const [center, setCenter] = useState(base);
  return (
    <div
      role="region"
      aria-label={label}
      className="relative h-56 overflow-hidden rounded-xl border border-border"
    >
      <MapContainer
        className="dw-map h-full w-full"
        bounds={radiusBounds(base, radiusKm)}
        boundsOptions={{ padding: PADDING }}
        minZoom={5}
        maxZoom={17}
        zoomControl={false}
        scrollWheelZoom="center"
        doubleClickZoom="center"
        touchZoom="center"
      >
        <BaseLayers maxZoom={17} />
        <Circle
          center={center}
          radius={radiusKm * 1000}
          pathOptions={{ color: GREEN, weight: 1.5, fillColor: GREEN, fillOpacity: 0.08 }}
          interactive={false}
        />
        <Follow radiusKm={radiusKm} onMove={setCenter} onBase={onBase} />
      </MapContainer>
      <PlacePin style={{ left: "50%", top: "50%" }} />
    </div>
  );
}

function Follow({
  radiusKm,
  onMove,
  onBase,
}: {
  radiusKm: number;
  onMove: (center: LatLng) => void;
  onBase: (base: LatLng) => void;
}) {
  const map = useMap();
  const report = useRef(onBase);
  useEffect(() => {
    report.current = onBase;
  });
  const here = () => {
    const { lat, lng } = map.getCenter();
    return { lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5 };
  };
  useMapEvents({
    move: () => onMove(map.getCenter()),
    moveend: () => report.current(here()),
  });

  // A new radius: show the whole circle around the same base.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    map.fitBounds(radiusBounds(map.getCenter(), radiusKm), { padding: PADDING, animate: false });
  }, [map, radiusKm]);
  return null;
}
