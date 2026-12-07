import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ command }) => ({
  plugins: [
    react(),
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
              `style-src 'self'${dev ? " 'unsafe-inline'" : ""}`,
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
  } },
  base: "./",
  build: { license: { fileName: "THIRD_PARTY_LICENSES.md" } },
  server: {
    port: 5173,
    strictPort: true,
  },
}));
