// The backend's API, including its /api/v1 prefix (see .env.example). A path
// such as "/api/v1" means the page's own server: the Docker image's nginx
// passes /api and /socket.io on to the backend.
export const API_URL: string = import.meta.env.VITE_API_URL ?? "http://localhost:5500/api/v1";

// Basemap tiles ({z}/{y}/{x} or {z}/{x}/{y} templates). Development uses Esri's
// public Light Gray Canvas. Before going live, point these at a keyed service
// (ArcGIS Location Platform) and check the labels around Hoang Sa and Truong Sa:
// the map must never name them as another country's. Empty labels URL = no labels layer.
export const BASEMAP_URL: string =
  import.meta.env.VITE_BASEMAP_URL ||
  "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}";
export const BASEMAP_LABELS_URL: string =
  import.meta.env.VITE_BASEMAP_LABELS_URL ??
  "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}";
