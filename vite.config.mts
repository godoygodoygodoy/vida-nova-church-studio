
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
              "img-src 'self' data:",
              `connect-src 'self'${dev ? " ws://127.0.0.1:5173" : ""}`,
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
  base: "./",
  server: {
    port: 5173,
    strictPort: true,
  },
}));
