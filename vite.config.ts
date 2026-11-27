import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: process.env.VITE_BASE_PATH || "/",
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      includeAssets: ["icon.svg"],
      manifest: {
        name: "词途 · 中考英语高频词",
        short_name: "词途",
        description: "离线可用的中考英语高频词练习",
        theme_color: "#19352c",
        background_color: "#f5f1e8",
        display: "standalone",
        start_url: "./",
        icons: [
          {
            src: "icon-192.png",
            sizes: "192x192",
            type: "image/png"
          },
          {
            src: "icon-512.png",
            sizes: "512x512",
            type: "image/png"
          }
        ]
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,json,mp3}"],
        globIgnores: ["audio/words/**"],
        runtimeCaching: [
          {
            urlPattern: /\/audio\/words\/[^/]+\.mp3$/,
            handler: "CacheFirst",
            options: {
              cacheName: "word-audio-v2",
              expiration: {
                maxEntries: 1000,
                maxAgeSeconds: 60 * 60 * 24 * 365
              }
            }
          }
        ],
        navigateFallback: "index.html"
      }
    })
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("words.generated.json")) return "vocabulary";
          if (id.includes("lucide-react")) return "icons";
          if (
            id.includes("node_modules/react/") ||
            id.includes("node_modules/react-dom/") ||
            id.includes("react-router")
          ) {
            return "react";
          }
        }
      }
    }
  }
});
