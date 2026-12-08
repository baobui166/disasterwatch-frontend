import { type Ref, useEffect, useImperativeHandle, useRef } from "react";
import { MapContainer, useMap, useMapEvents } from "react-leaflet";
import { BaseLayers, PlacePin, REGION_BOUNDS } from "@/widgets/disaster-map";
import { centerFor, type Inset, type LatLng, pinAt, sameInset } from "../lib/pin";

// Past the basemap's street level, so a pin can go on one house.
const MAX_ZOOM = 18;
// Where "my location" and "zoom in" take the map: streets and houses.
export const PIN_ZOOM = 17;

export interface PinMapHandle {
  goTo: (place: LatLng, zoom?: number) => void;
}

interface Props {
  inset: Inset;
  // The place under the pin, once the map stops moving.
  onPinChange: (pin: LatLng, zoom: number) => void;
  // The person dragged the map themselves.
  onDrag: () => void;
  label: string;
  ref?: Ref<PinMapHandle>;
}

// A full-screen map with a pin that stays still while the map moves under
// it: drag the map to bring the right house under the pin. The pin stands in
// the middle of the part the panels leave uncovered (`inset`).
export function PinMap({ inset, onPinChange, onDrag, label, ref }: Props) {
  const x = `calc(${inset.left}px + (100% - ${inset.left + inset.right}px) / 2)`;
  const y = `calc(${inset.top}px + (100% - ${inset.top + inset.bottom}px) / 2)`;
  return (
    <div className="absolute inset-0" role="region" aria-label={label}>
      <MapContainer
        className="dw-map h-full w-full"
        bounds={REGION_BOUNDS}
        minZoom={4}
        maxZoom={MAX_ZOOM}
        zoomControl={false}
      >
        <BaseLayers maxZoom={MAX_ZOOM} />
        <PinControl inset={inset} onPinChange={onPinChange} onDrag={onDrag} ref={ref} />
      </MapContainer>
      <PlacePin style={{ left: x, top: y }} />
    </div>
  );
}

function PinControl({
  inset,
  onPinChange,
  onDrag,
  ref,
}: Pick<Props, "inset" | "onPinChange" | "onDrag" | "ref">) {
  const map = useMap();
  const insetRef = useRef(inset);
  const callbacks = useRef({ onPinChange, onDrag });
  useEffect(() => {
    callbacks.current = { onPinChange, onDrag };
  });

  const report = () => {
    const zoom = map.getZoom();
    callbacks.current.onPinChange(pinAt(map.getCenter(), zoom, insetRef.current), zoom);
  };

  useMapEvents({
    moveend: report,
    dragstart: () => callbacks.current.onDrag(),
  });

  // The first place, before anything moves.
  useEffect(report, [map]);

  // A panel grew or shrank: move the map so the same place stays under the pin.
  useEffect(() => {
    const previous = insetRef.current;
    if (sameInset(previous, inset)) return;
    const zoom = map.getZoom();
    const pin = pinAt(map.getCenter(), zoom, previous);
    insetRef.current = inset;
    map.setView(centerFor(pin, zoom, inset), zoom, { animate: false });
  }, [map, inset]);

  useImperativeHandle(
    ref,
    () => ({
      goTo: (place, zoom = PIN_ZOOM) => map.setView(centerFor(place, zoom, insetRef.current), zoom),
    }),
    [map],
  );

  return null;
}
