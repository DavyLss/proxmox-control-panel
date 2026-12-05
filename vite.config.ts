import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import viteTsConfigPaths from "vite-tsconfig-paths";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    viteTsConfigPaths({ projects: ["./tsconfig.json"] }),
    tailwindcss(),
    tanstackStart({
      server: { entry: "server" },
    }),
    viteReact(),
    VitePWA({
      registerType: "autoUpdate",
      // TanStack Start renders its own shell, so its transformIndexHtml hook
      // cannot inject a registration script. <PwaRegister /> registers the
      // worker from a client effect instead.
      injectRegister: false,
      includeAssets: ["favicon.svg", "favicon.png", "icons/*.png"],
      manifest: {
        id: "/",
        name: "Proxmox Control Panel",
        short_name: "Proxmox CP",
        description: "Dashboard de gestion Proxmox VE : VMs, LXC, console, monitoring",
        lang: "fr",
        dir: "ltr",
        theme_color: "#0f172a",
        background_color: "#0f172a",
        display: "standalone",
        display_override: ["standalone", "minimal-ui"],
        // Allow landscape: the xterm.js console and wide monitoring charts are
        // much more usable when the device can rotate.
        orientation: "any",
        scope: "/",
        start_url: "/",
        categories: ["productivity", "utilities"],
        shortcuts: [
          {
            name: "Vue d'ensemble",
            short_name: "Vue",
            url: "/dashboard",
            icons: [{ src: "/icons/icon-96x96.png", sizes: "96x96", type: "image/png" }],
          },
          {
            name: "Machines",
            short_name: "Machines",
            url: "/guests",
            icons: [{ src: "/icons/icon-96x96.png", sizes: "96x96", type: "image/png" }],
          },
          {
            name: "Nœuds",
            short_name: "Nœuds",
            url: "/nodes",
            icons: [{ src: "/icons/icon-96x96.png", sizes: "96x96", type: "image/png" }],
          },
        ],
        icons: [
          {
            src: "/icons/icon-72x72.png",
            sizes: "72x72",
            type: "image/png",
            purpose: "maskable any",
          },
          {
            src: "/icons/icon-96x96.png",
            sizes: "96x96",
            type: "image/png",
            purpose: "maskable any",
          },
          {
            src: "/icons/icon-128x128.png",
            sizes: "128x128",
            type: "image/png",
            purpose: "maskable any",
          },
          {
            src: "/icons/icon-144x144.png",
            sizes: "144x144",
            type: "image/png",
            purpose: "maskable any",
          },
          {
            src: "/icons/icon-152x152.png",
            sizes: "152x152",
            type: "image/png",
            purpose: "maskable any",
          },
          {
            src: "/icons/icon-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "maskable any",
          },
          {
            src: "/icons/icon-384x384.png",
            sizes: "384x384",
            type: "image/png",
            purpose: "maskable any",
          },
          {
            src: "/icons/icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable any",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,webmanifest,woff2}"],
        // Offline shell: any navigation that cannot reach the network falls
        // back to a small, self-contained page instead of the browser error.
        navigateFallback: "/offline.html",
        navigateFallbackDenylist: [/^\/api2\//, /^\/_serverFn\//],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            // Proxmox API can be same-origin (reverse proxy) or cross-origin
            // (direct https://pve:8006). Match the path on any host.
            urlPattern: /\/api2\/json\/.*$/,
            handler: "NetworkFirst",
            method: "GET",
            options: {
              cacheName: "proxmox-api-cache",
              expiration: {
                maxEntries: 80,
                maxAgeSeconds: 60 * 60, // 1 hour
              },
              networkTimeoutSeconds: 8,
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /\/icons\/.*\.(?:png|svg)$/,
            handler: "CacheFirst",
            options: {
              cacheName: "pwa-icons",
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: true,
        type: "module",
        navigateFallback: "/offline.html",
      },
    }),
  ],
  define: {
    "process.env.TSS_SERVER_FN_BASE": JSON.stringify("/_serverFn/"),
    "process.env.TSS_ROUTER_BASEPATH": JSON.stringify("/"),
    "process.env.TSS_DEV_SERVER": JSON.stringify("true"),
    "process.env.TSS_DEV_SSR_STYLES_ENABLED": JSON.stringify("true"),
    "process.env.TSS_DEV_SSR_STYLES_BASEPATH": JSON.stringify("/"),
  },
  server: {
    allowedHosts: ["proxmox-control-panel.lassechere.fr"],
  },
});
