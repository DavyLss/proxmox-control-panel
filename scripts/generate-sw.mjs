// vite-plugin-pwa skips service-worker generation for TanStack Start because
// its closeBundle hook sees the root build config (`ssr: true`,
// `outDir: dist/server`) instead of the client environment. The manifest and
// registration assets are emitted correctly, so we generate the Workbox
// service worker ourselves from the finished `dist/client` output.
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { generateSW } from "workbox-build";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const globDirectory = join(root, "dist/client");

if (!existsSync(globDirectory)) {
  console.log("[pwa] dist/client not found, skipping service worker generation");
  process.exit(0);
}

const { count, size, warnings } = await generateSW({
  swDest: join(globDirectory, "sw.js"),
  globDirectory,
  globPatterns: ["**/*.{js,css,html,ico,png,svg,webmanifest,woff2}"],
  // Never precache the worker itself or source maps.
  globIgnores: ["sw.js", "sw.js.map", "registerSW.js", "**/*.map"],
  dontCacheBustURLsMatching: /^assets\//,
  maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
  navigateFallback: "/offline.html",
  navigateFallbackDenylist: [/^\/api2\//, /^\/_serverFn\//],
  cleanupOutdatedCaches: true,
  clientsClaim: true,
  skipWaiting: true,
  mode: "production",
  runtimeCaching: [
    {
      // Proxmox API can be same-origin (reverse proxy) or cross-origin
      // (direct https://pve:8006). Match the path on any host.
      urlPattern: /\/api2\/json\/.*$/,
      handler: "NetworkFirst",
      method: "GET",
      options: {
        cacheName: "proxmox-api-cache",
        expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 },
        networkTimeoutSeconds: 8,
        cacheableResponse: { statuses: [0, 200] },
      },
    },
    {
      urlPattern: /\/icons\/.*\.(?:png|svg)$/,
      handler: "CacheFirst",
      options: {
        cacheName: "pwa-icons",
        expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 30 },
      },
    },
  ],
});

for (const warning of warnings) console.warn("[pwa]", warning);
console.log(`[pwa] service worker generated: ${count} files precached (${size} bytes)`);
