import { MapContainer } from "react-leaflet";
import { cn } from "@/shared/lib";
import { BaseLayers } from "./BaseLayers";
import { PlacePin } from "./PlacePin";

// Streets around the house, close enough to recognise it.
const ZOOM = 16;

// A place as a still picture of the map, with its pin: it does not move, so
// it never catches a scroll meant for the page. `className` sizes it.
export function StaticMap({
  location,
  label,
  className,
}: {
  location: { lat: number; lng: number };
  label: string;
  className?: string;
}) {
  return (
    <div role="img" aria-label={label} className={cn("relative overflow-hidden", className)}>
      <MapContainer
        key={`${location.lat},${location.lng}`}
        className="dw-map h-full w-full"
        center={[location.lat, location.lng]}
        zoom={ZOOM}
        zoomControl={false}
        dragging={false}
        touchZoom={false}
        scrollWheelZoom={false}
        doubleClickZoom={false}
        boxZoom={false}
        keyboard={false}
      >
        <BaseLayers />
      </MapContainer>
      <PlacePin style={{ left: "50%", top: "50%" }} />
    </div>
  );
}
