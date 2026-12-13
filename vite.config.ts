import { defineConfig } from "vite";
export default defineConfig(({ mode }) => ({
  build: mode === "offline" ? { assetsInlineLimit: 10000000 } : {},
  server: { strictPort: true },
}));
