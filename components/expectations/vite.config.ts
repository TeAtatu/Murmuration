import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  root: ".",
  publicDir: "public",
  server: {
    port: 5173,
    proxy: {
      "/api": { target: "http://localhost:8791", changeOrigin: true },
    },
  },
  build: {
    outDir: "dist-ui",
    emptyOutDir: true,
  },
});
