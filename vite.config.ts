/// <reference types="vitest/config" />
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const DEFAULT_BASEMAP_ORIGIN = "https://server.arcgisonline.com";

// The tile hosts the service worker keeps tiles from, as one RegExp built here:
// Workbox copies a urlPattern into sw.js as it is, so a function could not
// read these variables there.
function basemapTilePattern(env: Record<string, string>): RegExp {
  const origins = new Set([DEFAULT_BASEMAP_ORIGIN]);
  for (const url of [env.VITE_BASEMAP_URL, env.VITE_BASEMAP_LABELS_URL]) {
    if (url) origins.add(new URL(url).origin);
  }
  const escaped = [...origins].map((o) => o.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&"));
  return new RegExp(`^(?:${escaped.join("|")})/`);
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: "prompt",
        manifest: false, // public/manifest.webmanifest stays the manifest
        devOptions: { enabled: false },
        workbox: {
          globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2,webmanifest}"],
          navigateFallback: "/index.html",
          navigateFallbackDenylist: [/^\/api\//, /^\/socket\.io\//, /^\/health$/],
          runtimeCaching: [
            {
              urlPattern: basemapTilePattern(env),
              handler: "CacheFirst",
              options: {
                cacheName: "basemap-tiles",
                expiration: { maxEntries: 1000, maxAgeSeconds: 30 * 24 * 3600 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
      }),
    ],
    // Names this build. Saved query data from another build is not restored.
    define: { __BUILD_ID__: JSON.stringify(new Date().toISOString()) },
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    server: { port: 5173, strictPort: true },
    test: {
      environment: "jsdom",
      setupFiles: ["src/shared/lib/testing/setup.ts"],
      include: ["src/**/*.test.{ts,tsx}"],
      alias: {
        "virtual:pwa-register/react": fileURLToPath(
          new URL("./src/shared/lib/testing/pwa-register-stub.ts", import.meta.url),
        ),
      },
    },
  };
});
