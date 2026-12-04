import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const extraHosts = (process.env.__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS || "")
  .split(",")
  .map((host) => host.trim())
  .filter(Boolean);

export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    port: 3000,
    strictPort: true,
    ...(extraHosts.length ? { allowedHosts: extraHosts } : {}),
    proxy: {
      "/api": {
        target: process.env.API_PROXY_TARGET || "http://api:8000",
        changeOrigin: true,
      },
    },
    watch: {
      usePolling: true,
      interval: 400,
    },
  },
});
