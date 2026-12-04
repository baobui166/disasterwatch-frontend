// The Viet Nam map of the sign-in and sign-up pages (ui/vietnam-map-dark.jpg):
// Esri's World Light Gray Base at zoom 7, the base layer only, so no name of
// the basemap's shows on it, recoloured to the panel's ink and cropped to these
// bounds. Every name on the map is ours (VietnamMap). To rebuild the image,
// see docs/design/assets (stitch.py, darken.py, erase.py).
export const MAP_BOUNDS = { west: 101.5, east: 118.5, north: 24, south: 6.5 } as const;
export const MAP_SIZE = { width: 1547, height: 1658 } as const;

const mercatorX = (lng: number) => (lng + 180) / 360;
const mercatorY = (lat: number) => {
  const r = (lat * Math.PI) / 180;
  return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2;
};

// Where a point falls on the image, as fractions of its width and height
// (0..1 inside the bounds).
export function project(lat: number, lng: number): { x: number; y: number } {
  const { west, east, north, south } = MAP_BOUNDS;
  return {
    x: (mercatorX(lng) - mercatorX(west)) / (mercatorX(east) - mercatorX(west)),
    y: (mercatorY(lat) - mercatorY(north)) / (mercatorY(south) - mercatorY(north)),
  };
}

export const inBounds = (lat: number, lng: number) =>
  lat <= MAP_BOUNDS.north &&
  lat >= MAP_BOUNDS.south &&
  lng >= MAP_BOUNDS.west &&
  lng <= MAP_BOUNDS.east;

// The main islands of each archipelago, [lat, lng]. At this zoom the basemap
// draws none of them, so the map dots them itself.
export const HOANG_SA: readonly [number, number][] = [
  [16.53, 111.61],
  [16.83, 112.34],
  [16.67, 112.73],
  [15.78, 111.2],
  [16.45, 111.71],
  [16.45, 111.58],
  [16.05, 111.78],
  [16.98, 112.26],
  [17.1, 111.5],
  [16.25, 112.04],
];
export const TRUONG_SA: readonly [number, number][] = [
  [11.43, 114.33],
  [11.45, 114.36],
  [11.05, 114.28],
  [10.68, 114.42],
  [10.38, 114.48],
  [10.18, 114.36],
  [10.38, 114.36],
  [9.88, 114.33],
  [8.85, 114.65],
  [8.64, 111.92],
  [7.87, 112.92],
  [8.2, 113.3],
  [8.97, 113.69],
  [8.85, 112.2],
  [8.67, 111.67],
  [9.9, 115.53],
  [10.8, 115.83],
  [9.36, 112.9],
];
