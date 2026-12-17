import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api/football": "http://127.0.0.1:3002" } },
  build: {
    rollupOptions: {
      input: {
        main: resolve(process.cwd(), "index.html"),
        football: resolve(process.cwd(), "football/index.html"),
      },
    },
  },
});
