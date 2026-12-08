import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ command }) => ({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "vncs-folia-lyric-surface",
      enforce: "pre",
      resolveId(source, importer) {
        const path = importer?.replace(/\\/g, "/");
        if (!path?.includes("/vendor/folia-source/src/components/visualizer/")) return;
        if (source === "framer-motion" && /\/(classic\/Visualizer|tilt\/VisualizerTilt|VisualizerSubtitleOverlay|GlowWord)\.tsx$/.test(path)) {
          return fileURLToPath(new URL("./vendor/folia/host/lyricsMotion.jsx", import.meta.url)).replace(/\\/g, "/");
        }
        if (source === "../../hooks/usePlayerBottomBarBottomPx" && path.endsWith("/VisualizerSubtitleOverlay.tsx")) {
          return fileURLToPath(new URL("./vendor/folia/host/lyricsSubtitlePosition.js", import.meta.url)).replace(/\\/g, "/");
        }
      },
    },
    {
      name: "vncs-still-shell-ports",
      enforce: "pre",
      resolveId(source, importer) {
        if (!importer?.replace(/\\/g, "/").endsWith("/vendor/folia-source/src/components/visualizer/VisualizerShell.tsx")) return;
        if (!["./VisualizerBackdrop", "../../mods/folium/registries/stageLayers", "./usePlayerChrome"].includes(source)) return;
        return fileURLToPath(new URL("./vendor/folia/host/stillShellPorts.js", import.meta.url)).replace(/\\/g, "/");
      },
    },
    {
      name: "vncs-tempera-manual-drum-source",
      enforce: "pre",
      resolveId(source, importer) {
        if (source !== "../../../services/analysis/drumHits") return;
        if (!importer?.replace(/\\/g, "/").match(/\/vendor\/folia-source\/src\/components\/visualizer\/tempera\/(createTemperaPixiRuntime|temperaInkFlash)\.ts$/)) return;
        return fileURLToPath(new URL("./vendor/folia/host/temperaManualDrums.js", import.meta.url));
      },
    },
    {
      name: "studio-content-security-policy",
      transformIndexHtml() {
        const dev = command === "serve";
        return [{
          tag: "meta",
          attrs: {
            "http-equiv": "Content-Security-Policy",
            content: [
              "default-src 'self'",
              `script-src 'self'${dev ? " 'unsafe-inline'" : ""}`,
              // Paper Design shaders inject this exact layout stylesheet once per document.
              `style-src 'self'${dev ? " 'unsafe-inline'" : " 'sha256-bcX2M6hOeEgeI9Ttj3KtXWZuoRsKenyQAlXswSnLakA='"}`,
              "img-src 'self' data: blob: vncs-media:",
              "media-src 'self' vncs-media:",
              `connect-src 'self' vncs-media: data: blob:${dev ? " ws://127.0.0.1:5173" : ""}`,
              "object-src 'none'",
              "frame-src 'none'",
              "base-uri 'none'",
            ].join("; "),
          },
          injectTo: "head-prepend",
        }];
      },
    },
  ],
  resolve: { alias: {
    "vncs-sonnet-runtime": fileURLToPath(new URL("./vendor/folia/host/sonnetRuntime.js", import.meta.url)),
    "vncs-lumiere-runtime": fileURLToPath(new URL("./vendor/folia/host/lumiereRuntime.js", import.meta.url)),
    "vncs-tempera-runtime": fileURLToPath(new URL("./vendor/folia/host/temperaRuntime.js", import.meta.url)),
    "vncs-still-renderer": fileURLToPath(new URL("./vendor/folia/host/stillRenderer.jsx", import.meta.url)),
    "vncs-latent-renderer": fileURLToPath(new URL("./vendor/folia/host/latentRenderer.jsx", import.meta.url)),
  } },
  base: "./",
  build: { license: { fileName: "THIRD_PARTY_LICENSES.md" } },
  server: {
    port: 5173,
    strictPort: true,
  },
}));
