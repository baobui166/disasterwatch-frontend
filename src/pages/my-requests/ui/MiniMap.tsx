import { MapContainer } from "react-leaflet";
import type { HelpRequest } from "@/entities/help-request";
import { BaseLayers, PlacePin } from "@/widgets/disaster-map";

// Streets around the house, close enough to recognise it.
const ZOOM = 16;

// Where the request is, as a still picture of the map: it does not move, so
// it never catches a scroll meant for the page.
export function MiniMap({ location, label }: { location: HelpRequest["location"]; label: string }) {
  return (
    <div role="img" aria-label={label} className="relative h-32 shrink-0 overflow-hidden rounded-xl xl:h-44">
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
