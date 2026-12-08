import L from "leaflet";

export interface LatLng {
  lat: number;
  lng: number;
}

// How much of the map each panel covers, in pixels from each edge. The pin
// stands in the middle of what is left, not in the middle of the map.
export interface Inset {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export const NO_INSET: Inset = { top: 0, right: 0, bottom: 0, left: 0 };

// Leaflet's own projection (Web Mercator), so these agree with the map.
const CRS = L.CRS.EPSG3857;

// From the map's centre to the pin, in pixels.
const offset = (inset: Inset) =>
  L.point((inset.left - inset.right) / 2, (inset.top - inset.bottom) / 2);

// The place under the pin, for a map showing `center` at `zoom`.
export function pinAt(center: LatLng, zoom: number, inset: Inset): LatLng {
  const point = CRS.latLngToPoint(L.latLng(center.lat, center.lng), zoom).add(offset(inset));
  const { lat, lng } = CRS.pointToLatLng(point, zoom).wrap();
  return { lat, lng };
}

// The centre that puts `pin` under the pin at `zoom`.
export function centerFor(pin: LatLng, zoom: number, inset: Inset): LatLng {
  const point = CRS.latLngToPoint(L.latLng(pin.lat, pin.lng), zoom).subtract(offset(inset));
  const { lat, lng } = CRS.pointToLatLng(point, zoom);
  return { lat, lng };
}

export const sameInset = (a: Inset, b: Inset) =>
  a.top === b.top && a.right === b.right && a.bottom === b.bottom && a.left === b.left;

// "16.4637, 107.5909": four decimals, about 11 m, enough to find a house.
export const formatCoords = ({ lat, lng }: LatLng) => `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
